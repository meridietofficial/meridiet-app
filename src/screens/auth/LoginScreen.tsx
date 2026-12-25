import React, { useState, useEffect, useRef } from 'react'
import {
  View, Text, StyleSheet, TouchableOpacity, ScrollView, ActivityIndicator,
  KeyboardAvoidingView, Platform, Image, StatusBar, Animated, Easing,
  useWindowDimensions, Alert,
} from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { Ionicons } from '@expo/vector-icons'
import * as Google from 'expo-auth-session/providers/google'
import * as AuthSession from 'expo-auth-session'
import * as WebBrowser from 'expo-web-browser'
import { useAuth } from '../../context/AuthContext'
import authApi from '../../api/auth'
import { ApiError } from '../../api/client'
import Input from '../../components/Input'
import Button from '../../components/Button'
import type { NativeStackNavigationProp } from '@react-navigation/native-stack'
import type { RouteProp } from '@react-navigation/native'
import type { AuthStackParamList } from '../../navigation/types'

WebBrowser.maybeCompleteAuthSession()

const GOOGLE_WEB_CLIENT_ID     = '930144610232-0hjq0pgqn43tsup086odsq7jd439svbn.apps.googleusercontent.com'
const GOOGLE_ANDROID_CLIENT_ID = '930144610232-bsr1benbeno7anrj16fb9cfuuubu62tl.apps.googleusercontent.com'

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

  const [email,         setEmail]         = useState('')
  const [password,      setPassword]      = useState('')
  const [error,         setError]         = useState('')
  const [loading,       setLoading]       = useState(false)
  const [googleLoading, setGoogleLoading] = useState(false)

  const redirectUri = 'https://auth.expo.io/@meridiet/meridiet-app'

  const [, googleResponse, promptGoogleAsync] = Google.useAuthRequest({
    webClientId:     GOOGLE_WEB_CLIENT_ID,
    androidClientId: GOOGLE_ANDROID_CLIENT_ID,
    redirectUri,
  })

  useEffect(() => {
    if (googleResponse?.type === 'success') {
      const accessToken = googleResponse.authentication?.accessToken
      if (accessToken) handleGoogleSignIn(accessToken)
    }
  }, [googleResponse])

  async function handleGoogleSignIn(accessToken: string) {
    setGoogleLoading(true)
    try {
      const infoRes = await fetch('https://www.googleapis.com/userinfo/v2/me', {
        headers: { Authorization: `Bearer ${accessToken}` },
      })
      const googleUser = await infoRes.json()
      const res = await authApi.googleLogin({
        google_id:  googleUser.id,
        email:      googleUser.email,
        full_name:  googleUser.name,
        avatar_url: googleUser.picture,
        user_type:  role,
      })
      await saveAuth(res.data.user, res.data.token)
    } catch (e) {
      Alert.alert('Google Sign-In failed', e instanceof ApiError ? e.message : 'Please try again.')
    } finally {
      setGoogleLoading(false)
    }
  }

  const slideAnim = useRef(new Animated.Value(500)).current
  useEffect(() => {
    Animated.timing(slideAnim, {
      toValue: 0,
      duration: 380,
      useNativeDriver: Platform.OS !== 'web',
      easing: Easing.out(Easing.cubic),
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
    <View style={s.root}>
      <StatusBar barStyle="dark-content" backgroundColor={HERO_BG} />

      {/* ── KAV occupies full screen ── */}
      <KeyboardAvoidingView
        style={s.kav}
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      >
        {/* Spacer reserves the hero area; sheet (flex:1) fills only the remaining space below */}
        <View style={{ height: heroHeight + 60 }} />
        <Animated.View style={[s.sheet, { transform: [{ translateY: slideAnim }] }]}>
          <View style={s.handle} />

          <ScrollView
            style={{ flex: 1 }}
            contentContainerStyle={[s.sheetContent, { paddingBottom: Math.max(insets.bottom + 24, 32) }]}
            showsVerticalScrollIndicator={false}
            keyboardShouldPersistTaps="handled"
            bounces={false}
          >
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

              <TouchableOpacity
                style={[s.socialBtn, googleLoading && s.socialBtnDisabled]}
                activeOpacity={0.8}
                onPress={() => promptGoogleAsync()}
                disabled={googleLoading}
              >
                {googleLoading
                  ? <ActivityIndicator size="small" color="#EA4335" />
                  : <Ionicons name="logo-google" size={20} color="#EA4335" />
                }
                <Text style={s.socialBtnText}>Continue with Google</Text>
              </TouchableOpacity>

              {Platform.OS === 'ios' && (
                <TouchableOpacity style={s.socialBtn} activeOpacity={0.8}>
                  <Ionicons name="logo-apple" size={22} color="#000" />
                  <Text style={s.socialBtnText}>Continue with Apple</Text>
                </TouchableOpacity>
              )}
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
          </ScrollView>
        </Animated.View>
      </KeyboardAvoidingView>

      {/* ── Hero rendered AFTER KAV so it paints on top of the sheet ── */}
      <View style={[s.hero, { height: heroHeight + 60 }]} pointerEvents="box-none">
        <Image
          source={isDietitian
            ? require('../../../assets/login-bg-dietitian.png')
            : require('../../../assets/login-bg.png')}
          style={[s.heroBg, { width, height: heroHeight }]}
          resizeMode="cover"
        />
        <Image
          source={require('../../../assets/splash-logo.png')}
          style={s.logo}
          resizeMode="contain"
        />
        {navigation.canGoBack() && (
          <TouchableOpacity
            style={[s.backBtn, { top: Math.max(insets.top + 12, 48) }]}
            onPress={() => navigation.goBack()}
            activeOpacity={0.7}
          >
            <Ionicons name="chevron-back" size={22} color={GREEN} />
          </TouchableOpacity>
        )}
      </View>
    </View>
  )
}

const s = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: HERO_BG,
  },

  /* Hero is absolutely positioned — keyboard changes never affect it */
  hero: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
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
    top: 30,
    left: 96,
    width: 200,
    height: 85,
  },
  heroBg: {
    position: 'absolute',
    bottom: 0,
    left: 0,
  },

  /* KAV fills full screen; hero (absolute) covers the top portion visually */
  kav: {
    flex: 1,
  },

  /* Sheet fills entire KAV — hero overlays the top, so white shows only below hero */
  sheet: {
    flex: 1,
    backgroundColor: '#F7FAF7',
    borderTopLeftRadius: 50,
    borderTopRightRadius: 50,
    ...(Platform.OS !== 'web' ? {
      shadowColor: '#000',
      shadowOffset: { width: 0, height: -4 },
      shadowOpacity: 0.08,
      shadowRadius: 8,
      elevation: 12,
    } : { boxShadow: '0px -4px 8px rgba(0,0,0,0.08)' } as object),
  },
  handle: {
    width: 40, height: 4,
    borderRadius: 2,
    backgroundColor: '#D0D5DD',
    alignSelf: 'center',
    marginTop: 12,
    marginBottom: 4,
  },
  sheetContent: {
    paddingHorizontal: 36,
    paddingTop: 16,
    gap: 16,
  },

  title: {
    fontSize: 32,
    lineHeight: 36,
    fontWeight: '700',
    color: '#202020',
    letterSpacing: -0.7,
    textAlign: 'center',
  },
  subtitle: {
    fontSize: 14,
    fontWeight: '500',
    color: '#667085',
    letterSpacing: -0.7,
    textAlign: 'center',
    marginTop: -6,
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
  socialBtnDisabled: { opacity: 0.6 },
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
