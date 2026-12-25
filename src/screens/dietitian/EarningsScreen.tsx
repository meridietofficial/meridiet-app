import React, { useEffect, useState } from 'react'
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  ActivityIndicator,
  RefreshControl,
  Platform,
} from 'react-native'
import { LinearGradient } from 'expo-linear-gradient'
import earningsApi, { type EarningsSummary, type Transaction } from '../../api/earnings'
import AppHeader from '../../components/AppHeader'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { Colors, FontSize, LineHeight, FontWeight, Radius, Spacing } from '../../theme/colors'

export default function EarningsScreen() {
  const insets = useSafeAreaInsets()
  const [summary, setSummary]         = useState<EarningsSummary | null>(null)
  const [transactions, setTransactions] = useState<Transaction[]>([])
  const [loading, setLoading]         = useState(true)
  const [refreshing, setRefreshing]   = useState(false)

  useEffect(() => { load() }, [])

  async function load(isRefresh = false) {
    if (isRefresh) setRefreshing(true)
    else setLoading(true)
    try {
      const [sumRes, txRes] = await Promise.all([
        earningsApi.summary(),
        earningsApi.transactions(),
      ])
      setSummary(sumRes.data)
      setTransactions(txRes.data)
    } catch {}
    finally { setLoading(false); setRefreshing(false) }
  }

  if (loading) return (
    <View style={styles.center}>
      <ActivityIndicator size="large" color={Colors.primary} />
    </View>
  )

  return (
    <View style={styles.container}>
      <AppHeader />
      <ScrollView
        contentContainerStyle={[styles.content, { paddingBottom: insets.bottom + 100 }]}
        showsVerticalScrollIndicator={false}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={() => load(true)} tintColor={Colors.primary} />}
      >
        <LinearGradient colors={[Colors.primary, Colors.primaryDark]} style={styles.headerGrad}>
          <Text style={styles.headerTitle}>Earnings Overview</Text>
          <Text style={styles.totalAmount}>₹{summary?.total_earned?.toLocaleString('en-IN') ?? 0}</Text>
          <Text style={styles.headerSub}>Total lifetime earnings</Text>
        </LinearGradient>

        {/* Stats Row */}
        <View style={styles.statsRow}>
          {[
            { label: 'This Month', value: `₹${summary?.monthly_earned ?? 0}`, color: Colors.info },
            { label: 'Pending Payout', value: `₹${summary?.pending_payout ?? 0}`, color: Colors.warning },
            { label: 'Wallet', value: `₹${summary?.wallet_balance ?? 0}`, color: Colors.success },
          ].map(s => (
            <View key={s.label} style={styles.statCard}>
              <Text style={[styles.statValue, { color: s.color }]}>{s.value}</Text>
              <Text style={styles.statLabel}>{s.label}</Text>
            </View>
          ))}
        </View>

        <Text style={styles.sectionTitle}>Transaction History</Text>

        {transactions.length === 0 ? (
          <View style={styles.empty}>
            <Text style={styles.emptyIcon}>💸</Text>
            <Text style={styles.emptyText}>No transactions yet</Text>
          </View>
        ) : (
          transactions.map(tx => (
            <View key={tx.id} style={styles.txCard}>
              <View style={[styles.txDot, { backgroundColor: tx.type === 'credit' ? Colors.success : Colors.error }]} />
              <View style={styles.txInfo}>
                <Text style={styles.txDesc} numberOfLines={1}>{tx.description}</Text>
                <Text style={styles.txDate}>
                  {new Date(tx.created_at).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })}
                </Text>
              </View>
              <Text style={[styles.txAmount, tx.type === 'credit' ? styles.credit : styles.debit]}>
                {tx.type === 'credit' ? '+' : '-'}₹{Math.abs(tx.amount)}
              </Text>
            </View>
          ))
        )}
      </ScrollView>
    </View>
  )
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.background },
  center:    { flex: 1, alignItems: 'center', justifyContent: 'center' },
  content:   { gap: 16 },
  headerGrad: {
    paddingTop: 60,
    paddingBottom: 32,
    paddingHorizontal: Spacing.lg,
    alignItems: 'center',
    gap: 6,
  },
  headerTitle:   { fontSize: FontSize.body, lineHeight: LineHeight.body, color: 'rgba(255,255,255,0.8)', fontWeight: FontWeight.semibold },
  totalAmount:   { fontSize: 40, fontWeight: '900', color: Colors.textInverse },
  headerSub:     { fontSize: FontSize.caption, lineHeight: LineHeight.caption, color: 'rgba(255,255,255,0.7)' },
  statsRow: {
    flexDirection: 'row',
    paddingHorizontal: Spacing.lg,
    gap: 10,
  },
  statCard: {
    flex: 1,
    backgroundColor: Colors.surface,
    borderRadius: Radius.md,
    padding: 12,
    alignItems: 'center',
    gap: 4,
    ...(Platform.OS !== 'web' ? {
      shadowColor: Colors.shadow,
      shadowOffset: { width: 0, height: 1 },
      shadowOpacity: 1,
      shadowRadius: 2,
      elevation: 1,
    } : { boxShadow: '0px 1px 4px rgba(0,0,0,0.08)' } as object),
  },
  statValue: { fontSize: FontSize.body, lineHeight: LineHeight.body, fontWeight: FontWeight.bold },
  statLabel: { fontSize: FontSize.label, lineHeight: LineHeight.label, color: Colors.textMuted, textAlign: 'center' },
  sectionTitle: {
    fontSize: FontSize.cardHeading, lineHeight: LineHeight.cardHeading,
    fontWeight: FontWeight.bold,
    color: Colors.text,
    paddingHorizontal: Spacing.lg,
  },
  txCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Colors.surface,
    marginHorizontal: Spacing.lg,
    borderRadius: Radius.md,
    padding: Spacing.md,
    gap: 12,
    ...(Platform.OS !== 'web' ? {
      shadowColor: Colors.shadow,
      shadowOffset: { width: 0, height: 1 },
      shadowOpacity: 1,
      shadowRadius: 2,
      elevation: 1,
    } : { boxShadow: '0px 1px 4px rgba(0,0,0,0.08)' } as object),
  },
  txDot:   { width: 10, height: 10, borderRadius: 5 },
  txInfo:  { flex: 1, gap: 3 },
  txDesc:  { fontSize: FontSize.body, lineHeight: LineHeight.body, fontWeight: FontWeight.medium, color: Colors.text },
  txDate:  { fontSize: FontSize.label, lineHeight: LineHeight.label, color: Colors.textMuted },
  txAmount:{ fontSize: FontSize.body, lineHeight: LineHeight.body, fontWeight: FontWeight.bold },
  credit:  { color: Colors.success },
  debit:   { color: Colors.error },
  empty:   { alignItems: 'center', paddingVertical: 40, gap: 10 },
  emptyIcon: { fontSize: 44 },
  emptyText: { fontSize: FontSize.body, lineHeight: LineHeight.body, color: Colors.textMuted },
})
