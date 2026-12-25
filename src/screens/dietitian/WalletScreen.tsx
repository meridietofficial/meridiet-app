import React, { useEffect, useState } from 'react'
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  ActivityIndicator,
  RefreshControl,
  Platform,
} from 'react-native'
import { LinearGradient } from 'expo-linear-gradient'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import earningsApi, { type Transaction } from '../../api/earnings'
import AppHeader from '../../components/AppHeader'
import { Colors, FontSize, LineHeight, FontWeight, Radius, Spacing } from '../../theme/colors'

export default function DietitianWalletScreen({ navigation }: any) {
  const insets = useSafeAreaInsets()
  const [balance, setBalance]           = useState<number | null>(null)
  const [transactions, setTransactions] = useState<Transaction[]>([])
  const [loading, setLoading]           = useState(true)
  const [refreshing, setRefreshing]     = useState(false)
  const [error, setError]               = useState('')

  useEffect(() => { load() }, [])

  async function load(isRefresh = false) {
    if (isRefresh) setRefreshing(true)
    else setLoading(true)
    setError('')
    try {
      const [walRes, txRes] = await Promise.all([
        earningsApi.wallet(),
        earningsApi.walletTransactions(),
      ])
      setBalance(walRes.data.balance)
      setTransactions(txRes.data ?? [])
    } catch (e: any) {
      setError(e.message ?? 'Failed to load wallet.')
    } finally {
      setLoading(false)
      setRefreshing(false)
    }
  }

  if (loading) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color={Colors.primary} />
      </View>
    )
  }

  return (
    <View style={styles.container}>
      <AppHeader showBack onBack={() => navigation.goBack()} title="Wallet" />

      <ScrollView
        contentContainerStyle={[styles.content, { paddingBottom: insets.bottom + 24 }]}
        showsVerticalScrollIndicator={false}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={() => load(true)} tintColor={Colors.primary} />}
      >
        <LinearGradient colors={[Colors.primary, Colors.primaryDark]} style={styles.balanceCard}>
          <Text style={styles.balanceLabel}>Wallet Balance</Text>
          <Text style={styles.balanceAmount}>₹{balance?.toFixed(2) ?? '0.00'}</Text>
          <Text style={styles.balanceSub}>Earnings credited after appointment completion</Text>
        </LinearGradient>

        {error ? (
          <View style={styles.errorBox}>
            <Text style={styles.errorText}>{error}</Text>
          </View>
        ) : null}

        <Text style={styles.sectionTitle}>Transactions</Text>

        {transactions.length === 0 ? (
          <View style={styles.emptyWrap}>
            <Text style={styles.emptyIcon}>💳</Text>
            <Text style={styles.emptyText}>No wallet transactions yet</Text>
          </View>
        ) : (
          transactions.map(tx => (
            <View key={tx.id} style={styles.txCard}>
              <View style={[styles.txIcon, { backgroundColor: tx.type === 'credit' ? Colors.successLight : Colors.errorLight }]}>
                <Text style={styles.txIconText}>{tx.type === 'credit' ? '↑' : '↓'}</Text>
              </View>
              <View style={styles.txInfo}>
                <Text style={styles.txDesc} numberOfLines={1}>{tx.description}</Text>
                <Text style={styles.txDate}>
                  {new Date(tx.created_at).toLocaleDateString('en-IN', {
                    day: 'numeric', month: 'short', year: 'numeric',
                  })}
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
  container:        { flex: 1, backgroundColor: Colors.background },
  loadingContainer: { flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: Colors.background },
  content:          { gap: 16 },
  balanceCard: {
    paddingTop: 32,
    paddingBottom: 32,
    paddingHorizontal: Spacing.lg,
    alignItems: 'center',
    gap: 8,
  },
  balanceLabel:  { fontSize: FontSize.body, lineHeight: LineHeight.body, color: 'rgba(255,255,255,0.8)', fontWeight: FontWeight.medium },
  balanceAmount: { fontSize: 40, fontWeight: '900', color: Colors.textInverse },
  balanceSub:    { fontSize: FontSize.caption, lineHeight: LineHeight.caption, color: 'rgba(255,255,255,0.7)', textAlign: 'center' },
  errorBox: {
    marginHorizontal: Spacing.lg,
    backgroundColor: Colors.errorLight,
    borderRadius: Radius.md,
    padding: Spacing.md,
  },
  errorText: { fontSize: FontSize.caption, lineHeight: LineHeight.caption, color: Colors.error },
  sectionTitle: {
    fontSize: FontSize.cardHeading,
    lineHeight: LineHeight.cardHeading,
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
  txIcon: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
  },
  txIconText: { fontSize: FontSize.cardHeading, lineHeight: LineHeight.cardHeading, fontWeight: FontWeight.bold, color: Colors.text },
  txInfo:     { flex: 1, gap: 3 },
  txDesc:     { fontSize: FontSize.body, lineHeight: LineHeight.body, fontWeight: FontWeight.medium, color: Colors.text },
  txDate:     { fontSize: FontSize.label, lineHeight: LineHeight.label, color: Colors.textMuted },
  txAmount:   { fontSize: FontSize.cardHeading, lineHeight: LineHeight.cardHeading, fontWeight: FontWeight.bold },
  credit:     { color: Colors.success },
  debit:      { color: Colors.error },
  emptyWrap:  { alignItems: 'center', paddingVertical: 40, gap: 10 },
  emptyIcon:  { fontSize: 44 },
  emptyText:  { fontSize: FontSize.body, lineHeight: LineHeight.body, color: Colors.textMuted },
})
