import React, { useCallback, useEffect, useState } from 'react'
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
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { useFocusEffect } from '@react-navigation/native'
import walletApi, { type WalletTransaction } from '../../api/wallet'
import AppHeader from '../../components/AppHeader'
import { Colors, FontSize, LineHeight, FontWeight, Radius, Spacing } from '../../theme/colors'

type Filter = 'all' | 'credit' | 'debit'

function sourceIcon(source: WalletTransaction['source']): string {
  if (source === 'reward')       return '🎁'
  if (source === 'subscription') return '📦'
  if (source === 'recharge')     return '💳'
  if (source === 'admin_credit' || source === 'admin_debit') return '⚙️'
  return '🛒'
}

export default function WalletScreen({ navigation }: any) {
  const insets = useSafeAreaInsets()
  const [balance, setBalance]           = useState<number | null>(null)
  const [transactions, setTransactions] = useState<WalletTransaction[]>([])
  const [loading, setLoading]           = useState(true)
  const [refreshing, setRefreshing]     = useState(false)
  const [error, setError]               = useState('')
  const [filter, setFilter]             = useState<Filter>('all')
  const [page, setPage]                 = useState(1)
  const [total, setTotal]               = useState(0)

  useFocusEffect(useCallback(() => { load() }, []))

  async function load(isRefresh = false) {
    if (isRefresh) setRefreshing(true)
    else setLoading(true)
    setError('')
    try {
      const [balRes, txRes] = await Promise.all([
        walletApi.balance(),
        walletApi.transactions(1),
      ])
      setBalance(Number(balRes.data.wallet_balance))
      setTransactions(txRes.data.transactions ?? [])
      setTotal(txRes.data.total ?? 0)
      setPage(1)
    } catch (e: any) {
      setError(e.message ?? 'Failed to load wallet.')
    } finally {
      setLoading(false)
      setRefreshing(false)
    }
  }

  async function loadPage(p: number) {
    try {
      const res = await walletApi.transactions(p)
      setTransactions(res.data.transactions ?? [])
      setTotal(res.data.total ?? 0)
      setPage(p)
    } catch {}
  }

  const filtered = filter === 'all'
    ? transactions
    : transactions.filter(tx => tx.type === filter)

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
        {/* Balance card */}
        <LinearGradient colors={[Colors.primary, Colors.primaryDark]} style={styles.balanceCard}>
          <Text style={styles.balanceLabel}>Available Balance</Text>
          <Text style={styles.balanceAmount}>
            ₹{(balance ?? 0).toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
          </Text>
          <Text style={styles.balanceSub}>Rewards & cashback wallet</Text>
        </LinearGradient>

        {error ? (
          <View style={styles.errorBox}>
            <Text style={styles.errorText}>{error}</Text>
            <TouchableOpacity onPress={() => load()} style={styles.retryBtn}>
              <Text style={styles.retryText}>Retry</Text>
            </TouchableOpacity>
          </View>
        ) : null}

        {/* Filter tabs */}
        <View style={styles.filterRow}>
          {(['all', 'credit', 'debit'] as Filter[]).map(f => (
            <TouchableOpacity
              key={f}
              style={[styles.filterTab, filter === f && styles.filterTabActive]}
              onPress={() => setFilter(f)}
              activeOpacity={0.7}
            >
              <Text style={[styles.filterTabText, filter === f && styles.filterTabTextActive]}>
                {f === 'all' ? 'All' : f === 'credit' ? 'Credits' : 'Debits'}
              </Text>
            </TouchableOpacity>
          ))}
        </View>

        <Text style={styles.sectionTitle}>Transactions</Text>

        {filtered.length === 0 ? (
          <View style={styles.emptyWrap}>
            <Text style={styles.emptyIcon}>💳</Text>
            <Text style={styles.emptyText}>No transactions yet</Text>
          </View>
        ) : (
          filtered.map(tx => {
            const isCredit = tx.type === 'credit'
            const dateStr = new Date(tx.created_at).toLocaleDateString('en-IN', {
              day: 'numeric', month: 'short', year: 'numeric',
            })
            return (
              <View key={tx.id} style={styles.txCard}>
                <View style={[styles.txIcon, { backgroundColor: isCredit ? Colors.successLight : Colors.errorLight }]}>
                  <Text style={styles.txIconText}>{sourceIcon(tx.source)}</Text>
                </View>
                <View style={styles.txInfo}>
                  <Text style={styles.txDesc} numberOfLines={1}>
                    {tx.description ?? (isCredit ? 'Credit' : 'Debit')}
                  </Text>
                  <Text style={styles.txMeta}>
                    {dateStr}
                    {tx.balance_after != null
                      ? ` · Bal: ₹${Number(tx.balance_after).toLocaleString('en-IN', { minimumFractionDigits: 2 })}`
                      : ''}
                  </Text>
                </View>
                <Text style={[styles.txAmount, isCredit ? styles.credit : styles.debit]}>
                  {isCredit ? '+' : '−'}₹{Number(tx.amount).toLocaleString('en-IN', { minimumFractionDigits: 2 })}
                </Text>
              </View>
            )
          })
        )}

        {/* Pagination */}
        {total > 10 && (
          <View style={styles.pagination}>
            <TouchableOpacity
              style={[styles.pageBtn, page <= 1 && styles.pageBtnDisabled]}
              onPress={() => page > 1 && loadPage(page - 1)}
              disabled={page <= 1}
              activeOpacity={0.7}
            >
              <Text style={styles.pageBtnText}>← Prev</Text>
            </TouchableOpacity>
            <Text style={styles.pageInfo}>Page {page} · {total} total</Text>
            <TouchableOpacity
              style={[styles.pageBtn, page * 10 >= total && styles.pageBtnDisabled]}
              onPress={() => page * 10 < total && loadPage(page + 1)}
              disabled={page * 10 >= total}
              activeOpacity={0.7}
            >
              <Text style={styles.pageBtnText}>Next →</Text>
            </TouchableOpacity>
          </View>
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
  balanceAmount: { fontSize: 36, fontWeight: '900', color: Colors.textInverse, letterSpacing: -1 },
  balanceSub:    { fontSize: FontSize.caption, lineHeight: LineHeight.caption, color: 'rgba(255,255,255,0.7)' },
  errorBox: {
    marginHorizontal: Spacing.lg,
    backgroundColor: Colors.errorLight,
    borderRadius: Radius.md,
    padding: Spacing.md,
    gap: 8,
    alignItems: 'flex-start',
  },
  errorText:  { fontSize: FontSize.caption, lineHeight: LineHeight.caption, color: Colors.error },
  retryBtn:   { backgroundColor: Colors.error, paddingHorizontal: 16, paddingVertical: 7, borderRadius: Radius.sm },
  retryText:  { color: Colors.textInverse, fontSize: FontSize.caption, lineHeight: LineHeight.caption, fontWeight: FontWeight.semibold },
  filterRow:  { flexDirection: 'row', gap: 8, paddingHorizontal: Spacing.lg },
  filterTab: {
    paddingHorizontal: 16,
    paddingVertical: 7,
    borderRadius: Radius.full,
    borderWidth: 1.5,
    borderColor: Colors.border,
    backgroundColor: Colors.surface,
  },
  filterTabActive:    { borderColor: Colors.primary, backgroundColor: Colors.primaryLight },
  filterTabText:      { fontSize: FontSize.caption, lineHeight: LineHeight.caption, fontWeight: FontWeight.semibold, color: Colors.textSecondary },
  filterTabTextActive:{ color: Colors.primary },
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
  txIcon: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
  },
  txIconText: { fontSize: 18 },
  txInfo:     { flex: 1, gap: 3 },
  txDesc:     { fontSize: FontSize.body, lineHeight: LineHeight.body, fontWeight: FontWeight.semibold, color: Colors.text },
  txMeta:     { fontSize: FontSize.label, lineHeight: LineHeight.label, color: Colors.textMuted },
  txAmount:   { fontSize: FontSize.body, lineHeight: LineHeight.body, fontWeight: FontWeight.bold },
  credit:     { color: Colors.success },
  debit:      { color: Colors.error },
  emptyWrap:  { alignItems: 'center', paddingVertical: 40, gap: 10 },
  emptyIcon:  { fontSize: 44 },
  emptyText:  { fontSize: FontSize.body, lineHeight: LineHeight.body, color: Colors.textMuted },
  pagination: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: Spacing.lg,
    paddingTop: 4,
  },
  pageBtn:         { paddingHorizontal: 14, paddingVertical: 8, borderRadius: Radius.sm, backgroundColor: Colors.surface, borderWidth: 1, borderColor: Colors.border },
  pageBtnDisabled: { opacity: 0.4 },
  pageBtnText:     { fontSize: FontSize.caption, lineHeight: LineHeight.caption, fontWeight: FontWeight.semibold, color: Colors.text },
  pageInfo:        { fontSize: FontSize.caption, lineHeight: LineHeight.caption, color: Colors.textMuted },
})
