import React, { useEffect, useState, useRef } from 'react'
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  TouchableOpacity,
  Image,
  TextInput,
  ActivityIndicator,
  Platform,
  ScrollView,
  Modal,
  Pressable,
  StatusBar,
} from 'react-native'
import { Ionicons } from '@expo/vector-icons'
import dietitianApi, {
  type DietitianCard,
  type PaginationMeta,
  type Specialization,
  type DietitianListParams,
} from '../../api/dietitian'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { Colors, FontSize, LineHeight, FontWeight, Radius, Spacing } from '../../theme/colors'


const PAGE_LIMIT = 12

const EXPERIENCE_OPTIONS = [
  'Less than 1 year',
  '1 – 3 years',
  '3 – 5 years',
  '5 – 10 years',
  '10+ years',
]

const EXP_BOUNDS: Record<string, [number, number]> = {
  'Less than 1 year': [0, 1],
  '1 – 3 years':      [1, 3],
  '3 – 5 years':      [3, 5],
  '5 – 10 years':     [5, 10],
  '10+ years':        [10, Infinity],
}

const LANGUAGE_OPTIONS = ['English', 'Hindi', 'Marathi', 'Tamil', 'Telugu', 'Kannada', 'Punjabi']

function experienceRange(buckets: string[]) {
  const ranges = buckets.map(b => EXP_BOUNDS[b]).filter(Boolean)
  if (!ranges.length) return {}
  const min = Math.min(...ranges.map(r => r[0]))
  const max = Math.max(...ranges.map(r => r[1]))
  return { min_years: min, max_years: max === Infinity ? undefined : max }
}

type Props = { navigation: any }

