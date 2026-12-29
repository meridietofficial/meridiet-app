import React, { useEffect, useState } from 'react'
import {
  View, Text, StyleSheet, FlatList, TouchableOpacity,
  ActivityIndicator, Platform, Linking, Alert,
} from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { Ionicons } from '@expo/vector-icons'
import apiClient from '../../api/client'
import ENDPOINTS from '../../api/endpoints'
import paymentApi from '../../api/paymentApi'
import userApi from '../../api/user'
import AppHeader from '../../components/AppHeader'
import { Colors, FontSize, LineHeight, FontWeight, Radius, Spacing } from '../../theme/colors'
import { useNavigation } from '@react-navigation/native'
import { useAuth } from '../../context/AuthContext'
import type { NativeStackNavigationProp } from '@react-navigation/native-stack'
import type { UserStackParamList } from '../../navigation/types'

const GREEN = '#006E1B'

type DietFormEntry = {
  id:              number
  full_name:       string | null
  plan_type:       number | null
  goals:           string[] | null
  city:            string | null
  state:           string | null
  payment_status:  string | null
  plan_status:     'generating' | 'completed' | 'sent' | 'failed' | null
  plan_pdf_url:    string | null
  plan_generated:  boolean
  created_at:      string
}

function planTypeLabel(type: number | null) {
  if (type === 1) return '1 Week'
  if (type === 2) return '1 Month'
  if (type === 3) return '3 Months'
  return null
}

function formatDate(str: string) {
  return new Date(str).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })
}

export default function DietPlanScreen({ navigation }: { navigation: any }) {
  const insets   = useSafeAreaInsets()
  const stackNav = useNavigation<NativeStackNavigationProp<UserStackParamList>>()
  const { user, updateUser } = useAuth()
  const [forms,   setForms]   = useState<DietFormEntry[]>([])
  const [loading, setLoading] = useState(true)
  const [error,   setError]   = useState('')

  useEffect(() => { loadForms() }, [])
  useEffect(() => { return navigation.addListener('tabPress', loadForms) }, [navigation])

  async function loadForms() {
    setLoading(true)
    setError('')
    try {
      const res = await apiClient.apiGet<{ success: true; data: { total: number; forms: DietFormEntry[] } }>(
        ENDPOINTS.dietForm.myAll
      )
      setForms(res.data.forms ?? [])
    } catch (e: any) {
      setError(e.message ?? 'Failed to load diet plans.')
    } finally {
      setLoading(false)
    }
  }

  if (loading) {
    return (
      <View style={s.root}>
        <AppHeader />
        <View style={s.center}><ActivityIndicator size="large" color={GREEN} /></View>
      </View>
    )
  }

  if (error) {
    return (
      <View style={s.root}>
        <AppHeader />
        <View style={s.center}>
          <Ionicons name="cloud-offline-outline" size={48} color={Colors.textMuted} />
          <Text style={s.errorText}>{error}</Text>
          <TouchableOpacity onPress={loadForms} style={s.retryBtn}>
            <Text style={s.retryText}>Retry</Text>
          </TouchableOpacity>
        </View>
      </View>
    )
  }

  if (forms.length === 0) {
    return (
      <View style={s.root}>
        <AppHeader />
        <View style={s.empty}>
          <Text style={s.emptyIcon}>🥗</Text>
          <Text style={s.emptyTitle}>No diet plans yet</Text>
          <Text style={s.emptyDesc}>Fill out your health details to get a personalized AI diet plan.</Text>
          <TouchableOpacity style={s.getplanBtn} onPress={() => stackNav.navigate('DietForm')} activeOpacity={0.85}>
            <Text style={s.getplanBtnText}>Get My Diet Plan →</Text>
          </TouchableOpacity>
        </View>
      </View>
    )
  }

  return (
    <View style={s.root}>
      <AppHeader />
      <FlatList
        data={forms}
        keyExtractor={item => String(item.id)}
        showsVerticalScrollIndicator={false}
        contentContainerStyle={[s.listContent, { paddingBottom: insets.bottom + 140 }]}
        ListHeaderComponent={
          <Text style={s.countLabel}>{forms.length} plan{forms.length !== 1 ? 's' : ''}</Text>
        }
        ListFooterComponent={
          <TouchableOpacity style={s.newPlanBtn} onPress={() => stackNav.navigate('DietForm')} activeOpacity={0.85}>
            <Ionicons name="add-circle-outline" size={18} color={GREEN} />
            <Text style={s.newPlanBtnText}>Get New Diet Plan</Text>
          </TouchableOpacity>
        }
        renderItem={({ item: form }) => (
          <DietChartCard
            form={form}
            walletBalance={user?.wallet_balance != null ? Number(user.wallet_balance) : null}
            onNewPlan={() => stackNav.navigate('DietForm')}
            onCompletePayment={() => stackNav.navigate('DietForm', {
              resumeFormId: form.id,
              resumeStep: 5,
              resumeData: {
                planType: form.plan_type,
                fullName: form.full_name,
                city: form.city,
                state: form.state,
              },
            })}
            onWalletPay={async () => {
              await paymentApi.purchaseWithWallet(String(form.plan_type ?? 1), form.id)
              userApi.profile().then(res => updateUser(res.data)).catch(() => {})
              await loadForms()
            }}
          />
        )}
      />
    </View>
  )
}

