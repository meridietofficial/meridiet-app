import React, { useState, useEffect } from 'react'
import {
  View, Text, StyleSheet, ScrollView, TouchableOpacity,
  Platform, StatusBar, Image, ActivityIndicator,
} from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { Ionicons } from '@expo/vector-icons'
import type { NativeStackNavigationProp } from '@react-navigation/native-stack'
import type { RouteProp } from '@react-navigation/native'
import type { UserStackParamList } from '../../navigation/types'
import blogApi, { type BlogBlock, type BlogDetail } from '../../api/blogApi'

type Props = {
  navigation: NativeStackNavigationProp<UserStackParamList, 'BlogPost'>
  route:      RouteProp<UserStackParamList, 'BlogPost'>
}

const GREEN    = '#006E1B'
const LIGHT_BG = '#EAF7ED'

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
  return new Date(iso).toLocaleDateString('en-IN', { day: 'numeric', month: 'long', year: 'numeric' })
}

/* ── Block renderers ── */

function BlockP({ text }: { text: string }) {
  return <Text style={b.p}>{text}</Text>
}

function BlockH2({ text }: { text: string }) {
  return <Text style={b.h2}>{text}</Text>
}

function BlockH3({ text }: { text: string }) {
  return <Text style={b.h3}>{text}</Text>
}

function BlockList({ items, variant }: { items: string[]; variant?: string }) {
  if (variant === 'boxed') {
    return (
      <View style={b.boxedList}>
        {items.map((item, i) => (
          <View key={i} style={b.boxedItem}>
            <Text style={b.boxedText}>{item}</Text>
          </View>
        ))}
      </View>
    )
  }
  return (
    <View style={b.bulletList}>
      {items.map((item, i) => (
        <View key={i} style={b.bulletRow}>
          <View style={b.bullet} />
          <Text style={b.bulletText}>{item}</Text>
        </View>
      ))}
    </View>
  )
}

function BlockSteps({ items }: { items: Array<{ title: string; text: string }> }) {
  return (
    <View style={b.steps}>
      {items.map((step, i) => (
        <View key={i} style={b.stepRow}>
          <View style={b.stepNumWrap}>
            <Text style={b.stepNum}>{i + 1}</Text>
          </View>
          <View style={b.stepBody}>
            <Text style={b.stepTitle}>{step.title}</Text>
            <Text style={b.stepText}>{step.text}</Text>
          </View>
        </View>
      ))}
    </View>
  )
}

function BlockCta({ heading, text }: { heading: string; text: string }) {
  return (
    <View style={b.cta}>
      <Text style={b.ctaHeading}>{heading}</Text>
      <Text style={b.ctaText}>{text}</Text>
    </View>
  )
}

function BlockFaq({ items }: { items: Array<{ q: string; a: string }> }) {
  const [open, setOpen] = useState<number | null>(null)
  return (
    <View style={b.faq}>
      <Text style={b.faqTitle}>Frequently Asked Questions</Text>
      {items.map((item, i) => (
        <TouchableOpacity
          key={i}
          style={[b.faqItem, open === i && b.faqItemOpen]}
          onPress={() => setOpen(open === i ? null : i)}
          activeOpacity={0.8}
        >
          <View style={b.faqQ}>
            <Text style={b.faqQText}>{item.q}</Text>
            <Ionicons name={open === i ? 'chevron-up' : 'chevron-down'} size={16} color={GREEN} />
          </View>
          {open === i && <Text style={b.faqA}>{item.a}</Text>}
        </TouchableOpacity>
      ))}
    </View>
  )
}

function RenderBlock({ block }: { block: BlogBlock }) {
  switch (block.type) {
    case 'p':     return <BlockP text={block.text} />
    case 'h2':    return <BlockH2 text={block.text} />
    case 'h3':    return <BlockH3 text={block.text} />
    case 'list':  return <BlockList items={block.items} variant={block.variant} />
    case 'steps': return <BlockSteps items={block.items} />
    case 'cta':   return <BlockCta heading={block.heading} text={block.text} />
    case 'faq':   return <BlockFaq items={block.items} />
    default:      return null
  }
}

