import React, { useState } from 'react'
import {
  View, Text, StyleSheet, ScrollView, TouchableOpacity,
  TextInput, Platform, StatusBar,
} from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { Ionicons } from '@expo/vector-icons'
import type { NativeStackNavigationProp } from '@react-navigation/native-stack'
import type { UserStackParamList } from '../../navigation/types'

type Props = {
  navigation: NativeStackNavigationProp<UserStackParamList, 'CalorieCalculator'>
}

const GREEN    = '#006E1B'

type Gender   = 'male' | 'female'
type Activity = { label: string; multiplier: number }

const ACTIVITIES: Activity[] = [
  { label: 'Sedentary (little or no exercise)',          multiplier: 1.2   },
  { label: 'Lightly active (1–3 days/week)',             multiplier: 1.375 },
  { label: 'Moderately active (3–5 days/week)',          multiplier: 1.55  },
  { label: 'Very active (6–7 days/week)',                multiplier: 1.725 },
  { label: 'Extra active (physical job or 2x training)', multiplier: 1.9   },
]

interface CalorieResult {
  bmr:    number
  tdee:   number
  lose:   number
  gain:   number
}

function calcCalories(age: number, gender: Gender, weightKg: number, heightCm: number, activity: Activity): CalorieResult {
  // Mifflin-St Jeor
  const bmr = gender === 'male'
    ? 10 * weightKg + 6.25 * heightCm - 5 * age + 5
    : 10 * weightKg + 6.25 * heightCm - 5 * age - 161
  const tdee = bmr * activity.multiplier
  return { bmr, tdee, lose: tdee - 500, gain: tdee + 300 }
}

