import React, { useState, useEffect, useCallback } from 'react'
import {
  View, Text, StyleSheet, ScrollView, TouchableOpacity,
  Image, Platform, StatusBar, useWindowDimensions,
} from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { useFocusEffect } from '@react-navigation/native'
import { Ionicons } from '@expo/vector-icons'
import { useAuth } from '../../context/AuthContext'
import type { BottomTabNavigationProp } from '@react-navigation/bottom-tabs'
import type { NativeStackNavigationProp } from '@react-navigation/native-stack'
import type { UserTabParamList, UserStackParamList } from '../../navigation/types'
import blogApi, { type BlogSummary } from '../../api/blogApi'
import apiClient from '../../api/client'
import ENDPOINTS from '../../api/endpoints'

type Props = {
  navigation: BottomTabNavigationProp<UserTabParamList, 'Home'>
}

type IconName = React.ComponentProps<typeof Ionicons>['name']

const GREEN    = '#006E1B'
const LIGHT_BG = '#EAF7ED'

const QUICK_ACTIONS: { img: ReturnType<typeof require>; label: string; sub: string; tab: keyof UserTabParamList; stackScreen?: keyof UserStackParamList }[] = [
  { img: require('../../../assets/qa-diet-plan.png'), label: 'AI Diet plan',      sub: 'Get your\npersonalized plan',  tab: 'DietPlan', stackScreen: 'DietForm' },
  { img: require('../../../assets/qa-consult.png'),   label: 'Consult Dietitian', sub: '1-on-1 online\nconsultation',  tab: 'Consult'  },
  { img: require('../../../assets/qa-track.png'),     label: 'Track Progress',    sub: 'Monitor your\nhealth journey', tab: 'DietPlan' },
  // { img: require('../../../assets/qa-learn.png'),     label: 'Learn & Grow',        sub: 'Tips, articles\nand resources', tab: 'Profile'  },
]

const TOOLS: { icon: IconName; label: string; sub: string; screen: keyof UserStackParamList }[] = [
  { icon: 'calculator-outline', label: 'BMI Calculator',     sub: 'Know where you stand and get recommended', screen: 'BMICalculator'     },
  { icon: 'nutrition-outline',  label: 'Calorie Calculator', sub: 'Find your daily calorie needs',            screen: 'CalorieCalculator' },
]

