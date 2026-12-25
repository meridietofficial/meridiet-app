import React, { useState } from 'react'
import {
  View, Text, StyleSheet, TouchableOpacity, ScrollView,
  TextInput, Modal, FlatList, Platform, Image, StatusBar, Linking,
} from 'react-native'
import { Ionicons } from '@expo/vector-icons'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import type { NativeStackNavigationProp } from '@react-navigation/native-stack'
import type { AuthStackParamList } from '../../navigation/types'

type Props = {
  navigation: NativeStackNavigationProp<AuthStackParamList, 'DietitianRegister'>
}

const BG       = '#F7FAF7'
const GREEN    = '#006E1B'
const DARK_GRN = '#174D2B'
const BORDER   = '#D0D5DD'
const RED      = '#E53E3E'
const GRAY     = '#667085'

const TOTAL_STEPS = 4

const INDIAN_STATES = [
  'Andhra Pradesh','Arunachal Pradesh','Assam','Bihar','Chhattisgarh',
  'Goa','Gujarat','Haryana','Himachal Pradesh','Jharkhand','Karnataka',
  'Kerala','Madhya Pradesh','Maharashtra','Manipur','Meghalaya','Mizoram',
  'Nagaland','Odisha','Punjab','Rajasthan','Sikkim','Tamil Nadu','Telangana',
  'Tripura','Uttar Pradesh','Uttarakhand','West Bengal',
  'Delhi','Chandigarh','Puducherry',
]

const STATE_CITIES: Record<string, string[]> = {
  'Maharashtra':     ['Mumbai','Pune','Nagpur','Nashik','Aurangabad','Solapur'],
  'Delhi':           ['New Delhi','Dwarka','Rohini','Saket','Lajpat Nagar','Karol Bagh'],
  'Karnataka':       ['Bengaluru','Mysuru','Hubballi','Mangaluru','Belagavi'],
  'Tamil Nadu':      ['Chennai','Coimbatore','Madurai','Tiruchirappalli','Salem'],
  'Gujarat':         ['Ahmedabad','Surat','Vadodara','Rajkot','Bhavnagar'],
  'Rajasthan':       ['Jaipur','Jodhpur','Udaipur','Kota','Bikaner','Ajmer'],
  'Uttar Pradesh':   ['Lucknow','Kanpur','Agra','Varanasi','Prayagraj','Meerut'],
  'West Bengal':     ['Kolkata','Howrah','Durgapur','Asansol','Siliguri'],
  'Telangana':       ['Hyderabad','Warangal','Nizamabad','Karimnagar'],
  'Kerala':          ['Thiruvananthapuram','Kochi','Kozhikode','Thrissur','Kollam'],
  'Punjab':          ['Ludhiana','Amritsar','Jalandhar','Patiala','Bathinda'],
  'Haryana':         ['Gurugram','Faridabad','Panipat','Ambala','Rohtak'],
  'Madhya Pradesh':  ['Bhopal','Indore','Jabalpur','Gwalior','Ujjain'],
  'Bihar':           ['Patna','Gaya','Bhagalpur','Muzaffarpur','Darbhanga'],
  'Andhra Pradesh':  ['Visakhapatnam','Vijayawada','Tirupati','Guntur','Nellore'],
  'Odisha':          ['Bhubaneswar','Cuttack','Rourkela','Brahmapur','Sambalpur'],
  'Chandigarh':      ['Chandigarh'],
  'Puducherry':      ['Puducherry','Karaikal','Mahe','Yanam'],
  'Goa':             ['Panaji','Margao','Mapusa','Ponda'],
  'Himachal Pradesh':['Shimla','Manali','Dharamshala','Solan'],
  'Uttarakhand':     ['Dehradun','Haridwar','Rishikesh','Nainital'],
  'Assam':           ['Guwahati','Silchar','Dibrugarh','Jorhat'],
  'Jharkhand':       ['Ranchi','Jamshedpur','Dhanbad','Bokaro'],
}

const DEGREES = [
  'B.Sc. Nutrition & Dietetics',
  'M.Sc. Nutrition & Dietetics',
  'B.Sc. Home Science',
  'M.Sc. Home Science',
  'PGDND',
  'M.D. (Medicine)',
  'Ph.D. Nutrition',
  'Other',
]

