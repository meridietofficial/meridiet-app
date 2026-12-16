import React, { useEffect, useState } from 'react'
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  ActivityIndicator,
  Platform,
} from 'react-native'
import apiClient from '../../api/client'
import ENDPOINTS from '../../api/endpoints'
import AppHeader from '../../components/AppHeader'
import { Colors, FontSize, LineHeight, FontWeight, Radius, Spacing } from '../../theme/colors'
import { useNavigation } from '@react-navigation/native'
import type { NativeStackNavigationProp } from '@react-navigation/native-stack'
import type { UserStackParamList } from '../../navigation/types'

type DietFormEntry = {
  id: number
  status: string
  created_at: string
  goal?: string
  health_condition?: string
}

type DietPlan = {
  id: number
  title?: string
  pdf_url?: string
  created_at: string
}

export default function DietPlanScreen({ navigation }: { navigation: any }) {
  const [forms, setForms]     = useState<DietFormEntry[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError]     = useState('')
  const stackNav = useNavigation<NativeStackNavigationProp<UserStackParamList>>()

  useEffect(() => { loadForms() }, [])

  useEffect(() => {
    return navigation.addListener('tabPress', loadForms)
  }, [navigation])

  async function loadForms() {
    setLoading(true)
    setError('')
    try {
      const res = await apiClient.apiGet<{ success: true; data: DietFormEntry[] }>(
        ENDPOINTS.dietForm.myAll
      )
      setForms(res.data)
    } catch (e: any) {
      setError(e.message ?? 'Failed to load diet plans.')
    } finally {
      setLoading(false)
    }
  }

  function statusColor(status: string) {
    const map: Record<string, string> = {
      pending:    Colors.warning,
      processing: Colors.info,
      completed:  Colors.success,
      failed:     Colors.error,
    }
    return map[status] ?? Colors.textMuted
  }

  return (
    <View style={styles.container}>
      <AppHeader />

      {loading ? (
        <View style={styles.center}>
          <ActivityIndicator size="large" color={Colors.primary} />
        </View>
      ) : error ? (
        <View style={styles.center}>
          <Text style={styles.errorText}>{error}</Text>
          <TouchableOpacity onPress={loadForms} style={styles.retryBtn}>
            <Text style={styles.retryText}>Retry</Text>
          </TouchableOpacity>
        </View>
      ) : forms.length === 0 ? (
        <View style={styles.empty}>
          <Text style={styles.emptyIcon}>🥗</Text>
          <Text style={styles.emptyTitle}>No diet plans yet</Text>
          <Text style={styles.emptyDesc}>
            Fill out your health details to get a personalized AI diet plan.
          </Text>
          <TouchableOpacity
            style={styles.getplanBtn}
            onPress={() => stackNav.navigate('DietForm')}
            activeOpacity={0.85}
          >
            <Text style={styles.getplanBtnText}>Get My Diet Plan →</Text>
          </TouchableOpacity>
        </View>
      ) : (
        <ScrollView
          style={styles.list}
          contentContainerStyle={styles.listContent}
          showsVerticalScrollIndicator={false}
        >
          {forms.map(form => (
            <View key={form.id} style={styles.card}>
              <View style={styles.cardHeader}>
                <View>
                  <Text style={styles.cardTitle}>Diet Plan #{form.id}</Text>
                  <Text style={styles.cardDate}>
                    {new Date(form.created_at).toLocaleDateString('en-IN', {
                      day: 'numeric', month: 'short', year: 'numeric'
                    })}
                  </Text>
                </View>
                <View style={[styles.statusBadge, { backgroundColor: statusColor(form.status) + '22' }]}>
                  <Text style={[styles.statusText, { color: statusColor(form.status) }]}>
                    {form.status.charAt(0).toUpperCase() + form.status.slice(1)}
                  </Text>
                </View>
              </View>
              {form.goal && (
                <View style={styles.detailRow}>
                  <Text style={styles.detailLabel}>Goal:</Text>
                  <Text style={styles.detailValue}>{form.goal}</Text>
                </View>
              )}
              {form.health_condition && (
                <View style={styles.detailRow}>
                  <Text style={styles.detailLabel}>Condition:</Text>
                  <Text style={styles.detailValue}>{form.health_condition}</Text>
                </View>
              )}
            </View>
          ))}
        </ScrollView>
      )}
    </View>
  )
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.background },
  topBar: {
    paddingTop: 54,
    paddingHorizontal: Spacing.lg,
    paddingBottom: Spacing.md,
    backgroundColor: Colors.surface,
    gap: 4,
    ...(Platform.OS !== 'web' ? {
      shadowColor: Colors.shadow,
      shadowOffset: { width: 0, height: 2 },
      shadowOpacity: 1,
      shadowRadius: 4,
      elevation: 3,
    } : { boxShadow: '0px 2px 8px rgba(0,0,0,0.08)' } as object),
  },
  screenTitle: { fontSize: FontSize.pageTitle, lineHeight: LineHeight.pageTitle, fontWeight: FontWeight.bold, color: Colors.text },
  screenSub:   { fontSize: FontSize.caption, lineHeight: LineHeight.caption, color: Colors.textSecondary },
  list:        { flex: 1 },
  listContent: { padding: Spacing.lg, gap: 14 },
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
    alignItems: 'flex-start',
    justifyContent: 'space-between',
  },
  cardTitle: { fontSize: FontSize.cardHeading, lineHeight: LineHeight.cardHeading, fontWeight: FontWeight.bold, color: Colors.text },
  cardDate:  { fontSize: FontSize.caption, lineHeight: LineHeight.caption, color: Colors.textMuted, marginTop: 2 },
  statusBadge: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: Radius.full,
  },
  statusText: { fontSize: FontSize.label, lineHeight: LineHeight.label, fontWeight: FontWeight.bold },
  detailRow:  { flexDirection: 'row', gap: 6 },
  detailLabel:{ fontSize: FontSize.caption, lineHeight: LineHeight.caption, fontWeight: FontWeight.semibold, color: Colors.textSecondary },
  detailValue:{ fontSize: FontSize.caption, lineHeight: LineHeight.caption, color: Colors.text, flex: 1 },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: Spacing.lg, gap: 12 },
  errorText: { fontSize: FontSize.body, lineHeight: LineHeight.body, color: Colors.error, textAlign: 'center' },
  retryBtn:  { backgroundColor: Colors.primary, paddingHorizontal: 20, paddingVertical: 10, borderRadius: Radius.md },
  retryText: { fontSize: FontSize.body, lineHeight: LineHeight.body, color: Colors.textInverse, fontWeight: FontWeight.semibold },
  empty: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: Spacing.xl,
    gap: 14,
  },
  emptyIcon:  { fontSize: 56 },
  emptyTitle: { fontSize: FontSize.sectionHeading, lineHeight: LineHeight.sectionHeading, fontWeight: FontWeight.bold, color: Colors.text },
  emptyDesc:  { fontSize: FontSize.body, color: Colors.textSecondary, textAlign: 'center', lineHeight: 22 },
  getplanBtn: {
    backgroundColor: '#006E1B', paddingHorizontal: 28, paddingVertical: 14,
    borderRadius: 999, marginTop: 8,
    ...Platform.select({
      web: { boxShadow: '0px 4px 16px rgba(0,110,27,0.3)' } as object,
      default: { shadowColor: '#006E1B', shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.3, shadowRadius: 10, elevation: 4 },
    }),
  },
  getplanBtnText: { fontSize: 15, fontWeight: '700', color: '#fff' },
})