export default function CalorieCalculatorScreen({ navigation }: Props) {
  const insets = useSafeAreaInsets()
  const [age, setAge]         = useState('')
  const [weight, setWeight]   = useState('')
  const [height, setHeight]   = useState('')
  const [gender, setGender]   = useState<Gender>('male')
  const [actIdx, setActIdx]   = useState(1)
  const [result, setResult]   = useState<CalorieResult | null>(null)
  const [error, setError]     = useState('')
  const [showAct, setShowAct] = useState(false)

  const calculate = () => {
    setError('')
    const a = parseInt(age)
    const w = parseFloat(weight)
    const h = parseFloat(height)
    if (!a || a < 5 || a > 120)  { setError('Please enter a valid age (5–120).'); return }
    if (!w || w <= 0 || w > 500) { setError('Please enter a valid weight (kg).'); return }
    if (!h || h <= 0 || h > 300) { setError('Please enter a valid height (cm).'); return }
    setResult(calcCalories(a, gender, w, h, ACTIVITIES[actIdx]))
  }

  const reset = () => {
    setAge(''); setWeight(''); setHeight('')
    setGender('male'); setActIdx(1)
    setResult(null); setError('')
  }

  return (
    <View style={[s.root, { paddingTop: insets.top }]}>
      <StatusBar barStyle="dark-content" backgroundColor="#fff" />

      {/* Header */}
      <View style={s.header}>
        <TouchableOpacity style={s.backBtn} onPress={() => navigation.goBack()} activeOpacity={0.7}>
          <Ionicons name="arrow-back" size={22} color="#202020" />
        </TouchableOpacity>
        <Text style={s.headerTitle}>Calorie Calculator</Text>
        <View style={{ width: 40 }} />
      </View>

      <ScrollView
        style={s.scroll}
        contentContainerStyle={[s.scrollContent, { paddingBottom: insets.bottom + 32 }]}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
      >
        <View style={s.card}>
          <Text style={s.cardTitle}>Enter Your Details</Text>

          {/* Gender */}
          <Text style={s.label}>Gender</Text>
          <View style={s.genderRow}>
            {(['male', 'female'] as Gender[]).map(g => (
              <TouchableOpacity
                key={g}
                style={[s.genderBtn, gender === g && s.genderBtnActive]}
                onPress={() => setGender(g)}
                activeOpacity={0.8}
              >
                <Ionicons
                  name={g === 'male' ? 'male' : 'female'}
                  size={18}
                  color={gender === g ? '#fff' : '#667085'}
                />
                <Text style={[s.genderText, gender === g && s.genderTextActive]}>
                  {g.charAt(0).toUpperCase() + g.slice(1)}
                </Text>
              </TouchableOpacity>
            ))}
          </View>

          {/* Age */}
          <Text style={s.label}>Age (years)</Text>
          <TextInput
            style={s.input}
            value={age}
            onChangeText={setAge}
            keyboardType="number-pad"
            placeholder="e.g. 25"
            placeholderTextColor="#aaa"
          />

          {/* Weight */}
          <Text style={s.label}>Weight (kg)</Text>
          <TextInput
            style={s.input}
            value={weight}
            onChangeText={setWeight}
            keyboardType="decimal-pad"
            placeholder="e.g. 70"
            placeholderTextColor="#aaa"
          />

          {/* Height */}
          <Text style={s.label}>Height (cm)</Text>
          <TextInput
            style={s.input}
            value={height}
            onChangeText={setHeight}
            keyboardType="decimal-pad"
            placeholder="e.g. 170"
            placeholderTextColor="#aaa"
          />

          {/* Activity Level */}
          <Text style={s.label}>Activity Level</Text>
          <TouchableOpacity
            style={s.actSelector}
            onPress={() => setShowAct(v => !v)}
            activeOpacity={0.8}
          >
            <Text style={s.actSelectorText} numberOfLines={1}>{ACTIVITIES[actIdx].label}</Text>
            <Ionicons name={showAct ? 'chevron-up' : 'chevron-down'} size={18} color="#667085" />
          </TouchableOpacity>
          {showAct && (
            <View style={s.actDropdown}>
              {ACTIVITIES.map((a, i) => (
                <TouchableOpacity
                  key={i}
                  style={[s.actOption, i === actIdx && s.actOptionActive]}
                  onPress={() => { setActIdx(i); setShowAct(false) }}
                  activeOpacity={0.8}
                >
                  <Text style={[s.actOptionText, i === actIdx && s.actOptionTextActive]} numberOfLines={2}>
                    {a.label}
                  </Text>
                  {i === actIdx && <Ionicons name="checkmark" size={16} color={GREEN} />}
                </TouchableOpacity>
              ))}
            </View>
          )}

          {error ? <Text style={s.error}>{error}</Text> : null}

          <TouchableOpacity style={s.calcBtn} onPress={calculate} activeOpacity={0.85}>
            <Text style={s.calcBtnText}>Calculate Calories</Text>
          </TouchableOpacity>
        </View>

        {/* Result */}
        {result && (
          <View style={s.resultCard}>
            <Text style={s.resultTitle}>Your Daily Calorie Needs</Text>

            {/* Main TDEE */}
            <View style={s.tdeeBox}>
              <Text style={s.tdeeLabel}>Maintenance Calories (TDEE)</Text>
              <Text style={s.tdeeValue}>{Math.round(result.tdee)}</Text>
              <Text style={s.tdeeUnit}>kcal / day</Text>
            </View>

            {/* Sub cards */}
            <View style={s.subRow}>
              <View style={[s.subCard, { backgroundColor: '#FFF3E0' }]}>
                <Text style={s.subCardIcon}>🔥</Text>
                <Text style={s.subCardValue}>{Math.round(result.bmr)}</Text>
                <Text style={s.subCardLabel}>BMR{'\n'}(Base rate)</Text>
              </View>
              <View style={[s.subCard, { backgroundColor: '#E3F2FD' }]}>
                <Text style={s.subCardIcon}>📉</Text>
                <Text style={s.subCardValue}>{Math.round(Math.max(result.lose, 1200))}</Text>
                <Text style={s.subCardLabel}>Weight{'\n'}Loss</Text>
              </View>
              <View style={[s.subCard, { backgroundColor: '#E8F5E9' }]}>
                <Text style={s.subCardIcon}>📈</Text>
                <Text style={s.subCardValue}>{Math.round(result.gain)}</Text>
                <Text style={s.subCardLabel}>Weight{'\n'}Gain</Text>
              </View>
            </View>

            {/* Goal guide */}
            <View style={s.guideBox}>
              <Text style={s.guideTitle}>What these numbers mean</Text>
              {[
                { label: 'BMR',           value: Math.round(result.bmr),  desc: 'Calories your body needs at complete rest' },
                { label: 'Maintenance',   value: Math.round(result.tdee), desc: 'Eat this to maintain your current weight' },
                { label: 'Weight Loss',   value: Math.round(Math.max(result.lose, 1200)), desc: '500 kcal deficit — lose ~0.5 kg/week' },
                { label: 'Weight Gain',   value: Math.round(result.gain), desc: '300 kcal surplus — gradual muscle gain' },
              ].map(row => (
                <View key={row.label} style={s.guideRow}>
                  <View style={s.guideLeft}>
                    <Text style={s.guideLabel}>{row.label}</Text>
                    <Text style={s.guideDesc}>{row.desc}</Text>
                  </View>
                  <Text style={s.guideValue}>{row.value} kcal</Text>
                </View>
              ))}
            </View>

            <Text style={s.disclaimer}>
              These are estimates based on the Mifflin-St Jeor equation. Individual needs vary. Consult a dietitian for a personalized plan.
            </Text>

            <TouchableOpacity style={s.resetBtn} onPress={reset} activeOpacity={0.7}>
              <Text style={s.resetBtnText}>Recalculate</Text>
            </TouchableOpacity>
          </View>
        )}
      </ScrollView>
    </View>
  )
}

