import React, { useEffect, useState } from 'react'
import {
  View, Text, StyleSheet, FlatList, TouchableOpacity,
  Image, ActivityIndicator, Platform, StatusBar, ScrollView,
} from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { Ionicons } from '@expo/vector-icons'
import type { BottomTabNavigationProp } from '@react-navigation/bottom-tabs'
import type { CompositeNavigationProp } from '@react-navigation/native'
import type { NativeStackNavigationProp } from '@react-navigation/native-stack'
import appointmentApi, { type Appointment, type AppointmentStatus } from '../../api/appointment'
import { useAuth } from '../../context/AuthContext'
import { Colors, FontSize, LineHeight, FontWeight, Radius, Spacing } from '../../theme/colors'
import type { UserTabParamList, UserStackParamList } from '../../navigation/types'

type Nav = CompositeNavigationProp<
  BottomTabNavigationProp<UserTabParamList, 'Appointment'>,
  NativeStackNavigationProp<UserStackParamList>
>
type Props = { navigation: Nav }

const STATUS_CONFIG: Record<string, { bg: string; text: string; label: string }> = {
  pending:   { bg: '#FFF3E0', text: '#E65100', label: 'Pending'   },
  confirmed: { bg: '#E8F5E9', text: '#2E7D32', label: 'Confirmed' },
  completed: { bg: '#E3F2FD', text: '#1565C0', label: 'Completed' },
  cancelled: { bg: '#FFEBEE', text: '#C62828', label: 'Cancelled' },
  no_show:   { bg: '#F5F5F5', text: '#616161', label: 'No Show'   },
}

const SESSION_ICONS: Record<string, string> = {
  video_call: 'videocam-outline',
  in_person:  'location-outline',
  chat:       'chatbubble-outline',
}
const SESSION_LABELS: Record<string, string> = {
  video_call: 'Video Call',
  in_person:  'In-Person',
  chat:       'Chat',
}

const FILTERS: { label: string; value: AppointmentStatus | 'all' }[] = [
  { label: 'All',       value: 'all'       },
  { label: 'Upcoming',  value: 'confirmed' },
  { label: 'Pending',   value: 'pending'   },
  { label: 'Completed', value: 'completed' },
  { label: 'Cancelled', value: 'cancelled' },
]

function formatDate(dateStr: string) {
  const [y, m, d] = dateStr.split('-').map(Number)
  return new Date(y, m - 1, d).toLocaleDateString('en-IN', {
    weekday: 'short', day: 'numeric', month: 'short', year: 'numeric',
  })
}

function formatSlot(slot: string) {
  const [h, m] = slot.split(':').map(Number)
  const ampm = h >= 12 ? 'PM' : 'AM'
  const hour = h % 12 || 12
  return `${hour}:${String(m).padStart(2, '0')} ${ampm}`
}

