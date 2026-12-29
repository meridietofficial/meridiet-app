import React, { useState, useRef, useEffect } from 'react'
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  TextInput,
  Modal,
  FlatList,
  Alert,
  ActivityIndicator,
  Platform,
  StatusBar,
  KeyboardAvoidingView,
  Dimensions,
} from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { Ionicons } from '@expo/vector-icons'
import type { NativeStackNavigationProp } from '@react-navigation/native-stack'
import type { RouteProp } from '@react-navigation/native'
import type { UserStackParamList } from '../../navigation/types'
import dietFormApi from '../../api/dietFormApi'
import apiClient from '../../api/client'
import ENDPOINTS from '../../api/endpoints'
import paymentApi, { type OrderData } from '../../api/paymentApi'
import userApi from '../../api/user'
import { IN_STATES } from '../../data/indiaCities'
import { useAuth } from '../../context/AuthContext'
import { WebView } from 'react-native-webview'

// ─── Design Tokens ────────────────────────────────────────────────────────────
const GREEN    = '#006E1B'
const LIGHT_BG = '#EAF7ED'
const BG       = '#F7FAF7'
const SCREEN_H = Dimensions.get('window').height

// ─── Types ────────────────────────────────────────────────────────────────────
type Props = {
  navigation: NativeStackNavigationProp<UserStackParamList, 'DietForm'>
  route: RouteProp<UserStackParamList, 'DietForm'>
}

interface FormData {
  // Step 1
  fullName: string
  mobileNumber: string
  email: string
  dob: string
  gender: string
  heightUnit: 'cm' | 'ft/in'
  height: string
  heightFt: string
  heightIn: string
  weightUnit: 'kg' | 'lbs'
  weight: string
  goals: string[]
  // Step 2
  activityLevel: string
  workType: string
  workoutType: string
  breakfastTime: string
  lunchTime: string
  eveningSnackTime: string
  dinnerTime: string
  // Step 3
  dietType: string
  cuisinePreference: string[]
  foodIntolerances: string[]
  foodsDislike: string
  favoriteFoods: string
  wheyProtein: string
  // Step 4
  medicalConditions: string[]
  otherCondition: string
  onMedication: string
  medications: string
  digestiveHealth: string
  smokeAlcohol: string
  healthNotes: string
  // Step 5
  planType: string
  couponCode: string
  contactName: string
  whatsapp: string
  contactEmail: string
  deliveryMethod: string[]
  state: string
  stateCode: string
  city: string
  finalNotes: string
}

type ValidationErrors = Partial<Record<keyof FormData, string>>

// ─── Helper Data ──────────────────────────────────────────────────────────────
const MONTHS = ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec']
const DAYS   = Array.from({ length: 31 }, (_, i) => String(i + 1))
const YEARS  = Array.from({ length: 61 }, (_, i) => String(2010 - i))

const TIME_SLOTS: string[] = []
for (let h = 6; h <= 22; h++) {
  const label = h < 12 ? 'AM' : 'PM'
  const hour  = h > 12 ? h - 12 : h === 0 ? 12 : h
  TIME_SLOTS.push(`${hour}:00 ${label}`)
  if (h < 22) TIME_SLOTS.push(`${hour}:30 ${label}`)
}

const PLANS = [
  { id: '1', icon: '⚡', label: '1 Week',   price: '₹199', salePrice: '₹179', desc: '7-day personalized plan',      badge: null,           offer: { code: 'FESTIVE10', label: '10% OFF' } },
  { id: '2', icon: '👑', label: '1 Month',  price: '₹499', salePrice: '₹399', desc: '28-day personalized plan',     badge: 'Most Popular', offer: { code: 'FESTIVE20', label: '20% OFF' } },
  { id: '3', icon: '📅', label: '3 Months', price: '₹999', salePrice: null,    desc: '3 months + monthly check-ins', badge: 'Best Value',   offer: { code: null,         label: 'FREE CONSULT' } },
]
const PLAN_SLUG:  Record<string, string> = { '1': '1_week', '2': '1_month', '3': '3_months' }
const PLAN_PRICE: Record<string, number> = { '1': 199,      '2': 499,       '3': 999 }

// ─── Razorpay HTML builder ────────────────────────────────────────────────────
function buildRazorpayHtml(o: {
  keyId: string; orderId: string; amount: number; currency: string
  name: string; email: string; contact: string; description: string
}) {
  const opts = JSON.stringify({
    key:      o.keyId,
    amount:   o.amount,
    currency: o.currency,
    order_id: o.orderId,
    name:     'MeriDiet',
    description: o.description,
    prefill: { name: o.name, email: o.email, contact: o.contact },
    theme:   { color: '#006E1B' },
  }).replace(/</g, '\\u003c').replace(/>/g, '\\u003e')

  return `<!DOCTYPE html><html><head>
<meta charset="utf-8"/>
<meta name="viewport" content="width=device-width,initial-scale=1,maximum-scale=1"/>
<style>
*{box-sizing:border-box;margin:0;padding:0}
body{background:#f7faf7;display:flex;align-items:center;justify-content:center;height:100vh;flex-direction:column;font-family:-apple-system,sans-serif}
.sp{width:44px;height:44px;border:4px solid #eaf7ed;border-top-color:#006e1b;border-radius:50%;animation:spin .8s linear infinite}
@keyframes spin{to{transform:rotate(360deg)}}
p{margin-top:16px;color:#667085;font-size:14px}
</style>
</head><body>
<div class="sp"></div><p>Opening payment gateway…</p>
<script src="https://checkout.razorpay.com/v1/checkout.js"></script>
<script>
(function(){
  var opts=${opts};
  opts.handler=function(r){window.ReactNativeWebView.postMessage(JSON.stringify({type:'success',data:r}))};
  opts.modal={ondismiss:function(){window.ReactNativeWebView.postMessage(JSON.stringify({type:'cancelled'}))}};
  var rzp=new Razorpay(opts);
  rzp.on('payment.failed',function(r){window.ReactNativeWebView.postMessage(JSON.stringify({type:'failed',data:r.error}))});
  rzp.open();
})();
</script></body></html>`
}

type CouponData = {
  coupon_id: number
  code: string
  discount_type: string
  discount_value: number
  original_amount: number
  discount_applied: number
  final_amount: number
}

// ─── Mapping helpers ──────────────────────────────────────────────────────────
const toSnake = (s: string) =>
  s.toLowerCase().replace(/[\s/]+/g, '_').replace(/[^a-z0-9_]/g, '')

const goalsMap: Record<string, string> = {
  'Weight Loss':       'weight_loss',
  'Fat Loss':          'fat_loss',
  'Muscle Gain':       'muscle_gain',
  'PCOS Support':      'pcos_support',
  'Healthy Lifestyle': 'healthy_lifestyle',
}

const ACTIVITY_MAP: Record<string, string> = {
  'Sedentary':         'sedentary',
  'Lightly Active':    'lightly_active',
  'Moderately Active': 'moderately_active',
  'Very Active':       'very_active',
}
const WORKOUT_MAP: Record<string, string> = {
  'None':                    'none',
  'Gym / Strength Training':  'gym',
  'Yoga / Meditation':        'yoga',
  'Running / Cardio':         'running',
  'Sports':                   'sports',
  'Mixed':                    'mixed',
}
const DIET_TYPE_MAP: Record<string, string> = {
  'Vegetarian':     'vegetarian',
  'Non-Vegetarian': 'non_vegetarian',
  'Eggetarian':     'eggetarian',
}
const WHEY_MAP: Record<string, string> = {
  'Yes, I already use it': 'yes_using',
  'Open to trying it':     'open_to_trying',
  'No, prefer food-only':  'no_food_only',
}
const SMOKE_MAP: Record<string, string> = {
  'Neither':             'neither',
  'Smoke':               'smoke',
  'Occasionally Smoke':  'occasionally_smoke',
  'Consume Alcohol':     'alcohol',
  'Occasionally Drink':  'occasionally_drink',
  'Both':                'both',
}
const MEDICATION_MAP: Record<string, string> = {
  'Yes, regularly':    'yes_regularly',
  'Yes, occasionally': 'yes_occasionally',
  'No':                'no',
}
const ALLERGY_MAP: Record<string, string> = {
  'None':            'none',
  'Gluten':          'gluten',
  'Dairy / Lactose': 'dairy_lactose',
  'Nuts':            'nuts',
  'Soy':             'soy',
  'Eggs':            'eggs',
}

// ─── Chip Component ───────────────────────────────────────────────────────────
interface ChipProps {
  label: string
  subLabel?: string
  selected: boolean
  onPress: () => void
  style?: object
}
const Chip: React.FC<ChipProps> = ({ label, subLabel, selected, onPress, style }) => (
  <TouchableOpacity
    activeOpacity={0.75}
    onPress={onPress}
    style={[styles.chip, selected && styles.chipSelected, style]}
  >
    {selected && (
      <View style={styles.chipCheck}>
        <Ionicons name="checkmark-circle" size={15} color={GREEN} />
      </View>
    )}
    <Text style={[styles.chipText, selected && styles.chipTextSelected]}>{label}</Text>
    {subLabel ? (
      <Text style={[styles.chipSubText, selected && styles.chipSubTextSelected]}>{subLabel}</Text>
    ) : null}
  </TouchableOpacity>
)

// ─── Field wrapper ────────────────────────────────────────────────────────────
const Field: React.FC<{ label: string; required?: boolean; error?: string; right?: React.ReactNode; children: React.ReactNode }> = ({
  label, required, error, right, children,
}) => (
  <View style={styles.fieldWrap}>
    <View style={styles.fieldLabelRow}>
      <Text style={styles.fieldLabel}>{label}{required ? <Text style={{ color: '#E53935' }}> *</Text> : null}</Text>
      {right ?? null}
    </View>
    {children}
    {error ? <Text style={styles.fieldError}>{error}</Text> : null}
  </View>
)

// ─── Unit Toggle ──────────────────────────────────────────────────────────────
const UnitToggle: React.FC<{ options: string[]; value: string; onChange: (v: string) => void }> = ({
  options, value, onChange,
}) => (
  <View style={styles.unitToggle}>
    {options.map(opt => (
      <TouchableOpacity
        key={opt}
        style={[styles.unitToggleBtn, value === opt && styles.unitToggleBtnActive]}
        onPress={() => onChange(opt)}
        activeOpacity={0.8}
      >
        <Text style={[styles.unitToggleText, value === opt && styles.unitToggleTextActive]}>{opt}</Text>
      </TouchableOpacity>
    ))}
  </View>
)