const s = StyleSheet.create({
  root:        { flex: 1, backgroundColor: '#F7FAF7' },
  scroll:      { flex: 1 },
  scrollContent: { paddingHorizontal: 16, paddingTop: 16 },

  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: '#fff',
    paddingHorizontal: 16,
    paddingVertical: 12,
    ...Platform.select({
      web:     { boxShadow: '0px 2px 8px rgba(0,0,0,0.06)' } as object,
      default: { shadowColor: '#000', shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.06, shadowRadius: 8, elevation: 4 },
    }),
  },
  backBtn: {
    width: 40, height: 40, borderRadius: 20,
    backgroundColor: '#F5FAF6', alignItems: 'center', justifyContent: 'center',
  },
  headerTitle: { fontSize: 18, fontWeight: '700', color: '#202020' },

  card: {
    backgroundColor: '#fff', borderRadius: 20, padding: 20, marginBottom: 16,
    ...Platform.select({
      web:     { boxShadow: '0px 2px 10px rgba(0,0,0,0.06)' } as object,
      default: { shadowColor: '#000', shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.06, shadowRadius: 10, elevation: 3 },
    }),
  },
  cardTitle: { fontSize: 17, fontWeight: '700', color: '#202020', marginBottom: 16 },
  label:     { fontSize: 14, fontWeight: '600', color: '#344054', marginBottom: 6 },
  input: {
    borderWidth: 1.5, borderColor: '#D0D5DD',
    borderRadius: 12, paddingHorizontal: 14, paddingVertical: 12,
    fontSize: 15, color: '#202020', backgroundColor: '#FAFAFA',
    marginBottom: 14,
  },

  genderRow:        { flexDirection: 'row', gap: 10, marginBottom: 14 },
  genderBtn: {
    flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center',
    gap: 8, paddingVertical: 12, borderRadius: 12,
    borderWidth: 1.5, borderColor: '#D0D5DD', backgroundColor: '#FAFAFA',
  },
  genderBtnActive: { backgroundColor: GREEN, borderColor: GREEN },
  genderText:       { fontSize: 14, fontWeight: '600', color: '#667085' },
  genderTextActive: { color: '#fff' },

  actSelector: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
    borderWidth: 1.5, borderColor: '#D0D5DD', borderRadius: 12,
    paddingHorizontal: 14, paddingVertical: 12, backgroundColor: '#FAFAFA',
    marginBottom: 4,
  },
  actSelectorText: { flex: 1, fontSize: 14, color: '#202020', marginRight: 8 },
  actDropdown: {
    borderWidth: 1.5, borderColor: '#D0D5DD', borderRadius: 12,
    backgroundColor: '#fff', marginBottom: 14, overflow: 'hidden',
  },
  actOption:         { flexDirection: 'row', alignItems: 'center', padding: 14, gap: 8 },
  actOptionActive:   { backgroundColor: '#EAF7ED' },
  actOptionText:     { flex: 1, fontSize: 13, color: '#344054' },
  actOptionTextActive: { color: GREEN, fontWeight: '600' },

  error: { fontSize: 13, color: '#F44336', marginBottom: 10, marginTop: 4 },
  calcBtn: {
    backgroundColor: GREEN, borderRadius: 14, paddingVertical: 14,
    alignItems: 'center', marginTop: 8,
    ...Platform.select({
      web:     { boxShadow: '0px 4px 16px rgba(0,110,27,0.25)' } as object,
      default: { shadowColor: GREEN, shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.3, shadowRadius: 10, elevation: 4 },
    }),
  },
  calcBtnText: { fontSize: 16, fontWeight: '700', color: '#fff' },

  resultCard: {
    backgroundColor: '#fff', borderRadius: 20, padding: 20, marginBottom: 16,
    ...Platform.select({
      web:     { boxShadow: '0px 2px 10px rgba(0,0,0,0.06)' } as object,
      default: { shadowColor: '#000', shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.06, shadowRadius: 10, elevation: 3 },
    }),
  },
  resultTitle: { fontSize: 17, fontWeight: '700', color: '#202020', marginBottom: 16, textAlign: 'center' },

  tdeeBox: {
    backgroundColor: '#EAF7ED', borderRadius: 16, padding: 20,
    alignItems: 'center', marginBottom: 16,
  },
  tdeeLabel: { fontSize: 13, color: '#667085', marginBottom: 4 },
  tdeeValue: { fontSize: 48, fontWeight: '800', color: GREEN, letterSpacing: -2 },
  tdeeUnit:  { fontSize: 14, color: '#667085', marginTop: 2 },

  subRow: { flexDirection: 'row', gap: 10, marginBottom: 20 },
  subCard: {
    flex: 1, borderRadius: 14, padding: 12, alignItems: 'center',
  },
  subCardIcon:  { fontSize: 22, marginBottom: 4 },
  subCardValue: { fontSize: 18, fontWeight: '800', color: '#202020' },
  subCardLabel: { fontSize: 11, color: '#667085', textAlign: 'center', marginTop: 2, lineHeight: 15 },

  guideBox: {
    borderWidth: 1, borderColor: '#E4E7EC',
    borderRadius: 14, overflow: 'hidden', marginBottom: 16,
  },
  guideTitle: {
    fontSize: 13, fontWeight: '700', color: '#344054',
    padding: 12, backgroundColor: '#F9FAFB',
    borderBottomWidth: 1, borderColor: '#E4E7EC',
  },
  guideRow: {
    flexDirection: 'row', alignItems: 'center',
    paddingHorizontal: 12, paddingVertical: 10,
    borderBottomWidth: 1, borderColor: '#F2F4F7',
  },
  guideLeft:  { flex: 1 },
  guideLabel: { fontSize: 13, fontWeight: '600', color: '#202020' },
  guideDesc:  { fontSize: 11, color: '#98A2B3', marginTop: 1 },
  guideValue: { fontSize: 14, fontWeight: '700', color: GREEN },

  disclaimer: {
    fontSize: 11, color: '#98A2B3', textAlign: 'center',
    lineHeight: 16, marginBottom: 16,
  },

  resetBtn: {
    borderWidth: 1.5, borderColor: GREEN,
    borderRadius: 14, paddingVertical: 12,
    alignItems: 'center',
  },
  resetBtnText: { fontSize: 15, fontWeight: '700', color: GREEN },
})