export default function AppointmentScreen({ navigation }: Props) {
  const insets = useSafeAreaInsets()
  const { user } = useAuth()

  const [all, setAll]         = useState<Appointment[]>([])
  const [loading, setLoading] = useState(false)
  const [filter, setFilter]   = useState<AppointmentStatus | 'all'>('all')

  function loadAppointments() {
    if (!user) return
    setLoading(true)
    appointmentApi.myAppointments({ page: 1 })
      .then(res => setAll(Array.isArray(res.data) ? res.data : []))
      .catch(() => {})
      .finally(() => setLoading(false))
  }

  useEffect(() => { loadAppointments() }, [user])

  useEffect(() => {
    return navigation.addListener('tabPress', loadAppointments)
  }, [navigation, user])

  const appointments = filter === 'all'
    ? all
    : all.filter(a => a.status === filter)

  if (!user) {
    return (
      <View style={[s.root, { paddingTop: insets.top }]}>
        <StatusBar barStyle="dark-content" backgroundColor={Colors.background} />
        <Header />
        <View style={s.center}>
          <Ionicons name="person-circle-outline" size={56} color={Colors.textMuted} />
          <Text style={s.emptyTitle}>Log in to see appointments</Text>
          <Text style={s.emptyText}>Your booking history will appear here</Text>
        </View>
      </View>
    )
  }

  return (
    <View style={[s.root, { paddingTop: insets.top }]}>
      <StatusBar barStyle="dark-content" backgroundColor={Colors.background} />
      <Header />

      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        style={s.filterScroll}
        contentContainerStyle={s.filterContent}
      >
        {FILTERS.map(f => {
          const active = filter === f.value
          return (
            <TouchableOpacity
              key={f.value}
              style={[s.filterChip, active && s.filterChipActive]}
              onPress={() => setFilter(f.value)}
              activeOpacity={0.75}
            >
              <Text style={[s.filterChipText, active && s.filterChipTextActive]}>
                {f.label}
              </Text>
            </TouchableOpacity>
          )
        })}
      </ScrollView>

      {loading ? (
        <View style={s.center}>
          <ActivityIndicator size="large" color={Colors.primary} />
        </View>
      ) : (
        <FlatList
          data={appointments}
          keyExtractor={a => String(a.id)}
          contentContainerStyle={[s.list, { paddingBottom: insets.bottom + 100 }]}
          showsVerticalScrollIndicator={false}
          ListEmptyComponent={
            <View style={s.center}>
              <Ionicons name="calendar-outline" size={56} color={Colors.textMuted} />
              <Text style={s.emptyTitle}>No appointments yet</Text>
              <Text style={s.emptyText}>
                {filter === 'all'
                  ? 'Book a consultation with a dietitian to get started'
                  : `No ${filter} appointments`}
              </Text>
            </View>
          }
          renderItem={({ item }) => (
            <AppointmentCard
              appt={item}
              onPress={() => navigation.getParent<NativeStackNavigationProp<UserStackParamList>>()?.navigate('AppointmentDetail', { appointment: item })}
            />
          )}
        />
      )}
    </View>
  )
}

function Header() {
  return (
    <View style={s.header}>
      <Text style={s.headerTitle}>My Appointments</Text>
    </View>
  )
}

function AppointmentCard({ appt, onPress }: { appt: Appointment; onPress: () => void }) {
  const st = STATUS_CONFIG[appt.status] ?? STATUS_CONFIG.pending
  const initials = (appt.dietitian?.full_name ?? '?')
    .split(' ').map(w => w[0] ?? '').join('').slice(0, 2).toUpperCase()
  const sessionIcon = (SESSION_ICONS[appt.session_type] ?? 'calendar-outline') as any
  const sessionLabel = SESSION_LABELS[appt.session_type] ?? appt.session_type

  return (
    <TouchableOpacity style={s.card} onPress={onPress} activeOpacity={0.85}>
      <View style={s.cardTop}>
        <View style={s.avatarWrap}>
          {appt.dietitian?.avatar_url ? (
            <Image source={{ uri: appt.dietitian.avatar_url }} style={s.avatar} />
          ) : (
            <View style={[s.avatar, s.avatarFallback]}>
              <Text style={s.avatarInitials}>{initials}</Text>
            </View>
          )}
        </View>

        <View style={s.cardInfo}>
          <Text style={s.dietitianName} numberOfLines={1}>
            {appt.dietitian?.full_name ?? 'Dietitian'}
          </Text>
          {(appt.dietitian?.city || appt.dietitian?.state) && (
            <View style={s.metaRow}>
              <Ionicons name="location-outline" size={12} color={Colors.textSecondary} />
              <Text style={s.metaText}>
                {[appt.dietitian.city, appt.dietitian.state].filter(Boolean).join(', ')}
              </Text>
            </View>
          )}
          <View style={s.metaRow}>
            <Ionicons name="calendar-outline" size={12} color={Colors.textSecondary} />
            <Text style={s.metaText}>{formatDate(appt.appointment_date)}</Text>
          </View>
          <View style={s.metaRow}>
            <Ionicons name="time-outline" size={12} color={Colors.textSecondary} />
            <Text style={s.metaText}>{formatSlot(appt.slot)}{appt.duration ? ` · ${appt.duration} min` : ''}</Text>
          </View>
        </View>

        <View style={[s.badge, { backgroundColor: st.bg }]}>
          <Text style={[s.badgeText, { color: st.text }]}>{st.label}</Text>
        </View>
      </View>

      <View style={s.cardFooter}>
        <View style={s.typeChip}>
          <Ionicons name={sessionIcon} size={12} color={Colors.primary} />
          <Text style={s.typeText}>{sessionLabel}</Text>
        </View>
        <View style={s.footerRight}>
          {appt.fee != null && (
            <Text style={s.feeText}>₹{appt.fee}</Text>
          )}
          <Ionicons name="chevron-forward" size={14} color={Colors.textMuted} />
        </View>
      </View>
    </TouchableOpacity>
  )
}

