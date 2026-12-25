import React, { useState } from 'react'
import {
  View, Text, StyleSheet, TouchableOpacity,
  TextInput, ScrollView, Platform, ActivityIndicator,
} from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { Ionicons } from '@expo/vector-icons'
import type { NativeStackNavigationProp } from '@react-navigation/native-stack'
import type { UserStackParamList } from '../../navigation/types'
import { useAuth } from '../../context/AuthContext'
import apiClient from '../../api/client'
import ENDPOINTS from '../../api/endpoints'

const ERROR_BG   = '#FEF2F2'
const ERROR_CLR  = '#B91C1C'

type Props = { navigation: NativeStackNavigationProp<UserStackParamList, 'DeleteAccount'> }

export default function DeleteAccountScreen({ navigation }: Props) {
  const insets = useSafeAreaInsets()
  const { clearAuth } = useAuth()
  const [password,    setPassword]    = useState('')
  const [confirmText, setConfirmText] = useState('')
  const [showPass,    setShowPass]    = useState(false)
  const [loading,     setLoading]     = useState(false)
  const [error,       setError]       = useState('')

  const confirmReady = confirmText === 'DELETE' && password.length > 0

  async function handleDelete() {
    if (!password) {
      setError('Please enter your password.')
      return
    }
    if (confirmText !== 'DELETE') {
      setError('Please type DELETE exactly to confirm.')
      return
    }
    setError('')
    setLoading(true)
    try {
      await apiClient.apiDelete(ENDPOINTS.user.deleteAccount, { password })
      clearAuth()
    } catch (e: any) {
      setError(e.message ?? 'Failed to delete account. Please try again.')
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
        <Text style={s.headerTitle}>Delete Account</Text>
        <View style={{ width: 40 }} />
      </View>

      <ScrollView
        contentContainerStyle={[s.content, { paddingBottom: insets.bottom + 24 }]}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        {/* Warning card */}
        <View style={s.warningCard}>
          <Text style={s.warningIcon}>⚠️</Text>
          <Text style={s.warningTitle}>This action is permanent</Text>
          <Text style={s.warningBody}>
            Deleting your account will permanently remove all your data including appointments, diet plans, and wallet balance. This cannot be undone.
          </Text>
        </View>

        {!!error && (
          <View style={s.errorBanner}>
            <Ionicons name="alert-circle" size={18} color={ERROR_CLR} />
            <Text style={s.errorBannerText}>{error}</Text>
          </View>
        )}

        {/* Password */}
        <View style={s.fieldGroup}>
          <Text style={s.label}>Confirm your password</Text>
          <View style={[s.inputWrap, !!error && !password && s.inputError]}>
            <TextInput
              style={s.input}
              value={password}
              onChangeText={v => { setPassword(v); setError('') }}
              secureTextEntry={!showPass}
              placeholder="Enter your password"
              placeholderTextColor="#98A2B3"
              autoCapitalize="none"
            />
            <TouchableOpacity onPress={() => setShowPass(v => !v)} activeOpacity={0.7}>
              <Ionicons name={showPass ? 'eye-off-outline' : 'eye-outline'} size={20} color="#98A2B3" />
            </TouchableOpacity>
          </View>
        </View>

        {/* Type DELETE */}
        <View style={s.fieldGroup}>
          <Text style={s.label}>
            Type <Text style={s.deleteWord}>DELETE</Text> to confirm
          </Text>
          <View style={[s.inputWrap, confirmText.length > 0 && confirmText !== 'DELETE' && s.inputError]}>
            <TextInput
              style={s.input}
              value={confirmText}
              onChangeText={v => { setConfirmText(v.toUpperCase()); setError('') }}
              placeholder="Type DELETE here"
              placeholderTextColor="#98A2B3"
              autoCapitalize="characters"
              autoCorrect={false}
            />
            {confirmText === 'DELETE' && (
              <Ionicons name="checkmark-circle" size={20} color="#15803D" />
            )}
          </View>
        </View>

        <TouchableOpacity
          style={[s.deleteBtn, (!confirmReady || loading) && s.deleteBtnDisabled]}
          onPress={handleDelete}
          activeOpacity={0.85}
          disabled={!confirmReady || loading}
        >
          {loading ? (
            <ActivityIndicator color="#fff" />
          ) : (
            <Text style={s.deleteBtnText}>Permanently Delete Account</Text>
          )}
        </TouchableOpacity>

        <TouchableOpacity onPress={() => navigation.goBack()} activeOpacity={0.7} style={s.cancelBtn}>
          <Text style={s.cancelBtnText}>Cancel, keep my account</Text>
        </TouchableOpacity>
      </ScrollView>
    </View>
  )
}

const s = StyleSheet.create({
  root:   { flex: 1, backgroundColor: '#FFF5F5' },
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
    backgroundColor: '#FEF2F2', alignItems: 'center', justifyContent: 'center',
  },
  headerTitle: { fontSize: 17, fontWeight: '700', color: '#202020' },
  content: { padding: 20, gap: 20 },
  warningCard: {
    backgroundColor: '#FEF2F2', borderRadius: 14,
    borderWidth: 1, borderColor: '#FCA5A5',
    padding: 20, alignItems: 'center', gap: 8,
  },
  warningIcon:  { fontSize: 36 },
  warningTitle: { fontSize: 16, fontWeight: '700', color: ERROR_CLR, textAlign: 'center' },
  warningBody:  { fontSize: 13, color: '#7F1D1D', lineHeight: 20, textAlign: 'center' },
  errorBanner: {
    flexDirection: 'row', alignItems: 'center', gap: 8,
    backgroundColor: ERROR_BG, borderRadius: 10,
    borderWidth: 1, borderColor: '#FCA5A5', padding: 12,
  },
  errorBannerText: { flex: 1, fontSize: 13, color: ERROR_CLR, lineHeight: 19 },
  fieldGroup: { gap: 6 },
  label: { fontSize: 13, fontWeight: '600', color: '#344054' },
  deleteWord: { color: ERROR_CLR, fontWeight: '700' },
  inputWrap: {
    flexDirection: 'row', alignItems: 'center',
    backgroundColor: '#fff', borderRadius: 12,
    borderWidth: 1.5, borderColor: '#E4E7EC',
    paddingHorizontal: 14, height: 50, gap: 10,
  },
  inputError: { borderColor: '#F87171' },
  input: { flex: 1, fontSize: 15, color: '#202020' },
  deleteBtn: {
    backgroundColor: ERROR_CLR, borderRadius: 14,
    paddingVertical: 15, alignItems: 'center', marginTop: 4,
    ...Platform.select({
      web:     { boxShadow: '0px 4px 12px rgba(185,28,28,0.3)' } as object,
      default: { shadowColor: ERROR_CLR, shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.3, shadowRadius: 8, elevation: 4 },
    }),
  },
  deleteBtnDisabled: { opacity: 0.4 },
  deleteBtnText: { fontSize: 15, fontWeight: '700', color: '#fff' },
  cancelBtn:     { alignItems: 'center', paddingVertical: 12 },
  cancelBtnText: { fontSize: 14, color: '#667085', fontWeight: '600' },
})
