import React, { useState, useEffect, useRef } from 'react'
import {
  View, Text, StyleSheet, TouchableOpacity, ScrollView,
  KeyboardAvoidingView, Platform, Image, StatusBar, Animated, Linking,
} from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { Ionicons } from '@expo/vector-icons'
import authApi from '../../api/auth'
import { ApiError } from '../../api/client'
import Input from '../../components/Input'
import Button from '../../components/Button'
import type { NativeStackNavigationProp } from '@react-navigation/native-stack'
import type { RouteProp } from '@react-navigation/native'
import type { AuthStackParamList } from '../../navigation/types'

type Props = {
  navigation: NativeStackNavigationProp<AuthStackParamList, 'Register'>
  route: RouteProp<AuthStackParamList, 'Register'>
}

const GREEN   = '#006E1B'
const HERO_BG = '#EAF7ED'

export default function RegisterScreen({ navigation, route }: Props) {
  const insets      = useSafeAreaInsets()
  const role        = route.params?.role ?? 'user'
  const isDietitian = role === 'dietitian'

  const [fullName, setFullName] = useState('')
  const [email,    setEmail]    = useState('')
  const [phone,    setPhone]    = useState('')
  const [password, setPassword] = useState('')
  const [confirm,  setConfirm]  = useState('')
  const [errors,   setErrors]   = useState<Record<string, string>>({})
  const [apiError, setApiError] = useState('')
  const [loading,  setLoading]  = useState(false)

  const slideAnim = useRef(new Animated.Value(500)).current
  useEffect(() => {
    Animated.spring(slideAnim, {
      toValue: 0,
      useNativeDriver: Platform.OS !== 'web',
      tension: 60,
      friction: 11,
    }).start()
  }, [])

  async function handleRegister() {
    const e: Record<string, string> = {}
    if (!fullName.trim())  e.fullName = 'Full name is required.'
    if (!email.trim())     e.email    = 'Email is required.'
    if (!phone.trim())     e.phone    = 'Phone number is required.'
    if (!password)         e.password = 'Password is required.'
    else if (password.length < 6) e.password = 'Password must be at least 6 characters.'
    if (!confirm)          e.confirm  = 'Please confirm your password.'
    else if (confirm !== password) e.confirm = 'Passwords do not match.'

    setErrors(e)
    setApiError('')
    if (Object.keys(e).length > 0) return

    setLoading(true)
    try {
      await authApi.sendOtp({ phone_code: '+91', phone_number: phone.trim() })
      navigation.navigate('OtpVerification', {
        phone_code: '+91',
        phone_number: phone.trim(),
        role,
        pendingData: {
          full_name: fullName.trim(),
          email: email.trim().toLowerCase(),
          phone_code: '+91',
          phone_number: phone.trim(),
          password,
          confirm_password: confirm,
          role,
        },
      })
    } catch (err) {
      setApiError(err instanceof ApiError ? err.message : 'Failed to send OTP. Please try again.')
    } finally {
      setLoading(false)
    }
  }

  return (
    <KeyboardAvoidingView
      style={s.root}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
      <StatusBar barStyle="dark-content" backgroundColor={HERO_BG} />

      {/* ── Hero ─────────────────────────────────────────── */}
      <View style={s.hero}>
        {/* Food images rendered first (behind) */}
        <Image
          source={require('../../../assets/login-bowl.png')}
          style={s.heroImage}
          resizeMode="contain"
        />
        <Image
          source={require('../../../assets/login-leaf.png')}
          style={s.heroLeaf}
          resizeMode="contain"
        />

        {/* Logo and back button rendered last (on top) */}
        <Image
          source={require('../../../assets/splash-logo.png')}
          style={s.logo}
          resizeMode="contain"
        />
        <TouchableOpacity
          style={[s.backBtn, { top: Math.max(insets.top + 12, 48) }]}
          onPress={() => navigation.goBack()}
          activeOpacity={0.7}
        >
          <Ionicons name="chevron-back" size={22} color={GREEN} />
        </TouchableOpacity>
      </View>

      {/* ── Animated bottom sheet ────────────────────────── */}
      <Animated.View style={[s.sheet, { transform: [{ translateY: slideAnim }] }]}>
        {/* Handle */}
        <View style={s.handle} />

        {/* Fixed header — does not scroll */}
        <View style={s.sheetHeader}>
          <Text style={s.title}>Create Account</Text>
          <Text style={s.subtitle}>
            {isDietitian
              ? 'Start managing clients & grow your practice.'
              : 'Join MeriDiet and start your healthy journey.'}
          </Text>
        </View>

        <ScrollView
          contentContainerStyle={[s.sheetContent, { paddingBottom: Math.max(insets.bottom + 20, 28) }]}
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
        >
          <View style={s.form}>
            <Input
              label="Full Name"
              placeholder="Enter your full name"
              icon="person-outline"
              required
              value={fullName}
              onChangeText={t => { setFullName(t); setErrors(p => ({ ...p, fullName: '' })) }}
              error={errors.fullName}
            />
            <Input
              label="Email"
              placeholder="Enter your details"
              keyboardType="email-address"
              icon="mail-outline"
              required
              value={email}
              onChangeText={t => { setEmail(t); setErrors(p => ({ ...p, email: '' })) }}
              error={errors.email}
            />
            <Input
              label="Phone Number"
              placeholder="Enter your phone number"
              keyboardType="phone-pad"
              icon="call-outline"
              required
              value={phone}
              onChangeText={t => { setPhone(t); setErrors(p => ({ ...p, phone: '' })) }}
              error={errors.phone}
            />
            <Input
              label="Password"
              placeholder="Min. 6 characters"
              isPassword
              icon="lock-closed-outline"
              required
              value={password}
              onChangeText={t => { setPassword(t); setErrors(p => ({ ...p, password: '' })) }}
              error={errors.password}
            />
            <Input
              label="Confirm Password"
              placeholder="Repeat your password"
              isPassword
              icon="lock-closed-outline"
              required
              value={confirm}
              onChangeText={t => { setConfirm(t); setErrors(p => ({ ...p, confirm: '' })) }}
              error={errors.confirm}
            />

            {apiError ? <Text style={s.errorText}>{apiError}</Text> : null}

            <Button
              label="Create Account"
              onPress={handleRegister}
              loading={loading}
              fullWidth
              style={s.registerBtn}
              textStyle={s.registerBtnText}
            />

            <TouchableOpacity style={s.socialBtn} activeOpacity={0.8}>
              <Ionicons name="logo-google" size={20} color="#EA4335" />
              <Text style={s.socialBtnText}>Continue with Google</Text>
            </TouchableOpacity>

            <TouchableOpacity style={s.socialBtn} activeOpacity={0.8}>
              <Ionicons name="logo-apple" size={22} color="#000" />
              <Text style={s.socialBtnText}>Continue with Apple</Text>
            </TouchableOpacity>
          </View>

          <Text style={s.loginText}>
            Already have an account?{' '}
            <Text style={s.loginLink} onPress={() => navigation.navigate('Login', { role })}>
              Login
            </Text>
          </Text>

          <Text style={s.terms}>
            By signing up, you agree to our{' '}
            <Text style={s.termsLink} onPress={() => Linking.openURL('https://www.meridiet.com/terms-conditions')}>
              Terms of Service
            </Text>
            {' '}and{' '}
            <Text style={s.termsLink} onPress={() => Linking.openURL('https://www.meridiet.com/privacy-policy')}>
              Privacy Policy
            </Text>
          </Text>
        </ScrollView>
      </Animated.View>
    </KeyboardAvoidingView>
  )
}