const BLOG_CARD_BG = [
  '#C8E6C9', '#B3D9FF', '#FFE0B2', '#F8BBD0', '#D1C4E9',
  '#B2EBF2', '#DCEDC8', '#FFE0B2', '#F0F4C3', '#FFCCBC',
]
export default function HomeScreen({ navigation }: Props) {
  const { user }   = useAuth()
  const insets     = useSafeAreaInsets()
  const { width }  = useWindowDimensions()
  const firstName  = user?.full_name?.split(' ')[0] ?? 'there'
  const stackNav   = navigation.getParent<NativeStackNavigationProp<UserStackParamList>>()
  const [homeBlogs, setHomeBlogs]     = useState<BlogSummary[]>([])
  const [unreadCount, setUnreadCount] = useState(0)

  useEffect(() => {
    blogApi.list().then(res => setHomeBlogs((res.data ?? []).slice(0, 10))).catch(() => {})
  }, [])

  useFocusEffect(useCallback(() => {
    apiClient.apiGet<{ success: true; data: { count: number } }>(ENDPOINTS.user.notificationsUnread)
      .then(res => setUnreadCount(res.data?.count ?? 0))
      .catch(() => {})
  }, []))

  const heroImgW  = width * 0.52
  const heroImgH  = heroImgW * (150.32 / 216.49)
  const apptImgH  = 100
  const apptImgW  = Math.round(apptImgH * 1.55)

  return (
    <View style={[s.root, { paddingTop: insets.top }]}>
      <StatusBar barStyle="dark-content" backgroundColor="#F7FAF7" />

      {/* ── Header ── */}
      <View style={s.header}>
        <Image
          source={require('../../../assets/splash-logo.png')}
          style={s.logo}
          resizeMode="contain"
        />
        <View style={s.headerRight}>
          <TouchableOpacity
            style={s.headerBtn}
            activeOpacity={0.7}
            onPress={() => stackNav?.navigate('Notifications')}
          >
            <Ionicons name="notifications-outline" size={22} color="#202020" />
            {unreadCount > 0 && <View style={s.notifBadge} />}
          </TouchableOpacity>
          {/* <TouchableOpacity style={s.headerBtn} activeOpacity={0.7}>
            <Ionicons name="menu-outline" size={24} color="#202020" />
          </TouchableOpacity> */}
        </View>
      </View>

      {/* ── Main scroll ── */}
      <ScrollView
        style={s.scrollView}
        contentContainerStyle={[s.scrollContent, { paddingBottom: insets.bottom + 140 }]}
        showsVerticalScrollIndicator={false}
        showsHorizontalScrollIndicator={false}
        bounces={false}
        alwaysBounceVertical={false}
        alwaysBounceHorizontal={false}
        overScrollMode="never"
      >

        {/* Hero Card */}
        <View style={[s.heroCard, { marginTop: 16 }]}>
          <Image
            source={require('../../../assets/diet-plan-illus.png')}
            style={{ width: heroImgW, height: heroImgH, position: 'absolute', bottom: 0, right: 0 }}
            resizeMode="contain"
          />
          <View style={s.heroLeft}>
            <Text style={s.heroTitle}>Your{'\n'}Personalized{'\n'}Diet Plan</Text>
            <Text style={s.heroSub}>Eat better. Feel stronger.{'\n'}Live healthier.</Text>
            <TouchableOpacity
              style={s.heroBtn}
              onPress={() => stackNav?.navigate('DietForm')}
              activeOpacity={0.85}
            >
              <Text style={s.heroBtnText}>Get Your Plan  →</Text>
            </TouchableOpacity>
          </View>
        </View>

        {/* Quick Actions */}
        <View style={s.actionRow}>
          {QUICK_ACTIONS.map(a => (
            <TouchableOpacity
              key={a.label}
              style={s.actionCard}
              onPress={() => a.stackScreen ? stackNav?.navigate(a.stackScreen) : navigation.navigate(a.tab)}
              activeOpacity={0.82}
            >
              <Image source={a.img} style={s.actionIcon} resizeMode="contain" />
              <Text style={s.actionLabel} numberOfLines={2}>{a.label}</Text>
              <Text style={s.actionSub} numberOfLines={2}>{a.sub}</Text>
            </TouchableOpacity>
          ))}
        </View>

        {/* Book Appointment Banner */}
        <View style={s.apptCard}>
          <Image
            source={require('../../../assets/appt-illus.png')}
            style={{ width: apptImgW, height: apptImgH, position: 'absolute', bottom: -5, right: 0 }}
            resizeMode="contain"
          />
          <View style={s.apptLeft}>
            <Text style={s.apptTitle}>Book Your Appointment</Text>
            <Text style={s.apptSub} numberOfLines={2}>
              Consult with certified dietitians and get{'\n'}personalized nutrition advice.
            </Text>
            <TouchableOpacity
              style={s.apptBtn}
              onPress={() => navigation.navigate('Consult')}
              activeOpacity={0.85}
            >
              <Text style={s.apptBtnText}>Book Now</Text>
            </TouchableOpacity>
          </View>
        </View>

        {/* Popular Tools */}
        <View style={s.section}>
          <View style={s.sectionHeader}>
            <Text style={s.sectionTitle}>Popular Tools</Text>
            {/* <TouchableOpacity activeOpacity={0.7}>
              <Text style={s.viewAll}>View All  →</Text>
            </TouchableOpacity> */}
          </View>
          {TOOLS.map((t, i) => (
            <TouchableOpacity
              key={t.label}
              style={[s.toolCard, i < TOOLS.length - 1 && { marginBottom: 10 }]}
              onPress={() => stackNav?.navigate(t.screen)}
              activeOpacity={0.82}
            >
              <View style={s.toolIconWrap}>
                <Ionicons name={t.icon} size={26} color={GREEN} />
              </View>
              <View style={s.toolText}>
                <Text style={s.toolLabel}>{t.label}</Text>
                <Text style={s.toolSub}>{t.sub}</Text>
              </View>
              <View style={s.toolArrow}>
                <Ionicons name="chevron-forward" size={16} color={GREEN} />
              </View>
            </TouchableOpacity>
          ))}
        </View>

        {/* Latest from Blog */}
        <View style={s.section}>
          <View style={s.sectionHeader}>
            <Text style={s.sectionTitle}>Latest from Our Blog</Text>
            <TouchableOpacity onPress={() => stackNav?.navigate('BlogList')} activeOpacity={0.7}>
              <Text style={s.viewAll}>View All  →</Text>
            </TouchableOpacity>
          </View>
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            showsVerticalScrollIndicator={false}
            bounces={false}
            overScrollMode="never"
            nestedScrollEnabled
            contentContainerStyle={{ paddingBottom: 6 }}
          >
            {homeBlogs.map((post, i) => (
              <TouchableOpacity
                key={post.slug}
                style={[s.blogCard, { marginRight: 12 }]}
                onPress={() => stackNav?.navigate('BlogPost', { slug: post.slug })}
                activeOpacity={0.85}
              >
                <View style={s.blogCardInner}>
                  {post.cover_image_url ? (
                    <Image source={{ uri: post.cover_image_url }} style={s.blogImg} resizeMode="cover" />
                  ) : (
                    <View style={[s.blogImg, { backgroundColor: BLOG_CARD_BG[i % BLOG_CARD_BG.length] }]} />
                  )}
                  <Text style={s.blogTitle} numberOfLines={2}>{post.title}</Text>
                  <Text style={s.blogMeta}>{post.read_time}</Text>
                </View>
              </TouchableOpacity>
            ))}
          </ScrollView>
        </View>

      </ScrollView>
    </View>
  )
}

