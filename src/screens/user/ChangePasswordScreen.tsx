import React, { useState } from 'react'
import {
  View, Text, StyleSheet, TouchableOpacity,
  TextInput, ScrollView, Platform, ActivityIndicator,
} from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { Ionicons } from '@expo/vector-icons'
import type { NativeStackNavigationProp } from '@react-navigation/native-stack'
import type { UserStackParamList } from '../../navigation/types'
import apiClient from '../../api/client'
import ENDPOINTS from '../../api/endpoints'

const GREEN      = '#006E1B'
const GREEN_DARK = '#004D13'
const ERROR_BG   = '#FEF2F2'
const ERROR_CLR  = '#B91C1C'
const SUCCESS_BG = '#F0FDF4'
const SUCCESS_CLR = '#15803D'

type Props = { navigation: NativeStackNavigationProp<UserStackParamList, 'ChangePassword'> }

export default function ChangePasswordScreen({ navigation }: Props) {
  const insets = useSafeAreaInsets()
  const [currentPassword, setCurrentPassword] = useState('')
  const [newPassword,     setNewPassword]     = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [showCurrent,     setShowCurrent]     = useState(false)
  const [showNew,         setShowNew]         = useState(false)
  const [showConfirm,     setShowConfirm]     = useState(false)
  const [loading,         setLoading]         = useState(false)
  const [error,           setError]           = useState('')
  const [success,         setSuccess]         = useState(false)
  const [fieldErrors,     setFieldErrors]     = useState<{ confirm?: string; newPass?: string }>({})

  function validate(): boolean {
    const fe: { confirm?: string; newPass?: string } = {}
    if (newPassword && newPassword.length < 6) {
      fe.newPass = 'New password must be at least 6 characters.'
    }
    if (confirmPassword && newPassword && confirmPassword !== newPassword) {
      fe.confirm = 'Passwords do not match.'
    }
    setFieldErrors(fe)
    if (!currentPassword || !newPassword || !confirmPassword) {
      setError('Please fill in all fields.')
      return false
    }
    if (Object.keys(fe).length > 0) {
      setError('')
      return false
    }
    return true
  }

  async function handleSubmit() {
    setError('')
    setSuccess(false)
    if (!validate()) return
    setLoading(true)
    try {
      await apiClient.apiPut(ENDPOINTS.user.changePassword, {
        current_password: currentPassword,
        new_password:     newPassword,
      })
      setSuccess(true)
      setCurrentPassword('')
      setNewPassword('')
      setConfirmPassword('')
      setTimeout(() => navigation.goBack(), 1800)
    } catch (e: any) {
      setError(e.message ?? 'Failed to change password. Please try again.')
    } finally {
      setLoading(false)
    }
  }

  return (
    <View style={[s.root, { paddingTop: insets.top }]}>
      <View style={s.header}>
        <TouchableOpacity style={s.backBtn} onPress={() => navigation.goBack()} activeOpacity={0.7}>
          <Ionicons name="arrow-back" size={22} color="#202020" />
        </TouchableOpacity>
        <Text style={s.headerTitle}>Change Password</Text>
        <View style={{ width: 40 }} />
      </View>

      <ScrollView
        contentContainerStyle={[s.content, { paddingBottom: insets.bottom + 24 }]}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        <Text style={s.subtitle}>Enter your current password, then choose a new one.</Text>

        {/* Error banner */}
        {!!error && (
          <View style={s.errorBanner}>
            <Ionicons name="alert-circle" size={18} color={ERROR_CLR} />
            <Text style={s.errorBannerText}>{error}</Text>
          </View>
        )}

        {/* Success banner */}
        {success && (
          <View style={s.successBanner}>
            <Ionicons name="checkmark-circle" size={18} color={SUCCESS_CLR} />
            <Text style={s.successBannerText}>Password changed successfully! Redirecting…</Text>
          </View>
        )}

        {/* Current password */}
        <View style={s.fieldGroup}>
          <Text style={s.label}>Current Password</Text>
          <View style={s.inputWrap}>
            <TextInput
              style={s.input}
              value={currentPassword}
              onChangeText={v => { setCurrentPassword(v); setError('') }}
              secureTextEntry={!showCurrent}
              placeholder="Enter current password"
              placeholderTextColor="#98A2B3"
              autoCapitalize="none"
            />
            <TouchableOpacity onPress={() => setShowCurrent(v => !v)} activeOpacity={0.7}>
              <Ionicons name={showCurrent ? 'eye-off-outline' : 'eye-outline'} size={20} color="#98A2B3" />
            </TouchableOpacity>
          </View>
        </View>

        {/* New password */}
        <View style={s.fieldGroup}>
          <Text style={s.label}>New Password</Text>
          <View style={[s.inputWrap, !!fieldErrors.newPass && s.inputError]}>
            <TextInput
              style={s.input}
              value={newPassword}
              onChangeText={v => {
                setNewPassword(v)
                if (fieldErrors.newPass) setFieldErrors(fe => ({ ...fe, newPass: undefined }))
              }}
              secureTextEntry={!showNew}
              placeholder="Min. 6 characters"
              placeholderTextColor="#98A2B3"
              autoCapitalize="none"
            />
            <TouchableOpacity onPress={() => setShowNew(v => !v)} activeOpacity={0.7}>
              <Ionicons name={showNew ? 'eye-off-outline' : 'eye-outline'} size={20} color="#98A2B3" />
            </TouchableOpacity>
          </View>
          {!!fieldErrors.newPass && (
            <Text style={s.fieldErrorText}>{fieldErrors.newPass}</Text>
          )}
        </View>

        {/* Confirm password */}
        <View style={s.fieldGroup}>
          <Text style={s.label}>Confirm New Password</Text>
          <View style={[s.inputWrap, !!fieldErrors.confirm && s.inputError]}>
            <TextInput
              style={s.input}
              value={confirmPassword}
              onChangeText={v => {
                setConfirmPassword(v)
                if (fieldErrors.confirm) setFieldErrors(fe => ({ ...fe, confirm: undefined }))
              }}
              secureTextEntry={!showConfirm}
              placeholder="Repeat new password"
              placeholderTextColor="#98A2B3"
              autoCapitalize="none"
            />
            <TouchableOpacity onPress={() => setShowConfirm(v => !v)} activeOpacity={0.7}>
              <Ionicons name={showConfirm ? 'eye-off-outline' : 'eye-outline'} size={20} color="#98A2B3" />
            </TouchableOpacity>
          </View>
          {!!fieldErrors.confirm && (
            <Text style={s.fieldErrorText}>{fieldErrors.confirm}</Text>
          )}
        </View>

        <TouchableOpacity
          style={[s.saveBtn, loading && { opacity: 0.7 }]}
          onPress={handleSubmit}
          activeOpacity={0.85}
          disabled={loading}
        >
          {loading ? (
            <ActivityIndicator color="#fff" />
          ) : (
            <Text style={s.saveBtnText}>Update Password</Text>
          )}
        </TouchableOpacity>
      </ScrollView>
    </View>
  )
}