const s = StyleSheet.create({
  root: { flex: 1, backgroundColor: HERO_BG },

  /* ── Hero ── */
  hero: {
    height: 220,
    backgroundColor: HERO_BG,
    alignItems: 'center',
    justifyContent: 'flex-end',
    overflow: 'hidden',
  },
  backBtn: {
    position: 'absolute',
    left: 20,
    width: 38, height: 38, borderRadius: 19,
    backgroundColor: '#dff0e5',
    alignItems: 'center', justifyContent: 'center',
  },
  logo: {
    position: 'absolute',
    top: 48,
    left: 96,
    width: 200,
    height: 85,
  },
  heroImage: {
    width: 220,
    height: 246,
    marginBottom: -10,
    marginRight: 160,
  },
  heroLeaf: {
    position: 'absolute',
    bottom: 40,
    right: 4,
    width: 80,
    height: 55,
  },

  /* ── Sheet ── */
  sheet: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    backgroundColor: '#F7FAF7',
    borderTopLeftRadius: 50,
    borderTopRightRadius: 50,
    maxHeight: '85%',
    ...(Platform.OS !== 'web' ? {
      shadowColor: '#000',
      shadowOffset: { width: 0, height: 0 },
      shadowOpacity: 0.25,
      shadowRadius: 4,
      elevation: 12,
    } : { boxShadow: '0px 0px 4px 0px rgba(0,0,0,0.25) inset' } as object),
  },
  handle: {
    width: 40, height: 4,
    borderRadius: 2,
    backgroundColor: '#000',
    alignSelf: 'center',
    marginTop: 12,
  },
  sheetHeader: {
    paddingHorizontal: 36,
    paddingTop: 20,
    paddingBottom: 12,
    gap: 6,
  },
  sheetContent: {
    paddingHorizontal: 36,
    paddingTop: 4,
    gap: 16,
  },

  title: {
    width: 232,
    fontSize: 32,
    lineHeight: 36,
    fontWeight: '700',
    color: '#202020',
    letterSpacing: -0.7,
    textAlign: 'center',
    alignSelf: 'center',
  },
  subtitle: {
    fontSize: 14,
    lineHeight: 24,
    fontWeight: '500',
    color: '#667085',
    letterSpacing: -0.7,
    textAlign: 'center',
    alignSelf: 'center',
    marginTop: -10,
  },

  form: { gap: 14 },

  errorText: {
    fontSize: 13,
    color: '#DC3545',
    backgroundColor: '#FFF0F0',
    padding: 10,
    borderRadius: 10,
  },

  registerBtn: {
    height: 56,
    borderRadius: 9999,
    backgroundColor: GREEN,
    ...(Platform.OS !== 'web' ? {
      shadowColor: '#2E7D32',
      shadowOffset: { width: 0, height: 4 },
      shadowOpacity: 0.18,
      shadowRadius: 20,
      elevation: 6,
    } : { boxShadow: '0px 4px 20px rgba(46,125,50,0.18)' } as object),
  },
  registerBtnText: {
    fontSize: 18,
    lineHeight: 26,
    fontWeight: '700',
  },

  socialBtn: {
    height: 56,
    borderRadius: 9999,
    borderWidth: 1.5,
    borderColor: '#D0D5DD',
    backgroundColor: 'transparent',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 10,
  },
  socialBtnText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#202020',
  },

  loginText: {
    textAlign: 'center',
    fontSize: 15,
    color: '#667085',
  },
  loginLink: {
    color: GREEN,
    fontWeight: '700',
  },

  terms: {
    textAlign: 'center',
    fontSize: 12,
    lineHeight: 18,
    color: '#98A2B3',
  },
  termsLink: {
    color: GREEN,
    fontWeight: '600',
  },
})
