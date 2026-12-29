import React, { useEffect, useState } from 'react'
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  TouchableOpacity,
  ActivityIndicator,
  RefreshControl,
  ScrollView,
  Platform,
} from 'react-native'
import appointmentApi, { type Appointment } from '../../api/appointment'
import AppHeader from '../../components/AppHeader'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { Colors, FontSize, LineHeight, FontWeight, Radius, Spacing } from '../../theme/colors'

const STATUS_FILTERS = ['all', 'pending', 'confirmed', 'completed', 'cancelled']

export default function AppointmentsScreen({ navigation }: any) {
  const insets = useSafeAreaInsets()
  const [appointments, setAppointments] = useState<Appointment[]>([])
  const [filter, setFilter]             = useState('all')
  const [loading, setLoading]           = useState(true)
  const [refreshing, setRefreshing]     = useState(false)
  const [error, setError]               = useState('')

  useEffect(() => { load() }, [filter])

  async function load(isRefresh = false) {
    if (isRefresh) setRefreshing(true)
    else setLoading(true)
    setError('')
    try {
      const res = await appointmentApi.dietitianAppointments(
        filter !== 'all' ? { status: filter } : undefined
      )
      setAppointments(res.data)
    } catch (e: any) {
      setError(e.message ?? 'Failed to load.')
    } finally {
      setLoading(false)
      setRefreshing(false)
    }
  }

  function renderAppt({ item }: { item: Appointment }) {
    const sessionLabel =
      item.session_type === 'video_call' ? '🎥 Video Call' :
      item.session_type === 'in_person'  ? '🏥 In-Person'  : '💬 Chat'

    return (
      <TouchableOpacity
        style={styles.card}
        onPress={() => navigation.navigate('AppointmentDetail', { id: item.id })}
        activeOpacity={0.8}
      >
        <View style={styles.cardHeader}>
          <View style={{ flex: 1, marginRight: 8 }}>
            <Text style={styles.clientName}>{item.name ?? 'Client'}</Text>
            <Text style={styles.slotDate}>
              {new Date(item.appointment_date).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })}
              {' • '}{fmtSlot(item.slot)}
            </Text>
          </View>
          <View style={[styles.statusBadge, { backgroundColor: statusColor(item.status) + '22' }]}>
            <Text style={[styles.statusText, { color: statusColor(item.status) }]}>
              {item.status}
            </Text>
          </View>
        </View>
        <View style={styles.cardMeta}>
          <Text style={styles.metaTag}>{sessionLabel}</Text>
          {item.fee !== undefined && (
            <Text style={styles.metaFee}>₹{item.fee}</Text>
          )}
        </View>
      </TouchableOpacity>
    )
  }

  return (
    <View style={styles.container}>
      <AppHeader />

      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.filterRow}
        style={styles.filterScroll}
      >
        {STATUS_FILTERS.map(f => (
          <TouchableOpacity
            key={f}
            style={[styles.filterChip, filter === f && styles.filterChipActive]}
            onPress={() => setFilter(f)}
          >
            <Text style={[styles.filterText, filter === f && styles.filterTextActive]}>
              {f.charAt(0).toUpperCase() + f.slice(1)}
            </Text>
          </TouchableOpacity>
        ))}
      </ScrollView>

      {loading ? (
        <View style={styles.center}>
          <ActivityIndicator size="large" color={Colors.primary} />
        </View>
      ) : error ? (
        <View style={styles.center}>
          <Text style={styles.errorText}>{error}</Text>
          <TouchableOpacity onPress={() => load()} style={styles.retryBtn}>
            <Text style={styles.retryText}>Retry</Text>
          </TouchableOpacity>
        </View>
      ) : (
        <FlatList
          data={appointments}
          keyExtractor={a => String(a.id)}
          renderItem={renderAppt}
          contentContainerStyle={[styles.list, { paddingBottom: insets.bottom + 100 }]}
          showsVerticalScrollIndicator={false}
          refreshControl={<RefreshControl refreshing={refreshing} onRefresh={() => load(true)} tintColor={Colors.primary} />}
          ListEmptyComponent={
            <View style={styles.empty}>
              <Text style={styles.emptyIcon}>📅</Text>
              <Text style={styles.emptyText}>No appointments found</Text>
            </View>
          }
        />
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
    no_show:   Colors.textMuted,
  }
  return map[status] ?? Colors.textMuted
}

