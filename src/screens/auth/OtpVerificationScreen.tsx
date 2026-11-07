import React, { useState, useEffect, useRef } from 'react'
import {
  View, Text, StyleSheet, TouchableOpacity, TextInput,
  Image, StatusBar, Platform,
} from 'react-native'
import { Ionicons } from '@expo/vector-icons'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { useAuth } from '../../context/AuthContext'
import authApi from '../../api/auth'
import { ApiError } from '../../api/client'
import type { NativeStackNavigationProp } from '@react-navigation/native-stack'
import type { RouteProp } from '@react-navigation/native'
import type { AuthStackParamList } from '../../navigation/types'

type Props = {
  navigation: NativeStackNavigationProp<AuthStackParamList, 'OtpVerification'>
  route: RouteProp<AuthStackParamList, 'OtpVerification'>
}

const GREEN  = '#006E1B'
const BG     = '#F7FAF7'
const OTP_LEN = 4
const RESEND_SECS = 30

export default function OtpVerificationScreen({ navigation, route }: Props) {
  const { saveAuth } = useAuth()
  const insets = useSafeAreaInsets()
  const { phone_code, phone_number, role, pendingData } = route.params

  const [otp,     setOtp]     = useState<string[]>(Array(OTP_LEN).fill(''))
  const [error,   setError]   = useState('')
  const [loading, setLoading] = useState(false)
  const [timer,   setTimer]   = useState(RESEND_SECS)
  const [canResend, setCanResend] = useState(false)

  const inputs = useRef<(TextInput | null)[]>([])

  // Countdown timer
  useEffect(() => {
    if (timer <= 0) { setCanResend(true); return }
    const t = setTimeout(() => setTimer(s => s - 1), 1000)
    return () => clearTimeout(t)
  }, [timer])

  function handleChange(val: string, idx: number) {
    const digit = val.replace(/[^0-9]/g, '').slice(-1)
    const next = [...otp]
    next[idx] = digit
    setOtp(next)
    if (digit && idx < OTP_LEN - 1) inputs.current[idx + 1]?.focus()
  }

  function handleKeyPress(e: any, idx: number) {
    if (e.nativeEvent.key === 'Backspace' && !otp[idx] && idx > 0) {
      inputs.current[idx - 1]?.focus()
    }
  }

  async function handleVerify() {
    const code = otp.join('')
    if (code.length < OTP_LEN) { setError('Please enter the complete OTP.'); return }
    setLoading(true)
    setError('')
    try {
      await authApi.verifyOtp({ phone_code, phone_number, otp: code })
      const res = await authApi.register(pendingData ?? {})
      await saveAuth(res.data.user, res.data.token)
      navigation.navigate('RegistrationComplete', { role })
    } catch (e) {
      setError(e instanceof ApiError ? e.message : 'OTP verification failed. Please try again.')
    } finally {
      setLoading(false)
    }
  }

  async function handleResend() {
    if (!canResend) return
    try {
      await authApi.resendOtp({ phone_code, phone_number })
    } catch {
      // silently ignore resend errors
    }
    setOtp(Array(OTP_LEN).fill(''))
    setTimer(RESEND_SECS)
    setCanResend(false)
    setError('')
    inputs.current[0]?.focus()
  }

  const maskedPhone = `${phone_code} ${'x'.repeat(5)} x${phone_number.slice(-4)}`
  const mm = String(Math.floor(timer / 60)).padStart(2, '0')
  const ss = String(timer % 60).padStart(2, '0')

  return (
    <View style={s.root}>
      <StatusBar barStyle="dark-content" backgroundColor={BG} />

      {/* Header */}
      <View style={[s.header, { paddingTop: Math.max(insets.top + 12, 48) }]}>
        <TouchableOpacity style={s.backBtn} onPress={() => navigation.goBack()} activeOpacity={0.7}>
          <Ionicons name="chevron-back" size={22} color={GREEN} />
        </TouchableOpacity>
        <Image
          source={require('../../../assets/splash-logo.png')}
          style={s.logo}
          resizeMode="contain"
        />
        <View style={s.backBtn} />
      </View>

      {/* Illustration */}
      <View style={s.illustrationWrap}>
        <Image
          source={require('../../../assets/otp-illustration.png')}
          style={s.illustration}
          resizeMode="contain"
        />
      </View>

      {/* Title */}
      <Text style={s.title}>Verify OTP</Text>
      <Text style={s.subtitle}>We've sent a 4-digit code to{'\n'}{maskedPhone}</Text>

      {/* OTP Boxes */}
      <View style={s.otpRow}>
        {otp.map((digit, idx) => (
          <TextInput
            key={idx}
            ref={ref => { inputs.current[idx] = ref }}
            style={[s.otpBox, digit ? s.otpBoxFilled : null]}
            value={digit}
            onChangeText={val => handleChange(val, idx)}
            onKeyPress={e => handleKeyPress(e, idx)}
            keyboardType="number-pad"
            maxLength={1}
            selectTextOnFocus
          />
        ))}
      </View>

      {error ? <Text style={s.errorText}>{error}</Text> : null}

      {/* Resend */}
      <View style={s.resendRow}>
        <Text style={s.resendLabel}>Didn't receive the code? </Text>
        <TouchableOpacity onPress={handleResend} disabled={!canResend}>
          <Text style={[s.resendLink, !canResend && s.resendDisabled]}>Resend OTP</Text>
        </TouchableOpacity>
      </View>

      {!canResend && (
        <View style={s.timerBox}>
          <Ionicons name="timer-outline" size={15} color="#667085" />
          <Text style={s.timerText}>{mm}:{ss}</Text>
        </View>
      )}

      {/* Verify button */}
      <TouchableOpacity
        style={[s.verifyBtn, loading && { opacity: 0.7 }]}
        onPress={handleVerify}
        activeOpacity={0.85}
        disabled={loading}
      >
        <Text style={s.verifyBtnText}>Verify & Continue  ›</Text>
      </TouchableOpacity>

      {/* Back to Login */}
      <TouchableOpacity
        onPress={() => navigation.navigate('Login', { role })}
        activeOpacity={0.7}
        style={{ marginBottom: 20 }}
      >
        <Text style={s.backToLogin}>← Back to Login</Text>
      </TouchableOpacity>

      {/* Secure badge */}
      <View style={[s.secureBadge, { bottom: Math.max(insets.bottom + 16, 24) }]}>
        <Ionicons name="shield-checkmark-outline" size={14} color="#667085" />
        <Text style={s.secureBadgeText}>Secure Identity Verification</Text>
      </View>
    </View>
  )
}

