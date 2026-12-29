import React, { useEffect, useState } from 'react'
import {
  View, Text, StyleSheet, ScrollView, TouchableOpacity,
  Image, Platform, ActivityIndicator, Alert,
} from 'react-native'
import { StatusBar } from 'expo-status-bar'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { Ionicons } from '@expo/vector-icons'
import type { NativeStackNavigationProp } from '@react-navigation/native-stack'
import type { RouteProp } from '@react-navigation/native'
import type { DietitianStackParamList } from '../../navigation/types'
import appointmentApi, { type Appointment, type AppointmentStatus } from '../../api/appointment'
import { Colors, FontSize, LineHeight, FontWeight, Radius, Spacing } from '../../theme/colors'

type Props = {
  navigation: NativeStackNavigationProp<DietitianStackParamList, 'AppointmentDetail'>
  route:      RouteProp<DietitianStackParamList, 'AppointmentDetail'>
}

const STATUS_CONFIG: Record<string, { bg: string; text: string; label: string; icon: string }> = {
  pending:   { bg: '#FFF3E0', text: '#E65100', label: 'Pending',   icon: 'time-outline'                    },
  confirmed: { bg: '#E8F5E9', text: '#2E7D32', label: 'Confirmed', icon: 'checkmark-circle-outline'        },
  completed: { bg: '#E3F2FD', text: '#1565C0', label: 'Completed', icon: 'checkmark-done-circle-outline'   },
  cancelled: { bg: '#FFEBEE', text: '#C62828', label: 'Cancelled', icon: 'close-circle-outline'            },
  no_show:   { bg: '#F5F5F5', text: '#616161', label: 'No Show',   icon: 'alert-circle-outline'            },
}

const SESSION_META: Record<string, { label: string; icon: string }> = {
  video_call: { label: 'Video Call', icon: 'videocam-outline'   },
  in_person:  { label: 'In-Person',  icon: 'location-outline'   },
  chat:       { label: 'Chat',       icon: 'chatbubble-outline' },
}

const PAYMENT_STATUS: Record<string, { label: string; color: string }> = {
  paid:     { label: 'Paid',     color: Colors.success  },
  unpaid:   { label: 'Unpaid',   color: Colors.error    },
  pending:  { label: 'Pending',  color: Colors.warning  },
  refunded: { label: 'Refunded', color: Colors.info     },
}

function formatDate(dateStr: string) {
  const [y, m, d] = dateStr.split('-').map(Number)
  return new Date(y, m - 1, d).toLocaleDateString('en-IN', {
    weekday: 'long', day: 'numeric', month: 'long', year: 'numeric',
  })
}

function formatSlot(slot: string) {
  const [h, m] = slot.split(':').map(Number)
  const ampm = h >= 12 ? 'PM' : 'AM'
  const hour = h % 12 || 12
  return `${hour}:${String(m).padStart(2, '0')} ${ampm}`
}

function formatDateTime(isoStr: string) {
  return new Date(isoStr).toLocaleDateString('en-IN', {
    day: 'numeric', month: 'short', year: 'numeric',
    hour: '2-digit', minute: '2-digit',
  })
}

