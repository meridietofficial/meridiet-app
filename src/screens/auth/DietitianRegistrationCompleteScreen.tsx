import React from 'react'
import {
  View, Text, StyleSheet, TouchableOpacity,
  ScrollView, Image, StatusBar, Platform,
} from 'react-native'
import { Ionicons } from '@expo/vector-icons'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import type { NativeStackNavigationProp } from '@react-navigation/native-stack'
import type { AuthStackParamList } from '../../navigation/types'

type Props = {
  navigation: NativeStackNavigationProp<AuthStackParamList, 'DietitianRegistrationComplete'>
}

const BG       = '#F7FAF7'
const GREEN    = '#006E1B'
const DARK_GRN = '#174D2B'
const GRAY     = '#667085'

const FEATURES = [
  { icon: 'people-outline',        title: 'Client Management', desc: 'Manage and grow\nyour client base'    },
  { icon: 'document-text-outline', title: 'AI Diet Plan Tools', desc: 'Evidence-based\ntools and resources' },
  { icon: 'eye-outline',           title: 'Profile Visibility', desc: 'Get discovered by\nmore clients'     },
  { icon: 'headset-outline',       title: 'Priority Support',   desc: 'Dedicated support\nteam'             },
] as const

export default function DietitianRegistrationCompleteScreen({ navigation }: Props) {
  const insets = useSafeAreaInsets()

  return (
    <View style={[s.root, { paddingTop: insets.top }]}>
      <StatusBar barStyle="dark-content" backgroundColor={BG} />

      <ScrollView
        contentContainerStyle={[s.scroll, { paddingBottom: Math.max(insets.bottom + 100, 110) }]}
        showsVerticalScrollIndicator={false}
      >
        {/* ── Logo + tagline ── */}
        <View style={s.logoWrap}>
          <Image
            source={require('../../../assets/splash-logo.png')}
            style={s.logo}
            resizeMode="contain"
          />
          <View style={s.taglineRow}>
            <View style={s.taglineLine} />
            <Text style={s.tagline}>Way to healthy life</Text>
            <View style={s.taglineLine} />
          </View>
        </View>

        {/* ── Illustration ── */}
        <View style={s.illustWrap}>
          <Image
            source={require('../../../assets/dietitian-complete-illus.png')}
            style={s.illust}
            resizeMode="contain"
          />
        </View>

        {/* ── Title ── */}
        <Text style={s.title}>Registration Completed!</Text>
        <Text style={s.subtitle}>You are now a verified dietitian on MeriDiet.</Text>

        {/* ── Email confirmation ── */}
        <View style={s.emailBox}>
          <Ionicons name="mail-outline" size={22} color={GREEN} />
          <View style={{ flex: 1 }}>
            <Text style={s.emailText}>A confirmation email has been sent to</Text>
            <Text style={s.emailAddr}>name@example.com</Text>
          </View>
        </View>

        {/* ── What's Next ── */}
        <Text style={s.nextTitle}>What's Next?</Text>
        <Text style={s.nextSub}>Start exploring your dashboard and make an impact.</Text>

        {/* ── Features grid ── */}
        <View style={s.featCard}>
          {FEATURES.map((f, i) => (
            <View key={i} style={s.featItem}>
              <View style={s.featIconWrap}>
                <Ionicons name={f.icon as any} size={26} color={GREEN} />
              </View>
              <Text style={s.featTitle}>{f.title}</Text>
              <Text style={s.featDesc}>{f.desc}</Text>
            </View>
          ))}
        </View>
      </ScrollView>

      {/* ── Bottom button ── */}
      <View style={[s.bottom, { paddingBottom: Math.max(insets.bottom + 12, 20) }]}>
        <TouchableOpacity
          style={s.btn}
          activeOpacity={0.85}
          onPress={() => navigation.navigate('Login', { role: 'dietitian' })}
        >
          <Text style={s.btnText}>Go to My Dashboard  →</Text>
        </TouchableOpacity>
      </View>
    </View>
  )
}

