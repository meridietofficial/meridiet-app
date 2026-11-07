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
  navigation: NativeStackNavigationProp<UserStackParamList, 'BMICalculator'>
}

const GREEN    = '#006E1B'
const LIGHT_BG = '#EAF7ED'

type UnitSystem = 'metric' | 'imperial'

interface BMIResult {
  bmi: number
  category: string
  color: string
  advice: string
}

function calcBMI(weight: number, heightCm: number): BMIResult {
  const heightM = heightCm / 100
  const bmi = weight / (heightM * heightM)
  if (bmi < 18.5) {
    return { bmi, category: 'Underweight', color: '#2196F3', advice: 'You may need to gain some weight. Consult a dietitian for a personalized plan.' }
  } else if (bmi < 25) {
    return { bmi, category: 'Normal weight', color: GREEN, advice: 'Great! You are at a healthy weight. Keep maintaining your balanced diet and active lifestyle.' }
  } else if (bmi < 30) {
    return { bmi, category: 'Overweight', color: '#FF9800', advice: 'You are slightly above the healthy range. A balanced diet and regular exercise can help.' }
  } else {
    return { bmi, category: 'Obese', color: '#F44336', advice: 'Consider consulting a healthcare provider or dietitian for a personalized weight loss plan.' }
  }
}