const styles = StyleSheet.create({
  container:    { flex: 1, backgroundColor: Colors.background },
  topBar: {
    paddingTop: 54,
    paddingHorizontal: Spacing.lg,
    paddingBottom: Spacing.md,
    backgroundColor: Colors.surface,
    ...(Platform.OS !== 'web' ? {
      shadowColor: Colors.shadow,
      shadowOffset: { width: 0, height: 2 },
      shadowOpacity: 1,
      shadowRadius: 4,
      elevation: 3,
    } : { boxShadow: '0px 2px 8px rgba(0,0,0,0.08)' } as object),
  },
  screenTitle: { fontSize: FontSize.pageTitle, lineHeight: LineHeight.pageTitle, fontWeight: FontWeight.bold, color: Colors.text },
  filterScroll: { maxHeight: 52 },
  filterRow:    { paddingHorizontal: Spacing.lg, gap: 8, alignItems: 'center', height: 52 },
  filterChip: {
    paddingHorizontal: 16,
    paddingVertical: 7,
    borderRadius: Radius.full,
    backgroundColor: Colors.surfaceAlt,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  filterChipActive: { backgroundColor: Colors.primary, borderColor: Colors.primary },
  filterText:       { fontSize: FontSize.caption, lineHeight: LineHeight.caption, fontWeight: FontWeight.semibold, color: Colors.textSecondary },
  filterTextActive: { color: Colors.textInverse },
  list: { padding: Spacing.lg, gap: 12 },
  card: {
    backgroundColor: Colors.surface,
    borderRadius: Radius.lg,
    padding: Spacing.md,
    gap: 10,
    ...(Platform.OS !== 'web' ? {
      shadowColor: Colors.shadow,
      shadowOffset: { width: 0, height: 2 },
      shadowOpacity: 1,
      shadowRadius: 4,
      elevation: 2,
    } : { boxShadow: '0px 2px 8px rgba(0,0,0,0.08)' } as object),
  },
  cardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
  },
  clientName: { fontSize: FontSize.cardHeading, lineHeight: LineHeight.cardHeading, fontWeight: FontWeight.bold, color: Colors.text },
  slotDate:   { fontSize: FontSize.caption, lineHeight: LineHeight.caption, color: Colors.textSecondary, marginTop: 2 },
  statusBadge: { paddingHorizontal: 10, paddingVertical: 4, borderRadius: Radius.full },
  statusText:  { fontSize: FontSize.label, lineHeight: LineHeight.label, fontWeight: FontWeight.bold, textTransform: 'capitalize' },
  cardMeta:    { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  metaTag:     { fontSize: FontSize.caption, lineHeight: LineHeight.caption, color: Colors.textSecondary },
  metaFee:     { fontSize: FontSize.body, lineHeight: LineHeight.body, fontWeight: FontWeight.bold, color: Colors.primary },
  center:      { flex: 1, alignItems: 'center', justifyContent: 'center', padding: Spacing.lg, gap: 12 },
  errorText:   { fontSize: FontSize.body, lineHeight: LineHeight.body, color: Colors.error, textAlign: 'center' },
  retryBtn:    { backgroundColor: Colors.primary, paddingHorizontal: 20, paddingVertical: 10, borderRadius: Radius.md },
  retryText:   { color: Colors.textInverse, fontWeight: FontWeight.semibold, fontSize: FontSize.body, lineHeight: LineHeight.body },
  empty:       { alignItems: 'center', paddingVertical: 60, gap: 12 },
  emptyIcon:   { fontSize: 44 },
  emptyText:   { fontSize: FontSize.body, lineHeight: LineHeight.body, color: Colors.textMuted },
})
