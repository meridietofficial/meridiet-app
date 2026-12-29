import React, { useEffect, useState } from 'react'
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  ActivityIndicator,
  RefreshControl,
  Switch,
  Platform,
} from 'react-native'
import { LinearGradient } from 'expo-linear-gradient'
import { useAuth } from '../../context/AuthContext'
import appointmentApi, { type DashboardStats, type Appointment } from '../../api/appointment'
import dietitianApi from '../../api/dietitian'
import AppHeader from '../../components/AppHeader'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { Colors, FontSize, LineHeight, FontWeight, Radius, Spacing } from '../../theme/colors'

export default function DashboardScreen({ navigation }: any) {
  const insets = useSafeAreaInsets()
  const { user } = useAuth()
  const [stats, setStats]         = useState<DashboardStats | null>(null)
  const [loading, setLoading]     = useState(true)
  const [refreshing, setRefreshing] = useState(false)
  const [isOnline, setIsOnline]   = useState(false)
  const [togglingOnline, setTogglingOnline] = useState(false)

  useEffect(() => { load() }, [])

  async function load(isRefresh = false) {
    if (isRefresh) setRefreshing(true)
    else setLoading(true)
    try {
      const [statsRes, profileRes] = await Promise.all([
        appointmentApi.getDashboardStats(),
        dietitianApi.myProfile(),
      ])
      setStats(statsRes.data)
      setIsOnline(profileRes.data?.is_online ?? false)
    } catch {}
    finally {
      setLoading(false)
      setRefreshing(false)
    }
  }

  async function toggleOnline(val: boolean) {
    setTogglingOnline(true)
    try {
      await dietitianApi.setOnlineStatus(val)
      setIsOnline(val)
    } catch {}
    finally { setTogglingOnline(false) }
  }

  const stat_boxes = stats ? [
    { label: "Today's",    value: stats.today_appointments,  icon: '📅', color: Colors.info },
    { label: 'Pending',    value: stats.pending_appointments, icon: '⏳', color: Colors.warning },
    { label: 'Total Clients', value: stats.total_clients,    icon: '👥', color: Colors.primary },
    { label: 'Revenue',    value: `₹${stats.monthly_revenue}`, icon: '💰', color: Colors.success },
  ] : []

  return (
    <View style={styles.container}>
      <AppHeader
        rightIcon={isOnline ? 'radio-button-on' : 'radio-button-off'}
        onRightPress={() => toggleOnline(!isOnline)}
      />

      {/* Greeting + Online toggle */}
      <LinearGradient colors={[Colors.primary, Colors.primaryDark]} style={styles.greetingBanner}>
        <View>
          <Text style={styles.greeting}>
            Hello, Dr. {user?.full_name?.split(' ')[0] ?? ''} 👋
          </Text>
          <Text style={styles.subGreeting}>Your dashboard at a glance</Text>
        </View>
        <View style={styles.onlineRow}>
          <Text style={styles.onlineLabel}>{isOnline ? 'Online' : 'Offline'}</Text>
          <Switch
            value={isOnline}
            onValueChange={toggleOnline}
            disabled={togglingOnline}
            trackColor={{ true: Colors.success, false: Colors.border }}
            thumbColor={Colors.surface}
          />
        </View>
      </LinearGradient>

      {loading ? (
        <View style={styles.center}>
          <ActivityIndicator size="large" color={Colors.primary} />
        </View>
      ) : (
        <ScrollView
          contentContainerStyle={[styles.content, { paddingBottom: insets.bottom + 100 }]}
          showsVerticalScrollIndicator={false}
          refreshControl={<RefreshControl refreshing={refreshing} onRefresh={() => load(true)} tintColor={Colors.primary} />}
        >
          {/* Stats Grid */}
          <View style={styles.statsGrid}>
            {stat_boxes.map(s => (
              <View key={s.label} style={styles.statCard}>
                <Text style={styles.statIcon}>{s.icon}</Text>
                <Text style={[styles.statValue, { color: s.color }]}>{s.value}</Text>
                <Text style={styles.statLabel}>{s.label}</Text>
              </View>
            ))}
          </View>

          {/* Quick Nav */}
          <Text style={styles.sectionTitle}>Quick Access</Text>
          <View style={styles.quickGrid}>
            {[
              { icon: '📅', label: 'Appointments',  screen: 'Appointments' },
              { icon: '👥', label: 'My Clients',     screen: 'Clients' },
              { icon: '🥗', label: 'Diet Plans',     screen: 'DietPlans' },
              { icon: '💬', label: 'Chat',           screen: 'Chat' },
              { icon: '📊', label: 'Earnings',       screen: 'Earnings' },
              { icon: '⭐', label: 'Reviews',        screen: 'Reviews' },
            ].map(item => (
              <TouchableOpacity
                key={item.label}
                style={styles.quickCard}
                onPress={() => navigation.navigate(item.screen)}
                activeOpacity={0.8}
              >
                <Text style={styles.quickIcon}>{item.icon}</Text>
                <Text style={styles.quickLabel}>{item.label}</Text>
              </TouchableOpacity>
            ))}
          </View>

          {/* Upcoming Appointments */}
          {(stats?.upcoming?.length ?? 0) > 0 && (
            <>
              <Text style={styles.sectionTitle}>Upcoming Appointments</Text>
              {stats!.upcoming.slice(0, 3).map(appt => (
                <TouchableOpacity
                  key={appt.id}
                  style={styles.apptCard}
                  onPress={() => navigation.navigate('AppointmentDetail', { id: appt.id })}
                  activeOpacity={0.8}
                >
                  <View style={styles.apptDateBadge}>
                    <Text style={styles.apptDateDay}>
                      {new Date(appt.appointment_date).toLocaleDateString('en-IN', { day: 'numeric' })}
                    </Text>
                    <Text style={styles.apptDateMon}>
                      {new Date(appt.appointment_date).toLocaleDateString('en-IN', { month: 'short' })}
                    </Text>
                  </View>
                  <View style={styles.apptInfo}>
                    <Text style={styles.apptClient}>{appt.name ?? 'Client'}</Text>
                    <Text style={styles.apptSlot}>
                      {fmtSlot(appt.slot)} • {appt.session_type === 'video_call' ? 'Video' : appt.session_type === 'in_person' ? 'In-Person' : 'Chat'}
                    </Text>
                  </View>
                  <View style={[styles.apptStatus, { backgroundColor: statusColor(appt.status) + '22' }]}>
                    <Text style={[styles.apptStatusText, { color: statusColor(appt.status) }]}>
                      {appt.status}
                    </Text>
                  </View>
                </TouchableOpacity>
              ))}
            </>
          )}
        </ScrollView>
      )}
    </View>
  )
}

