import React, { useState } from 'react'
import {
  View, Text, StyleSheet, ScrollView, TouchableOpacity,
  Image, Platform, StatusBar, Linking, ActivityIndicator, Alert,
} from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { Ionicons } from '@expo/vector-icons'
import type { NativeStackNavigationProp } from '@react-navigation/native-stack'
import type { RouteProp } from '@react-navigation/native'
import type { UserStackParamList } from '../../navigation/types'
import appointmentApi, { type Appointment } from '../../api/appointment'
import { Colors, FontSize, LineHeight, FontWeight, Radius, Spacing } from '../../theme/colors'

type Props = {
  navigation: NativeStackNavigationProp<UserStackParamList, 'AppointmentDetail'>
  route:      RouteProp<UserStackParamList, 'AppointmentDetail'>
}

const STATUS_CONFIG: Record<string, { bg: string; text: string; label: string; icon: string }> = {
  pending:   { bg: '#FFF3E0', text: '#E65100', label: 'Pending',   icon: 'time-outline'          },
  confirmed: { bg: '#E8F5E9', text: '#2E7D32', label: 'Confirmed', icon: 'checkmark-circle-outline' },
  completed: { bg: '#E3F2FD', text: '#1565C0', label: 'Completed', icon: 'checkmark-done-circle-outline' },
  cancelled: { bg: '#FFEBEE', text: '#C62828', label: 'Cancelled', icon: 'close-circle-outline'   },
  no_show:   { bg: '#F5F5F5', text: '#616161', label: 'No Show',   icon: 'alert-circle-outline'   },
}

const SESSION_META: Record<string, { label: string; icon: string }> = {
  video_call: { label: 'Video Call', icon: 'videocam-outline'    },
  in_person:  { label: 'In-Person',  icon: 'location-outline'    },
  chat:       { label: 'Chat',       icon: 'chatbubble-outline'  },
}

const PAYMENT_STATUS: Record<string, { label: string; color: string }> = {
  paid:      { label: 'Paid',      color: Colors.success  },
  unpaid:    { label: 'Unpaid',    color: Colors.error    },
  pending:   { label: 'Pending',   color: Colors.warning  },
  refunded:  { label: 'Refunded',  color: Colors.info     },
}