export default function DietitianAppointmentDetailScreen({ navigation, route }: Props) {
  const insets = useSafeAreaInsets()
  const { id }  = route.params

  const [appt,        setAppt]        = useState<Appointment | null>(null)
  const [loading,     setLoading]     = useState(true)
  const [error,       setError]       = useState('')
  const [joiningCall, setJoiningCall] = useState(false)
  const [updating,    setUpdating]    = useState(false)

  useEffect(() => { load() }, [])

  async function load() {
    setLoading(true)
    setError('')
    try {
      const res = await appointmentApi.getOne(id)
      setAppt(res.data)
    } catch (e: any) {
      setError(e?.message ?? 'Failed to load appointment.')
    } finally {
      setLoading(false)
    }
  }

  async function openVideoCall() {
    if (!appt) return
    setJoiningCall(true)
    try {
      const res = await appointmentApi.joinCall(appt.id)
      navigation.navigate('VideoCall', {
        appId:         res.data.app_id,
        channel:       res.data.channel_name,
        token:         res.data.token,
        uid:           res.data.uid,
        appointmentId: appt.id,
      })
    } catch (err: any) {
      Alert.alert('Could not join', err?.message ?? 'Please try again.')
    } finally {
      setJoiningCall(false)
    }
  }

  async function changeStatus(status: AppointmentStatus) {
    if (!appt) return
    setUpdating(true)
    try {
      await appointmentApi.updateStatus(appt.id, status)
      setAppt(prev => prev ? { ...prev, status } : prev)
    } catch (e: any) {
      Alert.alert('Error', e?.message ?? 'Could not update status.')
    } finally {
      setUpdating(false)
    }
  }

  function confirmStatusChange(status: AppointmentStatus) {
    const labels: Record<AppointmentStatus, string> = {
      confirmed:  'Confirm',
      completed:  'Mark as Completed',
      cancelled:  'Cancel',
      pending:    'Mark as Pending',
      no_show:    'Mark as No-Show',
    }
    Alert.alert(labels[status], 'Are you sure?', [
      { text: 'No',  style: 'cancel' },
      { text: 'Yes', onPress: () => changeStatus(status) },
    ])
  }

  if (loading) {
    return (
      <View style={[s.root, s.center]}>
        <ActivityIndicator size="large" color={Colors.primary} />
      </View>
    )
  }

  if (error || !appt) {
    return (
      <View style={[s.root, s.center]}>
        <Text style={s.errorText}>{error || 'Appointment not found.'}</Text>
        <TouchableOpacity style={s.retryBtn} onPress={load}>
          <Text style={s.retryText}>Retry</Text>
        </TouchableOpacity>
      </View>
    )
  }

  const st      = STATUS_CONFIG[appt.status] ?? STATUS_CONFIG.pending
  const session = SESSION_META[appt.session_type] ?? { label: appt.session_type, icon: 'calendar-outline' }
  const initials = (appt.name ?? '?').split(' ').map((w: string) => w[0] ?? '').join('').slice(0, 2).toUpperCase()

  return (
    <View style={[s.root, { paddingTop: insets.top }]}>
      <StatusBar style="dark" />

      {/* Header */}
      <View style={s.header}>
        <TouchableOpacity style={s.backBtn} onPress={() => navigation.goBack()} activeOpacity={0.7}>
          <Ionicons name="chevron-back" size={24} color={Colors.text} />
        </TouchableOpacity>
        <Text style={s.headerTitle} numberOfLines={1}>Appointment Details</Text>
        {updating && <ActivityIndicator size="small" color={Colors.primary} style={{ marginRight: 8 }} />}
      </View>

      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={[s.scrollContent, { paddingBottom: insets.bottom + 40 }]}
      >
        {/* Status banner */}
        <View style={[s.statusBanner, { backgroundColor: st.bg }]}>
          <Ionicons name={st.icon as any} size={22} color={st.text} />
          <Text style={[s.statusText, { color: st.text }]}>{st.label}</Text>
        </View>

        {/* Client card */}
        <View style={s.section}>
          <View style={s.clientRow}>
            <View style={[s.bigAvatar, s.avatarFallback]}>
              <Text style={s.avatarInitials}>{initials}</Text>
            </View>
            <View style={s.clientInfo}>
              <Text style={s.clientName}>{appt.name ?? 'Client'}</Text>
              {appt.email ? (
                <Text style={s.clientMeta}>{appt.email}</Text>
              ) : null}
              {appt.phone ? (
                <Text style={s.clientMeta}>{appt.phone}</Text>
              ) : null}
            </View>
          </View>
        </View>

        {/* Appointment info */}
        <View style={s.section}>
          <Text style={s.sectionTitle}>Appointment Info</Text>
          <InfoRow icon="calendar-outline"      label="Date"    value={formatDate(appt.appointment_date)} />
          <InfoRow icon="time-outline"           label="Time"    value={`${formatSlot(appt.slot)}${appt.duration ? ` · ${appt.duration} min` : ''}`} />
          <InfoRow icon={session.icon as any}    label="Session" value={session.label} />
          {appt.is_follow_up === 1 && (
            <InfoRow icon="repeat-outline" label="Type" value={`Follow-up${appt.follow_up_type === 'free' ? ' (Free)' : ''}`} />
          )}
        </View>

        {/* Payment info */}
        <View style={s.section}>
          <Text style={s.sectionTitle}>Payment</Text>
          <InfoRow icon="cash-outline" label="Fee" value={`₹${appt.fee} ${appt.currency ?? 'INR'}`} />
          <View style={s.infoItem}>
            <Ionicons name="card-outline" size={16} color={Colors.textSecondary} />
            <Text style={s.infoLabel}>Payment Status</Text>
            <View style={{ flex: 1, alignItems: 'flex-end' }}>
              <View style={[s.payBadge, { backgroundColor: (PAYMENT_STATUS[appt.payment_status]?.color ?? Colors.textMuted) + '20' }]}>
                <Text style={[s.payBadgeText, { color: PAYMENT_STATUS[appt.payment_status]?.color ?? Colors.textMuted }]}>
                  {PAYMENT_STATUS[appt.payment_status]?.label ?? appt.payment_status}
                </Text>
              </View>
            </View>
          </View>
          {appt.order_id && (
            <InfoRow icon="receipt-outline" label="Order ID" value={appt.order_id} mono />
          )}
        </View>

        {/* Notes */}
        {appt.notes ? (
          <View style={s.section}>
            <Text style={s.sectionTitle}>Notes from Client</Text>
            <View style={s.notesBox}>
              <Text style={s.notesText}>{appt.notes}</Text>
            </View>
          </View>
        ) : null}

        {/* Client review */}
        {appt.user_review ? (
          <View style={s.section}>
            <Text style={s.sectionTitle}>Client Review</Text>
            <View style={s.reviewBox}>
              {appt.user_rating != null && (
                <View style={s.starsRow}>
                  {[1,2,3,4,5].map(i => (
                    <Ionicons
                      key={i}
                      name={i <= appt.user_rating! ? 'star' : 'star-outline'}
                      size={16}
                      color={i <= appt.user_rating! ? '#F59E0B' : Colors.border}
                    />
                  ))}
                  <Text style={s.ratingText}>{appt.user_rating}/5</Text>
                </View>
              )}
              <Text style={s.reviewText}>{appt.user_review}</Text>
            </View>
          </View>
        ) : null}

        {/* Join video call */}
        {appt.status === 'confirmed' && appt.session_type === 'video_call' && (
          <View style={s.joinWrap}>
            <TouchableOpacity
              style={[s.joinBtn, joiningCall && { opacity: 0.7 }]}
              onPress={openVideoCall}
              disabled={joiningCall}
              activeOpacity={0.85}
            >
              {joiningCall
                ? <ActivityIndicator size="small" color="#fff" />
                : <Ionicons name="videocam" size={18} color="#fff" />
              }
              <Text style={s.joinBtnText}>
                {joiningCall ? 'Joining…' : 'Join Video Call'}
              </Text>
            </TouchableOpacity>
          </View>
        )}

        {/* Status actions */}
        {appt.status === 'pending' && (
          <View style={s.actionsRow}>
            <TouchableOpacity
              style={[s.actionBtn, { backgroundColor: Colors.successLight }]}
              onPress={() => confirmStatusChange('confirmed')}
              activeOpacity={0.8}
              disabled={updating}
            >
              <Ionicons name="checkmark-circle-outline" size={16} color={Colors.success} />
              <Text style={[s.actionBtnText, { color: Colors.success }]}>Confirm</Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={[s.actionBtn, { backgroundColor: Colors.errorLight }]}
              onPress={() => confirmStatusChange('cancelled')}
              activeOpacity={0.8}
              disabled={updating}
            >
              <Ionicons name="close-circle-outline" size={16} color={Colors.error} />
              <Text style={[s.actionBtnText, { color: Colors.error }]}>Cancel</Text>
            </TouchableOpacity>
          </View>
        )}

        {appt.status === 'confirmed' && (
          <View style={s.actionsRow}>
            <TouchableOpacity
              style={[s.actionBtn, { backgroundColor: Colors.infoLight, flex: 1 }]}
              onPress={() => confirmStatusChange('completed')}
              activeOpacity={0.8}
              disabled={updating}
            >
              <Ionicons name="checkmark-done-circle-outline" size={16} color={Colors.info} />
              <Text style={[s.actionBtnText, { color: Colors.info }]}>Mark Completed</Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={[s.actionBtn, { backgroundColor: '#FFF3E0' }]}
              onPress={() => confirmStatusChange('no_show')}
              activeOpacity={0.8}
              disabled={updating}
            >
              <Ionicons name="alert-circle-outline" size={16} color="#E65100" />
              <Text style={[s.actionBtnText, { color: '#E65100' }]}>No Show</Text>
            </TouchableOpacity>
          </View>
        )}

        <Text style={s.bookedAt}>Booked on {formatDateTime(appt.created_at)}</Text>
      </ScrollView>
    </View>
  )
}

