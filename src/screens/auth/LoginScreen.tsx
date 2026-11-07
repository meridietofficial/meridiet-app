import React, { useState, useEffect, useRef } from 'react'
import {
  View, Text, StyleSheet, TouchableOpacity, ScrollView,
  KeyboardAvoidingView, Platform, Image, StatusBar, Animated,
  useWindowDimensions,
} from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { Ionicons } from '@expo/vector-icons'
import { useAuth } from '../../context/AuthContext'
import authApi from '../../api/auth'
import { ApiError } from '../../api/client'
import Input from '../../components/Input'
import Button from '../../components/Button'
import type { NativeStackNavigationProp } from '@react-navigation/native-stack'
import type { RouteProp } from '@react-navigation/native'
import type { AuthStackParamList } from '../../navigation/types'

type Props = {
  navigation: NativeStackNavigationProp<AuthStackParamList, 'Login'>
  route: RouteProp<AuthStackParamList, 'Login'>
}

const GREEN   = '#006E1B'
const HERO_BG = '#EAF7ED'

export default function LoginScreen({ navigation, route }: Props) {
  const { saveAuth } = useAuth()
  const insets      = useSafeAreaInsets()
  const { width }   = useWindowDimensions()
  const role        = route.params?.role ?? 'user'
  const isDietitian = role === 'dietitian'
  const heroHeight  = Math.round(width * (isDietitian ? 311 / 393 : 232 / 393))

  const [email,    setEmail]    = useState('')
  const [password, setPassword] = useState('')
  const [error,    setError]    = useState('')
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

  async function handleLogin() {
    setError('')
    if (!email.trim() || !password.trim()) {
      setError('Please fill in all fields.')
      return
    }
    setLoading(true)
    try {
      const res = await authApi.login({ email_phone: email.trim().toLowerCase(), password, role })
      await saveAuth(res.data.user, res.data.token)
    } catch (e) {
      setError(e instanceof ApiError ? e.message : 'Login failed. Please try again.')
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
        {/* Background illustration — anchored to bottom so it's flush with the sheet */}
        <Image
          source={isDietitian
            ? require('../../../assets/login-bg-dietitian.png')
            : require('../../../assets/login-bg.png')}
          style={[s.heroBg, { width, height: heroHeight }]}
          resizeMode="cover"
        />

        {/* Logo and back button on top */}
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

      {/* ── Animated sheet — flows naturally below hero ── */}
      <Animated.View style={[s.sheet, { transform: [{ translateY: slideAnim }] }]}>
        {/* Handle */}
        <View style={s.handle} />

        <View style={[s.sheetContent, { paddingBottom: Math.max(insets.bottom + 20, 28) }]}>
          <Text style={s.title}>Welcome Back</Text>
          <Text style={s.subtitle}>Login to continue healthy journey.</Text>

          <View style={s.form}>
            <Input
              label="Email or Phone"
              placeholder="Enter your details"
              keyboardType="email-address"
              icon="mail-outline"
              value={email}
              onChangeText={setEmail}
            />
            <Input
              label="Password"
              placeholder="Enter your password"
              isPassword
              icon="lock-closed-outline"
              value={password}
              onChangeText={setPassword}
            />

            {error ? <Text style={s.errorText}>{error}</Text> : null}

            <TouchableOpacity onPress={() => navigation.navigate('ForgotPassword')}>
              <Text style={s.forgotLink}>Forgot password?</Text>
            </TouchableOpacity>

            <Button
              label="Login"
              onPress={handleLogin}
              loading={loading}
              fullWidth
              style={s.loginBtn}
              textStyle={s.loginBtnText}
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

          <Text style={s.signupText}>
            Don't have an account?{' '}
            <Text
              style={s.signupLink}
              onPress={() => isDietitian
                ? navigation.navigate('DietitianRegister')
                : navigation.navigate('Register', { role })
              }
            >
              Register
            </Text>
          </Text>
        </View>
      </Animated.View>
    </KeyboardAvoidingView>
  )
}

const s = StyleSheet.create({
  root: { flex: 1, backgroundColor: HERO_BG },

  /* ── Hero ── */
  hero: {
    flex: 1,
    backgroundColor: HERO_BG,
    alignItems: 'center',
    justifyContent: 'flex-end',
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
    top: 30,
    left: 96,
    width: 200,
    height: 85,
  },
  heroBg: {
    position: 'absolute',
    bottom: -70,
    left: 0,
  },

  /* ── Sheet ── */
  sheet: {
    backgroundColor: '#F7FAF7',
    borderTopLeftRadius: 50,
    borderTopRightRadius: 50,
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
  sheetContent: {
    paddingHorizontal: 36,
    paddingTop: 20,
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
    width: 234,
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
  loginBtn: {
    height: 56,
    borderRadius: 9999,
    backgroundColor: '#006E1B',
    ...(Platform.OS !== 'web' ? {
      shadowColor: '#2E7D32',
      shadowOffset: { width: 0, height: 4 },
      shadowOpacity: 0.18,
      shadowRadius: 20,
      elevation: 6,
    } : { boxShadow: '0px 4px 20px rgba(46,125,50,0.18)' } as object),
  },
  loginBtnText: {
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

  forgotLink: {
    fontSize: 14,
    color: GREEN,
    fontWeight: '600',
    textAlign: 'right',
  },

  signupText: {
    textAlign: 'center',
    fontSize: 15,
    color: '#667085',
  },
  signupLink: {
    color: GREEN,
    fontWeight: '700',
  },
})
