import React, { useRef, useState } from 'react'
import {
  View, Text, Image, TouchableOpacity, StyleSheet,
  FlatList, Dimensions, StatusBar, Platform,
} from 'react-native'
import AsyncStorage from '@react-native-async-storage/async-storage'
import { Ionicons } from '@expo/vector-icons'
import { useSafeAreaInsets } from 'react-native-safe-area-context'


const { width } = Dimensions.get('window')
const BG         = '#F7FAF7'
const GREEN      = '#1e6b3e'
const MINT       = '#e8f5eb'

// ─── Slide data ──────────────────────────────────────────────────────────────
type SlideType = 'consult' | 'plan' | 'track'
const SLIDES: { key: string; type: SlideType; title: string; sub: string }[] = [
  {
    key: '1', type: 'consult',
    title: 'Healthy eating\nmade simple',
    sub: 'Personalized meal plans tailored to your goals, lifestyle and preferences.',
  },
  {
    key: '2', type: 'plan',
    title: 'Your plan,\nyour way',
    sub: 'Custom plans, easy tracking and smart reminders to keep you on track.',
  },
  {
    key: '3', type: 'track',
    title: 'Track. Improve.\nAchieve.',
    sub: 'Monitor your progress and see results that motivate you every day.',
  },
]

// ─── Illustrations ────────────────────────────────────────────────────────────
const CIRCLE = width * 0.72



function ConsultIllustration() {
  return (
    <View style={il.wrap}>
      <View style={il.circle} />
      <Image
        source={require('../../assets/salad-bowl.png')}
        style={{ width: CIRCLE * 1.10, height: CIRCLE * 1.10 }}
        resizeMode="contain"
      />
    </View>
  )
}

function PlanIllustration() {
  return (
    <View style={il.wrap}>
      <View style={il.circle} />
      <Image
        source={require('../../assets/phone-plan.png')}
        style={{ width: CIRCLE * 1.10, height: CIRCLE * 1.10 }}
        resizeMode="contain"
      />
    </View>
  )
}

function TrackIllustration() {
  return (
    <View style={il.wrap}>
      <View style={il.circle} />
      <Image
        source={require('../../assets/track-chart.png')}
        style={{ width: CIRCLE * 1.10, height: CIRCLE * 1.10 }}
        resizeMode="contain"
      />
    </View>
  )
}

function Illustration({ type }: { type: SlideType }) {
  if (type === 'consult') return <ConsultIllustration />
  if (type === 'plan')    return <PlanIllustration />
  return <TrackIllustration />
}

// ─── Main screen ─────────────────────────────────────────────────────────────
export default function WelcomeScreen({ onComplete }: { onComplete: () => void }) {
  const [index, setIndex] = useState(0)
  const listRef = useRef<FlatList>(null)
  const insets = useSafeAreaInsets()

  const onViewableItemsChanged = useRef(({ viewableItems }: any) => {
    if (viewableItems.length > 0 && viewableItems[0].index != null) {
      setIndex(viewableItems[0].index)
    }
  }).current
  const viewabilityConfig = useRef({ viewAreaCoveragePercentThreshold: 50 }).current

  async function finish() {
    await AsyncStorage.setItem('onboarding_complete', '1')
    onComplete()
  }

  function goTo(i: number) {
    listRef.current?.scrollToIndex({ index: i, animated: true })
    setIndex(i)
  }

  function next() {
    if (index < SLIDES.length - 1) goTo(index + 1)
    else finish()
  }

  function back() {
    if (index > 0) goTo(index - 1)
  }

  return (
    <View style={s.root}>
      <StatusBar barStyle="dark-content" backgroundColor={BG} />

      {/* Header */}
      <View style={[s.header, { paddingTop: Math.max(insets.top + 16, 48) }]}>
        <TouchableOpacity style={s.headerSide} onPress={back} activeOpacity={0.7} disabled={index === 0}>
          {index > 0 && (
            <View style={s.backBtn}>
              <Ionicons name="chevron-back" size={22} color="#006E1B" />
            </View>
          )}
        </TouchableOpacity>

        <Image
          source={require('../../assets/splash-logo.png')}
          style={s.headerLogo}
          resizeMode="contain"
        />

        <TouchableOpacity style={[s.headerSide, s.skipWrap]} onPress={finish} activeOpacity={0.7}>
          <Text style={s.skipText}>Skip</Text>
        </TouchableOpacity>
      </View>

      {/* Slides */}
      <FlatList
        ref={listRef}
        data={SLIDES}
        horizontal
        pagingEnabled
        scrollEnabled
        showsHorizontalScrollIndicator={false}
        keyExtractor={item => item.key}
        getItemLayout={(_, i) => ({ length: width, offset: width * i, index: i })}
        onViewableItemsChanged={onViewableItemsChanged}
        viewabilityConfig={viewabilityConfig}
        renderItem={({ item }) => (
          <View style={s.slide}>
            <Illustration type={item.type} />
            <Text style={s.title}>{item.title}</Text>
            <Text style={s.sub}>{item.sub}</Text>
          </View>
        )}
      />

      {/* Bottom */}
      <View style={s.bottom}>
        <TouchableOpacity style={s.nextBtn} onPress={next} activeOpacity={0.85}>
          <Text style={s.nextText}>{index === SLIDES.length - 1 ? 'Get Started' : 'Next'}</Text>
        </TouchableOpacity>

        <View style={s.dots}>
          {SLIDES.map((_, i) => (
            <TouchableOpacity key={i} onPress={() => goTo(i)} activeOpacity={0.7}>
              <View style={[s.dot, i === index && s.dotActive]} />
            </TouchableOpacity>
          ))}
        </View>
      </View>
    </View>
  )
}