const EXP_OPTIONS = [
  { key: '<1',   top: '< 1 Year',   sub: 'Fresher'   },
  { key: '1-3',  top: '1 – 3 Yrs',  sub: 'Junior'    },
  { key: '3-5',  top: '3 – 5 Yrs',  sub: 'Mid-level' },
  { key: '5-10', top: '5 – 10 Yrs', sub: 'Senior'    },
  { key: '10+',  top: '10+ Yrs',    sub: 'Expert'    },
]

const SPECS = [
  'Weight Management','PCOS','Diabetes','Clinical Nutrition',
  'Sports Nutrition','Thyroid','Gut Health','Child Nutrition',
  'Prenatal Nutrition','Geriatric Nutrition',
]

const DOCS = [
  { key: 'photo',  label: 'Profile Photo',            hint: 'JPG, PNG up to 2MB',      img: require('../../../assets/doc-profile-photo.png') },
  { key: 'degree', label: 'Degree Certificate',        hint: 'JPG, PNG, PDF up to 5MB', img: require('../../../assets/doc-degree-cert.png')   },
  { key: 'id',     label: 'ID Proof',                  hint: 'JPG, PNG, PDF up to 5MB', img: require('../../../assets/doc-id-proof.png')      },
  { key: 'reg',    label: 'Registration Certificate',  hint: 'JPG, PNG, PDF up to 5MB', img: require('../../../assets/doc-reg-cert.png')      },
]

const FEATURES = [
  { icon: 'people-outline',        title: 'Client Management', desc: 'Manage and grow\nyour client base'    },
  { icon: 'document-text-outline', title: 'AI Diet Plan Tools', desc: 'Evidence-based\ntools and resources' },
  { icon: 'eye-outline',           title: 'Profile Visibility', desc: 'Get discovered by\nmore clients'     },
  { icon: 'headset-outline',       title: 'Priority Support',   desc: 'Dedicated support\nteam'             },
] as const

const STEP_TITLES = [
  'Basic Information',
  'Professional Details',
  'Document Upload',
  'Complete Your\nRegistration',
]
const STEP_SUBS = [
  "Let's start with some basic details",
  'Tell us about your professional background',
  'Upload your documents to complete registration',
  'One-time payment to join as a dietitian on MeriDiet and get lifetime access to all features.',
]

function FieldLabel({ label, required, note }: { label: string; required?: boolean; note?: string }) {
  return (
    <View style={{ flexDirection: 'row', alignItems: 'baseline', marginBottom: 6 }}>
      <Text style={s.labelText}>{label}</Text>
      {required && <Text style={{ color: RED }}> *</Text>}
      {note ? <Text style={s.labelNote}>{note}</Text> : null}
    </View>
  )
}