export default function BlogPostScreen({ navigation, route }: Props) {
  const insets = useSafeAreaInsets()
  const [post,    setPost]    = useState<BlogDetail | null>(null)
  const [loading, setLoading] = useState(true)
  const [error,   setError]   = useState('')

  useEffect(() => {
    blogApi.getBySlug(route.params.slug)
      .then(res => setPost(res.data ?? null))
      .catch(() => setError('Article not found.'))
      .finally(() => setLoading(false))
  }, [route.params.slug])

  if (loading) {
    return (
      <View style={[s.root, { paddingTop: insets.top, alignItems: 'center', justifyContent: 'center' }]}>
        <ActivityIndicator size="large" color={GREEN} />
      </View>
    )
  }

  if (error || !post) {
    return (
      <View style={[s.root, { paddingTop: insets.top, alignItems: 'center', justifyContent: 'center' }]}>
        <Text style={{ color: '#667085' }}>{error || 'Article not found.'}</Text>
        <TouchableOpacity onPress={() => navigation.goBack()} style={{ marginTop: 12 }}>
          <Text style={{ color: GREEN, fontWeight: '700' }}>Go Back</Text>
        </TouchableOpacity>
      </View>
    )
  }

  const color = categoryColor(post.category)

  return (
    <View style={[s.root, { paddingTop: insets.top }]}>
      <StatusBar barStyle="dark-content" backgroundColor="#fff" />

      {/* Header */}
      <View style={s.header}>
        <TouchableOpacity style={s.backBtn} onPress={() => navigation.goBack()} activeOpacity={0.7}>
          <Ionicons name="arrow-back" size={22} color="#202020" />
        </TouchableOpacity>
        <Text style={s.headerTitle} numberOfLines={1}>Article</Text>
        <View style={{ width: 40 }} />
      </View>

      <ScrollView
        style={s.scroll}
        contentContainerStyle={[s.scrollContent, { paddingBottom: insets.bottom + 40 }]}
        showsVerticalScrollIndicator={false}
      >
        {/* Hero */}
        <View style={[s.hero, { backgroundColor: color + '15' }]}>
          {post.cover_image_url && (
            <Image source={{ uri: post.cover_image_url }} style={s.coverImage} resizeMode="cover" />
          )}
          <View style={s.heroText}>
            <View style={[s.catBadge, { backgroundColor: color + '20' }]}>
              <Text style={[s.catText, { color }]}>{post.category}</Text>
            </View>
            <Text style={s.postTitle}>{post.title}</Text>
            <View style={s.metaRow}>
              <Ionicons name="person-outline" size={13} color="#667085" />
              <Text style={s.metaText}>{post.author}</Text>
              <Text style={s.metaDot}>·</Text>
              <Ionicons name="time-outline" size={13} color="#667085" />
              <Text style={s.metaText}>{post.read_time}</Text>
              <Text style={s.metaDot}>·</Text>
              <Text style={s.metaText}>{formatDate(post.date)}</Text>
            </View>
            <Text style={s.postDesc}>{post.description}</Text>
          </View>
        </View>

        {/* Content */}
        <View style={s.content}>
          {post.content.map((block, i) => (
            <RenderBlock key={i} block={block} />
          ))}
        </View>
      </ScrollView>
    </View>
  )
}

