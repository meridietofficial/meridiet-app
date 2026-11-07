import React, { useState } from 'react'
import {
  View, Text, StyleSheet, TouchableOpacity,
  TextInput, Image, StatusBar, Platform,
} from 'react-native'
import { Ionicons } from '@expo/vector-icons'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import authApi from '../../api/auth'
import { ApiError } from '../../api/client'
import type { NativeStackNavigationProp } from '@react-navigation/native-stack'
import type { AuthStackParamList } from '../../navigation/types'

type Props = {
  navigation: NativeStackNavigationProp<AuthStackParamList, 'ForgotPassword'>
}

const GREEN    = '#006E1B'
const BG       = '#F7FAF7'
const DARK_GRN = '#174D2B'
const BORDER   = '#D0D5DD'
const GRAY     = '#667085'
const RED      = '#DC3545'

export default function ForgotPasswordScreen({ navigation }: Props) {
  const insets = useSafeAreaInsets()
  const [email,   setEmail]   = useState('')
  const [error,   setError]   = useState('')
  const [success, setSuccess] = useState(false)
  const [loading, setLoading] = useState(false)

  async function handleSubmit() {
    setError('')
    if (!email.trim()) { setError('Please enter your email or phone number.'); return }
    setLoading(true)
    try {
      await authApi.forgotPassword({ email: email.trim().toLowerCase() })
      setSuccess(true)
    } catch (e) {
      setError(e instanceof ApiError ? e.message : 'Something went wrong. Please try again.')
    } finally {
      setLoading(false)
    }
  }

  return (
    <View style={s.root}>
      <StatusBar barStyle="dark-content" backgroundColor={BG} />

      {/* Header — identical structure to OtpVerificationScreen */}
      <View style={[s.header, { paddingTop: Math.max(insets.top + 12, 48) }]}>
        <TouchableOpacity style={s.backBtn} onPress={() => navigation.goBack()} activeOpacity={0.7}>
          <Ionicons name="chevron-back" size={22} color={GREEN} />
        </TouchableOpacity>
        <Image
          source={require('../../../assets/splash-logo.png')}
          style={s.logo}
          resizeMode="contain"
        />
        <View style={s.headerSpacer} />
      </View>

      {/* Illustration */}
      <View style={s.illustWrap}>
        <View style={s.illustCircle}>
          <Image
            source={require('../../../assets/forgot-password-lock.png')}
            style={s.illustImg}
            resizeMode="contain"
          />
        </View>
      </View>

      {/* Title + subtitle */}
      <Text style={s.title}>Forgot Password?</Text>
      <Text style={s.subtitle}>
        Enter the email or phone number associated with{'\n'}your wellness account.
      </Text>

      {success ? (
        <View style={s.successBox}>
          <Ionicons name="checkmark-circle-outline" size={24} color={GREEN} />
          <View style={{ flex: 1 }}>
            <Text style={s.successTitle}>Reset link sent!</Text>
            <Text style={s.successText}>Check your email for the password reset link.</Text>
          </View>
        </View>
      ) : (
        <>
          {/* Email input */}
          <View style={s.inputWrap}>
            <Text style={s.label}>Email or Phone Number</Text>
            <View style={s.field}>
              <Ionicons name="mail-outline" size={18} color={GRAY} style={s.fieldIcon} />
              <TextInput
                style={s.input}
                placeholder="name@example.com"
                placeholderTextColor="#9CA3AF"
                value={email}
                onChangeText={setEmail}
                keyboardType="email-address"
                autoCapitalize="none"
              />
            </View>
          </View>

          {error ? <Text style={s.errorText}>{error}</Text> : null}

          {/* Send Reset Link button */}
          <TouchableOpacity
            style={[s.btn, loading && { opacity: 0.7 }]}
            onPress={handleSubmit}
            activeOpacity={0.85}
            disabled={loading}
          >
            <Text style={s.btnText}>{loading ? 'Sending...' : 'Send Reset Link'}</Text>
          </TouchableOpacity>

          {/* Back to Login */}
          <TouchableOpacity
            style={s.backLink}
            onPress={() => navigation.goBack()}
            activeOpacity={0.7}
          >
            <Text style={s.backLinkText}>← Back to Login</Text>
          </TouchableOpacity>
        </>
      )}

      {/* Secure badge — absolutely pinned at bottom like OTP screen */}
      <View style={[s.secureBadge, { bottom: Math.max(insets.bottom + 16, 24) }]}>
        <Ionicons name="shield-checkmark-outline" size={14} color={GRAY} />
        <Text style={s.secureBadgeText}>Secure Identity Verification</Text>
      </View>
    </View>
  )
}