function DietChartCard({ form, walletBalance, onNewPlan, onCompletePayment, onWalletPay }: {
  form: DietFormEntry
  walletBalance: number | null
  onNewPlan: () => void
  onCompletePayment: () => void
  onWalletPay: () => Promise<void>
}) {
  const [walletPaying, setWalletPaying] = useState(false)
  const { plan_status, plan_pdf_url, plan_generated } = form

  async function handleWalletPay() {
    setWalletPaying(true)
    try {
      await onWalletPay()
    } catch (e: any) {
      Alert.alert('Payment Failed', e.message ?? 'Could not complete wallet payment. Please try again.')
    } finally {
      setWalletPaying(false)
    }
  }

  const isReady      = plan_generated || plan_status === 'completed' || plan_status === 'sent'
  const isGenerating = plan_status === 'generating'
  const isFailed     = plan_status === 'failed'
  const isAwaiting   = plan_status === null

  const isPaid = plan_generated || plan_status !== null ||
    ['paid', 'completed', 'success', 'captured'].includes(String(form.payment_status ?? ''))

  const goals = Array.isArray(form.goals) && form.goals.length > 0
    ? form.goals.map(g => g.replace(/_/g, ' ')).join(', ')
    : null

  const location = [form.city, form.state].filter(Boolean).join(', ')
  const planLabel = planTypeLabel(form.plan_type)

  return (
    <View style={s.card}>

      {/* ── Top row: icon + info + badge ── */}
      <View style={s.cardTop}>
        {/* Left: avatar icon + details */}
        <View style={s.cardLeft}>
          <View style={s.avatar}>
            <Ionicons name="document-text-outline" size={20} color="#fff" />
          </View>
          <View style={s.cardInfo}>
            <Text style={s.cardName} numberOfLines={1}>
              {form.full_name ?? `Plan #${form.id}`}
            </Text>
            {location ? (
              <Text style={s.cardLocation} numberOfLines={1}>{location}</Text>
            ) : null}
          </View>
        </View>

        {/* Right: paid badge + status label */}
        <View style={s.cardBadgeCol}>
          <View style={[s.badge, isPaid ? s.badgePaid : s.badgePending]}>
            <Text style={[s.badgeText, isPaid ? s.badgePaidText : s.badgePendingText]}>
              {isPaid ? 'Paid' : 'Pending'}
            </Text>
          </View>
          {isReady ? (
            <Text style={[s.statusLabel, { color: '#2E7D32' }]}>✓ Plan Generated</Text>
          ) : isGenerating ? (
            <Text style={[s.statusLabel, { color: '#1565C0' }]}>⏳ Generating…</Text>
          ) : isFailed ? (
            <Text style={[s.statusLabel, { color: Colors.error }]}>✗ Plan Failed</Text>
          ) : (
            <Text style={[s.statusLabel, { color: '#6B7280' }]}>⏸ Awaiting Payment</Text>
          )}
        </View>
      </View>

      {/* ── Meta chips ── */}
      <View style={s.metaRow}>
        <View style={s.metaChip}>
          <Ionicons name="calendar-outline" size={12} color={Colors.textSecondary} />
          <Text style={s.metaText}>{formatDate(form.created_at)}</Text>
        </View>
        {planLabel ? (
          <View style={s.metaChip}>
            <Ionicons name="time-outline" size={12} color={Colors.textSecondary} />
            <Text style={s.metaText}>{planLabel}</Text>
          </View>
        ) : null}
        {goals ? (
          <View style={s.metaChip}>
            <Ionicons name="flag-outline" size={12} color={Colors.textSecondary} />
            <Text style={s.metaText} numberOfLines={1}>{goals}</Text>
          </View>
        ) : null}
      </View>

      {/* ── Action area ── */}
      {isReady && plan_pdf_url ? (
        <View style={s.actionRow}>
          <TouchableOpacity style={s.viewBtn} onPress={() => Linking.openURL(plan_pdf_url!)} activeOpacity={0.8}>
            <Ionicons name="eye-outline" size={14} color={GREEN} />
            <Text style={s.viewBtnText}>View Plan</Text>
          </TouchableOpacity>
          <TouchableOpacity style={s.downloadBtn} onPress={() => Linking.openURL(plan_pdf_url!)} activeOpacity={0.8}>
            <Ionicons name="download-outline" size={14} color="#fff" />
            <Text style={s.downloadBtnText}>Download</Text>
          </TouchableOpacity>
        </View>
      ) : isReady ? (
        <View style={s.infoBox}>
          <Ionicons name="checkmark-circle-outline" size={15} color="#2E7D32" />
          <Text style={[s.infoText, { color: '#2E7D32' }]}>Plan ready — check your email / WhatsApp</Text>
        </View>
      ) : isGenerating ? (
        <View style={s.infoBox}>
          <ActivityIndicator size="small" color="#1565C0" />
          <Text style={[s.infoText, { color: '#1565C0' }]}>Plan is being prepared, please check back soon.</Text>
        </View>
      ) : isFailed ? (
        <View style={s.infoBox}>
          <Ionicons name="warning-outline" size={15} color={Colors.error} />
          <Text style={[s.infoText, { color: Colors.error }]}>Something went wrong. Please contact support.</Text>
        </View>
      ) : isAwaiting ? (
        <View style={s.paymentRow}>
          <TouchableOpacity style={s.payBtn} onPress={onCompletePayment} activeOpacity={0.85} disabled={walletPaying}>
            <Text style={s.payBtnText}>Pay via Razorpay →</Text>
          </TouchableOpacity>
          <View style={s.walletPayBlock}>
            {walletBalance != null && (
              <Text style={s.walletHint}>💰 ₹{walletBalance.toLocaleString('en-IN', { minimumFractionDigits: 2 })}</Text>
            )}
            <TouchableOpacity
              style={[s.walletPayBtn, walletPaying && s.walletPayBtnDisabled]}
              onPress={handleWalletPay}
              activeOpacity={0.85}
              disabled={walletPaying}
            >
              {walletPaying
                ? <ActivityIndicator size="small" color={GREEN} />
                : <Text style={s.walletPayBtnText}>Pay with Wallet</Text>}
            </TouchableOpacity>
          </View>
        </View>
      ) : null}

    </View>
  )
}