const DIET_PLAN_STATUS: Record<string, { label: string; bg: string; text: string }> = {
  draft:      { label: 'Draft',       bg: '#FFF3E0', text: '#E65100' },
  generating: { label: 'Generating',  bg: '#E3F2FD', text: '#1565C0' },
  completed:  { label: 'Ready',       bg: '#E8F5E9', text: '#2E7D32' },
  sent:       { label: 'Plan Sent',   bg: '#E8F5E9', text: '#2E7D32' },
  failed:     { label: 'Failed',      bg: '#FFEBEE', text: '#C62828' },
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

export default function AppointmentDetailScreen({ navigation, route }: Props) {
  const insets = useSafeAreaInsets()
  const appt: Appointment = route.params.appointment

  const st      = STATUS_CONFIG[appt.status] ?? STATUS_CONFIG.pending
  const session = SESSION_META[appt.session_type] ?? { label: appt.session_type, icon: 'calendar-outline' }
  const initials = (appt.dietitian?.full_name ?? '?')
    .split(' ').map(w => w[0] ?? '').join('').slice(0, 2).toUpperCase()

  const [joiningCall, setJoiningCall] = useState(false)

  async function openVideoCall() {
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

  return (
    <View style={[s.root, { paddingTop: insets.top }]}>
      <StatusBar barStyle="dark-content" backgroundColor={Colors.background} />

      {/* Header */}
      <View style={s.header}>
        <TouchableOpacity style={s.backBtn} onPress={() => navigation.goBack()} activeOpacity={0.7}>
          <Ionicons name="chevron-back" size={24} color={Colors.text} />
        </TouchableOpacity>
        <Text style={s.headerTitle} numberOfLines={1}>Appointment Details</Text>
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

        {/* Dietitian card */}
        <View style={s.section}>
          <View style={s.dietitianRow}>
            {appt.dietitian?.avatar_url ? (
              <Image source={{ uri: appt.dietitian.avatar_url }} style={s.bigAvatar} />
            ) : (
              <View style={[s.bigAvatar, s.avatarFallback]}>
                <Text style={s.avatarInitials}>{initials}</Text>
              </View>
            )}
            <View style={s.dietitianInfo}>
              <Text style={s.dietitianName}>{appt.dietitian?.full_name ?? 'Dietitian'}</Text>
              {(appt.dietitian?.city || appt.dietitian?.state) && (
                <View style={s.infoRow}>
                  <Ionicons name="location-outline" size={13} color={Colors.textSecondary} />
                  <Text style={s.infoText}>
                    {[appt.dietitian.city, appt.dietitian.state].filter(Boolean).join(', ')}
                  </Text>
                </View>
              )}
            </View>
          </View>
        </View>

        {/* Appointment info */}
        <View style={s.section}>
          <Text style={s.sectionTitle}>Appointment Info</Text>

          <InfoRow icon="calendar-outline" label="Date" value={formatDate(appt.appointment_date)} />
          <InfoRow icon="time-outline"     label="Time" value={`${formatSlot(appt.slot)}${appt.duration ? ` · ${appt.duration} min` : ''}`} />
          <InfoRow icon={session.icon as any} label="Session" value={session.label} />
          {appt.is_follow_up === 1 && (
            <InfoRow icon="repeat-outline" label="Type" value={`Follow-up${appt.follow_up_type === 'free' ? ' (Free)' : ''}`} />
          )}
        </View>

        {/* Payment info */}
        <View style={s.section}>
          <Text style={s.sectionTitle}>Payment</Text>
          <InfoRow icon="cash-outline"   label="Fee"    value={`₹${appt.fee} ${appt.currency ?? 'INR'}`} />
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
        {appt.notes && (
          <View style={s.section}>
            <Text style={s.sectionTitle}>Notes</Text>
            <View style={s.notesBox}>
              <Text style={s.notesText}>{appt.notes}</Text>
            </View>
          </View>
        )}

        {/* Diet plan */}
        {appt.diet_plan && (
          <View style={s.section}>
            <Text style={s.sectionTitle}>Diet Plan</Text>
            <View style={s.infoItem}>
              <Ionicons name="nutrition-outline" size={16} color={Colors.textSecondary} />
              <Text style={s.infoLabel}>Status</Text>
              <View style={{ flex: 1, alignItems: 'flex-end' }}>
                {(() => {
                  const dp = DIET_PLAN_STATUS[appt.diet_plan!.status]
                  return dp ? (
                    <View style={[s.payBadge, { backgroundColor: dp.bg }]}>
                      <Text style={[s.payBadgeText, { color: dp.text }]}>{dp.label}</Text>
                    </View>
                  ) : (
                    <Text style={s.infoValue}>{appt.diet_plan!.status}</Text>
                  )
                })()}
              </View>
            </View>
            {appt.diet_plan.pdf_url && (
              <TouchableOpacity
                style={s.downloadBtn}
                onPress={() => Linking.openURL(appt.diet_plan!.pdf_url!)}
                activeOpacity={0.8}
              >
                <Ionicons name="download-outline" size={16} color={Colors.primary} />
                <Text style={s.downloadBtnText}>Download Diet Plan PDF</Text>
              </TouchableOpacity>
            )}
          </View>
        )}

        {/* User review */}
        {appt.user_review && (
          <View style={s.section}>
            <Text style={s.sectionTitle}>Your Review</Text>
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
        )}

        {/* Join call button */}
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

        {/* Booked on */}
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
  root:   { flex: 1, backgroundColor: Colors.background },
  scrollContent: { gap: 12, paddingHorizontal: Spacing.lg, paddingTop: 12 },

  header: {
    flexDirection: 'row',
    alignItems: 'center',
    height: 56,
    paddingHorizontal: Spacing.md,
    backgroundColor: Colors.background,
  },
  backBtn: {
    width: 40,
    height: 40,
    alignItems: 'center',
    justifyContent: 'center',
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
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderRadius: Radius.lg,
  },
  statusText: { fontSize: FontSize.caption, fontWeight: FontWeight.bold },

  section: {
    backgroundColor: Colors.surface,
    borderRadius: Radius.lg,
    padding: 16,
    gap: 12,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  sectionTitle: {
    fontSize: 13,
    fontWeight: FontWeight.bold,
    color: Colors.textMuted,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },

  /* Dietitian row */
  dietitianRow:  { flexDirection: 'row', alignItems: 'center', gap: 14 },
  bigAvatar:     { width: 60, height: 60, borderRadius: 30 },
  avatarFallback: { backgroundColor: Colors.primaryLight, alignItems: 'center', justifyContent: 'center' },
  avatarInitials: { fontSize: 18, fontWeight: FontWeight.bold, color: Colors.primary },
  dietitianInfo: { flex: 1, gap: 4 },
  dietitianName: { fontSize: FontSize.caption, fontWeight: FontWeight.bold, color: Colors.text },
  infoRow:       { flexDirection: 'row', alignItems: 'center', gap: 5 },
  infoText:      { fontSize: 12, color: Colors.textSecondary },

  /* Info rows */
  infoItem:  {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingVertical: 2,
  },
  infoLabel: { fontSize: 13, color: Colors.textSecondary, width: 100 },
  infoValue: { flex: 1, fontSize: 13, fontWeight: FontWeight.semibold, color: Colors.text, textAlign: 'right' },
  monoText:  { fontFamily: Platform.OS === 'ios' ? 'Courier New' : 'monospace', fontSize: 11 },

  payBadge: {
    paddingHorizontal: 10, paddingVertical: 3,
    borderRadius: Radius.full,
  },
  payBadgeText: { fontSize: 11, fontWeight: FontWeight.bold },

  notesBox: {
    backgroundColor: Colors.background,
    borderRadius: Radius.md,
    padding: 12,
  },
  notesText: { fontSize: 13, color: Colors.text, lineHeight: 20 },

  downloadBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingVertical: 10,
    paddingHorizontal: 14,
    backgroundColor: Colors.primaryLight,
    borderRadius: Radius.md,
    alignSelf: 'flex-start',
  },
  downloadBtnText: { fontSize: 13, fontWeight: FontWeight.semibold, color: Colors.primary },

  reviewBox:  { gap: 8 },
  starsRow:   { flexDirection: 'row', alignItems: 'center', gap: 4 },
  ratingText: { fontSize: 12, color: Colors.textSecondary, marginLeft: 4 },
  reviewText: { fontSize: 13, color: Colors.text, lineHeight: 20 },

  joinWrap: { paddingTop: 4 },
  joinBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 10,
    backgroundColor: Colors.primary,
    borderRadius: Radius.lg,
    paddingVertical: 14,
  },
  joinBtnText: { fontSize: FontSize.caption, fontWeight: FontWeight.bold, color: '#fff' },

  bookedAt: {
    textAlign: 'center',
    fontSize: 12,
    color: Colors.textMuted,
    paddingTop: 4,
    paddingBottom: 8,
  },

})
