import React, { useState, useMemo, useEffect } from 'react'
import {
  View, Text, StyleSheet, FlatList, TouchableOpacity,
  TextInput, Platform, StatusBar, ScrollView, Image, ActivityIndicator,
} from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { Ionicons } from '@expo/vector-icons'
import type { NativeStackNavigationProp } from '@react-navigation/native-stack'
import type { UserStackParamList } from '../../navigation/types'
import blogApi, { type BlogSummary } from '../../api/blogApi'

type Props = {
  navigation: NativeStackNavigationProp<UserStackParamList, 'BlogList'>
}

const GREEN = '#006E1B'

const CATEGORY_COLORS: Record<string, string> = {
  'Nutrition Basics':    '#2196F3',
  'Weight Loss':         '#4CAF50',
  'Health Conditions':   '#FF5722',
  'Tools & Calculators': '#9C27B0',
  'Meal Planning':       '#FF9800',
  'Lifestyle':           '#00BCD4',
}

function categoryColor(cat: string) {
  return CATEGORY_COLORS[cat] ?? GREEN
}

function formatDate(iso: string) {
  return new Date(iso).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })
}

const CARD_BG = ['#E8F5E9', '#E3F2FD', '#FFF3E0', '#FCE4EC', '#F3E5F5', '#E0F7FA']

export default function BlogListScreen({ navigation }: Props) {
  const insets = useSafeAreaInsets()
  const [blogs,          setBlogs]          = useState<BlogSummary[]>([])
  const [loading,        setLoading]        = useState(true)
  const [error,          setError]          = useState('')
  const [query,          setQuery]          = useState('')
  const [activeCategory, setActiveCategory] = useState<string | null>(null)

  useEffect(() => {
    blogApi.list()
      .then(res => setBlogs(res.data ?? []))
      .catch(() => setError('Failed to load articles. Please try again.'))
      .finally(() => setLoading(false))
  }, [])

  const categories = useMemo(() => {
    const cats = new Set(blogs.map(b => b.category))
    return ['All', ...Array.from(cats)]
  }, [blogs])

  const filtered = useMemo(() => {
    return blogs.filter(b => {
      const matchCat = !activeCategory || b.category === activeCategory
      const matchQ   = !query || b.title.toLowerCase().includes(query.toLowerCase())
      return matchCat && matchQ
    })
  }, [blogs, query, activeCategory])

  const ListHeader = (
    <View>
      <View style={s.searchWrap}>
        <Ionicons name="search-outline" size={18} color="#98A2B3" style={{ marginRight: 8 }} />
        <TextInput
          style={s.searchInput}
          value={query}
          onChangeText={setQuery}
          placeholder="Search articles..."
          placeholderTextColor="#98A2B3"
          returnKeyType="search"
          clearButtonMode="while-editing"
        />
        {query.length > 0 && (
          <TouchableOpacity onPress={() => setQuery('')} activeOpacity={0.7}>
            <Ionicons name="close-circle" size={18} color="#98A2B3" />
          </TouchableOpacity>
        )}
      </View>

      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        style={s.pillScroll}
        contentContainerStyle={s.pillContent}
      >
        {categories.map(cat => {
          const active = activeCategory === null ? cat === 'All' : activeCategory === cat
          const color  = cat === 'All' ? GREEN : categoryColor(cat)
          return (
            <TouchableOpacity
              key={cat}
              style={[s.pill, active ? { backgroundColor: color, borderColor: color } : { backgroundColor: '#fff', borderColor: '#E4E7EC' }]}
              onPress={() => setActiveCategory(cat === 'All' ? null : cat)}
              activeOpacity={0.8}
            >
              <Text style={[s.pillText, active && s.pillTextActive]}>{cat}</Text>
            </TouchableOpacity>
          )
        })}
      </ScrollView>

      <Text style={s.resultCount}>
        {filtered.length} {filtered.length === 1 ? 'article' : 'articles'}
      </Text>
    </View>
  )

  return (
    <View style={[s.root, { paddingTop: insets.top }]}>
      <StatusBar barStyle="dark-content" backgroundColor="#fff" />

      <View style={s.header}>
        <TouchableOpacity style={s.backBtn} onPress={() => navigation.goBack()} activeOpacity={0.7}>
          <Ionicons name="arrow-back" size={22} color="#202020" />
        </TouchableOpacity>
        <Text style={s.headerTitle}>Blog</Text>
        <View style={{ width: 40 }} />
      </View>

      {loading ? (
        <View style={s.centered}>
          <ActivityIndicator size="large" color={GREEN} />
        </View>
      ) : error ? (
        <View style={s.centered}>
          <Ionicons name="cloud-offline-outline" size={48} color="#D0D5DD" />
          <Text style={s.emptyText}>{error}</Text>
          <TouchableOpacity
            style={s.retryBtn}
            onPress={() => {
              setError(''); setLoading(true)
              blogApi.list().then(res => setBlogs(res.data ?? [])).catch(() => setError('Failed to load articles.')).finally(() => setLoading(false))
            }}
          >
            <Text style={s.retryText}>Retry</Text>
          </TouchableOpacity>
        </View>
      ) : (
        <FlatList
          data={filtered}
          keyExtractor={b => b.slug}
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
          contentContainerStyle={[s.listContent, { paddingBottom: insets.bottom + 24 }]}
          ListHeaderComponent={ListHeader}
          ListEmptyComponent={
            <View style={s.empty}>
              <Ionicons name="document-text-outline" size={48} color="#D0D5DD" />
              <Text style={s.emptyText}>No articles found</Text>
            </View>
          }
          renderItem={({ item: post, index }) => {
            const color = categoryColor(post.category)
            const bg    = CARD_BG[index % CARD_BG.length]
            return (
              <TouchableOpacity
                style={s.card}
                onPress={() => navigation.navigate('BlogPost', { slug: post.slug })}
                activeOpacity={0.85}
              >
                {post.cover_image_url ? (
                  <Image source={{ uri: post.cover_image_url }} style={s.cardBanner} resizeMode="cover" />
                ) : (
                  <View style={[s.cardBanner, { backgroundColor: bg }]}>
                    <Ionicons name="newspaper-outline" size={28} color={color} style={{ opacity: 0.55 }} />
                  </View>
                )}
                <View style={s.cardBody}>
                  <View style={[s.catBadge, { backgroundColor: color + '18' }]}>
                    <Text style={[s.catText, { color }]}>{post.category}</Text>
                  </View>
                  <Text style={s.cardTitle} numberOfLines={2}>{post.title}</Text>
                  <Text style={s.cardDesc}  numberOfLines={2}>{post.description}</Text>
                  <View style={s.cardMeta}>
                    <Ionicons name="time-outline" size={13} color="#98A2B3" />
                    <Text style={s.metaText}>{post.read_time}</Text>
                    <Text style={s.metaDot}>·</Text>
                    <Text style={s.metaText}>{formatDate(post.date)}</Text>
                    <View style={{ flex: 1 }} />
                    <View style={s.readBtn}>
                      <Text style={s.readBtnText}>Read</Text>
                      <Ionicons name="arrow-forward" size={12} color={GREEN} />
                    </View>
                  </View>
                </View>
              </TouchableOpacity>
            )
          }}
        />
      )}
    </View>
  )
}