// ─── Illustration styles ──────────────────────────────────────────────────────
const il = StyleSheet.create({
  wrap:   { width: CIRCLE, height: CIRCLE, alignItems: 'center', justifyContent: 'center' },
  circle: { position: 'absolute', width: CIRCLE, height: CIRCLE, borderRadius: CIRCLE / 2, backgroundColor: MINT },


})

// ─── Screen styles ────────────────────────────────────────────────────────────
const s = StyleSheet.create({
  root:  { flex: 1, backgroundColor: BG },

  header: {
    flexDirection: 'row', alignItems: 'center',
    paddingHorizontal: 16, paddingBottom: 8,
  },
  headerSide: { width: 64, alignItems: 'flex-start' },
  headerLogo: { flex: 1, height: 52 },
  skipWrap:  { alignItems: 'flex-end' },
  backBtn: {
    width: 38, height: 38, borderRadius: 19,
    backgroundColor: '#dff0e5',
    alignItems: 'center', justifyContent: 'center',
  },
  skipText: {
    fontSize: 14, fontWeight: '700', color: GREEN,
    backgroundColor: '#dff0e5', paddingHorizontal: 14, paddingVertical: 6,
    borderRadius: 20,
  },

  slide: {
    width,
    alignItems: 'center',
    paddingHorizontal: 28,
    paddingTop: 56,
    gap: 12,
  },
  title: {
    fontSize: 32,
    lineHeight: 36,
    fontWeight: '700',
    color: '#006E1B',
    textAlign: 'center',
    letterSpacing: -0.7,
    width: 260,
    marginTop: 24,
  },
  sub: {
    fontSize: 18,
    lineHeight: 26,
    fontWeight: '400',
    color: '#667085',
    textAlign: 'center',
    letterSpacing: -0.7,
    width: 287,
  },

  bottom: { paddingHorizontal: 24, paddingBottom: Platform.OS === 'ios' ? 36 : 24, gap: 20 },
  nextBtn: {
    width: 302,
    alignSelf: 'center',
    backgroundColor: '#006E1B',
    borderRadius: 9999,
    paddingVertical: 16,
    alignItems: 'center',
    ...(Platform.OS !== 'web' ? {
      shadowColor: '#2E7D32',
      shadowOffset: { width: 0, height: 4 },
      shadowOpacity: 0.08,
      shadowRadius: 20,
      elevation: 6,
    } : { boxShadow: '0px 4px 40px rgba(0,0,0,0.08)' } as object),
  },
  nextText: { fontSize: 18, lineHeight: 26, fontWeight: '700', color: '#fff' },

  dots: { flexDirection: 'row', justifyContent: 'center', gap: 8 },
  dot:  { width: 8, height: 8, borderRadius: 4, backgroundColor: '#c8d8c8' },
  dotActive: { width: 10, height: 10, borderRadius: 5, backgroundColor: GREEN },
})