// ─── Main Component ───────────────────────────────────────────────────────────
export default function DietFormScreen({ navigation, route }: Props) {
  const insets    = useSafeAreaInsets()
  const scrollRef = useRef<ScrollView>(null)
  const { user, updateUser } = useAuth()

  const resume = route.params

  // Derive stateCode from state name when resuming
  const resumeStateName = resume?.resumeData?.state ?? ''
  const resumeStateCode = resumeStateName
    ? (IN_STATES.find(s => s.name === resumeStateName)?.isoCode ?? '')
    : ''

  const [step, setStep]       = useState(resume?.resumeStep ?? 1)
  const [loading, setLoading] = useState(false)
  const [formId, setFormId]   = useState<number | null>(resume?.resumeFormId ?? null)
  const [errors, setErrors]   = useState<ValidationErrors>({})

  const [form, setForm] = useState<FormData>({
    // Pre-fill from logged-in user where available
    fullName:     resume?.resumeData?.fullName ?? user?.full_name    ?? '',
    mobileNumber: user?.phone_number ?? '',
    email:        user?.email        ?? '',
    dob: '',
    gender: '', heightUnit: 'cm', height: '', heightFt: '', heightIn: '',
    weightUnit: 'kg', weight: '', goals: [],
    activityLevel: '', workType: '', workoutType: '',
    breakfastTime: '8:00 AM', lunchTime: '1:30 PM', eveningSnackTime: '5:00 PM', dinnerTime: '8:00 PM',
    dietType: '', cuisinePreference: [], foodIntolerances: [],
    foodsDislike: '', favoriteFoods: '', wheyProtein: '',
    medicalConditions: [], otherCondition: '', onMedication: '', medications: '',
    digestiveHealth: '', smokeAlcohol: '', healthNotes: '',
    planType: resume?.resumeData?.planType ? String(resume.resumeData.planType) : '2',
    couponCode: '',
    // Step 5 contact pre-filled from user auth
    contactName:    resume?.resumeData?.fullName ?? user?.full_name    ?? '',
    whatsapp:       user?.phone_number ?? '',
    contactEmail:   user?.email        ?? '',
    deliveryMethod: [],
    state:     resumeStateName,
    stateCode: resumeStateCode,
    city:      resume?.resumeData?.city ?? '',
    finalNotes: '',
  })

  // DOB picker state
  const [dobModalVisible, setDobModalVisible] = useState(false)
  const [dobDay,   setDobDay]   = useState('1')
  const [dobMonth, setDobMonth] = useState('Jan')
  const [dobYear,  setDobYear]  = useState('1995')

  // Meal time picker state
  const [mealModal, setMealModal]   = useState<keyof FormData | null>(null)

  // State/city modal
  const [stateModalVisible, setStateModalVisible] = useState(false)
  const [cityModalVisible,  setCityModalVisible]  = useState(false)
  const [stateSearch, setStateSearch] = useState('')
  const [citySearch,  setCitySearch]  = useState('')

  // Cities (fetched from countriesnow API when state changes)
  const [cities, setCities]           = useState<string[]>([])
  const [citiesLoading, setCitiesLoading] = useState(false)

  // Coupon
  const [couponData, setCouponData]     = useState<CouponData | null>(null)
  const [couponLoading, setCouponLoading] = useState(false)
  const [couponError, setCouponError]   = useState<string | null>(null)

  // Payment
  const [razorpayVisible, setRazorpayVisible]   = useState(false)
  const [razorpayHtml,    setRazorpayHtml]       = useState('')
  const [orderData,       setOrderData]          = useState<OrderData | null>(null)
  const [paymentVerifying, setPaymentVerifying]  = useState(false)
  const [showSuccess,     setShowSuccess]        = useState(false)
  const [walletPaying,    setWalletPaying]       = useState(false)

  // ── Field updater ──────────────────────────────────────────────────────────
  const set = <K extends keyof FormData>(key: K, value: FormData[K]) => {
    setForm(prev => ({ ...prev, [key]: value }))
    setErrors(prev => ({ ...prev, [key]: undefined }))
  }

  const toggleArray = (key: keyof FormData, value: string, exclusive?: string) => {
    setForm(prev => {
      const arr = prev[key] as string[]
      // "None" / exclusive clears the rest; selecting another clears "None"
      if (exclusive && value === exclusive) {
        return { ...prev, [key]: arr.includes(value) ? [] : [value] }
      }
      let next = arr.includes(value) ? arr.filter(v => v !== value) : [...arr.filter(v => v !== exclusive), value]
      return { ...prev, [key]: next }
    })
    setErrors(prev => ({ ...prev, [key]: undefined }))
  }

  // ── Fetch cities when state changes ───────────────────────────────────────
  useEffect(() => {
    if (!form.state) { setCities([]); return }
    setCitiesLoading(true)
    setCities([])
    fetch('https://countriesnow.space/api/v0.1/countries/state/cities', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ country: 'India', state: form.state }),
    })
      .then(r => r.json())
      .then(res => { if (!res.error) setCities(res.data ?? []) })
      .catch(() => {})
      .finally(() => setCitiesLoading(false))
  }, [form.state])

  // ── Coupon ─────────────────────────────────────────────────────────────────
  const applyCoupon = async (code?: string) => {
    const c = (code ?? form.couponCode).trim().toUpperCase()
    if (!c) return
    setCouponLoading(true)
    setCouponError(null)
    try {
      const res = await apiClient.apiPost<{ success: true; data: CouponData }>(
        ENDPOINTS.coupons.validate,
        {
          code: c,
          applicable_type: 'diet_plan',
          amount: PLAN_PRICE[form.planType] ?? 499,
          plan:   PLAN_SLUG[form.planType]  ?? '1_month',
        }
      )
      set('couponCode', c)
      setCouponData(res.data)
    } catch (err: unknown) {
      setCouponError(err instanceof Error ? err.message : 'Invalid or expired coupon')
      setCouponData(null)
    } finally {
      setCouponLoading(false)
    }
  }

  const removeCoupon = () => {
    setCouponData(null)
    setCouponError(null)
    set('couponCode', '')
  }

  // ── Validation ─────────────────────────────────────────────────────────────
  const validate = (): boolean => {
    const errs: ValidationErrors = {}
    if (step === 1) {
      if (!form.fullName.trim())    errs.fullName    = 'Full name is required'
      if (!form.mobileNumber.trim() || form.mobileNumber.length !== 10)
                                     errs.mobileNumber = 'Enter a valid 10-digit number'
      if (!form.email.trim() || !/\S+@\S+\.\S+/.test(form.email))
                                     errs.email       = 'Enter a valid email address'
      if (!form.dob)                 errs.dob         = 'Date of birth is required'
      if (!form.gender)              errs.gender      = 'Please select a gender'
      if (form.heightUnit === 'cm' && !form.height)
                                     errs.height      = 'Height is required'
      if (form.heightUnit === 'ft/in' && !form.heightFt)
                                     errs.heightFt    = 'Height is required'
      if (!form.weight)              errs.weight      = 'Weight is required'
    } else if (step === 2) {
      if (!form.activityLevel)       errs.activityLevel = 'Please select an activity level'
      if (!form.workType)            errs.workType      = 'Please select a work type'
    } else if (step === 3) {
      if (!form.dietType)            errs.dietType    = 'Please select a diet type'
      if (!form.wheyProtein)         errs.wheyProtein = 'Please select an option'
    } else if (step === 4) {
      if (!form.medicalConditions.length) errs.medicalConditions = 'Please select at least one option'
      if (!form.onMedication)        errs.onMedication   = 'Please select an option'
      if (!form.digestiveHealth)     errs.digestiveHealth = 'Please select an option'
      if (!form.smokeAlcohol)        errs.smokeAlcohol   = 'Please select an option'
    } else if (step === 5) {
      if (!form.contactName.trim())  errs.contactName  = 'Name is required'
      if (!form.whatsapp.trim() || form.whatsapp.length !== 10)
                                     errs.whatsapp     = 'Enter a valid 10-digit number'
      if (!form.contactEmail.trim() || !/\S+@\S+\.\S+/.test(form.contactEmail))
                                     errs.contactEmail = 'Enter a valid email'
      if (!form.deliveryMethod.length) errs.deliveryMethod = 'Please select a delivery method'
      if (!form.state)               errs.state       = 'Please select a state'
      if (!form.city)                errs.city        = 'Please select a city'
    }
    setErrors(errs)
    return Object.keys(errs).length === 0
  }

  // ── API calls ──────────────────────────────────────────────────────────────
  const handleNext = async () => {
    if (!validate()) return
    setLoading(true)
    try {
      if (step === 1) {
        let heightVal = 0
        if (form.heightUnit === 'cm') {
          heightVal = parseFloat(form.height) || 0
        } else {
          const ft = parseFloat(form.heightFt) || 0
          const inch = parseFloat(form.heightIn) || 0
          heightVal = ft * 30.48 + inch * 2.54
        }
        const payload: Record<string, unknown> = {
          full_name:    form.fullName,
          gender:       form.gender === 'Prefer not to say' ? 'prefer_not_to_say' : form.gender.toLowerCase(),
          dob:          form.dob,
          height_unit:  form.heightUnit === 'cm' ? 'cm' : 'ft_in',
          height:       heightVal,
          weight_unit:  form.weightUnit,
          weight:       parseFloat(form.weight) || 0,
          goals:        form.goals.map(g => goalsMap[g] ?? toSnake(g)),
          email:        form.email,
          whatsapp:     '+91' + form.mobileNumber,
        }
        const res = await dietFormApi.create(payload)
        setFormId(res.data.id)
      } else if (step === 2) {
        await dietFormApi.update(formId!, {
          activity_level:     ACTIVITY_MAP[form.activityLevel] ?? toSnake(form.activityLevel),
          work_type:          toSnake(form.workType),
          workout_type:       WORKOUT_MAP[form.workoutType] ?? toSnake(form.workoutType),
          breakfast_time:     form.breakfastTime,
          lunch_time:         form.lunchTime,
          evening_snack_time: form.eveningSnackTime,
          dinner_time:        form.dinnerTime,
        })
      } else if (step === 3) {
        await dietFormApi.update(formId!, {
          diet_type:          DIET_TYPE_MAP[form.dietType] ?? toSnake(form.dietType),
          cuisine_preference: form.cuisinePreference.map(c => toSnake(c)),
          food_allergies:     form.foodIntolerances.map(v => ALLERGY_MAP[v] ?? toSnake(v)),
          foods_dislike:      form.foodsDislike,
          favorite_foods:     form.favoriteFoods,
          whey_protein:       WHEY_MAP[form.wheyProtein] ?? toSnake(form.wheyProtein),
        })
      } else if (step === 4) {
        const step4: Record<string, unknown> = {
          medical_conditions: form.medicalConditions.filter(c => c !== 'Other').map(toSnake),
          on_medication:      MEDICATION_MAP[form.onMedication] ?? toSnake(form.onMedication),
          digestive_health:   toSnake(form.digestiveHealth),
          smoke_alcohol:      SMOKE_MAP[form.smokeAlcohol] ?? toSnake(form.smokeAlcohol),
          health_notes:       form.healthNotes,
        }
        if (form.medicalConditions.includes('Other') && form.otherCondition.trim()) {
          step4.other_condition = form.otherCondition.trim()
        }
        if ((form.onMedication === 'Yes, regularly' || form.onMedication === 'Yes, occasionally') && form.medications.trim()) {
          step4.medications = form.medications.trim()
        }
        await dietFormApi.update(formId!, step4)
      } else if (step === 5) {
        // Save step 5 fields
        await dietFormApi.update(formId!, {
          plan_type:       parseInt(form.planType, 10),
          contact_name:    form.contactName,
          delivery_method: form.deliveryMethod,
          city:            form.city,
          state:           form.state,
          state_code:      form.stateCode,
          final_notes:     form.finalNotes,
        })
        // Create Razorpay order and open checkout
        const orderRes = await paymentApi.createOrder(
          form.planType,
          formId!,
          couponData?.code,
        )
        const od = orderRes.data
        setOrderData(od)
        const html = buildRazorpayHtml({
          keyId:       od.key_id,
          orderId:     od.order_id,
          amount:      (od.final_amount ?? od.amount) * 100,
          currency:    od.currency ?? 'INR',
          name:        form.contactName || form.fullName,
          email:       form.contactEmail,
          contact:     '+91' + form.whatsapp,
          description: `${PLANS.find(p => p.id === form.planType)?.label ?? ''} Diet Plan`,
        })
        setRazorpayHtml(html)
        setRazorpayVisible(true)
        return
      }
      scrollRef.current?.scrollTo({ y: 0, animated: false })
      setStep(s => s + 1)
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Something went wrong. Please try again.'
      Alert.alert('Error', msg)
    } finally {
      setLoading(false)
    }
  }

  // ── Razorpay WebView message handler ───────────────────────────────────────
  const handleWebViewMessage = async (event: { nativeEvent: { data: string } }) => {
    let msg: { type: string; data?: Record<string, string> }
    try { msg = JSON.parse(event.nativeEvent.data) } catch { return }

    if (msg.type === 'success' && msg.data) {
      setRazorpayVisible(false)
      setPaymentVerifying(true)
      try {
        await paymentApi.verify({
          razorpay_order_id:   msg.data.razorpay_order_id,
          razorpay_payment_id: msg.data.razorpay_payment_id,
          razorpay_signature:  msg.data.razorpay_signature,
        })
        setShowSuccess(true)
      } catch (err: unknown) {
        Alert.alert(
          'Verification Failed',
          err instanceof Error ? err.message : 'Payment verification failed. Please contact support.',
        )
      } finally {
        setPaymentVerifying(false)
      }
    } else if (msg.type === 'cancelled') {
      setRazorpayVisible(false)
      if (orderData?.order_id) {
        paymentApi.failed(orderData.order_id).catch(() => {})
      }
      Alert.alert('Payment Cancelled', 'Your form is saved. You can try again anytime.')
    } else if (msg.type === 'failed') {
      setRazorpayVisible(false)
      if (orderData?.order_id) {
        paymentApi.failed(orderData.order_id).catch(() => {})
      }
      Alert.alert('Payment Failed', 'Payment could not be completed. Please try again.')
    }
  }

  async function handleWalletPay() {
    if (!formId) return
    if (!validate()) return
    setWalletPaying(true)
    try {
      // Save step 5 fields first
      await dietFormApi.update(formId, {
        plan_type:       parseInt(form.planType, 10),
        contact_name:    form.contactName,
        delivery_method: form.deliveryMethod,
        city:            form.city,
        state:           form.state,
        state_code:      form.stateCode,
        final_notes:     form.finalNotes,
      })
      await paymentApi.purchaseWithWallet(form.planType, formId, couponData?.code)
      userApi.profile().then(res => updateUser(res.data)).catch(() => {})
      setShowSuccess(true)
    } catch (e: any) {
      Alert.alert('Payment Failed', e.message ?? 'Could not complete wallet payment. Please try again.')
    } finally {
      setWalletPaying(false)
    }
  }

  const handleBack = () => {
    scrollRef.current?.scrollTo({ y: 0, animated: false })
    setStep(s => s - 1)
  }

  // ── DOB picker confirm ─────────────────────────────────────────────────────
  const confirmDob = () => {
    const monthIdx = MONTHS.indexOf(dobMonth) + 1
    const mm = String(monthIdx).padStart(2, '0')
    const dd = String(dobDay).padStart(2, '0')
    set('dob', `${dobYear}-${mm}-${dd}`)
    setDobModalVisible(false)
  }

  const dobDisplay = form.dob
    ? (() => {
        const [y, m, d] = form.dob.split('-')
        return `${d} ${MONTHS[parseInt(m, 10) - 1]} ${y}`
      })()
    : 'Select date of birth'

  // ── Render helpers ─────────────────────────────────────────────────────────
  const renderHeader = () => (
    <View style={styles.header}>
      <StatusBar barStyle="dark-content" backgroundColor="#fff" />
      <View style={styles.headerRow}>
        <TouchableOpacity onPress={() => navigation.goBack()} activeOpacity={0.7} style={styles.headerBackBtn}>
          <Ionicons name="arrow-back" size={22} color="#202020" />
        </TouchableOpacity>
        <Text style={styles.headerLogo}>Diet Form</Text>
        <Text style={styles.headerStep}>Step {step} of 5</Text>
      </View>
      <View style={styles.progressBar}>
        {[1, 2, 3, 4, 5].map(n => (
          <View
            key={n}
            style={[styles.progressSegment, n <= step && styles.progressSegmentFilled]}
          />
        ))}
      </View>
    </View>
  )

  const renderBottom = () => (
    <View style={[styles.bottomArea, { paddingBottom: insets.bottom + 8 }]}>
      <View style={styles.secureBadge}>
        <Ionicons name="lock-closed-outline" size={12} color="#667085" />
        <Text style={styles.secureText}> Secure Identity Verification</Text>
      </View>
      <View style={styles.bottomBtns}>
        {step > 1 && (
          <TouchableOpacity style={styles.backBtnOutline} onPress={handleBack} activeOpacity={0.8}>
            <Ionicons name="arrow-back" size={16} color={GREEN} />
            <Text style={styles.backBtnText}> Back</Text>
          </TouchableOpacity>
        )}
        <TouchableOpacity
          style={[styles.nextBtn, step > 1 && styles.nextBtnWithBack]}
          onPress={handleNext}
          activeOpacity={0.85}
          disabled={loading || walletPaying}
        >
          {loading
            ? <ActivityIndicator color="#fff" size="small" />
            : <Text style={styles.nextBtnText}>{step === 5 ? 'Pay via Razorpay →' : 'Next →'}</Text>}
        </TouchableOpacity>

        {/* Wallet payment option — only shown on last step */}
        {step === 5 && (
          <View style={styles.walletPayWrap}>
            {user?.wallet_balance != null && (
              <Text style={styles.walletPayHint}>
                💰 Wallet balance: ₹{Number(user.wallet_balance).toLocaleString('en-IN', { minimumFractionDigits: 2 })}
              </Text>
            )}
            {(() => {
              const effectivePrice = couponData?.final_amount ?? PLAN_PRICE[form.planType] ?? 999
              const hasEnough = user?.wallet_balance == null || Number(user.wallet_balance) >= effectivePrice
              const isDisabled = walletPaying || loading || !hasEnough
              return (
                <TouchableOpacity
                  style={[styles.walletPayBtn, isDisabled && styles.walletPayBtnDisabled]}
                  onPress={handleWalletPay}
                  activeOpacity={0.85}
                  disabled={isDisabled}
                >
                  {walletPaying
                    ? <ActivityIndicator color={GREEN} size="small" />
                    : <Text style={styles.walletPayBtnText}>
                        {!hasEnough ? 'Insufficient Wallet Balance' : `Pay with Wallet  ₹${effectivePrice}`}
                      </Text>}
                </TouchableOpacity>
              )
            })()}
          </View>
        )}
      </View>
    </View>
  )

  // ── Step 1 ─────────────────────────────────────────────────────────────────
  const renderStep1 = () => (
    <>
      <Text style={styles.stepTitle}>Basic Information</Text>
      <Text style={styles.stepSubtitle}>Let's start with some basic details</Text>

      <Field label="Full Name" required error={errors.fullName}>
        <View style={[styles.inputRow, !!errors.fullName && styles.inputError]}>
          <Ionicons name="person-outline" size={18} color="#98A2B3" style={styles.inputIcon} />
          <TextInput
            style={styles.inputField}
            value={form.fullName}
            onChangeText={v => set('fullName', v)}
            placeholder="Enter your full name"
            placeholderTextColor="#98A2B3"
          />
        </View>
      </Field>

      <Field label="Mobile Number" required error={errors.mobileNumber}>
        <View style={[styles.inputRow, !!errors.mobileNumber && styles.inputError]}>
          <View style={styles.phonePrefix}>
            <Text style={styles.phonePrefixText}>🇮🇳 +91</Text>
          </View>
          <View style={styles.phoneDivider} />
          <TextInput
            style={[styles.inputField, { flex: 1 }]}
            value={form.mobileNumber}
            onChangeText={v => set('mobileNumber', v.replace(/[^0-9]/g, '').slice(0, 10))}
            placeholder="Enter your 10-digit number"
            placeholderTextColor="#98A2B3"
            keyboardType="phone-pad"
            maxLength={10}
          />
        </View>
      </Field>

      <Field label="Email Address" required error={errors.email}>
        <View style={[styles.inputRow, !!errors.email && styles.inputError]}>
          <Ionicons name="mail-outline" size={18} color="#98A2B3" style={styles.inputIcon} />
          <TextInput
            style={styles.inputField}
            value={form.email}
            onChangeText={v => set('email', v)}
            placeholder="Enter your email address"
            placeholderTextColor="#98A2B3"
            keyboardType="email-address"
            autoCapitalize="none"
          />
        </View>
      </Field>

      <Field label="Date of Birth" required error={errors.dob}>
        <TouchableOpacity
          style={[styles.inputRow, styles.inputRowTouchable, !!errors.dob && styles.inputError]}
          onPress={() => setDobModalVisible(true)}
          activeOpacity={0.8}
        >
          <Ionicons name="calendar-outline" size={18} color="#98A2B3" style={styles.inputIcon} />
          <Text style={[styles.inputFieldText, !form.dob && styles.placeholderText]}>{dobDisplay}</Text>
          <Ionicons name="chevron-down" size={18} color="#98A2B3" />
        </TouchableOpacity>
      </Field>

      <Field label="Gender" required error={errors.gender}>
        <View style={styles.chipWrap}>
          {['Male', 'Female', 'Other', 'Prefer not to say'].map(g => (
            <Chip
              key={g}
              label={g}
              selected={form.gender === g}
              onPress={() => set('gender', g)}
              style={styles.chipHalf}
            />
          ))}
        </View>
      </Field>

      <Field
        label="Height"
        required
        error={errors.height || errors.heightFt}
        right={<UnitToggle options={['cm', 'ft/in']} value={form.heightUnit} onChange={v => set('heightUnit', v as 'cm' | 'ft/in')} />}
      >
        {form.heightUnit === 'cm' ? (
          <View style={[styles.inputRow, !!errors.height && styles.inputError]}>
            <TextInput
              style={styles.inputField}
              value={form.height}
              onChangeText={v => set('height', v)}
              placeholder="50 - 300 cm"
              placeholderTextColor="#98A2B3"
              keyboardType="decimal-pad"
            />
            <Text style={styles.inputSuffix}>cm</Text>
          </View>
        ) : (
          <View style={styles.row}>
            <View style={[styles.inputRow, { flex: 1, marginRight: 8 }, !!errors.heightFt && styles.inputError]}>
              <TextInput
                style={styles.inputField}
                value={form.heightFt}
                onChangeText={v => set('heightFt', v)}
                placeholder="4"
                placeholderTextColor="#98A2B3"
                keyboardType="number-pad"
              />
              <Text style={styles.inputSuffix}>ft</Text>
            </View>
            <View style={[styles.inputRow, { flex: 1 }]}>
              <TextInput
                style={styles.inputField}
                value={form.heightIn}
                onChangeText={v => set('heightIn', v)}
                placeholder="0"
                placeholderTextColor="#98A2B3"
                keyboardType="number-pad"
              />
              <Text style={styles.inputSuffix}>in</Text>
            </View>
          </View>
        )}
      </Field>

      <Field
        label="Weight"
        required
        error={errors.weight}
        right={<UnitToggle options={['kg', 'lbs']} value={form.weightUnit} onChange={v => set('weightUnit', v as 'kg' | 'lbs')} />}
      >
        <View style={[styles.inputRow, !!errors.weight && styles.inputError]}>
          <TextInput
            style={styles.inputField}
            value={form.weight}
            onChangeText={v => set('weight', v)}
            placeholder={form.weightUnit === 'kg' ? '1 - 300 kg' : '1 - 660 lbs'}
            placeholderTextColor="#98A2B3"
            keyboardType="decimal-pad"
          />
          <Text style={styles.inputSuffix}>{form.weightUnit}</Text>
        </View>
      </Field>

      <Field label="Your Health Goal" required>
        <View style={styles.goalGrid}>
          {[
            { k: 'Weight Loss',       e: '⚖️' },
            { k: 'Fat Loss',          e: '🔥' },
            { k: 'Muscle Gain',       e: '💪' },
            { k: 'PCOS Support',      e: '♀️' },
            { k: 'Healthy Lifestyle', e: '🌱' },
          ].map(g => {
            const sel = form.goals.includes(g.k)
            return (
              <TouchableOpacity
                key={g.k}
                style={[styles.goalCard, sel && styles.goalCardSelected]}
                onPress={() => set('goals', [g.k])}
                activeOpacity={0.8}
              >
                {sel && (
                  <View style={styles.goalCheck}>
                    <Ionicons name="checkmark-circle" size={18} color={GREEN} />
                  </View>
                )}
                <Text style={styles.goalEmoji}>{g.e}</Text>
                <Text style={[styles.goalLabel, sel && styles.goalLabelSelected]}>{g.k}</Text>
              </TouchableOpacity>
            )
          })}
        </View>
      </Field>
    </>
  )

  // ── Step 2 ─────────────────────────────────────────────────────────────────
  const renderStep2 = () => (
    <>
      <Text style={styles.stepTitle}>Lifestyle</Text>
      <Text style={styles.stepSubtitle}>Let's know more about you</Text>

      <Field label="Activity Level" required error={errors.activityLevel}>
        <View style={styles.chipWrap}>
          {[
            { label: 'Sedentary',         sub: 'Little / no exercise' },
            { label: 'Lightly Active',    sub: '1–3 days/week' },
            { label: 'Moderately Active', sub: '3–5 days/week' },
            { label: 'Very Active',       sub: '6–7 days/week' },
          ].map(item => (
            <Chip
              key={item.label}
              label={item.label}
              subLabel={item.sub}
              selected={form.activityLevel === item.label}
              onPress={() => set('activityLevel', item.label)}
              style={styles.chipHalf}
            />
          ))}
        </View>
      </Field>

      <Field label="Work Type" required error={errors.workType}>
        <View style={styles.chipRow}>
          {['Desk Job', 'Standing Job', 'Physical Job'].map(wt => (
            <Chip
              key={wt}
              label={wt}
              selected={form.workType === wt}
              onPress={() => set('workType', wt)}
              style={styles.chipFlexGrow}
            />
          ))}
        </View>
      </Field>

      <Field label="Workout Type">
        <View style={styles.chipWrap}>
          {['Gym / Strength Training', 'Yoga / Meditation', 'Running / Cardio', 'Sports', 'Mixed', 'None'].map(wt => (
            <Chip
              key={wt}
              label={wt}
              selected={form.workoutType === wt}
              onPress={() => set('workoutType', wt)}
              style={styles.chipThird}
            />
          ))}
        </View>
      </Field>

      <Field label="Your Meal Schedule">
        {[
          { key: 'breakfastTime'    as const, icon: '☀️', label: 'Breakfast' },
          { key: 'lunchTime'        as const, icon: '🍽️', label: 'Lunch' },
          { key: 'eveningSnackTime' as const, icon: '🍎', label: 'Evening Snack' },
          { key: 'dinnerTime'       as const, icon: '🌙', label: 'Dinner' },
        ].map(meal => (
          <TouchableOpacity
            key={meal.key}
            style={styles.mealRow}
            onPress={() => setMealModal(meal.key)}
            activeOpacity={0.8}
          >
            <Text style={styles.mealIcon}>{meal.icon}</Text>
            <Text style={styles.mealLabel}>{meal.label}</Text>
            <View style={styles.mealTimeBtn}>
              <Text style={styles.mealTimeText}>{form[meal.key] as string}</Text>
              <Ionicons name="chevron-down" size={14} color="#667085" style={{ marginLeft: 4 }} />
            </View>
          </TouchableOpacity>
        ))}
      </Field>
    </>
  )

  // ── Step 3 ─────────────────────────────────────────────────────────────────
  const renderStep3 = () => (
    <>
      <Text style={styles.stepTitle}>Food Preferences</Text>
      <Text style={styles.stepSubtitle}>Let's know what ingredients you prefer</Text>

      <Field label="Diet Type" required error={errors.dietType}>
        <View style={styles.chipRow}>
          {['Vegetarian', 'Non-Vegetarian', 'Eggetarian'].map(dt => (
            <Chip
              key={dt}
              label={dt}
              selected={form.dietType === dt}
              onPress={() => set('dietType', dt)}
              style={styles.chipFlexGrow}
            />
          ))}
        </View>
      </Field>

      <Field label="Cuisine Preference">
        <View style={styles.chipWrap}>
          {['North Indian','South Indian','Bengali','Gujarati','Continental','Maharashtrian','Rajasthani','Punjabi','Hyderabadi','Odia','Bihari','Kerala','Kashmiri','No Preference'].map(c => (
            <Chip
              key={c}
              label={c}
              selected={form.cuisinePreference.includes(c)}
              onPress={() => toggleArray('cuisinePreference', c)}
            />
          ))}
        </View>
      </Field>

      <Field label="Food Allergies / Intolerances">
        <View style={styles.chipWrap}>
          {['None', 'Gluten', 'Eggs', 'Soy', 'Nuts', 'Dairy / Lactose'].map(item => (
            <Chip
              key={item}
              label={item}
              selected={form.foodIntolerances.includes(item)}
              onPress={() => toggleArray('foodIntolerances', item, 'None')}
            />
          ))}
        </View>
      </Field>

      <Field label="Foods You Dislike" required={false}>
        <View style={styles.inputRow}>
          <Ionicons name="ban-outline" size={18} color="#98A2B3" style={styles.inputIcon} />
          <TextInput
            style={styles.inputField}
            value={form.foodsDislike}
            onChangeText={v => set('foodsDislike', v)}
            placeholder="e.g., mushrooms, tofu..."
            placeholderTextColor="#98A2B3"
          />
        </View>
      </Field>

      <Field label="Favorite Foods" required={false}>
        <View style={styles.inputRow}>
          <Ionicons name="heart-outline" size={18} color="#98A2B3" style={styles.inputIcon} />
          <TextInput
            style={styles.inputField}
            value={form.favoriteFoods}
            onChangeText={v => set('favoriteFoods', v)}
            placeholder="e.g., dal, paneer, oats..."
            placeholderTextColor="#98A2B3"
          />
        </View>
      </Field>

      <Field label="Whey Protein / Supplements" required error={errors.wheyProtein}>
        <View style={styles.chipWrap}>
          {['Yes, I already use it', 'Open to trying it', 'No, prefer food-only'].map(opt => (
            <Chip
              key={opt}
              label={opt}
              selected={form.wheyProtein === opt}
              onPress={() => set('wheyProtein', opt)}
              style={styles.chipFlexGrow}
            />
          ))}
        </View>
      </Field>
    </>
  )

  // ── Step 4 ─────────────────────────────────────────────────────────────────
  const renderStep4 = () => (
    <>
      <Text style={styles.stepTitle}>Health & Medical</Text>
      <Text style={styles.stepSubtitle}>Let's know more about your health</Text>

      <Field label="Do you have any medical conditions?" required error={errors.medicalConditions}>
        <View style={styles.chipWrap}>
          {['Diabetes','Thyroid','PCOS / PCOD','High BP','Cholesterol','Heart Condition','None','Other'].map(cond => (
            <Chip
              key={cond}
              label={cond}
              selected={form.medicalConditions.includes(cond)}
              onPress={() => toggleArray('medicalConditions', cond, 'None')}
            />
          ))}
        </View>
        {form.medicalConditions.includes('Other') && (
          <View style={[styles.inputRow, { marginTop: 10 }]}>
            <TextInput
              style={styles.inputField}
              value={form.otherCondition}
              onChangeText={v => set('otherCondition', v.slice(0, 100))}
              placeholder="Please specify your condition"
              placeholderTextColor="#98A2B3"
              maxLength={100}
            />
          </View>
        )}
      </Field>

      <Field label="Are you currently on any medication?" required error={errors.onMedication}>
        <View style={styles.chipWrap}>
          {['Yes, regularly', 'Yes, occasionally', 'No'].map(opt => (
            <Chip
              key={opt}
              label={opt}
              selected={form.onMedication === opt}
              onPress={() => set('onMedication', opt)}
              style={styles.chipFlexGrow}
            />
          ))}
        </View>
        {(form.onMedication === 'Yes, regularly' || form.onMedication === 'Yes, occasionally') && (
          <>
            <Text style={[styles.fieldLabel, { marginTop: 10, marginBottom: 6 }]}>
              List your medications <Text style={{ color: '#98A2B3', fontWeight: '400' }}>(optional)</Text>
            </Text>
            <View style={[styles.inputRow, styles.inputRowMultiline]}>
              <TextInput
                style={[styles.inputField, styles.inputMultiline]}
                value={form.medications}
                onChangeText={v => set('medications', v.slice(0, 150))}
                placeholder="e.g., Metformin, Thyroxine, Vitamin D"
                placeholderTextColor="#98A2B3"
                multiline
                numberOfLines={2}
                textAlignVertical="top"
                maxLength={150}
              />
            </View>
            <Text style={styles.charCount}>{form.medications.length}/150</Text>
          </>
        )}
      </Field>

      <Field label="Digestive Health" required error={errors.digestiveHealth}>
        <View style={styles.chipRow}>
          {['Excellent', 'Good', 'Average', 'Poor'].map(dh => (
            <Chip
              key={dh}
              label={dh}
              selected={form.digestiveHealth === dh}
              onPress={() => set('digestiveHealth', dh)}
              style={styles.chipFlexGrow}
            />
          ))}
        </View>
      </Field>

      <Field label="Smoke or alcohol?" required error={errors.smokeAlcohol}>
        <View style={styles.chipWrap}>
          {['Consume Alcohol', 'Occasionally Drink', 'Smoke', 'Occasionally Smoke', 'Both', 'Neither'].map(opt => (
            <Chip
              key={opt}
              label={opt}
              selected={form.smokeAlcohol === opt}
              onPress={() => set('smokeAlcohol', opt)}
              style={styles.chipHalf}
            />
          ))}
        </View>
      </Field>

      <Field label="Anything else we should know?" required={false}>
        <View style={[styles.inputRow, styles.inputRowMultiline]}>
          <TextInput
            style={[styles.inputField, styles.inputMultiline]}
            value={form.healthNotes}
            onChangeText={v => set('healthNotes', v.slice(0, 250))}
            placeholder="Share any other health information..."
            placeholderTextColor="#98A2B3"
            multiline
            numberOfLines={4}
            textAlignVertical="top"
          />
        </View>
        <Text style={styles.charCount}>{form.healthNotes.length}/250</Text>
      </Field>
    </>
  )

  // ── Step 5 ─────────────────────────────────────────────────────────────────
  const renderStep5 = () => (
    <>
      <Text style={styles.stepTitle}>Final Details</Text>
      <Text style={styles.stepSubtitle}>Let's finish few final details</Text>

      {/* Plan Cards */}
      <Field label="Choose Your Plan" required>
        <View style={styles.planRow}>
          {PLANS.map(plan => {
            const sel = form.planType === plan.id
            return (
              <TouchableOpacity
                key={plan.id}
                style={[styles.planCard, sel && styles.planCardSelected]}
                onPress={() => { set('planType', plan.id); removeCoupon() }}
                activeOpacity={0.85}
              >
                {plan.badge && (
                  <View style={styles.planBadge}>
                    <Text style={styles.planBadgeText}>{plan.badge}</Text>
                  </View>
                )}
                <Text style={styles.planIcon}>{plan.icon}</Text>
                <Text style={styles.planLabel}>{plan.label}</Text>
                <View style={styles.planPriceRow}>
                  {plan.salePrice ? (
                    <>
                      <Text style={styles.planPriceOrig}>{plan.price}</Text>
                      <Text style={styles.planPrice}>{plan.salePrice}</Text>
                    </>
                  ) : (
                    <Text style={styles.planPrice}>{plan.price}</Text>
                  )}
                </View>
                <Text style={styles.planDesc}>{plan.desc}</Text>
                <View style={styles.planOffer}>
                  <Text style={styles.planOfferText}>🎁 {plan.offer.label}</Text>
                </View>
              </TouchableOpacity>
            )
          })}
        </View>
      </Field>

      {/* Coupon */}
      <Field label="Have a coupon code?" required={false}>
        {couponData ? (
          <View style={styles.couponSuccess}>
            <View style={styles.couponSuccessLeft}>
              <Text style={styles.couponSuccessIcon}>🎉</Text>
              <View style={{ flex: 1 }}>
                <Text style={styles.couponSuccessTitle}>"{couponData.code}" applied!</Text>
                <Text style={styles.couponSuccessSub}>
                  You save ₹{couponData.discount_applied.toFixed(0)} — Final: <Text style={{ fontWeight: '700' }}>₹{couponData.final_amount.toFixed(0)}</Text>
                </Text>
              </View>
            </View>
            <TouchableOpacity onPress={removeCoupon} activeOpacity={0.7} style={styles.couponRemoveBtn}>
              <Text style={styles.couponRemoveText}>✕ Remove</Text>
            </TouchableOpacity>
          </View>
        ) : (
          <>
            {(() => {
              const planOffer = PLANS.find(p => p.id === form.planType)?.offer
              if (!planOffer?.code || form.couponCode) return null
              return (
                <TouchableOpacity
                  style={styles.couponSuggestion}
                  onPress={() => applyCoupon(planOffer.code!)}
                  disabled={couponLoading}
                  activeOpacity={0.8}
                >
                  <Text style={styles.couponSuggestionText}>
                    🏷 Use <Text style={{ fontWeight: '700' }}>{planOffer.code}</Text> — {planOffer.label} on this plan
                  </Text>
                  <Text style={styles.couponSuggestionCta}>{couponLoading ? '…' : 'Apply →'}</Text>
                </TouchableOpacity>
              )
            })()}
            <View style={styles.couponRow}>
              <View style={[styles.inputRow, { flex: 1, marginRight: 8 }]}>
                <Ionicons name="pricetag-outline" size={18} color="#98A2B3" style={styles.inputIcon} />
                <TextInput
                  style={styles.inputField}
                  value={form.couponCode}
                  onChangeText={v => { set('couponCode', v.toUpperCase()); setCouponError(null) }}
                  placeholder="Enter coupon code"
                  placeholderTextColor="#98A2B3"
                  autoCapitalize="characters"
                  maxLength={20}
                />
              </View>
              <TouchableOpacity
                style={[styles.applyBtn, (!form.couponCode.trim() || couponLoading) && { opacity: 0.5 }]}
                onPress={() => applyCoupon()}
                disabled={!form.couponCode.trim() || couponLoading}
                activeOpacity={0.8}
              >
                {couponLoading
                  ? <ActivityIndicator size="small" color={GREEN} />
                  : <Text style={styles.applyBtnText}>Apply</Text>}
              </TouchableOpacity>
            </View>
            {couponError && (
              <Text style={styles.couponError}>⚠ {couponError}</Text>
            )}
          </>
        )}
      </Field>

      {/* Contact Info */}
      <Text style={styles.sectionHeader}>Contact Information</Text>

      <Field label="Full Name" required error={errors.contactName}>
        <View style={[styles.inputRow, !!errors.contactName && styles.inputError]}>
          <Ionicons name="person-outline" size={18} color="#98A2B3" style={styles.inputIcon} />
          <TextInput
            style={styles.inputField}
            value={form.contactName}
            onChangeText={v => set('contactName', v)}
            placeholder="Enter your full name"
            placeholderTextColor="#98A2B3"
          />
        </View>
      </Field>

      <Field label="Phone / WhatsApp Number" required error={errors.whatsapp}>
        <View style={[styles.inputRow, !!errors.whatsapp && styles.inputError]}>
          <View style={styles.phonePrefix}>
            <Text style={styles.phonePrefixText}>🇮🇳 +91</Text>
          </View>
          <View style={styles.phoneDivider} />
          <TextInput
            style={[styles.inputField, { flex: 1 }]}
            value={form.whatsapp}
            onChangeText={v => set('whatsapp', v.replace(/[^0-9]/g, '').slice(0, 10))}
            placeholder="10-digit number"
            placeholderTextColor="#98A2B3"
            keyboardType="phone-pad"
            maxLength={10}
          />
        </View>
      </Field>

      <Field label="Email Address" required error={errors.contactEmail}>
        <View style={[styles.inputRow, !!errors.contactEmail && styles.inputError]}>
          <Ionicons name="mail-outline" size={18} color="#98A2B3" style={styles.inputIcon} />
          <TextInput
            style={styles.inputField}
            value={form.contactEmail}
            onChangeText={v => set('contactEmail', v)}
            placeholder="Enter your email address"
            placeholderTextColor="#98A2B3"
            keyboardType="email-address"
            autoCapitalize="none"
          />
        </View>
      </Field>

      {/* Delivery method */}
      <Field label="Where should we send your plan?" required error={errors.deliveryMethod}>
        <View style={styles.deliveryRow}>
          {[
            { key: 'WhatsApp', icon: 'logo-whatsapp' as const, desc: 'Delivered within 24 hours on WhatsApp' },
            { key: 'Email',    icon: 'mail-outline'   as const, desc: 'Delivered to your Inbox' },
          ].map(d => {
            const sel = form.deliveryMethod.includes(d.key)
            return (
              <TouchableOpacity
                key={d.key}
                style={[styles.deliveryCard, sel && styles.deliveryCardSelected]}
                onPress={() => toggleArray('deliveryMethod', d.key)}
                activeOpacity={0.85}
              >
                {sel && (
                  <View style={styles.deliveryCheck}>
                    <Ionicons name="checkmark-circle" size={18} color={GREEN} />
                  </View>
                )}
                <Ionicons name={d.icon} size={28} color={sel ? GREEN : '#667085'} />
                <Text style={[styles.deliveryLabel, sel && styles.deliveryLabelSelected]}>{d.key}</Text>
                <Text style={styles.deliveryDesc}>{d.desc}</Text>
              </TouchableOpacity>
            )
          })}
        </View>
      </Field>

      {/* Location */}
      <Text style={styles.sectionHeader}>Your Location</Text>

      <Field label="State" required error={errors.state}>
        <TouchableOpacity
          style={[styles.inputRow, styles.inputRowTouchable, !!errors.state && styles.inputError]}
          onPress={() => setStateModalVisible(true)}
          activeOpacity={0.8}
        >
          <Ionicons name="location-outline" size={18} color="#98A2B3" style={styles.inputIcon} />
          <Text style={[styles.inputFieldText, !form.state && styles.placeholderText]}>
            {form.state || 'Select your state'}
          </Text>
          <Ionicons name="chevron-down" size={18} color="#98A2B3" />
        </TouchableOpacity>
      </Field>

      <Field label="City" required error={errors.city}>
        <TouchableOpacity
          style={[styles.inputRow, styles.inputRowTouchable, !!errors.city && styles.inputError]}
          onPress={() => { if (form.state && !citiesLoading) setCityModalVisible(true) }}
          activeOpacity={form.state && !citiesLoading ? 0.8 : 1}
        >
          <Ionicons name="business-outline" size={18} color="#98A2B3" style={styles.inputIcon} />
          <Text style={[styles.inputFieldText, !form.city && styles.placeholderText]}>
            {citiesLoading
              ? 'Loading cities…'
              : form.city || (form.state ? 'Select your city' : 'Select a state first')}
          </Text>
          {citiesLoading
            ? <ActivityIndicator size="small" color="#98A2B3" />
            : <Ionicons name="chevron-down" size={18} color="#98A2B3" />}
        </TouchableOpacity>
      </Field>

      {/* Final notes */}
      <Field label="Anything else we should know?" required={false}>
        <View style={[styles.inputRow, styles.inputRowMultiline]}>
          <TextInput
            style={[styles.inputField, styles.inputMultiline]}
            value={form.finalNotes}
            onChangeText={v => set('finalNotes', v.slice(0, 250))}
            placeholder="Share anything else..."
            placeholderTextColor="#98A2B3"
            multiline
            numberOfLines={4}
            textAlignVertical="top"
          />
        </View>
        <Text style={styles.charCount}>{form.finalNotes.length}/250</Text>
      </Field>
    </>
  )

  // ── DOB Modal ──────────────────────────────────────────────────────────────
  const renderDobModal = () => (
    <Modal visible={dobModalVisible} transparent animationType="slide" onRequestClose={() => setDobModalVisible(false)}>
      <View style={styles.modalOverlay}>
        <View style={styles.modalSheet}>
          <Text style={styles.modalTitle}>Select Date of Birth</Text>
          <View style={styles.dobPickerRow}>
            {/* Day */}
            <View style={styles.dobColumn}>
              <Text style={styles.dobColumnHeader}>Day</Text>
              <ScrollView showsVerticalScrollIndicator={false} style={styles.dobScroll}>
                {DAYS.map(d => (
                  <TouchableOpacity
                    key={d}
                    style={[styles.dobItem, dobDay === d && styles.dobItemSelected]}
                    onPress={() => setDobDay(d)}
                  >
                    <Text style={[styles.dobItemText, dobDay === d && styles.dobItemTextSelected]}>{d}</Text>
                  </TouchableOpacity>
                ))}
              </ScrollView>
            </View>
            {/* Month */}
            <View style={styles.dobColumn}>
              <Text style={styles.dobColumnHeader}>Month</Text>
              <ScrollView showsVerticalScrollIndicator={false} style={styles.dobScroll}>
                {MONTHS.map(m => (
                  <TouchableOpacity
                    key={m}
                    style={[styles.dobItem, dobMonth === m && styles.dobItemSelected]}
                    onPress={() => setDobMonth(m)}
                  >
                    <Text style={[styles.dobItemText, dobMonth === m && styles.dobItemTextSelected]}>{m}</Text>
                  </TouchableOpacity>
                ))}
              </ScrollView>
            </View>
            {/* Year */}
            <View style={styles.dobColumn}>
              <Text style={styles.dobColumnHeader}>Year</Text>
              <ScrollView showsVerticalScrollIndicator={false} style={styles.dobScroll}>
                {YEARS.map(y => (
                  <TouchableOpacity
                    key={y}
                    style={[styles.dobItem, dobYear === y && styles.dobItemSelected]}
                    onPress={() => setDobYear(y)}
                  >
                    <Text style={[styles.dobItemText, dobYear === y && styles.dobItemTextSelected]}>{y}</Text>
                  </TouchableOpacity>
                ))}
              </ScrollView>
            </View>
          </View>
          <View style={styles.modalBtnRow}>
            <TouchableOpacity style={styles.modalCancelBtn} onPress={() => setDobModalVisible(false)} activeOpacity={0.8}>
              <Text style={styles.modalCancelText}>Cancel</Text>
            </TouchableOpacity>
            <TouchableOpacity style={styles.modalConfirmBtn} onPress={confirmDob} activeOpacity={0.85}>
              <Text style={styles.modalConfirmText}>Confirm</Text>
            </TouchableOpacity>
          </View>
        </View>
      </View>
    </Modal>
  )

  // ── Meal Time Modal ────────────────────────────────────────────────────────
  const MEAL_LABELS: Record<string, string> = {
    breakfastTime: 'Breakfast', lunchTime: 'Lunch',
    eveningSnackTime: 'Evening Snack', dinnerTime: 'Dinner',
  }
  const renderMealModal = () => (
    <Modal visible={!!mealModal} transparent animationType="slide" onRequestClose={() => setMealModal(null)}>
      <View style={styles.modalOverlay}>
        <View style={styles.modalSheet}>
          <Text style={styles.modalTitle}>
            {mealModal ? MEAL_LABELS[mealModal as string] : ''} Time
          </Text>
          <FlatList
            data={TIME_SLOTS}
            keyExtractor={item => item}
            style={{ maxHeight: SCREEN_H * 0.45 }}
            renderItem={({ item }) => {
              const sel = mealModal ? form[mealModal] === item : false
              return (
                <TouchableOpacity
                  style={[styles.timeSlotRow, sel && styles.timeSlotRowSelected]}
                  onPress={() => {
                    if (mealModal) set(mealModal, item)
                    setMealModal(null)
                  }}
                  activeOpacity={0.8}
                >
                  <Text style={[styles.timeSlotText, sel && styles.timeSlotTextSelected]}>{item}</Text>
                  {sel && <Ionicons name="checkmark" size={18} color={GREEN} />}
                </TouchableOpacity>
              )
            }}
          />
          <TouchableOpacity style={styles.modalCancelBtn} onPress={() => setMealModal(null)} activeOpacity={0.8}>
            <Text style={styles.modalCancelText}>Cancel</Text>
          </TouchableOpacity>
        </View>
      </View>
    </Modal>
  )

  // ── State Modal ────────────────────────────────────────────────────────────
  const filteredStates = IN_STATES.filter(s =>
    s.name.toLowerCase().includes(stateSearch.toLowerCase())
  )
  const renderStateModal = () => (
    <Modal visible={stateModalVisible} transparent animationType="slide" onRequestClose={() => setStateModalVisible(false)}>
      <View style={styles.modalOverlay}>
        <View style={styles.modalSheet}>
          <Text style={styles.modalTitle}>Select State</Text>
          <View style={[styles.inputRow, { marginBottom: 8 }]}>
            <Ionicons name="search-outline" size={18} color="#98A2B3" style={styles.inputIcon} />
            <TextInput
              style={styles.inputField}
              value={stateSearch}
              onChangeText={setStateSearch}
              placeholder="Search state..."
              placeholderTextColor="#98A2B3"
            />
          </View>
          <FlatList
            data={filteredStates}
            keyExtractor={item => item.isoCode}
            style={{ maxHeight: SCREEN_H * 0.48 }}
            renderItem={({ item }) => {
              const sel = form.stateCode === item.isoCode
              return (
                <TouchableOpacity
                  style={[styles.timeSlotRow, sel && styles.timeSlotRowSelected]}
                  onPress={() => {
                    set('state', item.name)
                    set('stateCode', item.isoCode)
                    set('city', '')
                    setStateSearch('')
                    setStateModalVisible(false)
                  }}
                  activeOpacity={0.8}
                >
                  <Text style={[styles.timeSlotText, sel && styles.timeSlotTextSelected]}>{item.name}</Text>
                  {sel && <Ionicons name="checkmark" size={18} color={GREEN} />}
                </TouchableOpacity>
              )
            }}
          />
          <TouchableOpacity style={styles.modalCancelBtn} onPress={() => { setStateSearch(''); setStateModalVisible(false) }} activeOpacity={0.8}>
            <Text style={styles.modalCancelText}>Cancel</Text>
          </TouchableOpacity>
        </View>
      </View>
    </Modal>
  )

  // ── City Modal ─────────────────────────────────────────────────────────────
  const filteredCities = cities.filter(c =>
    c.toLowerCase().includes(citySearch.toLowerCase())
  )
  const renderCityModal = () => (
    <Modal visible={cityModalVisible} transparent animationType="slide" onRequestClose={() => setCityModalVisible(false)}>
      <View style={styles.modalOverlay}>
        <View style={styles.modalSheet}>
          <Text style={styles.modalTitle}>Select City</Text>
          <View style={[styles.inputRow, { marginBottom: 8 }]}>
            <Ionicons name="search-outline" size={18} color="#98A2B3" style={styles.inputIcon} />
            <TextInput
              style={styles.inputField}
              value={citySearch}
              onChangeText={setCitySearch}
              placeholder="Search city..."
              placeholderTextColor="#98A2B3"
            />
          </View>
          {citiesLoading ? (
            <View style={{ paddingVertical: 40, alignItems: 'center' }}>
              <ActivityIndicator size="large" color={GREEN} />
              <Text style={{ marginTop: 12, fontSize: 14, color: '#667085' }}>Loading cities…</Text>
            </View>
          ) : (
            <FlatList
              data={filteredCities}
              keyExtractor={item => item}
              style={{ maxHeight: SCREEN_H * 0.48 }}
              ListEmptyComponent={
                <Text style={{ textAlign: 'center', color: '#98A2B3', paddingVertical: 24, fontSize: 14 }}>
                  No cities found
                </Text>
              }
              renderItem={({ item }) => {
                const sel = form.city === item
                return (
                  <TouchableOpacity
                    style={[styles.timeSlotRow, sel && styles.timeSlotRowSelected]}
                    onPress={() => {
                      set('city', item)
                      setCitySearch('')
                      setCityModalVisible(false)
                    }}
                    activeOpacity={0.8}
                  >
                    <Text style={[styles.timeSlotText, sel && styles.timeSlotTextSelected]}>{item}</Text>
                    {sel && <Ionicons name="checkmark" size={18} color={GREEN} />}
                  </TouchableOpacity>
                )
              }}
            />
          )}
          <TouchableOpacity style={styles.modalCancelBtn} onPress={() => { setCitySearch(''); setCityModalVisible(false) }} activeOpacity={0.8}>
            <Text style={styles.modalCancelText}>Cancel</Text>
          </TouchableOpacity>
        </View>
      </View>
    </Modal>
  )

  // ── Main render ────────────────────────────────────────────────────────────
  return (
    <KeyboardAvoidingView
      style={[styles.root, { paddingTop: insets.top }]}
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      keyboardVerticalOffset={0}
    >
      <StatusBar barStyle="dark-content" backgroundColor="#fff" />
      {renderHeader()}

      <ScrollView
        ref={scrollRef}
        style={styles.scroll}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
      >
        {step === 1 && renderStep1()}
        {step === 2 && renderStep2()}
        {step === 3 && renderStep3()}
        {step === 4 && renderStep4()}
        {step === 5 && renderStep5()}
      </ScrollView>

      {renderBottom()}
      {renderDobModal()}
      {renderMealModal()}
      {renderStateModal()}
      {renderCityModal()}

      {/* ── Razorpay WebView Modal ─────────────────────────────────────── */}
      <Modal visible={razorpayVisible} animationType="slide" transparent={false} onRequestClose={() => {
        setRazorpayVisible(false)
        if (orderData?.order_id) paymentApi.failed(orderData.order_id).catch(() => {})
      }}>
        <View style={{ flex: 1, backgroundColor: '#fff', paddingTop: insets.top }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', paddingHorizontal: 16, paddingVertical: 12, borderBottomWidth: 1, borderBottomColor: '#eee' }}>
            <TouchableOpacity onPress={() => {
              setRazorpayVisible(false)
              if (orderData?.order_id) paymentApi.failed(orderData.order_id).catch(() => {})
            }} style={{ padding: 4, marginRight: 12 }}>
              <Text style={{ fontSize: 20, color: GREEN }}>✕</Text>
            </TouchableOpacity>
            <Text style={{ fontSize: 16, fontWeight: '600', color: '#1a1a1a' }}>Secure Payment</Text>
          </View>
          <WebView
            source={{ html: razorpayHtml }}
            onMessage={handleWebViewMessage}
            javaScriptEnabled
            domStorageEnabled
            style={{ flex: 1 }}
          />
        </View>
      </Modal>

      {/* ── Payment Verifying Overlay ──────────────────────────────────── */}
      <Modal visible={paymentVerifying} transparent animationType="fade">
        <View style={{ flex: 1, backgroundColor: 'rgba(0,0,0,0.55)', justifyContent: 'center', alignItems: 'center' }}>
          <View style={{ backgroundColor: '#fff', borderRadius: 16, padding: 32, alignItems: 'center', gap: 16 }}>
            <ActivityIndicator size="large" color={GREEN} />
            <Text style={{ fontSize: 16, color: '#1a1a1a', fontWeight: '600' }}>Verifying payment…</Text>
            <Text style={{ fontSize: 13, color: '#666', textAlign: 'center' }}>Please wait while we confirm your payment.</Text>
          </View>
        </View>
      </Modal>

      {/* ── Payment Success Screen ─────────────────────────────────────── */}
      <Modal visible={showSuccess} animationType="fade" transparent={false}>
        <View style={{ flex: 1, backgroundColor: '#fff', justifyContent: 'center', alignItems: 'center', padding: 32, paddingTop: insets.top }}>
          <View style={{ width: 80, height: 80, borderRadius: 40, backgroundColor: LIGHT_BG, justifyContent: 'center', alignItems: 'center', marginBottom: 20 }}>
            <Text style={{ fontSize: 40 }}>🎉</Text>
          </View>
          <Text style={{ fontSize: 26, fontWeight: '700', color: GREEN, marginBottom: 8 }}>Payment Successful!</Text>
          <Text style={{ fontSize: 15, color: '#555', textAlign: 'center', lineHeight: 22, marginBottom: 8 }}>
            Your diet plan has been submitted successfully.
          </Text>
          <Text style={{ fontSize: 14, color: '#888', textAlign: 'center', lineHeight: 20, marginBottom: 32 }}>
            Our nutritionist will review your details and contact you within 24 hours on WhatsApp.
          </Text>
          <TouchableOpacity
            style={{ backgroundColor: GREEN, borderRadius: 12, paddingVertical: 14, paddingHorizontal: 48 }}
            onPress={() => { setShowSuccess(false); navigation.goBack() }}
          >
            <Text style={{ color: '#fff', fontSize: 16, fontWeight: '700' }}>Done</Text>
          </TouchableOpacity>
        </View>
      </Modal>
    </KeyboardAvoidingView>
  )
}