const s = StyleSheet.create({
  root:   { flex: 1, backgroundColor: '#F7FAF7' },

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
  headerTitle: { fontSize: 17, fontWeight: '700', color: '#202020' },

  content: { padding: 20, gap: 20 },

  subtitle: { fontSize: 14, color: '#667085', lineHeight: 21 },

  errorBanner: {
    flexDirection: 'row', alignItems: 'center', gap: 8,
    backgroundColor: ERROR_BG, borderRadius: 10,
    borderWidth: 1, borderColor: '#FCA5A5',
    padding: 12,
  },
  errorBannerText: { flex: 1, fontSize: 13, color: ERROR_CLR, lineHeight: 19 },

  successBanner: {
    flexDirection: 'row', alignItems: 'center', gap: 8,
    backgroundColor: SUCCESS_BG, borderRadius: 10,
    borderWidth: 1, borderColor: '#86EFAC',
    padding: 12,
  },
  successBannerText: { flex: 1, fontSize: 13, color: SUCCESS_CLR, lineHeight: 19 },

  fieldGroup: { gap: 6 },
  label: { fontSize: 13, fontWeight: '600', color: '#344054' },
  inputWrap: {
    flexDirection: 'row', alignItems: 'center',
    backgroundColor: '#fff', borderRadius: 12,
    borderWidth: 1.5, borderColor: '#E4E7EC',
    paddingHorizontal: 14, height: 50,
    gap: 10,
  },
  inputError: { borderColor: '#F87171' },
  input: { flex: 1, fontSize: 15, color: '#202020' },
  fieldErrorText: { fontSize: 12, color: ERROR_CLR, marginTop: 2 },

  saveBtn: {
    backgroundColor: GREEN, borderRadius: 14,
    paddingVertical: 15, alignItems: 'center', marginTop: 8,
    ...Platform.select({
      web:     { boxShadow: `0px 4px 12px rgba(0,110,27,0.3)` } as object,
      default: { shadowColor: GREEN_DARK, shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.3, shadowRadius: 8, elevation: 4 },
    }),
  },
  saveBtnText: { fontSize: 15, fontWeight: '700', color: '#fff' },
})