const s = StyleSheet.create({
  root: { flex: 1, backgroundColor: '#F7FAF7' },

  header: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
    backgroundColor: '#fff', paddingHorizontal: 16, paddingVertical: 12,
    ...Platform.select({
      web:     { boxShadow: '0px 2px 8px rgba(0,0,0,0.06)' } as object,
      default: { shadowColor: '#000', shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.06, shadowRadius: 8, elevation: 4 },
    }),
  },
  backBtn: {
    width: 40, height: 40, borderRadius: 20,
    backgroundColor: '#F5FAF6', alignItems: 'center', justifyContent: 'center',
  },
  headerTitle: { fontSize: 18, fontWeight: '700', color: '#202020' },

  centered: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 12 },

  searchWrap: {
    flexDirection: 'row', alignItems: 'center',
    backgroundColor: '#fff', marginHorizontal: 16, marginTop: 14,
    borderRadius: 14, borderWidth: 1.5, borderColor: '#E4E7EC',
    paddingHorizontal: 14, height: 48,
  },
  searchInput: { flex: 1, fontSize: 14, color: '#202020' },

  pillScroll:  { marginTop: 12 },
  pillContent: { paddingHorizontal: 16, paddingBottom: 4 },
  pill: {
    paddingHorizontal: 16, paddingVertical: 8,
    borderRadius: 999, borderWidth: 1.5, marginRight: 8,
  },
  pillText:       { fontSize: 13, fontWeight: '500', color: '#667085' },
  pillTextActive: { color: '#fff', fontWeight: '700' },

  resultCount: { fontSize: 12, color: '#98A2B3', marginHorizontal: 16, marginTop: 10, marginBottom: 4 },
  listContent: { paddingHorizontal: 16, paddingTop: 8 },

  card: {
    backgroundColor: '#fff', borderRadius: 18, marginBottom: 14, overflow: 'hidden',
    ...Platform.select({
      web:     { boxShadow: '0px 2px 10px rgba(0,0,0,0.07)' } as object,
      default: { shadowColor: '#000', shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.07, shadowRadius: 10, elevation: 3 },
    }),
  },
  cardBanner: { width: '100%', height: 180, alignItems: 'center', justifyContent: 'center' },
  cardBody:   { padding: 14 },

  catBadge: { alignSelf: 'flex-start', paddingHorizontal: 10, paddingVertical: 4, borderRadius: 999, marginBottom: 8 },
  catText:   { fontSize: 11, fontWeight: '700', letterSpacing: 0.3 },
  cardTitle: { fontSize: 15, fontWeight: '700', color: '#202020', lineHeight: 21, marginBottom: 5 },
  cardDesc:  { fontSize: 13, color: '#667085', lineHeight: 18, marginBottom: 10 },
  cardMeta:  { flexDirection: 'row', alignItems: 'center' },
  metaText:  { fontSize: 12, color: '#98A2B3', marginLeft: 4 },
  metaDot:   { fontSize: 12, color: '#98A2B3', marginHorizontal: 4 },

  readBtn: {
    flexDirection: 'row', alignItems: 'center',
    paddingHorizontal: 10, paddingVertical: 5,
    backgroundColor: '#EAF7ED', borderRadius: 999, gap: 4,
  },
  readBtnText: { fontSize: 12, fontWeight: '700', color: GREEN },

  empty:     { alignItems: 'center', paddingTop: 60 },
  emptyText: { fontSize: 15, color: '#98A2B3', marginTop: 12, textAlign: 'center' },
  retryBtn:  { marginTop: 8, paddingHorizontal: 24, paddingVertical: 10, backgroundColor: GREEN, borderRadius: 999 },
  retryText: { color: '#fff', fontWeight: '700', fontSize: 14 },
})