// ─── Styles ───────────────────────────────────────────────────────────────────
const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: BG },

  // Header
  header: {
    backgroundColor: '#fff',
    paddingHorizontal: 16,
    paddingTop: 12,
    paddingBottom: 8,
    ...Platform.select({
      web:     { boxShadow: '0px 2px 8px rgba(0,0,0,0.06)' } as object,
      default: { shadowColor: '#000', shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.06, shadowRadius: 8, elevation: 4 },
    }),
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 10,
  },
  headerBackBtn: {
    width: 36, height: 36, borderRadius: 18,
    backgroundColor: '#F5FAF6', alignItems: 'center', justifyContent: 'center',
  },
  headerLogo: { fontSize: 18, fontWeight: '700', color: GREEN },
  headerStep: { fontSize: 13, fontWeight: '600', color: GREEN },

  progressBar: {
    flexDirection: 'row',
    gap: 4,
    height: 4,
    marginBottom: 4,
  },
  progressSegment: {
    flex: 1, height: 4, borderRadius: 2, backgroundColor: '#E4E7EC',
  },
  progressSegmentFilled: { backgroundColor: GREEN },

  // Scroll
  scroll: { flex: 1 },
  scrollContent: { paddingHorizontal: 16, paddingTop: 20, paddingBottom: 24 },

  // Step title
  stepTitle:    { fontSize: 28, fontWeight: '700', color: '#202020', marginBottom: 6 },
  stepSubtitle: { fontSize: 14, color: '#667085', marginBottom: 20 },

  // Field
  fieldWrap:     { marginBottom: 16 },
  fieldLabelRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 8 },
  fieldLabel:    { fontSize: 14, fontWeight: '600', color: '#344054' },
  fieldError:    { fontSize: 12, color: '#E53935', marginTop: 4 },

  // Input
  inputRow: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1.5,
    borderColor: '#D0D5DD',
    borderRadius: 14,
    backgroundColor: '#fff',
    paddingHorizontal: 12,
    minHeight: 50,
  },
  inputRowTouchable: { paddingVertical: 12 },
  inputRowMultiline: { alignItems: 'flex-start', paddingVertical: 10 },
  inputError:  { borderColor: '#E53935' },
  inputIcon:   { marginRight: 8 },
  inputField:  { flex: 1, fontSize: 15, color: '#202020', paddingVertical: 0 },
  inputFieldText: { flex: 1, fontSize: 15, color: '#202020' },
  inputSuffix: { fontSize: 13, fontWeight: '600', color: '#98A2B3', marginLeft: 4 },
  inputMultiline: { minHeight: 80, paddingTop: 2 },
  placeholderText: { color: '#98A2B3' },
  charCount: { fontSize: 12, color: '#98A2B3', textAlign: 'right', marginTop: 4 },

  // Phone prefix
  phonePrefix:      { paddingRight: 8 },
  phonePrefixText:  { fontSize: 14, fontWeight: '600', color: '#344054' },
  phoneDivider:     { width: 1, height: 20, backgroundColor: '#D0D5DD', marginRight: 8 },

  // Chips
  chipRow:  { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  chipWrap: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  chip: {
    position: 'relative',
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 10,
    borderWidth: 1.5,
    borderColor: '#D0D5DD',
    backgroundColor: '#fff',
    alignItems: 'center',
    justifyContent: 'center',
    minWidth: 70,
  },
  chipSelected: { backgroundColor: LIGHT_BG, borderColor: GREEN },
  chipText:     { fontSize: 13, fontWeight: '500', color: '#344054', textAlign: 'center' },
  chipTextSelected: { color: GREEN, fontWeight: '600' },
  chipSubText: { fontSize: 11, color: '#667085', textAlign: 'center', marginTop: 2 },
  chipSubTextSelected: { color: GREEN },
  chipCheck: { position: 'absolute', top: -6, right: -6, zIndex: 1 },
  chipFlexGrow: { flex: 1, minWidth: 80 },
  chipThird:    { width: '31%' },
  chipHalf:     { width: '47%' },

  // Unit toggle
  unitToggle: {
    flexDirection: 'row',
    backgroundColor: '#F2F4F7',
    borderRadius: 8,
    padding: 2,
  },
  unitToggleBtn: { paddingHorizontal: 10, paddingVertical: 4, borderRadius: 6 },
  unitToggleBtnActive: { backgroundColor: '#fff', ...Platform.select({ web: { boxShadow: '0 1px 3px rgba(0,0,0,0.1)' } as object, default: { elevation: 1 } }) },
  unitToggleText: { fontSize: 12, fontWeight: '500', color: '#667085' },
  unitToggleTextActive: { color: GREEN, fontWeight: '700' },

  row: { flexDirection: 'row' },

  // Meal schedule
  mealRow: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#fff',
    borderWidth: 1.5,
    borderColor: '#D0D5DD',
    borderRadius: 12,
    paddingHorizontal: 14,
    paddingVertical: 12,
    marginBottom: 8,
  },
  mealIcon:  { fontSize: 18, marginRight: 10 },
  mealLabel: { flex: 1, fontSize: 14, fontWeight: '500', color: '#344054' },
  mealTimeBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: LIGHT_BG,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 8,
  },
  mealTimeText: { fontSize: 13, fontWeight: '600', color: GREEN },

  // Section header
  sectionHeader: {
    fontSize: 16,
    fontWeight: '700',
    color: '#202020',
    marginBottom: 12,
    marginTop: 4,
  },

  // Plan cards
  planRow: { flexDirection: 'row', gap: 8 },
  planCard: {
    flex: 1,
    backgroundColor: '#fff',
    borderWidth: 1.5,
    borderColor: '#D0D5DD',
    borderRadius: 14,
    padding: 10,
    alignItems: 'center',
    position: 'relative',
    paddingTop: 14,
  },
  planCardSelected: { borderColor: GREEN, backgroundColor: LIGHT_BG },
  planBadge: {
    position: 'absolute',
    top: -10,
    backgroundColor: GREEN,
    borderRadius: 8,
    paddingHorizontal: 6,
    paddingVertical: 2,
    alignSelf: 'center',
  },
  planBadgeText: { fontSize: 9, fontWeight: '700', color: '#fff' },
  planIcon:     { fontSize: 22, marginBottom: 4, marginTop: 6 },
  planLabel:    { fontSize: 12, fontWeight: '700', color: '#202020', textAlign: 'center' },
  planPriceRow: { flexDirection: 'row', alignItems: 'center', gap: 4, marginVertical: 2 },
  planPriceOrig:{ fontSize: 11, color: '#98A2B3', textDecorationLine: 'line-through' },
  planPrice:    { fontSize: 16, fontWeight: '800', color: GREEN },
  planDesc:     { fontSize: 10, color: '#667085', textAlign: 'center', lineHeight: 13, marginBottom: 4 },
  planOffer: {
    backgroundColor: '#FFF3E0',
    borderRadius: 6,
    paddingHorizontal: 6,
    paddingVertical: 3,
    marginTop: 2,
  },
  planOfferText: { fontSize: 9, fontWeight: '700', color: '#E65100', textAlign: 'center' },

  // Coupon
  couponRow: { flexDirection: 'row', alignItems: 'center' },
  couponSuccess: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#F0FFF4',
    borderWidth: 1.5,
    borderColor: GREEN,
    borderRadius: 12,
    padding: 12,
    gap: 10,
  },
  couponSuccessLeft: { flexDirection: 'row', alignItems: 'center', flex: 1, gap: 10 },
  couponSuccessIcon: { fontSize: 22 },
  couponSuccessTitle:{ fontSize: 14, fontWeight: '700', color: GREEN },
  couponSuccessSub:  { fontSize: 12, color: '#344054', marginTop: 2 },
  couponRemoveBtn:   { paddingHorizontal: 8, paddingVertical: 4 },
  couponRemoveText:  { fontSize: 12, fontWeight: '600', color: '#E53935' },
  couponSuggestion: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: '#FFFBEB',
    borderWidth: 1,
    borderColor: '#FCD34D',
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 10,
    marginBottom: 8,
  },
  couponSuggestionText: { fontSize: 13, color: '#344054', flex: 1 },
  couponSuggestionCta:  { fontSize: 13, fontWeight: '700', color: GREEN, marginLeft: 8 },
  couponError: { fontSize: 12, color: '#E53935', marginTop: 6 },
  applyBtn: {
    borderWidth: 1.5,
    borderColor: GREEN,
    borderRadius: 12,
    paddingHorizontal: 16,
    paddingVertical: 13,
  },
  applyBtnText: { fontSize: 14, fontWeight: '700', color: GREEN },

  // Delivery
  deliveryRow: { flexDirection: 'row', gap: 10 },
  deliveryCard: {
    flex: 1,
    backgroundColor: '#fff',
    borderWidth: 1.5,
    borderColor: '#D0D5DD',
    borderRadius: 14,
    padding: 14,
    alignItems: 'center',
    position: 'relative',
  },
  deliveryCardSelected: { borderColor: GREEN, backgroundColor: LIGHT_BG },
  deliveryCheck: { position: 'absolute', top: -6, right: -6 },
  deliveryLabel: { fontSize: 14, fontWeight: '700', color: '#344054', marginTop: 6, marginBottom: 4 },
  deliveryLabelSelected: { color: GREEN },
  deliveryDesc:  { fontSize: 11, color: '#667085', textAlign: 'center', lineHeight: 15 },

  // Bottom
  bottomArea: {
    backgroundColor: '#fff',
    paddingHorizontal: 16,
    paddingTop: 12,
    ...Platform.select({
      web:     { boxShadow: '0px -2px 8px rgba(0,0,0,0.06)' } as object,
      default: { shadowColor: '#000', shadowOffset: { width: 0, height: -2 }, shadowOpacity: 0.06, shadowRadius: 8, elevation: 8 },
    }),
  },
  secureBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 10,
  },
  secureText: { fontSize: 11, color: '#667085' },
  bottomBtns: { flexDirection: 'row', gap: 10 },
  backBtnOutline: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1.5,
    borderColor: GREEN,
    borderRadius: 14,
    paddingVertical: 14,
    paddingHorizontal: 18,
    justifyContent: 'center',
  },
  backBtnText: { fontSize: 15, fontWeight: '700', color: GREEN },
  nextBtn: {
    flex: 1,
    backgroundColor: GREEN,
    borderRadius: 14,
    paddingVertical: 15,
    alignItems: 'center',
    justifyContent: 'center',
    ...Platform.select({
      web:     { boxShadow: '0px 4px 16px rgba(0,110,27,0.25)' } as object,
      default: { shadowColor: GREEN, shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.3, shadowRadius: 10, elevation: 4 },
    }),
  },
  nextBtnWithBack: { flex: 1 },
  nextBtnText: { fontSize: 16, fontWeight: '700', color: '#fff' },

  walletPayWrap:        { marginTop: 10, gap: 6 },
  walletPayHint:        { fontSize: 12, color: '#667085', textAlign: 'center' },
  walletPayBtn: {
    borderWidth: 1.5, borderColor: GREEN,
    backgroundColor: '#EAF7ED',
    borderRadius: 14, paddingVertical: 13, alignItems: 'center',
  },
  walletPayBtnDisabled: { opacity: 0.4 },
  walletPayBtnText:     { fontSize: 15, fontWeight: '700', color: GREEN },

  // Modals
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.45)',
    justifyContent: 'flex-end',
  },
  modalSheet: {
    backgroundColor: '#fff',
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    padding: 20,
    paddingBottom: 24,
  },
  modalTitle: {
    fontSize: 17,
    fontWeight: '700',
    color: '#202020',
    marginBottom: 16,
    textAlign: 'center',
  },
  modalBtnRow: { flexDirection: 'row', gap: 10, marginTop: 20 },
  modalCancelBtn: {
    flex: 1,
    borderWidth: 1.5,
    borderColor: '#D0D5DD',
    borderRadius: 12,
    paddingVertical: 12,
    alignItems: 'center',
  },
  modalCancelText: { fontSize: 15, fontWeight: '600', color: '#344054' },
  modalConfirmBtn: {
    flex: 1,
    backgroundColor: GREEN,
    borderRadius: 12,
    paddingVertical: 12,
    alignItems: 'center',
  },
  modalConfirmText: { fontSize: 15, fontWeight: '700', color: '#fff' },

  // DOB picker
  dobPickerRow: { flexDirection: 'row', height: 200 },
  dobColumn:    { flex: 1, alignItems: 'center' },
  dobColumnHeader: { fontSize: 12, fontWeight: '600', color: '#667085', marginBottom: 8 },
  dobScroll:    { width: '100%' },
  dobItem: {
    paddingVertical: 10,
    alignItems: 'center',
    borderRadius: 8,
    marginVertical: 1,
  },
  dobItemSelected:     { backgroundColor: LIGHT_BG },
  dobItemText:         { fontSize: 15, color: '#344054' },
  dobItemTextSelected: { color: GREEN, fontWeight: '700' },

  // Time slot list
  timeSlotRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 13,
    paddingHorizontal: 4,
    borderBottomWidth: 1,
    borderBottomColor: '#F2F4F7',
    justifyContent: 'space-between',
  },
  timeSlotRowSelected: { backgroundColor: LIGHT_BG },
  timeSlotText:         { fontSize: 15, color: '#344054' },
  timeSlotTextSelected: { color: GREEN, fontWeight: '700' },

  // Goal cards
  goalGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
  },
  goalCard: {
    width: '47%',
    backgroundColor: '#fff',
    borderWidth: 1.5,
    borderColor: '#D0D5DD',
    borderRadius: 16,
    paddingVertical: 16,
    paddingHorizontal: 12,
    alignItems: 'center',
    position: 'relative',
  },
  goalCardSelected: { borderColor: GREEN, backgroundColor: LIGHT_BG },
  goalEmoji: { fontSize: 26, marginBottom: 8 },
  goalLabel: { fontSize: 13, fontWeight: '600', color: '#344054', textAlign: 'center', lineHeight: 18 },
  goalLabelSelected: { color: GREEN },
  goalCheck: { position: 'absolute', top: -8, right: -8 },
})