const s = StyleSheet.create({
  root: { flex: 1, backgroundColor: BG, alignItems: 'center' },

  /* Header — matches OtpVerificationScreen exactly */
  header: {
    width: '100%',
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingBottom: 12,
  },
  backBtn: {
    width: 38, height: 38, borderRadius: 19,
    backgroundColor: '#dff0e5',
    alignItems: 'center', justifyContent: 'center',
  },
  headerSpacer: { width: 38 },
  logo: { flex: 1, height: 48 },

  /* Illustration */
  illustWrap: { marginTop: 24, marginBottom: 8 },
  illustCircle: {
    width: 200, height: 200, borderRadius: 100,
    backgroundColor: '#E8F5EB',
    alignItems: 'center', justifyContent: 'center',
  },
  illustImg: { width: 130, height: 135 },

  /* Text */
  title: {
    fontSize: 32, lineHeight: 36, fontWeight: '700',
    color: '#202020', letterSpacing: -0.7, textAlign: 'center',
    marginTop: 8,
  },
  subtitle: {
    fontSize: 14, lineHeight: 22, color: GRAY,
    textAlign: 'center', marginTop: 6, marginBottom: 20,
    paddingHorizontal: 24,
  },

  /* Input */
  inputWrap: { width: 302, marginBottom: 6 },
  label: { fontSize: 14, fontWeight: '600', color: '#202020', marginBottom: 6 },
  field: {
    flexDirection: 'row', alignItems: 'center',
    borderWidth: 1.5, borderColor: BORDER, borderRadius: 12,
    paddingHorizontal: 14, height: 52, backgroundColor: '#fff',
  },
  fieldIcon: { marginRight: 10 },
  input: {
    flex: 1, fontSize: 15, color: '#202020',
    ...(Platform.OS === 'web' ? { outlineStyle: 'none' } : {}),
  } as any,

  errorText: {
    fontSize: 13, color: RED,
    marginBottom: 10, textAlign: 'center',
  },

  /* Button — matches OTP verify button */
  btn: {
    width: 302, height: 56,
    borderRadius: 9999,
    backgroundColor: GREEN,
    alignItems: 'center', justifyContent: 'center',
    marginBottom: 16,
    ...(Platform.OS !== 'web' ? {
      shadowColor: '#2E7D32', shadowOffset: { width: 0, height: 4 },
      shadowOpacity: 0.18, shadowRadius: 20, elevation: 6,
    } : { boxShadow: '0px 4px 20px rgba(46,125,50,0.18)' } as object),
  },
  btnText: { fontSize: 18, fontWeight: '700', color: '#fff' },

  backLink: { marginBottom: 20 },
  backLinkText: { fontSize: 14, color: GREEN, fontWeight: '600' },

  /* Success */
  successBox: {
    width: 302, flexDirection: 'row', alignItems: 'flex-start', gap: 12,
    backgroundColor: '#EAF7ED', borderRadius: 12, padding: 16, marginTop: 8,
  },
  successTitle: { fontSize: 15, fontWeight: '700', color: DARK_GRN, marginBottom: 2 },
  successText: { fontSize: 13, color: GRAY, lineHeight: 18 },

  /* Secure badge — position absolute like OTP screen */
  secureBadge: {
    position: 'absolute',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 16, paddingVertical: 8,
    borderRadius: 99,
    borderWidth: 1, borderColor: BORDER,
    backgroundColor: '#fff',
  },
  secureBadgeText: { fontSize: 12, color: GRAY, fontWeight: '500' },
})