const s = StyleSheet.create({
  root: { flex: 1, backgroundColor: BG, alignItems: 'center' },

  header: {
    width: '100%',
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingBottom: 12,
  },
  backBtn: {
    width: 38, height: 38, borderRadius: 19,
    backgroundColor: '#dff0e5',
    alignItems: 'center', justifyContent: 'center',
  },
  logo: { flex: 1, height: 48 },

  /* Illustration */
  illustrationWrap: { marginTop: 24, marginBottom: 0 },
  illustration: { width: 280, height: 280 },

  title: {
    fontSize: 32, lineHeight: 36, fontWeight: '700',
    color: '#202020', letterSpacing: -0.7, textAlign: 'center',
  },
  subtitle: {
    fontSize: 14, lineHeight: 22, color: '#667085',
    textAlign: 'center', marginTop: 6, marginBottom: 16,
  },

  /* OTP Boxes */
  otpRow: { flexDirection: 'row', gap: 14, marginBottom: 20 },
  otpBox: {
    width: 62, height: 66,
    borderRadius: 14,
    borderWidth: 1.5,
    borderColor: '#D0D5DD',
    backgroundColor: '#fff',
    fontSize: 26, fontWeight: '700',
    color: '#202020',
    textAlign: 'center',
  },
  otpBoxFilled: { borderColor: GREEN },

  errorText: {
    fontSize: 13, color: '#DC3545',
    marginBottom: 10, textAlign: 'center',
  },

  resendRow: { flexDirection: 'row', alignItems: 'center', marginBottom: 10 },
  resendLabel: { fontSize: 13, color: '#667085' },
  resendLink: { fontSize: 13, color: GREEN, fontWeight: '700' },
  resendDisabled: { color: '#98A2B3' },

  timerBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 18,
    paddingVertical: 9,
    borderRadius: 99,
    borderWidth: 1,
    borderColor: '#D0D5DD',
    backgroundColor: '#fff',
    marginBottom: 28,
  },
  timerText: { fontSize: 13, color: '#667085', fontWeight: '600' },

  verifyBtn: {
    width: 302, height: 56,
    borderRadius: 9999,
    backgroundColor: GREEN,
    alignItems: 'center', justifyContent: 'center',
    marginBottom: 16,
    ...(Platform.OS !== 'web' ? {
      shadowColor: '#2E7D32', shadowOffset: { width: 0, height: 4 },
      shadowOpacity: 0.18, shadowRadius: 20, elevation: 6,
    } : { boxShadow: '0px 4px 20px rgba(46,125,50,0.18)' } as object),
  },
  verifyBtnText: { fontSize: 18, fontWeight: '700', color: '#fff' },

  backToLogin: { fontSize: 14, color: GREEN, fontWeight: '600' },

  secureBadge: {
    position: 'absolute',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 16, paddingVertical: 8,
    borderRadius: 99,
    borderWidth: 1, borderColor: '#D0D5DD',
    backgroundColor: '#fff',
  },
  secureBadgeText: { fontSize: 12, color: '#667085', fontWeight: '500' },
})
