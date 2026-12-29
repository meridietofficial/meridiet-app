import React, { useEffect, useRef, useState } from 'react'
import {
  View, Text, TouchableOpacity, StyleSheet, Platform,
  Alert, PermissionsAndroid,
} from 'react-native'
import { StatusBar } from 'expo-status-bar'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { Ionicons } from '@expo/vector-icons'
import {
  createAgoraRtcEngine,
  IRtcEngine,
  RtcSurfaceView,
  RtcTextureView,
  ChannelProfileType,
  ClientRoleType,
  RtcConnection,
  IRtcEngineEventHandler,
} from 'react-native-agora'
import type { NativeStackNavigationProp } from '@react-navigation/native-stack'
import type { RouteProp } from '@react-navigation/native'
import type { UserStackParamList } from '../../navigation/types'
import appointmentApi from '../../api/appointment'

type Props = {
  navigation: NativeStackNavigationProp<UserStackParamList, 'VideoCall'>
  route:      RouteProp<UserStackParamList, 'VideoCall'>
}

export default function VideoCallScreen({ navigation, route }: Props) {
  const { appId, channel, token, uid, appointmentId } = route.params
  const insets = useSafeAreaInsets()

  const engine = useRef<IRtcEngine | null>(null)

  const [joined,         setJoined]         = useState(false)
  const [remoteUid,      setRemoteUid]      = useState<number | null>(null)
  const [micMuted,       setMicMuted]       = useState(false)
  const [cameraOff,      setCameraOff]      = useState(false)
  const [speakerOn,      setSpeakerOn]      = useState(true)
  const [callDuration,   setCallDuration]   = useState(0)
  const [previewStarted, setPreviewStarted] = useState(false)

  // Timer
  useEffect(() => {
    if (!joined) return
    const t = setInterval(() => setCallDuration(s => s + 1), 1000)
    return () => clearInterval(t)
  }, [joined])

  useEffect(() => {
    initAgora()
    return () => { leaveAndDestroy() }
  }, [])

  async function requestMediaPermissions(): Promise<boolean> {
    if (Platform.OS !== 'android') return true
    const granted = await PermissionsAndroid.requestMultiple([
      PermissionsAndroid.PERMISSIONS.CAMERA,
      PermissionsAndroid.PERMISSIONS.RECORD_AUDIO,
    ])
    return (
      granted[PermissionsAndroid.PERMISSIONS.CAMERA]      === PermissionsAndroid.RESULTS.GRANTED &&
      granted[PermissionsAndroid.PERMISSIONS.RECORD_AUDIO] === PermissionsAndroid.RESULTS.GRANTED
    )
  }

  async function initAgora() {
    try {
      const hasPermissions = await requestMediaPermissions()
      if (!hasPermissions) {
        Alert.alert(
          'Permissions Required',
          'Camera and microphone access is needed for video consultations. Please allow them in your device Settings and try again.',
          [{ text: 'OK', onPress: () => navigation.goBack() }],
        )
        return
      }

      engine.current = createAgoraRtcEngine()
      engine.current.initialize({ appId, channelProfile: ChannelProfileType.ChannelProfileCommunication })

      engine.current.enableVideo()
      engine.current.startPreview()
      setPreviewStarted(true)
      engine.current.enableAudio()
      engine.current.setEnableSpeakerphone(true)

      const handler: IRtcEngineEventHandler = {
        onJoinChannelSuccess: (_connection: RtcConnection) => setJoined(true),
        onUserJoined: (_connection: RtcConnection, uid: number) => setRemoteUid(uid),
        onUserOffline: (_connection: RtcConnection, _uid: number) => {
          setRemoteUid(null)
          Alert.alert('Call Ended', 'The other participant left the call.', [
            { text: 'OK', onPress: endCall },
          ])
        },
        onError: (_err: number, msg: string) => {
          Alert.alert('Call Error', msg ?? 'Something went wrong.')
        },
      }

      engine.current.registerEventHandler(handler)

      await engine.current.joinChannel(token, channel, uid, {
        clientRoleType:       ClientRoleType.ClientRoleBroadcaster,
        publishCameraTrack:   true,
        publishMicrophoneTrack: true,
        autoSubscribeVideo:   true,
        autoSubscribeAudio:   true,
      })
    } catch (e: any) {
      Alert.alert('Could not start call', e?.message ?? 'Please try again.', [
        { text: 'OK', onPress: () => navigation.goBack() },
      ])
    }
  }

  async function leaveAndDestroy() {
    try {
      await engine.current?.leaveChannel()
      engine.current?.unregisterEventHandler({})
      engine.current?.release()
    } catch (_) {}
    engine.current = null
    try { await appointmentApi.leaveCall(appointmentId) } catch (_) {}
  }

  async function endCall() {
    await leaveAndDestroy()
    navigation.goBack()
  }

  function toggleMic() {
    const next = !micMuted
    engine.current?.muteLocalAudioStream(next)
    setMicMuted(next)
  }

  function toggleCamera() {
    const next = !cameraOff
    engine.current?.muteLocalVideoStream(next)
    setCameraOff(next)
  }

  function toggleSpeaker() {
    const next = !speakerOn
    engine.current?.setEnableSpeakerphone(next)
    setSpeakerOn(next)
  }

  function switchCamera() {
    engine.current?.switchCamera()
  }

  function formatDuration(secs: number) {
    const m = Math.floor(secs / 60).toString().padStart(2, '0')
    const s = (secs % 60).toString().padStart(2, '0')
    return `${m}:${s}`
  }

  return (
    <View style={styles.root}>
      <StatusBar style="light" />

      {/* Remote video — full screen */}
      <View style={styles.remoteContainer}>
        {remoteUid != null ? (
          <RtcSurfaceView
            canvas={{ uid: remoteUid }}
            style={StyleSheet.absoluteFill}
          />
        ) : (
          <View style={styles.waitingBox}>
            <Ionicons name="person-circle-outline" size={80} color="rgba(255,255,255,0.3)" />
            <Text style={styles.waitingText}>
              {joined ? 'Waiting for the other participant…' : 'Connecting…'}
            </Text>
          </View>
        )}
      </View>

      {/* Local video — PiP in top-right */}
      {previewStarted && !cameraOff && (
        <View style={[styles.localContainer, { top: insets.top + 16 }]}>
          <RtcTextureView
            canvas={{ uid: 0 }}
            style={StyleSheet.absoluteFill}
          />
          <TouchableOpacity style={styles.flipBtn} onPress={switchCamera} activeOpacity={0.8}>
            <Ionicons name="camera-reverse-outline" size={16} color="#fff" />
          </TouchableOpacity>
        </View>
      )}

      {/* Top bar — back + duration */}
      <View style={[styles.topBar, { paddingTop: insets.top + 10 }]}>
        <TouchableOpacity style={styles.iconBtn} onPress={endCall} activeOpacity={0.8}>
          <Ionicons name="chevron-back" size={22} color="#fff" />
        </TouchableOpacity>
        {joined && (
          <View style={styles.durationBadge}>
            <View style={styles.liveDot} />
            <Text style={styles.durationText}>{formatDuration(callDuration)}</Text>
          </View>
        )}
        <View style={{ width: 40 }} />
      </View>

      {/* Bottom controls */}
      <View style={[styles.controls, { paddingBottom: insets.bottom + 24 }]}>
        <ControlBtn
          icon={micMuted ? 'mic-off' : 'mic'}
          label={micMuted ? 'Unmute' : 'Mute'}
          onPress={toggleMic}
          active={micMuted}
        />
        <ControlBtn
          icon={cameraOff ? 'videocam-off' : 'videocam'}
          label={cameraOff ? 'Start Cam' : 'Stop Cam'}
          onPress={toggleCamera}
          active={cameraOff}
        />
        <ControlBtn
          icon={speakerOn ? 'volume-high' : 'volume-mute'}
          label={speakerOn ? 'Speaker' : 'Earpiece'}
          onPress={toggleSpeaker}
        />
        <TouchableOpacity style={styles.endBtn} onPress={endCall} activeOpacity={0.85}>
          <Ionicons name="call" size={28} color="#fff" style={{ transform: [{ rotate: '135deg' }] }} />
        </TouchableOpacity>
      </View>
    </View>
  )
}

