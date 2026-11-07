import React from 'react'
import {
  View, Text, StyleSheet, TouchableOpacity,
  StatusBar, Image, Platform,
} from 'react-native'
import { Ionicons } from '@expo/vector-icons'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import type { NativeStackNavigationProp } from '@react-navigation/native-stack'
import type { RouteProp } from '@react-navigation/native'
import type { AuthStackParamList } from '../../navigation/types'

type Props = {
  navigation: NativeStackNavigationProp<AuthStackParamList, 'RegistrationComplete'>
  route: RouteProp<AuthStackParamList, 'RegistrationComplete'>
}

const BG       = '#F7FAF7'
const GREEN    = '#006E1B'
const DARK_GRN = '#174D2B'
const MINT     = '#E8F5EB'

const FEATURES = [
  { icon: 'hardware-chip-outline' as const, label: 'AI-Powered\nDiet Plans' },
  { icon: 'person-outline'        as const, label: 'Expert\nDietitians' },
  { icon: 'nutrition-outline'     as const, label: 'Personalized\nNutrition' },
  { icon: 'bar-chart-outline'     as const, label: 'Track Your\nProgress' },
]

export default function RegistrationCompleteScreen({ navigation, route }: Props) {
  const insets = useSafeAreaInsets()
  const { role } = route.params

  return (
    <View style={s.root}>
      <StatusBar barStyle="dark-content" backgroundColor={BG} />

      <Image
        source={require('../../../assets/welcome-deco-bottom.png')}
        style={[s.decoBottom, { pointerEvents: 'none' }]}
        resizeMode="contain"
      />

      {/* Tagline — bottom-right, matches RoleSelectionScreen */}
      <View style={[s.taglineWrap, { pointerEvents: 'none' }]}>
        <Text style={s.taglineText}>BETTER{'\n'}NUTRITION{'\n'}BRIGHTER DAYS</Text>
        <View style={s.taglineLine} />
      </View>

      {/* "You're One Step Closer..." — top-right image tag */}
      <Image
        source={require('../../../assets/step-closer-tag.png')}
        style={s.stepTag}
        resizeMode="contain"
        pointerEvents="none"
      />

      {/* Header — logo centered, same as RoleSelectionScreen */}
      <View style={[s.header, { paddingTop: Math.max(insets.top + 16, 48) }]}>
        <View style={s.headerSide} />
        <Image
          source={require('../../../assets/splash-logo.png')}
          style={s.logo}
          resizeMode="contain"
        />
        <View style={s.headerSide} />
      </View>

      {/* Body */}
      <View style={[s.body, { paddingBottom: Math.max(insets.bottom + 12, 20) }]}>

        {/* Center illustration */}
        <Image
          source={require('../../../assets/registration-complete.png')}
          style={s.illustration}
          resizeMode="contain"
        />

        {/* Text + card + CTA grouped tightly */}
        <View style={s.contentGroup}>
          <View style={s.textGroup}>
            <Text style={s.title}>All Set!</Text>
            <Text style={s.subtitle}>Your profile is complete.</Text>
            <Text style={s.desc}>We're ready to create your personalized diet plan.</Text>
          </View>

          {/* Feature icons card */}
          <View style={s.featCard}>
            {FEATURES.map((f, i) => (
              <View key={i} style={s.featItem}>
                <View style={s.featIconWrap}>
                  <Ionicons name={f.icon} size={22} color={GREEN} />
                </View>
                <Text style={s.featLabel}>{f.label}</Text>
              </View>
            ))}
          </View>

          {/* CTA + footnote */}
          <View style={s.bottomGroup}>
            <TouchableOpacity
              style={s.btn}
              activeOpacity={0.85}
              onPress={() => navigation.navigate('Login', { role })}
            >
              <Text style={s.btnText}>Go to My Dashboard  →</Text>
            </TouchableOpacity>

            <Text style={s.footNote}>You can always update your details later from Settings.</Text>
          </View>
        </View>

      </View>
    </View>
  )
}