function InfoRow({
  icon, label, value, mono,
}: {
  icon: React.ComponentProps<typeof Ionicons>['name']
  label: string
  value: string
  mono?: boolean
}) {
  return (
    <View style={s.infoItem}>
      <Ionicons name={icon} size={16} color={Colors.textSecondary} />
      <Text style={s.infoLabel}>{label}</Text>
      <Text style={[s.infoValue, mono && s.monoText]} numberOfLines={2}>{value}</Text>
    </View>
  )
}

const s = StyleSheet.create({
  root:          { flex: 1, backgroundColor: Colors.background },
  center:        { alignItems: 'center', justifyContent: 'center' },
  errorText:     { fontSize: FontSize.body, color: Colors.error, textAlign: 'center', marginBottom: 12 },
  retryBtn:      { backgroundColor: Colors.primary, paddingHorizontal: 24, paddingVertical: 10, borderRadius: Radius.md },
  retryText:     { color: '#fff', fontWeight: FontWeight.semibold },
  scrollContent: { gap: 12, paddingHorizontal: Spacing.lg, paddingTop: 12 },

  header: {
    flexDirection: 'row',
    alignItems: 'center',
    height: 56,
    paddingHorizontal: Spacing.md,
    backgroundColor: Colors.background,
  },
  backBtn: {
    width: 40, height: 40,
    alignItems: 'center', justifyContent: 'center',
    marginLeft: -4,
  },
  headerTitle: {
    flex: 1,
    fontSize: FontSize.cardHeading,
    lineHeight: LineHeight.cardHeading,
    fontWeight: FontWeight.bold,
    color: Colors.text,
    marginLeft: 4,
  },

  statusBanner: {
    flexDirection: 'row', alignItems: 'center', gap: 10,
    paddingHorizontal: 16, paddingVertical: 12, borderRadius: Radius.lg,
  },
  statusText: { fontSize: FontSize.caption, fontWeight: FontWeight.bold },

  section: {
    backgroundColor: Colors.surface, borderRadius: Radius.lg,
    padding: 16, gap: 12, borderWidth: 1, borderColor: Colors.border,
  },
  sectionTitle: {
    fontSize: 13, fontWeight: FontWeight.bold,
    color: Colors.textMuted, textTransform: 'uppercase', letterSpacing: 0.5,
  },

  clientRow:     { flexDirection: 'row', alignItems: 'center', gap: 14 },
  bigAvatar:     { width: 60, height: 60, borderRadius: 30 },
  avatarFallback: { backgroundColor: Colors.primaryLight, alignItems: 'center', justifyContent: 'center' },
  avatarInitials: { fontSize: 18, fontWeight: FontWeight.bold, color: Colors.primary },
  clientInfo:    { flex: 1, gap: 4 },
  clientName:    { fontSize: FontSize.caption, fontWeight: FontWeight.bold, color: Colors.text },
  clientMeta:    { fontSize: 12, color: Colors.textSecondary },

  infoItem: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingVertical: 2 },
  infoLabel: { fontSize: 13, color: Colors.textSecondary, width: 100 },
  infoValue: { flex: 1, fontSize: 13, fontWeight: FontWeight.semibold, color: Colors.text, textAlign: 'right' },
  monoText:  { fontFamily: Platform.OS === 'ios' ? 'Courier New' : 'monospace', fontSize: 11 },

  payBadge:     { paddingHorizontal: 10, paddingVertical: 3, borderRadius: Radius.full },
  payBadgeText: { fontSize: 11, fontWeight: FontWeight.bold },

  notesBox:  { backgroundColor: Colors.background, borderRadius: Radius.md, padding: 12 },
  notesText: { fontSize: 13, color: Colors.text, lineHeight: 20 },

  reviewBox:  { gap: 8 },
  starsRow:   { flexDirection: 'row', alignItems: 'center', gap: 4 },
  ratingText: { fontSize: 12, color: Colors.textSecondary, marginLeft: 4 },
  reviewText: { fontSize: 13, color: Colors.text, lineHeight: 20 },

  joinWrap: { paddingTop: 4 },
  joinBtn: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'center',
    gap: 10, backgroundColor: Colors.primary, borderRadius: Radius.lg, paddingVertical: 14,
  },
  joinBtnText: { fontSize: FontSize.caption, fontWeight: FontWeight.bold, color: '#fff' },

  actionsRow: { flexDirection: 'row', gap: 10 },
  actionBtn: {
    flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center',
    gap: 6, paddingVertical: 12, borderRadius: Radius.lg,
  },
  actionBtnText: { fontSize: 13, fontWeight: FontWeight.semibold },

  bookedAt: {
    textAlign: 'center', fontSize: 12, color: Colors.textMuted,
    paddingTop: 4, paddingBottom: 8,
  },
})