/* ── Screen styles ── */
const s = StyleSheet.create({
  root:   { flex: 1, backgroundColor: '#F7FAF7' },
  scroll: { flex: 1 },
  scrollContent: { },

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
  headerTitle: { fontSize: 17, fontWeight: '700', color: '#202020', flex: 1, textAlign: 'center' },

  hero: {
    paddingBottom: 20,
  },
  coverImage: {
    width: '100%',
    height: 210,
  },
  heroText: {
    paddingHorizontal: 20, paddingTop: 20,
  },
  catBadge: {
    alignSelf: 'flex-start', paddingHorizontal: 12, paddingVertical: 4,
    borderRadius: 999, marginBottom: 12,
  },
  catText:   { fontSize: 12, fontWeight: '700' },
  postTitle: { fontSize: 24, fontWeight: '800', color: '#174D2B', lineHeight: 32, letterSpacing: -0.5, marginBottom: 12 },
  metaRow:   { flexDirection: 'row', alignItems: 'center', flexWrap: 'wrap', gap: 5, marginBottom: 12 },
  metaText:  { fontSize: 12, color: '#667085' },
  metaDot:   { fontSize: 12, color: '#98A2B3' },
  postDesc:  { fontSize: 14, color: '#667085', lineHeight: 21 },

  content: { paddingHorizontal: 20, paddingTop: 8 },
})

/* ── Block styles ── */
const b = StyleSheet.create({
  p:  { fontSize: 15, color: '#344054', lineHeight: 24, marginBottom: 14 },
  h2: { fontSize: 20, fontWeight: '800', color: '#174D2B', marginTop: 24, marginBottom: 10, lineHeight: 26 },
  h3: { fontSize: 17, fontWeight: '700', color: '#202020', marginTop: 16, marginBottom: 8 },

  bulletList: { marginBottom: 14 },
  bulletRow:  { flexDirection: 'row', marginBottom: 8, alignItems: 'flex-start' },
  bullet: {
    width: 7, height: 7, borderRadius: 3.5,
    backgroundColor: GREEN, marginTop: 8, marginRight: 10, flexShrink: 0,
  },
  bulletText: { flex: 1, fontSize: 15, color: '#344054', lineHeight: 23 },

  boxedList: { marginBottom: 14, gap: 8 },
  boxedItem: {
    backgroundColor: '#EAF7ED', borderRadius: 10,
    paddingHorizontal: 14, paddingVertical: 10,
    borderLeftWidth: 3, borderLeftColor: GREEN,
  },
  boxedText: { fontSize: 14, color: '#344054', lineHeight: 20 },

  steps:      { marginBottom: 14 },
  stepRow: {
    flexDirection: 'row', marginBottom: 14,
    alignItems: 'flex-start',
  },
  stepNumWrap: {
    width: 30, height: 30, borderRadius: 15,
    backgroundColor: GREEN, alignItems: 'center', justifyContent: 'center',
    marginRight: 12, flexShrink: 0, marginTop: 2,
  },
  stepNum:   { fontSize: 14, fontWeight: '800', color: '#fff' },
  stepBody:  { flex: 1 },
  stepTitle: { fontSize: 15, fontWeight: '700', color: '#202020', marginBottom: 4 },
  stepText:  { fontSize: 14, color: '#667085', lineHeight: 21 },

  cta: {
    backgroundColor: '#EAF7ED', borderRadius: 16,
    padding: 18, marginBottom: 20, marginTop: 8,
    borderWidth: 1, borderColor: '#B7DFBB',
  },
  ctaHeading: { fontSize: 16, fontWeight: '800', color: '#174D2B', marginBottom: 6 },
  ctaText:    { fontSize: 14, color: '#344054', lineHeight: 21 },

  faq:      { marginBottom: 8 },
  faqTitle: { fontSize: 17, fontWeight: '800', color: '#202020', marginBottom: 12, marginTop: 8 },
  faqItem: {
    backgroundColor: '#fff', borderRadius: 14,
    padding: 14, marginBottom: 8,
    borderWidth: 1.5, borderColor: '#E4E7EC',
  },
  faqItemOpen: { borderColor: GREEN },
  faqQ: { flexDirection: 'row', alignItems: 'flex-start', justifyContent: 'space-between', gap: 10 },
  faqQText: { flex: 1, fontSize: 14, fontWeight: '600', color: '#202020', lineHeight: 20 },
  faqA: { fontSize: 14, color: '#667085', lineHeight: 21, marginTop: 10 },
})