export default function ConsultDietitianScreen({ navigation }: Props) {
  const insets = useSafeAreaInsets()
  const [dietitians, setDietitians]           = useState<DietitianCard[]>([])
  const [page, setPage]                       = useState(1)
  const [meta, setMeta]                       = useState<PaginationMeta | null>(null)
  const [loading, setLoading]                 = useState(true)
  const [loadingMore, setLoadingMore]         = useState(false)
  const [error, setError]                     = useState('')
  const [retryCount, setRetryCount]           = useState(0)
  const [categories, setCategories]           = useState<Specialization[]>([])

  // Search
  const [search, setSearch]                   = useState('')
  const [debouncedSearch, setDebouncedSearch] = useState('')

  // Category
  const [activeCategory, setActiveCategory]   = useState('')

  // Filter sheet
  const [showFilter, setShowFilter]           = useState(false)

  // Filters (server-side)
  const [availableNow, setAvailableNow]       = useState(false)
  const [gender, setGender]                   = useState<'all' | 'female' | 'male'>('all')
  const [language, setLanguage]               = useState('')
  const [feeMin, setFeeMin]                   = useState('')
  const [feeMax, setFeeMax]                   = useState('')
  const [experience, setExperience]           = useState<string[]>([])

  const filtersRef = useRef('')

  // Reload when this tab is pressed (handles both tab-switch and re-press of active tab)
  useEffect(() => {
    return navigation.addListener('tabPress', () => setRetryCount(c => c + 1))
  }, [navigation])

  // Load specializations once
  useEffect(() => {
    dietitianApi.specializations()
      .then(res => {
        const raw = Array.isArray(res.data) ? res.data : []
        setCategories(raw.filter(s => s.is_active))
      })
      .catch(() => {})
  }, [])

  // Debounce search
  useEffect(() => {
    const t = setTimeout(() => setDebouncedSearch(search.trim()), 400)
    return () => clearTimeout(t)
  }, [search])

  // Main load — fires on any filter or page change
  useEffect(() => {
    const filterKey = JSON.stringify([
      debouncedSearch, activeCategory, availableNow,
      gender, language, feeMin, feeMax, experience,
    ])
    const filtersChanged = filterKey !== filtersRef.current
    filtersRef.current = filterKey

    if (filtersChanged && page !== 1) {
      setPage(1)
      return
    }

    const expRange = experienceRange(experience)
    const params: DietitianListParams = {
      search:         debouncedSearch || undefined,
      specialization: activeCategory  || undefined,
      available_now:  availableNow    || undefined,
      gender:         gender !== 'all' ? gender : undefined,
      language:       language        || undefined,
      min_fee:        feeMin ? Number(feeMin) : undefined,
      max_fee:        feeMax ? Number(feeMax) : undefined,
      ...expRange,
      page,
      limit: PAGE_LIMIT,
    }

    let cancelled = false
    if (page === 1) { setLoading(true); setDietitians([]) }
    else setLoadingMore(true)
    setError('')

    dietitianApi.list(params)
      .then(res => {
        if (cancelled) return
        const items: DietitianCard[] = Array.isArray(res.data) ? res.data : []
        setMeta(res.meta ?? null)
        setDietitians(prev => page === 1 ? items : [...prev, ...items])
      })
      .catch(e => {
        if (cancelled) return
        console.error('[Consult] load error:', e)
        setError(e.message || 'Failed to load dietitians. Check your connection.')
        if (page === 1) setDietitians([])
      })
      .finally(() => {
        if (cancelled) return
        if (page === 1) setLoading(false)
        else setLoadingMore(false)
      })

    return () => { cancelled = true }
  }, [debouncedSearch, activeCategory, availableNow, gender, language, feeMin, feeMax, experience, page, retryCount])

  function handleEndReached() {
    if (loadingMore || loading || !meta || page >= meta.totalPages) return
    setPage(p => p + 1)
  }

  function toggleExperience(val: string) {
    setExperience(prev => prev.includes(val) ? prev.filter(e => e !== val) : [...prev, val])
  }

  function clearFilters() {
    setAvailableNow(false)
    setGender('all')
    setLanguage('')
    setFeeMin('')
    setFeeMax('')
    setExperience([])
  }

  const hasActiveFilter = (
    availableNow || gender !== 'all' ||
    language !== '' || feeMin !== '' || feeMax !== '' || experience.length > 0
  )

  function renderCard({ item }: { item: DietitianCard }) {
    return (
      <TouchableOpacity
        style={styles.card}
        onPress={() => navigation.navigate('DietitianProfile', { id: item.id })}
        activeOpacity={0.8}
      >
        <View style={styles.cardRow}>
          <View style={styles.avatarWrap}>
            {item.avatar_url ? (
              <Image source={{ uri: item.avatar_url }} style={styles.avatar} />
            ) : (
              <View style={[styles.avatar, styles.avatarFallback]}>
                <Text style={styles.avatarInitials}>
                  {(item.full_name ?? '').split(' ').map(w => w[0] ?? '').join('').slice(0, 2).toUpperCase() || '?'}
                </Text>
              </View>
            )}
            {item.availability === 'online' && <View style={styles.onlineDot} />}
          </View>

          <View style={styles.cardInfo}>
            <View style={styles.nameRow}>
              <Text style={styles.cardName} numberOfLines={1}>{item.full_name}</Text>
              {item.is_verified && (
                <Ionicons name="checkmark-circle" size={14} color={Colors.primary} />
              )}
            </View>
            <View style={styles.titleRow}>
              <Text style={styles.cardTitle} numberOfLines={1}>{item.title}</Text>
              <View style={styles.ratingRow}>
                <Text style={styles.star}>⭐ {item.rating > 0 ? item.rating.toFixed(1) : 'New'}</Text>
                {item.rating > 0 && <Text style={styles.reviewCount}>({item.reviews})</Text>}
              </View>
            </View>
            <Text style={styles.cardExp} numberOfLines={1}>{item.experience} yrs • {item.location}</Text>
          </View>

          <View style={styles.feeWrap}>
            <Text style={styles.fee}>{item.appointment_fee != null ? `₹${item.appointment_fee}` : '—'}</Text>
            <Text style={styles.feeLabel}>/session</Text>
          </View>
        </View>

        <View style={styles.cardBottom}>
          <View style={styles.tags}>
            {item.specialization?.slice(0, 1).map(s => (
              <View key={s} style={styles.tag}>
                <Text style={styles.tagText} numberOfLines={1}>{s}</Text>
              </View>
            ))}
            {(item.specialization?.length ?? 0) > 1 && (
              <View style={[styles.tag, styles.tagMore]}>
                <Text style={styles.tagMoreText}>+{item.specialization.length - 1} more</Text>
              </View>
            )}
          </View>

          <TouchableOpacity
            style={styles.bookBtn}
            onPress={() => navigation.navigate('DietitianProfile', { id: item.id })}
            activeOpacity={0.85}
          >
            <Text style={styles.bookBtnText}>Book Now</Text>
          </TouchableOpacity>
        </View>
      </TouchableOpacity>
    )
  }

  function renderFooter() {
    if (loadingMore) {
      return (
        <View style={styles.footerLoader}>
          <ActivityIndicator size="small" color={Colors.primary} />
          <Text style={styles.footerText}>Loading more...</Text>
        </View>
      )
    }
    if (!loading && meta && page >= meta.totalPages && dietitians.length > 0) {
      return <Text style={styles.endText}>You've seen all {meta.total} dietitians</Text>
    }
    return null
  }

  return (
    <View style={styles.container}>
      <StatusBar barStyle="dark-content" backgroundColor={Colors.background} />

      <View style={styles.topBar}>
        <Text style={styles.screenTitle}>Consult Dietitian</Text>

        {/* Category chips — above search */}
        {categories.length > 0 && (
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.catList}
            bounces={false}
          >
            {[{ value: '', label: 'All' }, ...categories].map(cat => {
              const isActive = activeCategory === cat.value
              return (
                <TouchableOpacity
                  key={cat.value === '' ? '__all__' : cat.value}
                  style={[styles.catChip, isActive && styles.catChipActive]}
                  onPress={() => setActiveCategory(cat.value)}
                  activeOpacity={0.75}
                >
                  <Text style={[styles.catChipText, isActive && styles.catChipTextActive]}>
                    {cat.label}
                  </Text>
                </TouchableOpacity>
              )
            })}
          </ScrollView>
        )}

        {/* Search + Filter */}
        <View style={styles.searchRow}>
          <View style={styles.searchWrap}>
            <Ionicons name="search-outline" size={18} color={Colors.textMuted} style={styles.searchIcon} />
            <TextInput
              style={styles.searchInput}
              placeholder="Search by name, specialization..."
              placeholderTextColor={Colors.textMuted}
              value={search}
              onChangeText={setSearch}
            />
          </View>
          <TouchableOpacity
            style={[styles.filterBtn, hasActiveFilter && styles.filterBtnActive]}
            onPress={() => setShowFilter(true)}
            activeOpacity={0.75}
          >
            <Ionicons
              name="options-outline"
              size={20}
              color={hasActiveFilter ? Colors.textInverse : Colors.text}
            />
            {hasActiveFilter && <View style={styles.filterDot} />}
          </TouchableOpacity>
        </View>
      </View>

      {/* Filter bottom-sheet */}
      <Modal
        visible={showFilter}
        transparent
        animationType="slide"
        onRequestClose={() => setShowFilter(false)}
      >
        <Pressable style={styles.modalOverlay} onPress={() => setShowFilter(false)}>
          <Pressable style={styles.filterSheet}>
            <View style={styles.filterHandle} />

            <View style={styles.filterHeaderRow}>
              <Text style={styles.filterTitle}>Filters</Text>
              <TouchableOpacity onPress={clearFilters} activeOpacity={0.7}>
                <Text style={styles.clearAllText}>Clear All</Text>
              </TouchableOpacity>
            </View>

            <ScrollView showsVerticalScrollIndicator={false} bounces={false}>

              {/* ── Availability ── */}
              <Text style={styles.filterSectionLabel}>Availability</Text>
              <TouchableOpacity
                style={styles.filterOption}
                onPress={() => setAvailableNow(v => !v)}
                activeOpacity={0.75}
              >
                <View style={[styles.checkbox, availableNow && styles.checkboxActive]}>
                  {availableNow && <Ionicons name="checkmark" size={12} color="#fff" />}
                </View>
                <Text style={[styles.filterOptionText, availableNow && styles.filterOptionTextActive]}>
                  Available Now
                </Text>
              </TouchableOpacity>

              {/* ── Consultation Fee ── */}
              <Text style={[styles.filterSectionLabel, { marginTop: 20 }]}>Consultation Fee (₹)</Text>
              <View style={styles.feeRow}>
                <View style={styles.feeInputWrap}>
                  <Text style={styles.feeInputLabel}>Min</Text>
                  <TextInput
                    style={styles.feeInput}
                    placeholder="e.g. 999"
                    placeholderTextColor={Colors.textMuted}
                    keyboardType="numeric"
                    value={feeMin}
                    onChangeText={setFeeMin}
                  />
                </View>
                <Text style={styles.feeDash}>–</Text>
                <View style={styles.feeInputWrap}>
                  <Text style={styles.feeInputLabel}>Max</Text>
                  <TextInput
                    style={styles.feeInput}
                    placeholder="e.g. 4500"
                    placeholderTextColor={Colors.textMuted}
                    keyboardType="numeric"
                    value={feeMax}
                    onChangeText={setFeeMax}
                  />
                </View>
              </View>

              {/* ── Experience ── */}
              <Text style={[styles.filterSectionLabel, { marginTop: 20 }]}>Experience</Text>
              {EXPERIENCE_OPTIONS.map(exp => (
                <TouchableOpacity
                  key={exp}
                  style={styles.filterOption}
                  onPress={() => toggleExperience(exp)}
                  activeOpacity={0.75}
                >
                  <View style={[styles.checkbox, experience.includes(exp) && styles.checkboxActive]}>
                    {experience.includes(exp) && <Ionicons name="checkmark" size={12} color="#fff" />}
                  </View>
                  <Text style={[styles.filterOptionText, experience.includes(exp) && styles.filterOptionTextActive]}>
                    {exp}
                  </Text>
                </TouchableOpacity>
              ))}

              {/* ── Gender ── */}
              <Text style={[styles.filterSectionLabel, { marginTop: 20 }]}>Gender</Text>
              <View style={styles.pillRow}>
                {(['all', 'female', 'male'] as const).map(g => (
                  <TouchableOpacity
                    key={g}
                    style={[styles.pill, gender === g && styles.pillActive]}
                    onPress={() => setGender(g)}
                    activeOpacity={0.75}
                  >
                    <Text style={[styles.pillText, gender === g && styles.pillTextActive]}>
                      {g === 'all' ? 'All' : g.charAt(0).toUpperCase() + g.slice(1)}
                    </Text>
                  </TouchableOpacity>
                ))}
              </View>

              {/* ── Language ── */}
              <Text style={[styles.filterSectionLabel, { marginTop: 20 }]}>Language</Text>
              <ScrollView
                horizontal
                showsHorizontalScrollIndicator={false}
                contentContainerStyle={styles.langList}
                bounces={false}
              >
                {LANGUAGE_OPTIONS.map(lang => (
                  <TouchableOpacity
                    key={lang}
                    style={[styles.pill, language === lang && styles.pillActive]}
                    onPress={() => setLanguage(language === lang ? '' : lang)}
                    activeOpacity={0.75}
                  >
                    <Text style={[styles.pillText, language === lang && styles.pillTextActive]}>
                      {lang}
                    </Text>
                  </TouchableOpacity>
                ))}
              </ScrollView>

              <View style={{ height: 24 }} />
            </ScrollView>

            <TouchableOpacity
              style={styles.filterApply}
              onPress={() => setShowFilter(false)}
              activeOpacity={0.85}
            >
              <Text style={styles.filterApplyText}>Apply Filters</Text>
            </TouchableOpacity>
          </Pressable>
        </Pressable>
      </Modal>

      {loading ? (
        <View style={styles.center}>
          <ActivityIndicator size="large" color={Colors.primary} />
        </View>
      ) : error ? (
        <View style={styles.center}>
          <Ionicons name="wifi-outline" size={48} color={Colors.textMuted} />
          <Text style={styles.errorTitle}>Could not load dietitians</Text>
          <Text style={styles.errorText}>{error}</Text>
          <TouchableOpacity
            onPress={() => { filtersRef.current = ''; setRetryCount(c => c + 1) }}
            style={styles.retryBtn}
          >
            <Text style={styles.retryText}>Try Again</Text>
          </TouchableOpacity>
        </View>
      ) : (
        <FlatList
          style={styles.list_container}
          data={dietitians}
          keyExtractor={d => String(d.id)}
          renderItem={renderCard}
          contentContainerStyle={[styles.list, { paddingBottom: insets.bottom + 140 }]}
          showsVerticalScrollIndicator={false}
          onEndReached={handleEndReached}
          onEndReachedThreshold={0.3}
          ListFooterComponent={renderFooter}
          ListEmptyComponent={
            <Text style={styles.emptyText}>No dietitians found.</Text>
          }
        />
      )}
    </View>
  )
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.background, paddingTop: Platform.OS === 'android' ? (StatusBar.currentHeight ?? 0) : 0 },

  topBar: {
    paddingHorizontal: Spacing.lg,
    paddingTop: Spacing.md,
    paddingBottom: 10,
    backgroundColor: Colors.background,
    gap: 10,
  },
  screenTitle: {
    fontSize: FontSize.cardHeading,
    lineHeight: LineHeight.cardHeading,
    fontWeight: FontWeight.bold,
    color: Colors.text,
  },

  /* Category chips */
  catList: {
    paddingRight: Spacing.lg,
    gap: 8,
    flexDirection: 'row',
  },
  catChip: {
    paddingHorizontal: 14,
    paddingVertical: 7,
    borderRadius: Radius.full,
    backgroundColor: Colors.surface,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  catChipActive: {
    backgroundColor: Colors.primaryDark,
    borderColor: Colors.primaryDark,
  },
  catChipText: {
    fontSize: FontSize.label,
    lineHeight: LineHeight.label,
    fontWeight: FontWeight.semibold,
    color: Colors.textSecondary,
  },
  catChipTextActive: {
    color: Colors.textInverse,
  },

  /* Search row */
  searchRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  searchWrap: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Colors.surface,
    borderRadius: Radius.full,
    paddingHorizontal: 14,
    gap: 8,
    ...Platform.select({
      web:     { boxShadow: '0px 1px 4px rgba(0,0,0,0.06)' } as object,
      default: { shadowColor: '#000', shadowOffset: { width: 0, height: 1 }, shadowOpacity: 0.06, shadowRadius: 4, elevation: 2 },
    }),
  },
  searchIcon:  {},
  searchInput: {
    flex: 1,
    height: 42,
    fontSize: FontSize.caption,
    color: Colors.text,
    ...Platform.select({
      android: { textAlignVertical: 'center', includeFontPadding: false },
    }),
  },
  filterBtn: {
    width: 42,
    height: 42,
    borderRadius: Radius.full,
    backgroundColor: Colors.surface,
    alignItems: 'center',
    justifyContent: 'center',
    ...Platform.select({
      web:     { boxShadow: '0px 1px 4px rgba(0,0,0,0.06)' } as object,
      default: { shadowColor: '#000', shadowOffset: { width: 0, height: 1 }, shadowOpacity: 0.06, shadowRadius: 4, elevation: 2 },
    }),
  },
  filterBtnActive: {
    backgroundColor: Colors.primaryDark,
  },
  filterDot: {
    position: 'absolute',
    top: 8,
    right: 8,
    width: 7,
    height: 7,
    borderRadius: 4,
    backgroundColor: Colors.error,
    borderWidth: 1,
    borderColor: Colors.surface,
  },

  /* Cards */
  list: { paddingHorizontal: Spacing.lg, paddingTop: 12, gap: 12, paddingBottom: 32 },
  card: {
    backgroundColor: '#FFFFFF',
    borderRadius: 20,
    borderWidth: 1,
    borderColor: '#E5EAE6',
    padding: 14,
    gap: 10,
    ...(Platform.OS !== 'web' ? {
      shadowColor: '#000',
      shadowOffset: { width: 0, height: 1 },
      shadowOpacity: 0.05,
      shadowRadius: 2,
      elevation: 1,
    } : { boxShadow: '0px 1px 2px 0px rgba(0,0,0,0.05)' } as object),
  },
  cardRow:     { flexDirection: 'row', alignItems: 'flex-start', gap: 12 },
  nameRow:     { flexDirection: 'row', alignItems: 'center', gap: 4 },
  avatarWrap:  { position: 'relative' },
  avatar:      { width: 52, height: 52, borderRadius: 26 },
  avatarFallback: { backgroundColor: Colors.primaryLight, alignItems: 'center', justifyContent: 'center' },
  avatarInitials: { fontSize: 15, fontWeight: FontWeight.bold, color: Colors.primary },
  onlineDot: {
    position: 'absolute',
    bottom: 1,
    right: 1,
    width: 11,
    height: 11,
    borderRadius: 6,
    backgroundColor: Colors.success,
    borderWidth: 2,
    borderColor: '#FFFFFF',
  },
  cardInfo:    { flex: 1, gap: 2 },
  cardName:    { fontSize: 14, lineHeight: 19, fontWeight: FontWeight.bold, color: Colors.text, flex: 1 },
  titleRow:    { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 6 },
  cardTitle:   { fontSize: 12, lineHeight: 16, color: Colors.primary, fontWeight: FontWeight.semibold, flex: 1 },
  cardExp:     { fontSize: 11, lineHeight: 15, color: Colors.textSecondary },
  ratingRow:   { flexDirection: 'row', alignItems: 'center', gap: 3 },
  star:        { fontSize: 11, lineHeight: 15, fontWeight: FontWeight.semibold, color: Colors.text },
  reviewCount: { fontSize: 11, lineHeight: 15, color: Colors.textMuted },
  feeWrap:     { alignItems: 'flex-end', gap: 1 },
  fee:         { fontSize: 15, lineHeight: 20, fontWeight: FontWeight.bold, color: Colors.primary },
  feeLabel:    { fontSize: 10, lineHeight: 14, color: Colors.textMuted },
  cardBottom:  { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8 },
  tags:        { flex: 1, flexDirection: 'row', flexWrap: 'nowrap', gap: 6, overflow: 'hidden' },
  bookBtn: {
    backgroundColor: Colors.primary,
    paddingHorizontal: 14,
    paddingVertical: 7,
    borderRadius: Radius.full,
    alignSelf: 'flex-end',
  },
  bookBtnText: { fontSize: 12, lineHeight: 16, fontWeight: FontWeight.bold, color: '#FFFFFF' },
  tag: {
    backgroundColor: Colors.primaryLight,
    paddingHorizontal: 9,
    paddingVertical: 3,
    borderRadius: Radius.full,
    maxWidth: 130,
    flexShrink: 1,
  },
  tagText:     { fontSize: 11, lineHeight: 15, color: Colors.primary, fontWeight: FontWeight.semibold },
  tagMore:     { backgroundColor: Colors.border },
  tagMoreText: { fontSize: 11, lineHeight: 15, color: Colors.textSecondary, fontWeight: FontWeight.semibold },

  /* Footer */
  footerLoader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingVertical: 16,
  },
  footerText: { fontSize: FontSize.caption, lineHeight: LineHeight.caption, color: Colors.textSecondary },
  endText: {
    textAlign: 'center',
    fontSize: FontSize.caption,
    lineHeight: LineHeight.caption,
    color: Colors.textMuted,
    paddingVertical: 20,
  },
  list_container: { flex: 1 },
  center:      { flex: 1, alignItems: 'center', justifyContent: 'center', padding: Spacing.lg, gap: 12 },
  errorTitle:  { fontSize: FontSize.body, fontWeight: FontWeight.bold, color: Colors.text, textAlign: 'center' },
  errorText:   { fontSize: FontSize.caption, lineHeight: LineHeight.caption, color: Colors.textSecondary, textAlign: 'center' },
  retryBtn:    { backgroundColor: Colors.primary, paddingHorizontal: 20, paddingVertical: 10, borderRadius: Radius.md },
  retryText:   { fontSize: FontSize.body, lineHeight: LineHeight.body, color: Colors.textInverse, fontWeight: FontWeight.semibold },
  emptyText:   { textAlign: 'center', color: Colors.textMuted, fontSize: FontSize.body, lineHeight: LineHeight.body, marginTop: 40 },

  /* Filter modal */
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.4)',
    justifyContent: 'flex-end',
  },
  filterSheet: {
    backgroundColor: Colors.surface,
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    paddingHorizontal: Spacing.lg,
    paddingTop: 12,
    paddingBottom: 24,
    maxHeight: '84%',
  },
  filterHandle: {
    width: 40,
    height: 4,
    borderRadius: 2,
    backgroundColor: Colors.border,
    alignSelf: 'center',
    marginBottom: 14,
  },
  filterHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 16,
  },
  filterTitle: {
    fontSize: FontSize.body,
    lineHeight: LineHeight.body,
    fontWeight: FontWeight.bold,
    color: Colors.text,
  },
  clearAllText: {
    fontSize: FontSize.caption,
    lineHeight: LineHeight.caption,
    color: Colors.primary,
    fontWeight: FontWeight.semibold,
  },
  filterSectionLabel: {
    fontSize: FontSize.label,
    lineHeight: LineHeight.label,
    fontWeight: FontWeight.bold,
    color: Colors.textMuted,
    textTransform: 'uppercase',
    letterSpacing: 0.6,
    marginBottom: 8,
  },
  filterOption: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingVertical: 11,
    borderBottomWidth: 1,
    borderBottomColor: Colors.border,
  },
  filterOptionText: {
    fontSize: FontSize.body,
    lineHeight: LineHeight.body,
    color: Colors.text,
    flex: 1,
  },
  filterOptionTextActive: {
    color: Colors.primary,
    fontWeight: FontWeight.semibold,
  },

  /* Checkbox */
  checkbox: {
    width: 20,
    height: 20,
    borderRadius: 4,
    borderWidth: 2,
    borderColor: Colors.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  checkboxActive: {
    backgroundColor: Colors.primary,
    borderColor: Colors.primary,
  },

  /* Fee inputs */
  feeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    marginBottom: 4,
  },
  feeInputWrap: {
    flex: 1,
    gap: 4,
  },
  feeInputLabel: {
    fontSize: FontSize.label,
    lineHeight: LineHeight.label,
    color: Colors.textMuted,
  },
  feeInput: {
    height: 42,
    borderWidth: 1,
    borderColor: Colors.border,
    borderRadius: Radius.md,
    paddingHorizontal: 12,
    fontSize: FontSize.body,
    color: Colors.text,
    backgroundColor: Colors.background,
    ...Platform.select({
      android: { textAlignVertical: 'center', includeFontPadding: false },
    }),
  },
  feeDash: {
    fontSize: FontSize.body,
    color: Colors.textMuted,
    marginTop: 20,
  },

  /* Pills (gender / language) */
  pillRow: {
    flexDirection: 'row',
    gap: 8,
    marginBottom: 4,
  },
  langList: {
    gap: 8,
    paddingBottom: 4,
  },
  pill: {
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: Radius.full,
    backgroundColor: Colors.background,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  pillActive: {
    backgroundColor: Colors.primaryDark,
    borderColor: Colors.primaryDark,
  },
  pillText: {
    fontSize: FontSize.label,
    lineHeight: LineHeight.label,
    fontWeight: FontWeight.semibold,
    color: Colors.textSecondary,
  },
  pillTextActive: {
    color: Colors.textInverse,
  },

  /* Apply button */
  filterApply: {
    marginTop: 16,
    paddingVertical: 14,
    borderRadius: Radius.md,
    backgroundColor: Colors.primary,
    alignItems: 'center',
  },
  filterApplyText: {
    fontSize: FontSize.body,
    lineHeight: LineHeight.body,
    fontWeight: FontWeight.bold,
    color: Colors.textInverse,
  },
})