export default function BMICalculatorScreen({ navigation }: Props) {
  const insets = useSafeAreaInsets()
  const [unit, setUnit]         = useState<UnitSystem>('metric')
  const [weight, setWeight]     = useState('')
  const [heightCm, setHeightCm] = useState('')
  const [feet, setFeet]         = useState('')
  const [inches, setInches]     = useState('')
  const [lbs, setLbs]           = useState('')
  const [result, setResult]     = useState<BMIResult | null>(null)
  const [error, setError]       = useState('')

  const calculate = () => {
    setError('')
    setResult(null)
    let weightKg = 0
    let heightCmVal = 0

    if (unit === 'metric') {
      weightKg   = parseFloat(weight)
      heightCmVal = parseFloat(heightCm)
    } else {
      weightKg   = parseFloat(lbs) * 0.453592
      const ft   = parseFloat(feet) || 0
      const inc  = parseFloat(inches) || 0
      heightCmVal = (ft * 12 + inc) * 2.54
    }

    if (!weightKg || weightKg <= 0 || !heightCmVal || heightCmVal <= 0) {
      setError('Please enter valid weight and height values.')
      return
    }
    if (weightKg > 500 || heightCmVal > 300) {
      setError('Please enter realistic values.')
      return
    }

    setResult(calcBMI(weightKg, heightCmVal))
  }

  const reset = () => {
    setWeight(''); setHeightCm(''); setFeet(''); setInches(''); setLbs('')
    setResult(null); setError('')
  }

  const bmiPercent = result ? Math.min(Math.max((result.bmi - 10) / 30, 0), 1) : 0

  return (
    <View style={[s.root, { paddingTop: insets.top }]}>
      <StatusBar barStyle="dark-content" backgroundColor="#fff" />

      {/* Header */}
      <View style={s.header}>
        <TouchableOpacity style={s.backBtn} onPress={() => navigation.goBack()} activeOpacity={0.7}>
          <Ionicons name="arrow-back" size={22} color="#202020" />
        </TouchableOpacity>
        <Text style={s.headerTitle}>BMI Calculator</Text>
        <View style={{ width: 40 }} />
      </View>

      <ScrollView
        style={s.scroll}
        contentContainerStyle={[s.scrollContent, { paddingBottom: insets.bottom + 32 }]}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
      >
        {/* Unit Toggle */}
        <View style={s.toggleRow}>
          {(['metric', 'imperial'] as UnitSystem[]).map(u => (
            <TouchableOpacity
              key={u}
              style={[s.toggleBtn, unit === u && s.toggleBtnActive]}
              onPress={() => { setUnit(u); reset() }}
              activeOpacity={0.8}
            >
              <Text style={[s.toggleText, unit === u && s.toggleTextActive]}>
                {u === 'metric' ? 'Metric (kg / cm)' : 'Imperial (lbs / ft)'}
              </Text>
            </TouchableOpacity>
          ))}
        </View>

        {/* Inputs */}
        <View style={s.card}>
          <Text style={s.cardTitle}>Enter Your Details</Text>

          {unit === 'metric' ? (
            <>
              <Text style={s.label}>Weight (kg)</Text>
              <TextInput
                style={s.input}
                value={weight}
                onChangeText={setWeight}
                keyboardType="decimal-pad"
                placeholder="e.g. 70"
                placeholderTextColor="#aaa"
              />
              <Text style={s.label}>Height (cm)</Text>
              <TextInput
                style={s.input}
                value={heightCm}
                onChangeText={setHeightCm}
                keyboardType="decimal-pad"
                placeholder="e.g. 170"
                placeholderTextColor="#aaa"
              />
            </>
          ) : (
            <>
              <Text style={s.label}>Weight</Text>
              <View style={[s.inputWrap, { marginBottom: 14 }]}>
                <TextInput
                  style={s.inputInner}
                  value={lbs}
                  onChangeText={setLbs}
                  keyboardType="decimal-pad"
                  placeholder="e.g. 154"
                  placeholderTextColor="#aaa"
                />
                <Text style={s.inputSuffix}>lbs</Text>
              </View>
              <Text style={s.label}>Height</Text>
              <View style={s.row}>
                <View style={[s.inputWrap, { flex: 1, marginRight: 8 }]}>
                  <TextInput
                    style={s.inputInner}
                    value={feet}
                    onChangeText={setFeet}
                    keyboardType="number-pad"
                    placeholder="0"
                    placeholderTextColor="#aaa"
                  />
                  <Text style={s.inputSuffix}>ft</Text>
                </View>
                <View style={[s.inputWrap, { flex: 1 }]}>
                  <TextInput
                    style={s.inputInner}
                    value={inches}
                    onChangeText={setInches}
                    keyboardType="decimal-pad"
                    placeholder="0"
                    placeholderTextColor="#aaa"
                  />
                  <Text style={s.inputSuffix}>in</Text>
                </View>
              </View>
              <View style={s.row}>
                <Text style={[s.inputSubLabel, { flex: 1, marginRight: 8 }]}>Feet</Text>
                <Text style={[s.inputSubLabel, { flex: 1 }]}>Inches</Text>
              </View>
            </>
          )}

          {error ? <Text style={s.error}>{error}</Text> : null}

          <TouchableOpacity style={s.calcBtn} onPress={calculate} activeOpacity={0.85}>
            <Text style={s.calcBtnText}>Calculate BMI</Text>
          </TouchableOpacity>
        </View>

        {/* Result */}
        {result && (
          <View style={s.resultCard}>
            <Text style={s.resultTitle}>Your BMI Result</Text>

            {/* Gauge bar */}
            <View style={s.gaugeWrap}>
              <View style={s.gaugeTrack}>
                <View style={[s.gaugeFill, { width: `${bmiPercent * 100}%` as any, backgroundColor: result.color }]} />
                <View style={[s.gaugeThumb, { left: `${bmiPercent * 100}%` as any, backgroundColor: result.color }]} />
              </View>
              <View style={s.gaugeLabels}>
                <Text style={s.gaugeLabel}>10</Text>
                <Text style={s.gaugeLabel}>18.5</Text>
                <Text style={s.gaugeLabel}>25</Text>
                <Text style={s.gaugeLabel}>30</Text>
                <Text style={s.gaugeLabel}>40</Text>
              </View>
            </View>

            <Text style={[s.bmiValue, { color: result.color }]}>{result.bmi.toFixed(1)}</Text>
            <View style={[s.categoryBadge, { backgroundColor: result.color + '20' }]}>
              <Text style={[s.categoryText, { color: result.color }]}>{result.category}</Text>
            </View>
            <Text style={s.adviceText}>{result.advice}</Text>

            {/* Reference table */}
            <View style={s.table}>
              {[
                { range: '< 18.5',     label: 'Underweight', color: '#2196F3' },
                { range: '18.5 – 24.9', label: 'Normal',    color: GREEN      },
                { range: '25 – 29.9',  label: 'Overweight', color: '#FF9800'  },
                { range: '≥ 30',       label: 'Obese',      color: '#F44336'  },
              ].map(row => (
                <View key={row.label} style={s.tableRow}>
                  <View style={[s.dot, { backgroundColor: row.color }]} />
                  <Text style={s.tableRange}>{row.range}</Text>
                  <Text style={s.tableLabel}>{row.label}</Text>
                </View>
              ))}
            </View>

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

  toggleRow: {
    flexDirection: 'row',
    backgroundColor: '#E8F5E9',
    borderRadius: 12,
    padding: 4,
    marginBottom: 16,
  },
  toggleBtn: {
    flex: 1, paddingVertical: 10, borderRadius: 10,
    alignItems: 'center',
  },
  toggleBtnActive: { backgroundColor: '#fff', ...Platform.select({ web: { boxShadow: '0 1px 4px rgba(0,0,0,0.1)' } as object, default: { elevation: 2 } }) },
  toggleText:       { fontSize: 13, fontWeight: '500', color: '#667085' },
  toggleTextActive: { color: GREEN, fontWeight: '700' },

  card: {
    backgroundColor: '#fff',
    borderRadius: 20,
    padding: 20,
    marginBottom: 16,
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
  row: { flexDirection: 'row' },
  inputWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1.5, borderColor: '#D0D5DD',
    borderRadius: 12, backgroundColor: '#FAFAFA',
    paddingHorizontal: 14,
    marginBottom: 6,
    minHeight: 52,
  },
  inputInner: {
    flex: 1, fontSize: 18, fontWeight: '600', color: '#202020',
    paddingVertical: 12,
  },
  inputSuffix: {
    fontSize: 14, fontWeight: '600', color: '#98A2B3', marginLeft: 4,
  },
  inputSubLabel: {
    fontSize: 12, color: '#98A2B3', textAlign: 'center', marginBottom: 8,
  },
  error: { fontSize: 13, color: '#F44336', marginBottom: 10 },
  calcBtn: {
    backgroundColor: GREEN,
    borderRadius: 14, paddingVertical: 14,
    alignItems: 'center', marginTop: 4,
    ...Platform.select({
      web:     { boxShadow: '0px 4px 16px rgba(0,110,27,0.25)' } as object,
      default: { shadowColor: GREEN, shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.3, shadowRadius: 10, elevation: 4 },
    }),
  },
  calcBtnText: { fontSize: 16, fontWeight: '700', color: '#fff' },

  resultCard: {
    backgroundColor: '#fff',
    borderRadius: 20, padding: 20, marginBottom: 16,
    alignItems: 'center',
    ...Platform.select({
      web:     { boxShadow: '0px 2px 10px rgba(0,0,0,0.06)' } as object,
      default: { shadowColor: '#000', shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.06, shadowRadius: 10, elevation: 3 },
    }),
  },
  resultTitle: { fontSize: 17, fontWeight: '700', color: '#202020', marginBottom: 20 },

  gaugeWrap: { width: '100%', marginBottom: 16 },
  gaugeTrack: {
    height: 10, backgroundColor: '#E8F5E9',
    borderRadius: 5, position: 'relative',
    marginBottom: 4, overflow: 'visible',
  },
  gaugeFill: { height: '100%', borderRadius: 5 },
  gaugeThumb: {
    position: 'absolute', top: -4, marginLeft: -9,
    width: 18, height: 18, borderRadius: 9,
    borderWidth: 3, borderColor: '#fff',
    ...Platform.select({ default: { elevation: 3 }, web: {} }),
  },
  gaugeLabels: { flexDirection: 'row', justifyContent: 'space-between', marginTop: 6 },
  gaugeLabel:  { fontSize: 11, color: '#98A2B3' },

  bmiValue: { fontSize: 52, fontWeight: '800', letterSpacing: -2, marginBottom: 8 },
  categoryBadge: {
    paddingHorizontal: 16, paddingVertical: 6, borderRadius: 999, marginBottom: 12,
  },
  categoryText: { fontSize: 15, fontWeight: '700' },
  adviceText: { fontSize: 13, color: '#667085', textAlign: 'center', lineHeight: 20, marginBottom: 20 },

  table: { width: '100%', marginBottom: 20 },
  tableRow: { flexDirection: 'row', alignItems: 'center', paddingVertical: 6 },
  dot:       { width: 10, height: 10, borderRadius: 5, marginRight: 10 },
  tableRange: { fontSize: 13, color: '#344054', width: 90 },
  tableLabel: { fontSize: 13, fontWeight: '600', color: '#202020' },

  resetBtn: {
    borderWidth: 1.5, borderColor: GREEN,
    borderRadius: 14, paddingVertical: 12, paddingHorizontal: 32,
  },
  resetBtnText: { fontSize: 15, fontWeight: '700', color: GREEN },
})