const s = StyleSheet.create({
  root:       { flex: 1, backgroundColor: '#F7FAF7', overflow: 'hidden' },
  scrollView: { flex: 1 },
  scrollContent: {},

  /* Header */
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: '#F7FAF7',
    paddingHorizontal: 20,
    paddingVertical: 12,
  },
  logo:        { width: 130, height: 40 },
  headerRight: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  headerBtn: {
    width: 40, height: 40, borderRadius: 20,
    backgroundColor: '#F5FAF6',
    alignItems: 'center', justifyContent: 'center',
  },
  notifBadge: {
    position: 'absolute', top: 8, right: 8,
    width: 8, height: 8, borderRadius: 4,
    backgroundColor: '#DC3545',
    borderWidth: 1.5, borderColor: '#fff',
  },

  /* Hero */
  heroCard: {
    marginHorizontal: 16,
    marginBottom: 16,
    backgroundColor: LIGHT_BG,
    borderRadius: 24,
    flexDirection: 'row',
    alignItems: 'stretch',
    overflow: 'hidden',
    height: 193,
    paddingTop: 25,
    paddingRight: 24,
    paddingBottom: 24,
    paddingLeft: 24,
    ...Platform.select({
      web:     { boxShadow: '0px 2px 12px rgba(0,0,0,0.06)' } as object,
      default: { shadowColor: '#000', shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.06, shadowRadius: 12, elevation: 3 },
    }),
  },
  heroLeft: { flex: 1, justifyContent: 'space-between' },
  heroTitle: {
    fontSize: 26, lineHeight: 30,
    fontWeight: '600',
    color: '#174D2B',
    letterSpacing: -0.7,
  },
  heroSub: {
    fontSize: 12, lineHeight: 17,
    color: '#667085',
    fontWeight: '500',
  },
  heroBtn: {
    alignSelf: 'flex-start',
    backgroundColor: GREEN,
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 999,
    ...Platform.select({
      web:     { boxShadow: '0px 4px 16px rgba(0,110,27,0.25)' } as object,
      default: { shadowColor: GREEN, shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.25, shadowRadius: 10, elevation: 4 },
    }),
  },
  heroBtnText: { fontSize: 13, fontWeight: '700', color: '#fff' },

  /* Quick Actions */
  actionRow: {
    flexDirection: 'row',
    marginHorizontal: 16,
    marginBottom: 16,
    gap: 8,
  },
  actionCard: {
    flex: 1,
    backgroundColor: '#fff',
    borderRadius: 14,
    paddingVertical: 12,
    paddingHorizontal: 6,
    alignItems: 'center',
    ...Platform.select({
      web:     { boxShadow: '0px 2px 10px rgba(0,0,0,0.06)' } as object,
      default: { shadowColor: '#000', shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.06, shadowRadius: 8, elevation: 2 },
    }),
  },
  actionIcon: {
    width: 48, height: 48,
    marginBottom: 6,
  },
  actionLabel: { fontSize: 10, fontWeight: '400', color: '#202020', textAlign: 'center', lineHeight: 14, letterSpacing: -0.7, marginBottom: 2 },
  actionSub:   { fontSize: 9,  color: '#667085', textAlign: 'center', lineHeight: 13 },

  /* Appointment Banner */
  apptCard: {
    marginHorizontal: 16,
    marginBottom: 16,
    backgroundColor: LIGHT_BG,
    borderRadius: 20,
    flexDirection: 'row',
    alignItems: 'stretch',
    overflow: 'hidden',
    minHeight: 140,
    ...Platform.select({
      web:     { boxShadow: '0px 2px 12px rgba(0,0,0,0.06)' } as object,
      default: { shadowColor: '#000', shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.06, shadowRadius: 12, elevation: 3 },
    }),
  },
  apptLeft:    { flex: 1, padding: 18, justifyContent: 'flex-start' },
  apptTitle: {
    fontSize: 26, lineHeight: 30,
    fontWeight: '600',
    color: '#174D2B',
    letterSpacing: -0.7,
    marginBottom: 4,
  },
  apptSub: {
    fontSize: 12, lineHeight: 14,
    color: '#667085',
    fontWeight: '400',
    letterSpacing: -0.7,
    marginBottom: 10,
  },
  apptBtn: {
    alignSelf: 'flex-start',
    backgroundColor: GREEN,
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 999,
    ...Platform.select({
      web:     { boxShadow: '0px 4px 16px rgba(0,110,27,0.25)' } as object,
      default: { shadowColor: GREEN, shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.25, shadowRadius: 10, elevation: 4 },
    }),
  },
  apptBtnText: { fontSize: 13, fontWeight: '700', color: '#fff' },

  /* Section */
  section: { marginHorizontal: 16, marginBottom: 16 },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 12,
  },
  sectionTitle: { fontSize: 20, fontWeight: '800', color: '#202020' },
  viewAll:      { fontSize: 13, fontWeight: '700', color: GREEN },

  /* Tools */
  toolCard: {
    backgroundColor: LIGHT_BG,
    borderRadius: 16,
    flexDirection: 'row',
    alignItems: 'center',
    padding: 16,
    gap: 14,
    ...Platform.select({
      web:     { boxShadow: '0px 2px 8px rgba(0,0,0,0.05)' } as object,
      default: { shadowColor: '#000', shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.05, shadowRadius: 8, elevation: 2 },
    }),
  },
  toolIconWrap: {
    width: 48, height: 48, borderRadius: 14,
    backgroundColor: '#fff',
    alignItems: 'center', justifyContent: 'center',
  },
  toolText:  { flex: 1 },
  toolLabel: { fontSize: 15, fontWeight: '700', color: '#202020', marginBottom: 2 },
  toolSub:   { fontSize: 12, color: '#667085', lineHeight: 16 },
  toolArrow: {
    width: 32, height: 32, borderRadius: 16,
    backgroundColor: '#fff',
    alignItems: 'center', justifyContent: 'center',
  },

  /* Blog */
  blogCard: {
    width: 165,
    borderRadius: 16,
    backgroundColor: '#fff',
    ...Platform.select({
      web:     { boxShadow: '0px 2px 8px rgba(0,0,0,0.06)' } as object,
      default: { shadowColor: '#000', shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.06, shadowRadius: 8, elevation: 2 },
    }),
  },
  /* Inner layer clips image to rounded corners without touching the outer shadow */
  blogCardInner: {
    borderRadius: 16,
    overflow: 'hidden',
    backgroundColor: '#fff',
  },
  blogImg:   { width: '100%', height: 105 },
  blogTitle: { fontSize: 12, fontWeight: '600', color: '#202020', paddingHorizontal: 10, paddingTop: 8, lineHeight: 17 },
  blogMeta:  { fontSize: 11, color: '#98A2B3', paddingHorizontal: 10, paddingBottom: 10, marginTop: 4 },
})