function ControlBtn({
  icon, label, onPress, active,
}: {
  icon: React.ComponentProps<typeof Ionicons>['name']
  label: string
  onPress: () => void
  active?: boolean
}) {
  return (
    <TouchableOpacity style={styles.controlItem} onPress={onPress} activeOpacity={0.8}>
      <View style={[styles.ctrlBtn, active && styles.ctrlBtnActive]}>
        <Ionicons name={icon} size={22} color={active ? '#fff' : '#fff'} />
      </View>
      <Text style={styles.ctrlLabel}>{label}</Text>
    </TouchableOpacity>
  )
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: '#0d0d0d' },

  remoteContainer: { position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, backgroundColor: '#1a1a1a' },

  waitingBox: {
    flex: 1, alignItems: 'center', justifyContent: 'center', gap: 16,
  },
  waitingText: { color: 'rgba(255,255,255,0.5)', fontSize: 15 },

  localContainer: {
    position: 'absolute',
    right: 16,
    width: 100,
    height: 140,
    borderRadius: 12,
    overflow: 'hidden',
    backgroundColor: '#333',
    ...Platform.select({
      default: { elevation: 8, shadowColor: '#000', shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.4, shadowRadius: 8 },
    }),
  },
  flipBtn: {
    position: 'absolute',
    bottom: 6,
    right: 6,
    backgroundColor: 'rgba(0,0,0,0.5)',
    borderRadius: 12,
    padding: 4,
  },

  topBar: {
    position: 'absolute',
    top: 0, left: 0, right: 0,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
  },
  iconBtn: {
    width: 40, height: 40,
    backgroundColor: 'rgba(0,0,0,0.4)',
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
  },
  durationBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: 'rgba(0,0,0,0.4)',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 20,
  },
  liveDot: { width: 8, height: 8, borderRadius: 4, backgroundColor: '#FF3B30' },
  durationText: { color: '#fff', fontSize: 13, fontWeight: '600' },

  controls: {
    position: 'absolute',
    bottom: 0, left: 0, right: 0,
    flexDirection: 'row',
    alignItems: 'flex-end',
    justifyContent: 'space-evenly',
    paddingTop: 20,
    paddingHorizontal: 24,
    backgroundColor: 'rgba(0,0,0,0.6)',
  },
  controlItem: { alignItems: 'center', gap: 6 },
  ctrlBtn: {
    width: 54, height: 54,
    borderRadius: 27,
    backgroundColor: 'rgba(255,255,255,0.15)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  ctrlBtnActive: { backgroundColor: 'rgba(255,59,48,0.8)' },
  ctrlLabel: { color: 'rgba(255,255,255,0.8)', fontSize: 11 },

  endBtn: {
    width: 64, height: 64,
    borderRadius: 32,
    backgroundColor: '#FF3B30',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 6,
  },
})