const s = StyleSheet.create({
  root: { flex: 1, backgroundColor: Colors.background },

  header: {
    paddingHorizontal: Spacing.lg,
    paddingTop: Spacing.md,
    paddingBottom: Spacing.md,
    backgroundColor: Colors.background,
  },
  headerTitle: {
    fontSize: FontSize.cardHeading,
    lineHeight: LineHeight.cardHeading,
    fontWeight: FontWeight.bold,
    color: Colors.text,
  },

  filterScroll:  { flexGrow: 0 },
  filterContent: {
    paddingHorizontal: Spacing.lg,
    paddingBottom: 12,
    gap: 8,
    flexDirection: 'row',
  },
  filterChip: {
    paddingHorizontal: 16,
    paddingVertical: 7,
    borderRadius: Radius.full,
    backgroundColor: Colors.surface,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  filterChipActive: {
    backgroundColor: Colors.primaryDark,
    borderColor: Colors.primaryDark,
  },
  filterChipText: {
    fontSize: FontSize.label,
    lineHeight: LineHeight.label,
    fontWeight: FontWeight.semibold,
    color: Colors.textSecondary,
  },
  filterChipTextActive: { color: Colors.textInverse },

  list: { paddingHorizontal: Spacing.lg, paddingTop: 4, gap: 12 },

  card: {
    backgroundColor: Colors.surface,
    borderRadius: Radius.lg,
    padding: 14,
    borderWidth: 1,
    borderColor: Colors.border,
    gap: 10,
    ...Platform.select({
      web:     { boxShadow: '0px 1px 4px rgba(0,0,0,0.06)' } as object,
      default: { shadowColor: '#000', shadowOffset: { width: 0, height: 1 }, shadowOpacity: 0.06, shadowRadius: 4, elevation: 2 },
    }),
  },
  cardTop:    { flexDirection: 'row', alignItems: 'flex-start', gap: 12 },
  avatarWrap: { flexShrink: 0 },
  avatar:     { width: 52, height: 52, borderRadius: 26 },
  avatarFallback: {
    backgroundColor: Colors.primaryLight,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarInitials: { fontSize: 15, fontWeight: FontWeight.bold, color: Colors.primary },

  cardInfo:      { flex: 1, gap: 4 },
  dietitianName: { fontSize: FontSize.caption, fontWeight: FontWeight.bold, color: Colors.text },
  metaRow:       { flexDirection: 'row', alignItems: 'center', gap: 5 },
  metaText:      { fontSize: 12, color: Colors.textSecondary },

  badge: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: Radius.full,
    alignSelf: 'flex-start',
    flexShrink: 0,
  },
  badgeText: { fontSize: 11, fontWeight: FontWeight.bold },

  cardFooter: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderTopWidth: 1,
    borderTopColor: Colors.border,
    paddingTop: 8,
  },
  typeChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: Colors.primaryLight,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: Radius.full,
  },
  typeText:    { fontSize: 11, fontWeight: FontWeight.semibold, color: Colors.primary },
  footerRight: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  feeText:     { fontSize: FontSize.caption, fontWeight: FontWeight.bold, color: Colors.text },

  center:     { flex: 1, alignItems: 'center', justifyContent: 'center', padding: Spacing.lg, gap: 10 },
  emptyTitle: { fontSize: FontSize.caption, fontWeight: FontWeight.bold, color: Colors.text, textAlign: 'center', marginTop: 8 },
  emptyText:  { fontSize: 13, color: Colors.textMuted, textAlign: 'center', lineHeight: 20 },
})
