import React from 'react'
import {
  View, Text, StyleSheet, TouchableOpacity,
  StatusBar, Image, Platform,
} from 'react-native'
import { Ionicons } from '@expo/vector-icons'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import type { NativeStackNavigationProp } from '@react-navigation/native-stack'
import type { AuthStackParamList } from '../../navigation/types'

type Props = {
  navigation: NativeStackNavigationProp<AuthStackParamList, 'RoleSelection'>
}

const BG    = '#F7FAF7'
const GREEN = '#006E1B'
const MINT  = '#E8F5EB'

export default function WelcomeScreen({ navigation }: Props) {
  const insets = useSafeAreaInsets()
  const canBack = navigation.canGoBack()

  return (
    <View style={s.root}>
      <StatusBar barStyle="dark-content" backgroundColor={BG} />

      {/* Decorations */}
      <Image
        source={require('../../../assets/welcome-deco-top.png')}
        style={[s.decoTop, { pointerEvents: 'none' }]}
        resizeMode="contain"
      />
      <Image
        source={require('../../../assets/welcome-deco-bottom.png')}
        style={[s.decoBottom, { pointerEvents: 'none' }]}
        resizeMode="contain"
      />

      {/* Bottom-right tagline */}
      <View style={[s.taglineWrap, { pointerEvents: 'none' }]}>
        <Text style={s.taglineText}>BETTER{'\n'}NUTRITION{'\n'}BRIGHTER DAYS</Text>
        <View style={s.taglineLine} />
      </View>

      {/* Header */}
      <View style={[s.header, { paddingTop: Math.max(insets.top + 16, 48) }]}>
        <TouchableOpacity
          style={s.headerSide}
          onPress={() => canBack && navigation.goBack()}
          activeOpacity={0.7}
          disabled={!canBack}
        >
          {canBack && (
            <View style={s.backBtn}>
              <Ionicons name="chevron-back" size={22} color={GREEN} />
            </View>
          )}
        </TouchableOpacity>

        <Image
          source={require('../../../assets/splash-logo.png')}
          style={s.logo}
          resizeMode="contain"
        />

        <View style={s.headerSide} />
      </View>

      {/* Content */}
      <View style={s.body}>
        {/* Title block */}
        <View style={s.titleBlock}>
          <Text style={s.title}>How would you like{'\n'}to continue?</Text>
          <Text style={s.sub}>Choose the option that best describes you.</Text>
        </View>

        {/* User card */}
        <TouchableOpacity
          style={s.card}
          onPress={() => navigation.navigate('Login', { role: 'user' })}
          activeOpacity={0.85}
        >
          <View style={s.cardIcon}>
            <Ionicons name="person-outline" size={26} color={GREEN} />
          </View>
          <View style={s.cardBody}>
            <Text style={s.cardTitle}>I'm a User</Text>
            <Text style={s.cardDesc}>
              Get personalized diet plans, consult with expert dietitians and achieve your health goals.
            </Text>
          </View>
          <View style={s.arrow}>
            <Ionicons name="arrow-forward" size={20} color="#fff" />
          </View>
        </TouchableOpacity>

        {/* Dietitian card */}
        <TouchableOpacity
          style={s.card}
          onPress={() => navigation.navigate('Login', { role: 'dietitian' })}
          activeOpacity={0.85}
        >
          <View style={s.cardIcon}>
            <Ionicons name="medical-outline" size={26} color={GREEN} />
          </View>
          <View style={s.cardBody}>
            <Text style={s.cardTitle}>I'm a Dietitian</Text>
            <Text style={s.cardDesc}>
              Manage your clients, create diet plans, conduct consultations and grow your practice.
            </Text>
          </View>
          <View style={s.arrow}>
            <Ionicons name="arrow-forward" size={20} color="#fff" />
          </View>
        </TouchableOpacity>
      </View>
    </View>
  )
}

const s = StyleSheet.create({
  root: { flex: 1, backgroundColor: BG, overflow: 'hidden' },

  decoTop: {
    position: 'absolute', top: 0, right: -20,
    width: 180, height: 240, zIndex: 0,
  },
  decoBottom: {
    position: 'absolute', bottom: 0, left: -20,
    width: 200, height: 220, zIndex: 0,
  },

  header: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingBottom: 8,
    zIndex: 1,
  },
  headerSide: { width: 52 },
  logo: { flex: 1, height: 52 },
  backBtn: {
    width: 38, height: 38, borderRadius: 19,
    backgroundColor: MINT,
    alignItems: 'center', justifyContent: 'center',
  },

  body: {
    flex: 1,
    paddingHorizontal: 24,
    paddingTop: 16,
    gap: 20,
    zIndex: 1,
  },

  titleBlock: { alignItems: 'center', gap: 8, marginBottom: 8 },
  title: {
    fontSize: 32,
    lineHeight: 36,
    fontWeight: '700',
    color: '#174D2B',
    textAlign: 'center',
    letterSpacing: -0.7,
    width: 289,
  },
  sub: {
    fontSize: 14,
    lineHeight: 24,
    fontWeight: '500',
    color: '#667085',
    textAlign: 'center',
    letterSpacing: -0.7,
    width: 261,
  },

  card: {
    backgroundColor: '#fff',
    borderRadius: 20,
    padding: 20,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    borderWidth: 1.5,
    borderColor: '#E5EAE6',
    ...(Platform.OS !== 'web' ? {
      shadowColor: '#000',
      shadowOffset: { width: 0, height: 2 },
      shadowOpacity: 0.06,
      shadowRadius: 8,
      elevation: 3,
    } : { boxShadow: '0px 2px 8px rgba(0,0,0,0.06)' } as object),
  },

  cardIcon: {
    width: 52, height: 52, borderRadius: 26,
    backgroundColor: MINT,
    alignItems: 'center', justifyContent: 'center',
    flexShrink: 0,
  },

  cardBody: { flex: 1, gap: 4 },
  cardTitle: {
    fontSize: 20,
    lineHeight: 26,
    fontWeight: '700',
    color: '#202020',
  },
  cardDesc: {
    fontSize: 13,
    lineHeight: 19,
    color: '#667085',
  },

  arrow: {
    width: 44, height: 44, borderRadius: 22,
    backgroundColor: GREEN,
    alignItems: 'center', justifyContent: 'center',
    flexShrink: 0,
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
    color: '#006E1B',
    textAlign: 'right',
    letterSpacing: -0.7,
    lineHeight: 14,
  },
  taglineLine: {
    marginTop: 5,
    width: 40,
    height: 2,
    backgroundColor: '#006E1B',
    borderRadius: 2,
  },
})