function fmtSlot(slot: string): string {
  const [h, m] = slot.split(':').map(Number)
  const period = h >= 12 ? 'PM' : 'AM'
  return `${h % 12 || 12}:${m.toString().padStart(2, '0')} ${period}`
}

function statusColor(status: string) {
  const map: Record<string, string> = {
    confirmed: Colors.success,
    pending:   Colors.warning,
    cancelled: Colors.error,
    completed: Colors.info,
  }
  return map[status] ?? Colors.textMuted
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.background },
  greetingBanner: {
    paddingTop: 16,
    paddingBottom: 20,
    paddingHorizontal: Spacing.lg,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  greeting:    { fontSize: FontSize.sectionHeading, lineHeight: LineHeight.sectionHeading, fontWeight: FontWeight.bold, color: Colors.textInverse },
  subGreeting: { fontSize: FontSize.caption, lineHeight: LineHeight.caption, color: 'rgba(255,255,255,0.8)', marginTop: 2 },
  onlineRow:   { alignItems: 'center', gap: 4 },
  onlineLabel: { fontSize: FontSize.label, lineHeight: LineHeight.label, color: Colors.textInverse, fontWeight: FontWeight.semibold },
  center:      { flex: 1, alignItems: 'center', justifyContent: 'center' },
  content:     { padding: Spacing.lg, gap: 16 },
  statsGrid:   { flexDirection: 'row', flexWrap: 'wrap', gap: 12 },
  statCard: {
    width: '47%',
    backgroundColor: Colors.surface,
    borderRadius: Radius.lg,
    padding: Spacing.md,
    alignItems: 'center',
    gap: 6,
    ...(Platform.OS !== 'web' ? {
      shadowColor: Colors.shadow,
      shadowOffset: { width: 0, height: 2 },
      shadowOpacity: 1,
      shadowRadius: 4,
      elevation: 2,
    } : { boxShadow: '0px 2px 8px rgba(0,0,0,0.08)' } as object),
  },
  statIcon:  { fontSize: 24 },
  statValue: { fontSize: FontSize.pageTitle, lineHeight: LineHeight.pageTitle, fontWeight: FontWeight.bold },
  statLabel: { fontSize: FontSize.label, lineHeight: LineHeight.label, color: Colors.textSecondary, textAlign: 'center' },
  sectionTitle: { fontSize: FontSize.cardHeading, lineHeight: LineHeight.cardHeading, fontWeight: FontWeight.bold, color: Colors.text, marginTop: 4 },
  quickGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  quickCard: {
    width: '30.5%',
    backgroundColor: Colors.surface,
    borderRadius: Radius.lg,
    padding: 14,
    alignItems: 'center',
    gap: 6,
    ...(Platform.OS !== 'web' ? {
      shadowColor: Colors.shadow,
      shadowOffset: { width: 0, height: 1 },
      shadowOpacity: 1,
      shadowRadius: 3,
      elevation: 1,
    } : { boxShadow: '0px 1px 6px rgba(0,0,0,0.08)' } as object),
  },
  quickIcon:  { fontSize: 22 },
  quickLabel: { fontSize: FontSize.label, lineHeight: LineHeight.label, fontWeight: FontWeight.semibold, color: Colors.text, textAlign: 'center' },
  apptCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Colors.surface,
    borderRadius: Radius.lg,
    padding: Spacing.md,
    gap: 12,
    ...(Platform.OS !== 'web' ? {
      shadowColor: Colors.shadow,
      shadowOffset: { width: 0, height: 1 },
      shadowOpacity: 1,
      shadowRadius: 3,
      elevation: 1,
    } : { boxShadow: '0px 1px 6px rgba(0,0,0,0.08)' } as object),
  },
  apptDateBadge: {
    width: 44,
    backgroundColor: Colors.primaryLight,
    borderRadius: Radius.md,
    alignItems: 'center',
    paddingVertical: 6,
  },
  apptDateDay: { fontSize: FontSize.sectionHeading, lineHeight: LineHeight.sectionHeading, fontWeight: FontWeight.bold, color: Colors.primary },
  apptDateMon: { fontSize: FontSize.label, lineHeight: LineHeight.label, fontWeight: FontWeight.semibold, color: Colors.primary },
  apptInfo:    { flex: 1, gap: 3 },
  apptClient:  { fontSize: FontSize.body, lineHeight: LineHeight.body, fontWeight: FontWeight.bold, color: Colors.text },
  apptSlot:    { fontSize: FontSize.caption, lineHeight: LineHeight.caption, color: Colors.textSecondary },
  apptStatus:  { paddingHorizontal: 10, paddingVertical: 4, borderRadius: Radius.full },
  apptStatusText: { fontSize: FontSize.label, lineHeight: LineHeight.label, fontWeight: FontWeight.bold, textTransform: 'capitalize' },
})