export default function DietitianRegisterScreen({ navigation }: Props) {
  const insets = useSafeAreaInsets()
  const [step, setStep] = useState<1 | 2 | 3 | 4>(1)

  // Step 1
  const [fullName, setFullName] = useState('')
  const [phone, setPhone]       = useState('')
  const [email, setEmail]       = useState('')
  const [stateVal, setStateVal] = useState('')
  const [cityVal, setCityVal]   = useState('')
  const [password, setPassword] = useState('')
  const [showPass, setShowPass] = useState(false)

  // Step 2
  const [degree, setDegree]         = useState('')
  const [regNum, setRegNum]         = useState('')
  const [exp, setExp]               = useState('')
  const [specSearch, setSpecSearch] = useState('')
  const [selSpecs, setSelSpecs]     = useState<string[]>([])

  // Step 3
  const [uploaded, setUploaded] = useState<Record<string, boolean>>({})
  const [termsOk, setTermsOk]   = useState(false)

  // Picker
  const [pickerOpen, setPickerOpen]   = useState(false)
  const [pickerTitle, setPickerTitle] = useState('')
  const [pickerList, setPickerList]   = useState<string[]>([])
  const [pickerCb, setPickerCb]       = useState<(v: string) => void>(() => () => {})

  function openPicker(title: string, list: string[], cb: (v: string) => void) {
    setPickerTitle(title)
    setPickerList(list)
    setPickerCb(() => cb)
    setPickerOpen(true)
  }

  const cities = stateVal ? (STATE_CITIES[stateVal] ?? ['Other']) : []

  function goBack() {
    if (step > 1) setStep(s => (s - 1) as 1 | 2 | 3 | 4)
    else navigation.goBack()
  }

  function goNext() {
    if (step < 4) setStep(s => (s + 1) as 1 | 2 | 3 | 4)
    else navigation.navigate('DietitianRegistrationComplete')
  }

  return (
    <View style={[s.root, { paddingTop: insets.top }]}>
      <StatusBar barStyle="dark-content" backgroundColor={BG} />

      {/* ── Header ── */}
      <View style={s.header}>
        <TouchableOpacity style={s.backBtn} onPress={goBack} activeOpacity={0.7}>
          <Ionicons name="arrow-back" size={22} color={DARK_GRN} />
        </TouchableOpacity>
        <Image
          source={require('../../../assets/splash-logo.png')}
          style={s.logo}
          resizeMode="contain"
        />
        <Text style={s.stepLabel}>Step {step} of {TOTAL_STEPS}</Text>
      </View>

      {/* ── Progress ── */}
      <View style={s.progress}>
        {[1, 2, 3, 4].map(i => (
          <View key={i} style={[s.progressSeg, i <= step && s.progressDone]} />
        ))}
      </View>

      {/* ── Content ── */}
      <ScrollView
        style={{ flex: 1 }}
        contentContainerStyle={[s.content, { paddingBottom: Math.max(insets.bottom + 110, 120) }]}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
      >
        <Text style={s.title}>{STEP_TITLES[step - 1]}</Text>
        <Text style={[s.sub, step === 4 && { color: GRAY }]}>{STEP_SUBS[step - 1]}</Text>

        {/* ─ Step 1: Basic Information ─ */}
        {step === 1 && (
          <View style={s.form}>
            <View>
              <FieldLabel label="Full Name" required />
              <View style={s.field}>
                <Ionicons name="person-outline" size={18} color={GRAY} style={s.fieldIcon} />
                <TextInput
                  style={s.input}
                  placeholder="Enter your full name"
                  placeholderTextColor="#9CA3AF"
                  value={fullName}
                  onChangeText={setFullName}
                />
              </View>
            </View>

            <View>
              <FieldLabel label="Mobile Number" required />
              <View style={s.field}>
                <View style={s.cc}>
                  <Text style={s.flag}>🇮🇳</Text>
                  <Text style={s.dialCode}>+91</Text>
                  <Ionicons name="chevron-down" size={14} color={GRAY} />
                </View>
                <View style={s.divider} />
                <TextInput
                  style={[s.input, { marginLeft: 10 }]}
                  placeholder="Enter your 10-digit number"
                  placeholderTextColor="#9CA3AF"
                  value={phone}
                  onChangeText={setPhone}
                  keyboardType="numeric"
                  maxLength={10}
                />
              </View>
            </View>

            <View>
              <FieldLabel label="Email Address" required />
              <View style={s.field}>
                <Ionicons name="mail-outline" size={18} color={GRAY} style={s.fieldIcon} />
                <TextInput
                  style={s.input}
                  placeholder="Enter your email address"
                  placeholderTextColor="#9CA3AF"
                  value={email}
                  onChangeText={setEmail}
                  keyboardType="email-address"
                  autoCapitalize="none"
                />
              </View>
            </View>

            <View>
              <FieldLabel label="State" required />
              <TouchableOpacity
                style={s.field}
                onPress={() => openPicker('Select State', INDIAN_STATES, v => { setStateVal(v); setCityVal('') })}
                activeOpacity={0.7}
              >
                <Ionicons name="location-outline" size={18} color={GRAY} style={s.fieldIcon} />
                <Text style={[s.fieldText, !stateVal && s.fieldPh]}>{stateVal || 'Select your state'}</Text>
                <Ionicons name="chevron-down" size={18} color={GRAY} />
              </TouchableOpacity>
            </View>

            <View>
              <FieldLabel label="City" required />
              <TouchableOpacity
                style={[s.field, !stateVal && { opacity: 0.5 }]}
                onPress={() => stateVal && openPicker('Select City', cities, setCityVal)}
                activeOpacity={stateVal ? 0.7 : 1}
              >
                <Ionicons name="business-outline" size={18} color={GRAY} style={s.fieldIcon} />
                <Text style={[s.fieldText, !cityVal && s.fieldPh]}>
                  {cityVal || (stateVal ? 'Select a city' : 'Select a state first')}
                </Text>
                <Ionicons name="chevron-down" size={18} color={GRAY} />
              </TouchableOpacity>
            </View>

            <View>
              <FieldLabel label="Password" required />
              <View style={s.field}>
                <Ionicons name="lock-closed-outline" size={18} color={GRAY} style={s.fieldIcon} />
                <TextInput
                  style={s.input}
                  placeholder="Create a password"
                  placeholderTextColor="#9CA3AF"
                  value={password}
                  onChangeText={setPassword}
                  secureTextEntry={!showPass}
                />
                <TouchableOpacity onPress={() => setShowPass(v => !v)}>
                  <Ionicons name={showPass ? 'eye-off-outline' : 'eye-outline'} size={18} color={GRAY} />
                </TouchableOpacity>
              </View>
            </View>
          </View>
        )}

        {/* ─ Step 2: Professional Details ─ */}
        {step === 2 && (
          <View style={s.form}>
            <View>
              <FieldLabel label="Highest Degree" required />
              <TouchableOpacity
                style={s.field}
                onPress={() => openPicker('Select Degree', DEGREES, setDegree)}
                activeOpacity={0.7}
              >
                <Ionicons name="school-outline" size={18} color={GRAY} style={s.fieldIcon} />
                <Text style={[s.fieldText, !degree && s.fieldPh]}>{degree || 'Select your degree'}</Text>
                <Ionicons name="chevron-down" size={18} color={GRAY} />
              </TouchableOpacity>
            </View>

            <View>
              <FieldLabel label="Registration Number" note=" (if not fill N/A)" />
              <View style={s.field}>
                <Ionicons name="document-text-outline" size={18} color={GRAY} style={s.fieldIcon} />
                <TextInput
                  style={s.input}
                  placeholder="Enter registration number"
                  placeholderTextColor="#9CA3AF"
                  value={regNum}
                  onChangeText={setRegNum}
                />
              </View>
            </View>

            <View>
              <FieldLabel label="Experience" required />
              <View style={s.chipRow}>
                {EXP_OPTIONS.map(opt => {
                  const active = exp === opt.key
                  return (
                    <TouchableOpacity
                      key={opt.key}
                      style={[s.expChip, active && s.expChipOn]}
                      onPress={() => setExp(opt.key)}
                      activeOpacity={0.7}
                    >
                      <Text style={[s.expChipTop, active && s.expChipTextOn]}>{opt.top}</Text>
                      <Text style={[s.expChipSub, active && s.expChipTextOn]}>{opt.sub}</Text>
                    </TouchableOpacity>
                  )
                })}
              </View>
            </View>

            <View>
              <FieldLabel label="Specializations" note=" (if any)" />
              <View style={s.field}>
                <Ionicons name="search-outline" size={18} color={GRAY} style={s.fieldIcon} />
                <TextInput
                  style={s.input}
                  placeholder="Search specialization..."
                  placeholderTextColor="#9CA3AF"
                  value={specSearch}
                  onChangeText={setSpecSearch}
                />
                <Ionicons name="chevron-down" size={18} color={GRAY} />
              </View>
              <Text style={s.popLabel}>Popular options</Text>
              <View style={s.specWrap}>
                {SPECS.filter(sp => !specSearch || sp.toLowerCase().includes(specSearch.toLowerCase())).map(sp => {
                  const on = selSpecs.includes(sp)
                  return (
                    <TouchableOpacity
                      key={sp}
                      style={[s.specChip, on && s.specChipOn]}
                      onPress={() => setSelSpecs(prev => on ? prev.filter(x => x !== sp) : [...prev, sp])}
                      activeOpacity={0.7}
                    >
                      <Text style={[s.specText, on && s.specTextOn]}>{sp}</Text>
                    </TouchableOpacity>
                  )
                })}
              </View>
            </View>
          </View>
        )}

        {/* ─ Step 3: Document Upload ─ */}
        {step === 3 && (
          <View style={s.form}>
            <View>
              <FieldLabel label="Upload Documents" required />
              <View style={{ gap: 12 }}>
                {DOCS.map(doc => (
                  <View key={doc.key} style={s.uploadCard}>
                    <Image source={doc.img} style={s.uploadDocImg} resizeMode="contain" />
                    <View style={s.uploadContent}>
                      <Text style={s.uploadLabel}>{doc.label}<Text style={{ color: RED }}>*</Text></Text>
                      <Text style={s.uploadHint}>{doc.hint}</Text>
                      <TouchableOpacity
                        style={s.uploadBtn}
                        activeOpacity={0.7}
                        onPress={() => setUploaded(prev => ({ ...prev, [doc.key]: !prev[doc.key] }))}
                      >
                        <Ionicons
                          name={uploaded[doc.key] ? 'checkmark-circle-outline' : 'cloud-upload-outline'}
                          size={14}
                          color={GREEN}
                        />
                        <Text style={s.uploadBtnText}>{uploaded[doc.key] ? 'Uploaded' : 'Upload File'}</Text>
                      </TouchableOpacity>
                    </View>
                  </View>
                ))}
              </View>
            </View>

            <TouchableOpacity style={s.termsRow} onPress={() => setTermsOk(v => !v)} activeOpacity={0.7}>
              <View style={[s.checkbox, termsOk && s.checkboxOn]}>
                {termsOk && <Ionicons name="checkmark" size={12} color="#fff" />}
              </View>
              <Text style={s.termsText}>
                I agree to the{' '}
                <Text style={s.termsLink} onPress={() => Linking.openURL('https://www.meridiet.com/terms-conditions')}>Terms of Service</Text>
                {' '}and{' '}
                <Text style={s.termsLink} onPress={() => Linking.openURL('https://www.meridiet.com/privacy-policy')}>Privacy Policy</Text>
              </Text>
            </TouchableOpacity>
          </View>
        )}

        {/* ─ Step 4: Payment ─ */}
        {step === 4 && (
          <View style={s.form}>
            <View style={s.payCard}>
              <View style={{ flexDirection: 'row', alignItems: 'flex-start', justifyContent: 'space-between' }}>
                <View style={{ flex: 1 }}>
                  <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 10 }}>
                    <View style={s.offerTag}><Text style={s.offerText}>OFFER</Text></View>
                    <Text style={s.payTitle}>One-Time Fee</Text>
                  </View>
                  <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
                    <Text style={s.priceOld}>₹2,499</Text>
                    <Text style={s.priceNew}>₹999</Text>
                    <View style={s.lifeBadge}><Text style={s.lifeText}>Lifetime access</Text></View>
                  </View>
                </View>
                <Image
                  source={require('../../../assets/pay-offer-illus.png')}
                  style={s.payIllus}
                  resizeMode="contain"
                />
              </View>
              <Text style={s.payNote}>Pay once and be part of MeriDiet forever. No recurring charges.</Text>
            </View>

            <View style={s.featCard}>
              {FEATURES.map((f, i) => (
                <View key={i} style={s.featItem}>
                  <View style={s.featIconWrap}>
                    <Ionicons name={f.icon as any} size={24} color={GREEN} />
                  </View>
                  <Text style={s.featTitle}>{f.title}</Text>
                  <Text style={s.featDesc}>{f.desc}</Text>
                </View>
              ))}
            </View>
          </View>
        )}
      </ScrollView>

      {/* ── Bottom ── */}
      <View style={[s.bottom, { paddingBottom: Math.max(insets.bottom + 12, 20) }]}>
        <TouchableOpacity style={s.ctaBtn} onPress={goNext} activeOpacity={0.85}>
          <Text style={s.ctaText}>{step === 4 ? 'Pay Now' : 'Continue'}</Text>
        </TouchableOpacity>
        <View style={s.secureBadge}>
          <Ionicons name="shield-checkmark-outline" size={14} color={DARK_GRN} />
          <Text style={s.secureText}>Secure Identity Verification</Text>
        </View>
      </View>

      {/* ── Picker Modal ── */}
      <Modal visible={pickerOpen} transparent animationType="fade" onRequestClose={() => setPickerOpen(false)}>
        <TouchableOpacity style={s.overlay} activeOpacity={1} onPress={() => setPickerOpen(false)}>
          <View style={s.pickerSheet} onStartShouldSetResponder={() => true}>
            <Text style={s.pickerTitle}>{pickerTitle}</Text>
            <FlatList
              data={pickerList}
              keyExtractor={item => item}
              renderItem={({ item }) => (
                <TouchableOpacity
                  style={s.pickerItem}
                  onPress={() => { pickerCb(item); setPickerOpen(false) }}
                  activeOpacity={0.7}
                >
                  <Text style={s.pickerItemText}>{item}</Text>
                </TouchableOpacity>
              )}
            />
          </View>
        </TouchableOpacity>
      </Modal>
    </View>
  )
}