const s = StyleSheet.create({
  root: { flex: 1, backgroundColor: BG },

  scroll: { alignItems: 'center', paddingHorizontal: 20 },

  // Logo
  logoWrap: { alignItems: 'center', paddingTop: 16, marginBottom: 4 },
  logo: { width: 180, height: 56 },
  taglineRow: { flexDirection: 'row', alignItems: 'center', gap: 8, marginTop: 2 },
  taglineLine: { flex: 1, height: 1, backgroundColor: DARK_GRN, maxWidth: 40 },
  tagline: { fontSize: 12, color: DARK_GRN, fontWeight: '500', letterSpacing: 0.3 },

  // Illustration
  illustWrap: { width: '100%', alignItems: 'center', marginBottom: 0 },
  illust: { width: '100%', height: 230 },
  checkCircle: {
    position: 'absolute',
    bottom: -22,
    width: 56, height: 56, borderRadius: 28,
    backgroundColor: GREEN,
    alignItems: 'center', justifyContent: 'center',
    borderWidth: 4, borderColor: BG,
    ...(Platform.OS !== 'web' ? {
      shadowColor: GREEN,
      shadowOffset: { width: 0, height: 4 },
      shadowOpacity: 0.35,
      shadowRadius: 10,
      elevation: 8,
    } : { boxShadow: '0px 4px 10px rgba(0,110,27,0.35)' } as object),
  },

  // Text
  title: {
    fontSize: 28, fontWeight: '700', color: DARK_GRN,
    textAlign: 'center', marginTop: 12, marginBottom: 6,
  },
  subtitle: {
    fontSize: 14, color: GRAY, textAlign: 'center',
    lineHeight: 22, marginBottom: 20,
  },

  // Email box
  emailBox: {
    width: '100%', flexDirection: 'row', alignItems: 'center', gap: 12,
    backgroundColor: '#EAF7ED', borderRadius: 12,
    padding: 14, marginBottom: 24,
  },
  emailText: { fontSize: 13, color: '#344054', lineHeight: 18 },
  emailAddr: { fontSize: 13, color: GREEN, fontWeight: '600' },

  // What's Next
  nextTitle: { fontSize: 18, fontWeight: '700', color: '#101828', alignSelf: 'flex-start', marginBottom: 2 },
  nextSub: { fontSize: 13, color: GRAY, alignSelf: 'flex-start', marginBottom: 16 },

  // Features grid
  featCard: {
    width: '100%', backgroundColor: '#fff', borderRadius: 16,
    flexDirection: 'row', flexWrap: 'wrap',
    ...(Platform.OS !== 'web' ? {
      shadowColor: '#000',
      shadowOffset: { width: 0, height: 2 },
      shadowOpacity: 0.06,
      shadowRadius: 8,
      elevation: 2,
    } : { boxShadow: '0px 2px 8px rgba(0,0,0,0.06)' } as object),
  },
  featItem: { width: '50%', alignItems: 'center', paddingVertical: 22, paddingHorizontal: 8 },
  featIconWrap: {
    width: 52, height: 52, borderRadius: 26, backgroundColor: '#EAF7ED',
    alignItems: 'center', justifyContent: 'center', marginBottom: 10,
  },
  featTitle: { fontSize: 13, fontWeight: '700', color: '#101828', textAlign: 'center', marginBottom: 4 },
  featDesc: { fontSize: 11, color: GRAY, textAlign: 'center', lineHeight: 16 },

  // Bottom
  bottom: {
    position: 'absolute', bottom: 0, left: 0, right: 0,
    paddingHorizontal: 20, paddingTop: 12, backgroundColor: BG,
    borderTopWidth: 1, borderTopColor: '#E5EAE6',
  },
  btn: {
    width: '100%', height: 56, borderRadius: 9999,
    backgroundColor: DARK_GRN, alignItems: 'center', justifyContent: 'center',
    ...(Platform.OS !== 'web' ? {
      shadowColor: DARK_GRN,
      shadowOffset: { width: 0, height: 4 },
      shadowOpacity: 0.25,
      shadowRadius: 16,
      elevation: 6,
    } : { boxShadow: '0px 4px 16px rgba(23,77,43,0.25)' } as object),
  },
  btnText: { fontSize: 18, fontWeight: '700', color: '#fff' },
})