const s = StyleSheet.create({
  root:   { flex: 1, backgroundColor: Colors.background },
  listContent: { padding: Spacing.lg, gap: 12 },

  countLabel: {
    fontSize: FontSize.caption, color: Colors.textMuted,
    marginBottom: 4,
  },

  center: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: Spacing.lg, gap: 12 },
  errorText: { fontSize: FontSize.body, lineHeight: LineHeight.body, color: Colors.error, textAlign: 'center' },
  retryBtn:  { backgroundColor: GREEN, paddingHorizontal: 24, paddingVertical: 10, borderRadius: Radius.full },
  retryText: { fontSize: FontSize.body, color: '#fff', fontWeight: FontWeight.semibold },

  empty:     { flex: 1, alignItems: 'center', justifyContent: 'center', padding: Spacing.xl, gap: 14 },
  emptyIcon: { fontSize: 56 },
  emptyTitle:{ fontSize: FontSize.sectionHeading, lineHeight: LineHeight.sectionHeading, fontWeight: FontWeight.bold, color: Colors.text },
  emptyDesc: { fontSize: FontSize.body, color: Colors.textSecondary, textAlign: 'center', lineHeight: 22 },
  getplanBtn: {
    backgroundColor: GREEN, paddingHorizontal: 28, paddingVertical: 14,
    borderRadius: 999, marginTop: 8,
    ...Platform.select({
      web:     { boxShadow: '0px 4px 16px rgba(0,110,27,0.3)' } as object,
      default: { shadowColor: GREEN, shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.3, shadowRadius: 10, elevation: 4 },
    }),
  },
  getplanBtnText: { fontSize: 15, fontWeight: '700', color: '#fff' },

  /* Card */
  card: {
    backgroundColor: Colors.surface,
    borderRadius: Radius.lg,
    padding: Spacing.md,
    gap: 12,
    ...Platform.select({
      web:     { boxShadow: '0px 2px 8px rgba(0,0,0,0.07)' } as object,
      default: { shadowColor: '#000', shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.07, shadowRadius: 6, elevation: 2 },
    }),
  },
  cardTop:  { flexDirection: 'row', alignItems: 'flex-start', justifyContent: 'space-between', gap: 10 },
  cardLeft: { flexDirection: 'row', alignItems: 'center', gap: 10, flex: 1 },

  avatar: {
    width: 42, height: 42, borderRadius: 21,
    backgroundColor: GREEN,
    alignItems: 'center', justifyContent: 'center',
    flexShrink: 0,
  },
  cardInfo:     { flex: 1 },
  cardName:     { fontSize: FontSize.caption, fontWeight: FontWeight.bold, color: Colors.text, lineHeight: 20 },
  cardLocation: { fontSize: 12, color: Colors.textSecondary, marginTop: 2 },

  cardBadgeCol: { alignItems: 'flex-end', gap: 4, flexShrink: 0 },
  badge:        { paddingHorizontal: 10, paddingVertical: 3, borderRadius: Radius.full },
  badgePaid:    { backgroundColor: '#E8F5E9' },
  badgePending: { backgroundColor: '#FFF3E0' },
  badgeText:    { fontSize: 11, fontWeight: FontWeight.bold },
  badgePaidText:    { color: '#2E7D32' },
  badgePendingText: { color: '#E65100' },
  statusLabel:  { fontSize: 11, fontWeight: FontWeight.medium },

  /* Meta chips */
  metaRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  metaChip: {
    flexDirection: 'row', alignItems: 'center', gap: 4,
    backgroundColor: Colors.surfaceAlt,
    paddingHorizontal: 8, paddingVertical: 4,
    borderRadius: Radius.full,
  },
  metaText: { fontSize: 11, color: Colors.textSecondary },

  /* Action row */
  actionRow: { flexDirection: 'row', gap: 10 },
  viewBtn: {
    flexDirection: 'row', alignItems: 'center', gap: 5,
    borderWidth: 1.5, borderColor: GREEN,
    paddingHorizontal: 14, paddingVertical: 8, borderRadius: Radius.full,
  },
  viewBtnText: { fontSize: 13, fontWeight: FontWeight.bold, color: GREEN },
  downloadBtn: {
    flexDirection: 'row', alignItems: 'center', gap: 5,
    backgroundColor: GREEN,
    paddingHorizontal: 14, paddingVertical: 8, borderRadius: Radius.full,
  },
  downloadBtnText: { fontSize: 13, fontWeight: FontWeight.bold, color: '#fff' },

  /* Info / status box */
  infoBox: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  infoText: { fontSize: 13, lineHeight: 19, flex: 1 },

  /* Payment buttons */
  paymentRow: { gap: 10 },
  payBtn: {
    alignSelf: 'flex-start',
    backgroundColor: '#FFF3E0',
    borderWidth: 1.5, borderColor: '#E65100',
    paddingHorizontal: 16, paddingVertical: 8,
    borderRadius: Radius.full,
  },
  payBtnText: { fontSize: 13, fontWeight: FontWeight.bold, color: '#E65100' },
  walletPayBlock: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  walletHint: { fontSize: 12, color: Colors.textSecondary, fontWeight: FontWeight.medium },
  walletPayBtn: {
    flexDirection: 'row', alignItems: 'center',
    borderWidth: 1.5, borderColor: GREEN,
    paddingHorizontal: 14, paddingVertical: 7,
    borderRadius: Radius.full,
    minWidth: 44, justifyContent: 'center',
  },
  walletPayBtnDisabled: { opacity: 0.5 },
  walletPayBtnText: { fontSize: 13, fontWeight: FontWeight.bold, color: GREEN },

  /* Footer */
  newPlanBtn: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8,
    borderWidth: 1.5, borderColor: GREEN, borderRadius: Radius.full,
    paddingVertical: 14, marginTop: 4,
  },
  newPlanBtnText: { fontSize: 15, fontWeight: FontWeight.bold, color: GREEN },
})