const s = StyleSheet.create({
  root: { flex: 1, backgroundColor: BG },

  header: {
    flexDirection: 'row', alignItems: 'center',
    paddingHorizontal: 20, paddingTop: 12, paddingBottom: 10,
  },
  backBtn: {
    width: 36, height: 36, borderRadius: 18,
    alignItems: 'center', justifyContent: 'center',
  },
  logo: { flex: 1, height: 44 },
  stepLabel: { fontSize: 14, fontWeight: '600', color: GREEN, minWidth: 76, textAlign: 'right' },

  progress: { flexDirection: 'row', paddingHorizontal: 20, gap: 6, marginBottom: 20 },
  progressSeg: { flex: 1, height: 4, borderRadius: 2, backgroundColor: '#D0D5DD' },
  progressDone: { backgroundColor: DARK_GRN },

  content: { paddingHorizontal: 20 },
  title: { fontSize: 30, fontWeight: '700', color: '#101828', lineHeight: 38, marginBottom: 4 },
  sub: { fontSize: 14, color: GREEN, fontWeight: '500', marginBottom: 22 },

  form: { gap: 18 },

  field: {
    flexDirection: 'row', alignItems: 'center',
    borderWidth: 1.5, borderColor: BORDER, borderRadius: 12,
    paddingHorizontal: 14, height: 52, backgroundColor: '#fff',
  },
  fieldIcon: { marginRight: 10 },
  fieldText: { flex: 1, fontSize: 15, color: '#101828' },
  fieldPh: { color: '#9CA3AF' },
  input: {
    flex: 1, fontSize: 15, color: '#101828',
    ...(Platform.OS === 'web' ? { outlineStyle: 'none' } : {}),
  } as any,

  labelText: { fontSize: 14, fontWeight: '600', color: '#101828' },
  labelNote: { fontSize: 12, color: GRAY, fontWeight: '400' },

  cc: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  flag: { fontSize: 18 },
  dialCode: { fontSize: 14, fontWeight: '600', color: '#101828' },
  divider: { width: 1, height: 22, backgroundColor: BORDER, marginHorizontal: 10 },

  chipRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  expChip: {
    borderWidth: 1.5, borderColor: BORDER, borderRadius: 12,
    paddingHorizontal: 10, paddingVertical: 8, minWidth: 60,
    alignItems: 'center', backgroundColor: '#fff',
  },
  expChipOn: { borderColor: GREEN, backgroundColor: '#E8F5EB' },
  expChipTop: { fontSize: 11, fontWeight: '600', color: '#344054' },
  expChipSub: { fontSize: 10, color: GRAY, marginTop: 2 },
  expChipTextOn: { color: GREEN },

  popLabel: { fontSize: 12, color: GREEN, fontWeight: '500', marginTop: 10, marginBottom: 8 },
  specWrap: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  specChip: {
    borderWidth: 1.5, borderColor: BORDER, borderRadius: 20,
    paddingHorizontal: 12, paddingVertical: 6, backgroundColor: '#fff',
  },
  specChipOn: { borderColor: GREEN, backgroundColor: '#E8F5EB' },
  specText: { fontSize: 13, color: '#344054' },
  specTextOn: { color: GREEN, fontWeight: '600' },

  uploadCard: {
    flexDirection: 'row', gap: 14, padding: 14, alignItems: 'center',
    borderWidth: 1.5, borderColor: GREEN,
    borderRadius: 12, backgroundColor: '#fff',
    ...(Platform.OS === 'web' ? { borderStyle: 'dashed' } : {}),
  } as any,
  uploadDocImg: {
    width: 64,
    height: 64,
  },
  uploadContent: {
    flex: 1,
    alignItems: 'center',
  },
  uploadLabel: { fontSize: 14, fontWeight: '600', color: '#101828', marginBottom: 2, textAlign: 'center' },
  uploadHint: { fontSize: 11, color: GRAY, marginBottom: 8, textAlign: 'center' },
  uploadBtn: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6,
    borderWidth: 1.5, borderColor: GREEN, borderRadius: 8,
    paddingVertical: 7, width: '100%',
  },
  uploadBtnText: { fontSize: 13, color: GREEN, fontWeight: '600' },

  termsRow: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  checkbox: {
    width: 20, height: 20, borderRadius: 4,
    borderWidth: 1.5, borderColor: BORDER, backgroundColor: '#fff',
    alignItems: 'center', justifyContent: 'center',
  },
  checkboxOn: { backgroundColor: GREEN, borderColor: GREEN },
  termsText: { flex: 1, fontSize: 13, color: '#344054', lineHeight: 20 },
  termsLink: { color: GREEN, fontWeight: '600' },

  payCard: {
    borderWidth: 1, borderColor: '#1FAF38', borderRadius: 16,
    padding: 16, backgroundColor: '#EAF7ED', gap: 10,
  },
  offerTag: {
    backgroundColor: GREEN, borderRadius: 4,
    paddingHorizontal: 6, paddingVertical: 2,
  },
  offerText: { fontSize: 10, fontWeight: '700', color: '#fff', letterSpacing: 0.5 },
  payTitle: { fontSize: 15, fontWeight: '600', color: '#101828' },
  priceOld: { fontSize: 14, color: GRAY, textDecorationLine: 'line-through' },
  priceNew: { fontSize: 28, fontWeight: '700', color: '#101828' },
  lifeBadge: {
    borderWidth: 1.5, borderColor: GREEN, borderRadius: 20,
    paddingHorizontal: 10, paddingVertical: 3,
  },
  lifeText: { fontSize: 11, color: GREEN, fontWeight: '600' },
  payNote: { fontSize: 12, color: GRAY, lineHeight: 18 },
  payIllus: { width: 100, height: 72 },

  featCard: {
    backgroundColor: '#fff', borderRadius: 16,
    flexDirection: 'row', flexWrap: 'wrap',
    ...(Platform.OS !== 'web' ? {
      shadowColor: '#000',
      shadowOffset: { width: 0, height: 2 },
      shadowOpacity: 0.06,
      shadowRadius: 8,
      elevation: 2,
    } : { boxShadow: '0px 2px 8px rgba(0,0,0,0.06)' } as object),
  },
  featItem: { width: '50%', alignItems: 'center', paddingVertical: 20, paddingHorizontal: 8 },
  featIconWrap: {
    width: 48, height: 48, borderRadius: 24, backgroundColor: '#E8F5EB',
    alignItems: 'center', justifyContent: 'center', marginBottom: 8,
  },
  featTitle: { fontSize: 13, fontWeight: '700', color: '#101828', textAlign: 'center', marginBottom: 4 },
  featDesc: { fontSize: 11, color: GRAY, textAlign: 'center', lineHeight: 16 },

  bottom: {
    paddingHorizontal: 20, paddingTop: 12, gap: 10,
    alignItems: 'center', backgroundColor: BG,
    borderTopWidth: 1, borderTopColor: '#E5EAE6',
  },
  ctaBtn: {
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
  ctaText: { fontSize: 18, fontWeight: '700', color: '#fff' },
  secureBadge: {
    flexDirection: 'row', alignItems: 'center', gap: 6,
    borderWidth: 1.5, borderColor: BORDER, borderRadius: 20,
    paddingHorizontal: 14, paddingVertical: 6,
  },
  secureText: { fontSize: 12, fontWeight: '500', color: DARK_GRN },

  overlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.4)', justifyContent: 'flex-end' },
  pickerSheet: {
    backgroundColor: '#fff', borderTopLeftRadius: 24, borderTopRightRadius: 24,
    padding: 20, maxHeight: '65%',
  },
  pickerTitle: { fontSize: 18, fontWeight: '700', color: '#101828', marginBottom: 14 },
  pickerItem: { paddingVertical: 14, borderBottomWidth: 1, borderBottomColor: '#F3F4F6' },
  pickerItemText: { fontSize: 15, color: '#101828' },
})