const s = StyleSheet.create({
  root: { flex: 1, backgroundColor: BG, overflow: 'hidden' },

  decoBottom: {
    position: 'absolute', bottom: 0, left: -20,
    width: 200, height: 220, zIndex: 0,
  },

  /* Floating tag top-right */
  stepTag: {
    position: 'absolute',
    top: -10,
    right: -30,
    zIndex: 2,
    width: 220,
    height: 220,
  },

  taglineWrap: {
    position: 'absolute',
    bottom: 120,
    right: 24,
    alignItems: 'flex-end',
    zIndex: 1,
  },
  taglineText: {
    width: 86,
    fontSize: 12,
    fontWeight: '400',
    color: GREEN,
    textAlign: 'right',
    letterSpacing: -0.7,
    lineHeight: 14,
  },
  taglineLine: {
    marginTop: 5,
    width: 40,
    height: 2,
    backgroundColor: GREEN,
    borderRadius: 2,
  },

  /* Header — identical to RoleSelectionScreen */
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingBottom: 8,
    zIndex: 1,
  },
  headerSide: { width: 52 },
  logo: { flex: 1, height: 52 },

  /* Body */
  body: {
    flex: 1,
    paddingHorizontal: 24,
    alignItems: 'center',
    justifyContent: 'flex-start',
    gap: 16,
    paddingTop: 8,
    zIndex: 1,
  },

  illustration: {
    width: 300,
    height: 185,
  },

  contentGroup: {
    width: '100%',
    alignItems: 'center',
    gap: 14,
  },

  textGroup: {
    alignItems: 'center',
    gap: 4,
  },

  title: {
    fontFamily: 'Inter',
    fontSize: 32,
    fontWeight: '700',
    lineHeight: 36,
    letterSpacing: -0.7,
    textAlign: 'center',
    color: '#174D2B',
  },
  subtitle: {
    fontFamily: 'Inter',
    fontSize: 22,
    fontWeight: '600',
    lineHeight: 26,
    letterSpacing: -0.7,
    textAlign: 'center',
    color: '#1FAF38',
  },
  desc: {
    fontFamily: 'Inter',
    fontSize: 14,
    fontWeight: '500',
    lineHeight: 24,
    letterSpacing: -0.7,
    textAlign: 'center',
    color: '#667085',
  },

  featCard: {
    width: '100%',
    backgroundColor: '#fff',
    borderRadius: 18,
    paddingVertical: 12,
    paddingHorizontal: 8,
    flexDirection: 'row',
    justifyContent: 'space-around',
    borderWidth: 1,
    borderColor: '#E5EAE6',
    ...(Platform.OS !== 'web' ? {
      shadowColor: '#000',
      shadowOffset: { width: 0, height: 2 },
      shadowOpacity: 0.06,
      shadowRadius: 8,
      elevation: 3,
    } : { boxShadow: '0px 2px 8px rgba(0,0,0,0.06)' } as object),
  },
  featItem: { alignItems: 'center', gap: 6, flex: 1 },
  featIconWrap: {
    width: 44, height: 44, borderRadius: 22,
    backgroundColor: MINT,
    alignItems: 'center', justifyContent: 'center',
  },
  featLabel: {
    fontSize: 10,
    color: '#4A5568',
    textAlign: 'center',
    lineHeight: 14,
    fontWeight: '500',
  },

  btn: {
    width: '100%',
    height: 56,
    borderRadius: 9999,
    backgroundColor: DARK_GRN,
    alignItems: 'center',
    justifyContent: 'center',
    ...(Platform.OS !== 'web' ? {
      shadowColor: '#174D2B',
      shadowOffset: { width: 0, height: 4 },
      shadowOpacity: 0.25,
      shadowRadius: 16,
      elevation: 6,
    } : { boxShadow: '0px 4px 16px rgba(23,77,43,0.25)' } as object),
  },
  btnText: { fontSize: 17, fontWeight: '700', color: '#fff', letterSpacing: 0.2 },

  bottomGroup: {
    width: '100%',
    alignItems: 'center',
    gap: 10,
  },
  footNote: {
    fontFamily: 'Inter',
    fontSize: 12,
    fontWeight: '400',
    lineHeight: 22,
    letterSpacing: -0.7,
    textAlign: 'center',
    color: '#667085',
  },
})
