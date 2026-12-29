import React, { useEffect, useState, useCallback } from 'react'
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Image,
  ActivityIndicator,
  Platform,
  Modal,
  Alert,
  Dimensions,
  Pressable,
} from 'react-native'
import { Ionicons } from '@expo/vector-icons'
import { LinearGradient } from 'expo-linear-gradient'
import { WebView } from 'react-native-webview'
import type { NativeStackScreenProps } from '@react-navigation/native-stack'

// Web-only: load Razorpay checkout.js into the DOM and open it directly
function openWebRazorpay(
  keyId: string, orderId: string, amountInr: number, currency: string, name: string,
  onSuccess: (r: { razorpay_payment_id: string; razorpay_order_id: string; razorpay_signature: string }) => void,
  onFailed: (orderId: string) => void,
  onDismiss: () => void,
) {
  const amountPaise = Math.round(amountInr * 100)
  const doOpen = () => {
    const rzp = new (window as any).Razorpay({
      key: keyId,
      amount: String(amountPaise),
      currency,
      name: 'Meri Diet',
      description: `Consultation with ${name}`,
      order_id: orderId,
      handler: onSuccess,
      modal: { ondismiss: onDismiss },
      theme: { color: '#006E1B' },
    })
    rzp.on('payment.failed', () => onFailed(orderId))
    rzp.open()
  }
  if (document.getElementById('rzp-checkout-js')) { doOpen(); return }
  const script = document.createElement('script')
  script.id = 'rzp-checkout-js'
  script.src = 'https://checkout.razorpay.com/v1/checkout.js'
  script.onload = doOpen
  script.onerror = () => Alert.alert('Error', 'Failed to load payment gateway. Check your internet.')
  document.head.appendChild(script)
}
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import type { UserStackParamList } from '../../navigation/types'
import dietitianApi, { type DietitianProfile } from '../../api/dietitian'
import appointmentApi from '../../api/appointment'
import userApi from '../../api/user'
import { useAuth } from '../../context/AuthContext'
import AppHeader from '../../components/AppHeader'
import { Colors, FontSize, LineHeight, FontWeight, Radius, Spacing } from '../../theme/colors'

type Props = NativeStackScreenProps<UserStackParamList, 'DietitianProfile'>
type Review = { rating: number; review: string | null; reviewed_at: string; reviewer_name: string }

const MON_LABELS = ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec']
const SLOT_MINUTES = 30

function fmtTime(t: string) {
  const [h, m] = t.split(':').map(Number)
  const ampm = h >= 12 ? 'PM' : 'AM'
  const h12  = h % 12 || 12
  return `${h12}:${String(m).padStart(2, '0')} ${ampm}`
}

function toMins(t: string) {
  const [h, m] = t.split(':').map(Number)
  return h * 60 + (m || 0)
}

function getTodayISO() {
  const n = new Date()
  return `${n.getFullYear()}-${String(n.getMonth() + 1).padStart(2, '0')}-${String(n.getDate()).padStart(2, '0')}`
}

function isSlotPast(slotStart: string, dateISO: string): boolean {
  const today = getTodayISO()
  if (dateISO < today) return true
  if (dateISO > today) return false
  return toMins(slotStart) < new Date().getHours() * 60 + new Date().getMinutes()
}

function expandToSlots(ranges: string[], stepMin = SLOT_MINUTES): { start: string; end: string }[] {
  const fmt = (mins: number) =>
    `${String(Math.floor(mins / 60)).padStart(2, '0')}:${String(mins % 60).padStart(2, '0')}`
  const result: { start: string; end: string }[] = []
  for (const range of ranges) {
    const [s, e] = range.split('-')
    if (!s || !e) continue
    let cur = toMins(s)
    const end = toMins(e)
    while (cur + stepMin <= end) {
      result.push({ start: fmt(cur), end: fmt(cur + stepMin) })
      cur += stepMin
    }
  }
  return result
}

function shortDate(dateStr: string) {
  const d = new Date(dateStr + 'T00:00:00')
  return `${d.getDate()} ${MON_LABELS[d.getMonth()]}`
}

function dayLabel(dateStr: string) {
  const days = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat']
  const d = new Date(dateStr + 'T00:00:00')
  return dateStr === getTodayISO() ? 'Today' : days[d.getDay()]
}

function getRazorpayHtml(keyId: string, orderId: string, amountInr: number, currency: string, name: string) {
  const amountPaise = Math.round(amountInr * 100)
  return `
<!DOCTYPE html>
<html>
<head>
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <script src="https://checkout.razorpay.com/v1/checkout.js"></script>
</head>
<body style="margin:0;background:#F7FAF7;display:flex;flex-direction:column;align-items:center;justify-content:center;height:100vh;font-family:sans-serif;">
  <p id="loading" style="color:#667085;font-size:14px;">Opening payment...</p>
  <script>
    window.onload = function() {
      document.getElementById('loading').style.display = 'none';
      var options = {
        key: "${keyId}",
        amount: "${amountPaise}",
        currency: "${currency}",
        name: "Meri Diet",
        description: "Consultation with ${name}",
        order_id: "${orderId}",
        handler: function(response) {
          window.ReactNativeWebView.postMessage(JSON.stringify({
            type: 'success',
            razorpay_payment_id: response.razorpay_payment_id,
            razorpay_order_id:   response.razorpay_order_id,
            razorpay_signature:  response.razorpay_signature,
          }))
        },
        modal: {
          ondismiss: function() {
            window.ReactNativeWebView.postMessage(JSON.stringify({ type: 'dismissed' }))
          }
        },
        theme: { color: "#006E1B" }
      };
      var rzp = new Razorpay(options);
      rzp.on('payment.failed', function(response) {
        window.ReactNativeWebView.postMessage(JSON.stringify({ type: 'failed', order_id: "${orderId}" }))
      });
      rzp.open();
    };
  </script>
</body>
</html>`
}

export default function DietitianProfileScreen({ route, navigation }: Props) {
  const { id } = route.params
  const { user, updateUser } = useAuth()
  const insets = useSafeAreaInsets()

  const [profile, setProfile]           = useState<DietitianProfile | null>(null)
  const [loading, setLoading]           = useState(true)
  const [error, setError]               = useState('')

  const [showBooking, setShowBooking]       = useState(false)
  const [selectedDate, setSelectedDate]     = useState('')
  const [selectedSlot, setSelectedSlot]     = useState('')

  const [paymentHtml, setPaymentHtml]       = useState<string | null>(null)
  const [booking, setBooking]               = useState(false)
  const [walletBooking, setWalletBooking]   = useState(false)
  const [reviews, setReviews]           = useState<Review[]>([])

  const load = useCallback(async () => {
    setLoading(true)
    setError('')
    try {
      const res = await dietitianApi.getProfile(id)
      setProfile(res.data)
      dietitianApi.getDietitianReviews(id).then(res => setReviews(res.data)).catch(() => {})
    } catch (e: any) {
      console.error('[DietitianProfile] load error:', e)
      setError(e.message || 'Failed to load profile. Check your connection.')
    } finally {
      setLoading(false)
    }
  }, [id])

  useEffect(() => { load() }, [load])

  const availableDates = profile?.available_dates ?? []

  // Auto-select first date when booking sheet opens
  useEffect(() => {
    if (showBooking && availableDates.length > 0 && !selectedDate) {
      setSelectedDate(availableDates[0].date)
    }
    if (!showBooking) {
      setSelectedDate('')
      setSelectedSlot('')
    }
  }, [showBooking])

  const activeDate = availableDates.find(d => d.date === selectedDate)
  const expandedSlots = activeDate ? expandToSlots(activeDate.slots) : []

  function markSlotBooked(date: string, slot: string) {
    setProfile(prev => {
      if (!prev) return prev
      return {
        ...prev,
        available_dates: (prev.available_dates ?? []).map(d =>
          d.date === date ? { ...d, booked_slots: [...(d.booked_slots ?? []), slot] } : d
        ),
      }
    })
  }

  async function handleBook() {
    if (!selectedDate || !selectedSlot) {
      Alert.alert('Select slot', 'Please select a date and time slot.')
      return
    }
    setBooking(true)
    try {
      const res = await appointmentApi.createOrder({
        dietitian_id: id,
        appointment_date: selectedDate,
        slot: selectedSlot,
        name: user?.full_name ?? 'User',
        email: user?.email,
        phone: user?.phone_number,
      })
      const { key_id, order_id, amount, currency } = res.data
      if (Platform.OS === 'web') {
        openWebRazorpay(
          key_id, order_id, amount, currency, profile?.full_name ?? '',
          async (response) => {
            try {
              await appointmentApi.verifyPayment({
                razorpay_order_id:   response.razorpay_order_id,
                razorpay_payment_id: response.razorpay_payment_id,
                razorpay_signature:  response.razorpay_signature,
              })
              markSlotBooked(selectedDate, selectedSlot)
              setShowBooking(false)
              setTimeout(() => {
                Alert.alert('Booking Confirmed!', 'Your appointment has been booked successfully.', [
                  { text: 'OK', onPress: () => navigation.goBack() },
                ])
              }, 400)
            } catch (err: any) {
              setTimeout(() => Alert.alert('Error', err.message ?? 'Payment verification failed.'), 400)
            }
          },
          async (orderId) => {
            await appointmentApi.failedPayment(orderId).catch(() => {})
            setTimeout(() => Alert.alert('Payment Failed', 'Your payment could not be processed. Please try again.'), 400)
          },
          () => {},
        )
      } else {
        setPaymentHtml(getRazorpayHtml(key_id, order_id, amount, currency, profile?.full_name ?? ''))
      }
    } catch (e: any) {
      Alert.alert('Error', e.message ?? 'Could not initiate booking.')
    } finally {
      setBooking(false)
    }
  }

  async function handleBookWithWallet() {
    if (!selectedDate || !selectedSlot) {
      Alert.alert('Select slot', 'Please select a date and time slot.')
      return
    }
    setWalletBooking(true)
    try {
      await appointmentApi.bookWithWallet({
        dietitian_id:     id,
        appointment_date: selectedDate,
        slot:             selectedSlot,
        name:             user?.full_name ?? 'User',
        email:            user?.email,
        phone:            user?.phone_number,
      })
      // Refresh wallet balance in context so the UI reflects the deduction
      userApi.profile().then(res => updateUser(res.data)).catch(() => {})
      markSlotBooked(selectedDate, selectedSlot)
      setShowBooking(false)
      setTimeout(() => {
        Alert.alert('Booking Confirmed!', 'Your appointment has been booked and payment deducted from your wallet.', [
          { text: 'OK', onPress: () => navigation.goBack() },
        ])
      }, 300)
    } catch (e: any) {
      Alert.alert('Error', e.message ?? 'Could not complete wallet booking.')
    } finally {
      setWalletBooking(false)
    }
  }

  async function handlePaymentMessage(event: { nativeEvent: { data: string } }) {
    let msg: { type: string; razorpay_payment_id?: string; razorpay_order_id?: string; razorpay_signature?: string; order_id?: string }
    try { msg = JSON.parse(event.nativeEvent.data) } catch { return }

    if (msg.type === 'success') {
      try {
        await appointmentApi.verifyPayment({
          razorpay_order_id:   msg.razorpay_order_id!,
          razorpay_payment_id: msg.razorpay_payment_id!,
          razorpay_signature:  msg.razorpay_signature!,
        })
        markSlotBooked(selectedDate, selectedSlot)
        setPaymentHtml(null)
        setShowBooking(false)
        setTimeout(() => {
          Alert.alert('Booking Confirmed!', 'Your appointment has been booked successfully.', [
            { text: 'OK', onPress: () => navigation.goBack() },
          ])
        }, 400)
      } catch (err: any) {
        setPaymentHtml(null)
        setTimeout(() => Alert.alert('Error', err.message ?? 'Payment verification failed. Please contact support.'), 400)
      }
    } else if (msg.type === 'failed') {
      await appointmentApi.failedPayment(msg.order_id!).catch(() => {})
      setPaymentHtml(null)
      setTimeout(() => Alert.alert('Payment Failed', 'Your payment could not be processed. Please try again.'), 400)
    } else if (msg.type === 'dismissed') {
      setPaymentHtml(null)
    }
  }

  if (loading) {
    return (
      <View style={s.container}>
        <AppHeader showBack onBack={() => navigation.goBack()} />
        <View style={s.center}>
          <ActivityIndicator size="large" color={Colors.primary} />
        </View>
      </View>
    )
  }

  if (error || !profile) {
    return (
      <View style={s.container}>
        <AppHeader showBack onBack={() => navigation.goBack()} />
        <View style={s.center}>
          <Text style={s.errorText}>{error || 'Profile not found.'}</Text>
          <TouchableOpacity style={s.retryBtn} onPress={load}>
            <Text style={s.retryText}>Retry</Text>
          </TouchableOpacity>
        </View>
      </View>
    )
  }

  return (
    <View style={s.container}>
      <AppHeader showBack onBack={() => navigation.goBack()} title={profile.full_name} />

      <ScrollView contentContainerStyle={s.scroll} showsVerticalScrollIndicator={false}>

        {/* ── Hero card ── */}
        <View style={s.heroCard}>
          <View style={s.heroTop}>
            <View style={s.avatarWrap}>
              {profile.avatar_url ? (
                <Image source={{ uri: profile.avatar_url }} style={s.avatar} />
              ) : (
                <View style={[s.avatar, s.avatarFallback]}>
                  <Text style={s.avatarInitials}>
                    {(profile.full_name ?? '').split(' ').map(w => w[0] ?? '').join('').slice(0, 2).toUpperCase() || '?'}
                  </Text>
                </View>
              )}
              {profile.is_online && <View style={s.onlineDot} />}
            </View>

            <View style={s.heroInfo}>
              <View style={s.nameRow}>
                <Text style={s.name} numberOfLines={1}>{profile.full_name}</Text>
                {profile.is_verified && (
                  <Ionicons name="checkmark-circle" size={18} color={Colors.primary} />
                )}
              </View>
              <Text style={s.title}>{profile.title}</Text>
              <Text style={s.location}>
                <Ionicons name="location-outline" size={12} color={Colors.textSecondary} />
                {' '}{profile.city}{profile.state ? `, ${profile.state}` : ''}
              </Text>
            </View>
          </View>

          {/* Stats row */}
          <View style={s.statsRow}>
            <View style={s.stat}>
              <Text style={s.statVal} numberOfLines={1} adjustsFontSizeToFit>{profile.experience ? String(profile.experience) : '—'}</Text>
              <Text style={s.statLabel} numberOfLines={1} adjustsFontSizeToFit>Experience</Text>
            </View>
            <View style={s.statDivider} />
            <View style={s.stat}>
              <Text style={s.statVal}>{profile.gender || '—'}</Text>
              <Text style={s.statLabel}>Gender</Text>
            </View>
            <View style={s.statDivider} />
            <View style={s.stat}>
              <Text style={s.statVal}>{profile.rating > 0 ? profile.rating.toFixed(1) : '—'}</Text>
              <Text style={s.statLabel}>Rating</Text>
            </View>
            <View style={s.statDivider} />
            <View style={s.stat}>
              <Text style={s.statVal}>{profile.appointment_fee != null ? `₹${profile.appointment_fee}` : '—'}</Text>
              <Text style={s.statLabel}>Fees</Text>
            </View>
          </View>
        </View>

        {/* ── About ── */}
        {profile.about ? (
          <View style={s.section}>
            <View style={s.sectionTitleRow}>
              <Ionicons name="information-circle-outline" size={18} color={Colors.primary} />
              <Text style={s.sectionTitle}>About</Text>
            </View>
            <Text style={s.aboutText}>{profile.about}</Text>
          </View>
        ) : null}

        {/* ── Specializations ── */}
        {profile.specialization?.length > 0 && (
          <View style={s.section}>
            <View style={s.sectionTitleRow}>
              <Ionicons name="ribbon-outline" size={18} color={Colors.primary} />
              <Text style={s.sectionTitle}>Specializations</Text>
            </View>
            <View style={s.chips}>
              {profile.specialization.map(sp => (
                <View key={sp} style={s.chip}>
                  <Text style={s.chipText}>{sp}</Text>
                </View>
              ))}
            </View>
          </View>
        )}

        {/* ── Services ── */}
        {profile.services?.length > 0 && (
          <View style={s.section}>
            <View style={s.sectionTitleRow}>
              <Ionicons name="list-outline" size={18} color={Colors.primary} />
              <Text style={s.sectionTitle}>Services</Text>
            </View>
            {profile.services.map(sv => (
              <View key={sv} style={s.listRow}>
                <Ionicons name="checkmark-circle" size={16} color={Colors.primary} />
                <Text style={s.listText}>{sv}</Text>
              </View>
            ))}
          </View>
        )}

        {/* ── Languages ── */}
        {profile.languages?.length > 0 && (
          <View style={s.section}>
            <View style={s.sectionTitleRow}>
              <Ionicons name="globe-outline" size={18} color={Colors.primary} />
              <Text style={s.sectionTitle}>Languages</Text>
            </View>
            <View style={s.chips}>
              {profile.languages.map(lg => (
                <View key={lg} style={[s.chip, s.chipAlt]}>
                  <Text style={s.chipAltText}>{lg}</Text>
                </View>
              ))}
            </View>
          </View>
        )}

        {/* ── Education ── */}
        {profile.education?.length > 0 && (
          <View style={s.section}>
            <View style={s.sectionTitleRow}>
              <Ionicons name="school-outline" size={18} color={Colors.primary} />
              <Text style={s.sectionTitle}>Education</Text>
            </View>
            {profile.education.map((e, i) => (
              <View key={i} style={s.educRow}>
                <View style={s.educDot} />
                <View style={s.educInfo}>
                  <Text style={s.educDegree}>{e.degree}</Text>
                  <Text style={s.educCollege}>{e.college} · {e.year}</Text>
                </View>
              </View>
            ))}
          </View>
        )}

        {/* ── Awards & Recognition ── */}
        {(profile.awards?.length ?? 0) > 0 && (
          <View style={s.section}>
            <View style={s.sectionTitleRow}>
              <Ionicons name="trophy-outline" size={18} color={Colors.primary} />
              <Text style={s.sectionTitle}>Awards & Recognition</Text>
            </View>
            {profile.awards!.map((a, i) => (
              <View key={i} style={s.educRow}>
                <Text style={s.awardIcon}>🏆</Text>
                <View style={s.educInfo}>
                  <Text style={s.educDegree}>{a.title}</Text>
                  {a.organization ? <Text style={s.educCollege}>{a.organization}</Text> : null}
                  {a.year ? <Text style={s.educCollege}>{String(a.year)}</Text> : null}
                </View>
              </View>
            ))}
          </View>
        )}

        {/* ── Ratings & Reviews ── */}
        {reviews.length > 0 && (
          <View style={s.section}>
            <View style={s.sectionTitleRow}>
              <Ionicons name="star-outline" size={18} color={Colors.primary} />
              <Text style={s.sectionTitle}>Ratings & Reviews</Text>
            </View>
            <View style={s.reviewAvgRow}>
              <Text style={s.reviewBigNum}>
                {(reviews.reduce((sum, r) => sum + r.rating, 0) / reviews.length).toFixed(1)}
              </Text>
              <View style={{ gap: 2 }}>
                <Text style={s.reviewStarsLg}>
                  {'★'.repeat(Math.round(reviews.reduce((sum, r) => sum + r.rating, 0) / reviews.length))}
                  {'☆'.repeat(5 - Math.round(reviews.reduce((sum, r) => sum + r.rating, 0) / reviews.length))}
                </Text>
                <Text style={s.reviewCountText}>
                  {reviews.length} {reviews.length === 1 ? 'review' : 'reviews'}
                </Text>
              </View>
            </View>
            {reviews.map((r, i) => (
              <View key={i} style={s.reviewCard}>
                <View style={s.reviewHeader}>
                  <View style={s.reviewAvatar}>
                    <Text style={s.reviewAvatarText}>{r.reviewer_name.slice(0, 1).toUpperCase()}</Text>
                  </View>
                  <View style={{ flex: 1 }}>
                    <Text style={s.reviewerName}>{r.reviewer_name}</Text>
                    <Text style={s.reviewStars}>
                      {'★'.repeat(r.rating)}{'☆'.repeat(5 - r.rating)}
                    </Text>
                  </View>
                  <Text style={s.reviewDate}>
                    {new Date(r.reviewed_at).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })}
                  </Text>
                </View>
                {r.review ? <Text style={s.reviewComment}>{r.review}</Text> : null}
              </View>
            ))}
          </View>
        )}

        <View style={{ height: 100 }} />
      </ScrollView>

      {/* ── Book Now sticky button ── */}
      <View style={[s.footer, { paddingBottom: insets.bottom + 12 }]}>
        <View style={s.footerFee}>
          <Text style={s.footerFeeLabel}>Consultation Fee</Text>
          <Text style={s.footerFeeVal}>{profile.appointment_fee != null ? `₹${profile.appointment_fee}` : '—'}</Text>
        </View>
        <TouchableOpacity
          style={[s.bookBtn, availableDates.length === 0 && s.bookBtnDisabled]}
          onPress={() => availableDates.length > 0 ? setShowBooking(true) : Alert.alert('Not Available', 'No slots available right now.')}
          activeOpacity={0.85}
        >
          <Text style={s.bookBtnText}>Book Appointment</Text>
        </TouchableOpacity>
      </View>

      {/* ── Booking bottom sheet ── */}
      <Modal visible={showBooking} animationType="slide" transparent onRequestClose={() => setShowBooking(false)}>
        <Pressable style={s.sheetOverlay} onPress={() => setShowBooking(false)}>
          <Pressable style={[s.sheet, { paddingBottom: insets.bottom + 24 }]}>
            <View style={s.sheetHandle} />
            <Text style={s.sheetTitle}>Select Date & Slot</Text>

            <View style={s.sheetScrollWrap}>
            <ScrollView
              style={s.sheetScroll}
              showsVerticalScrollIndicator={false}
              bounces={false}
              keyboardShouldPersistTaps="handled"
            >
              {/* Date chips */}
              <ScrollView
                horizontal
                showsHorizontalScrollIndicator={false}
                contentContainerStyle={s.dateList}
              >
                {availableDates.map(ad => (
                  <TouchableOpacity
                    key={ad.date}
                    style={[s.dateChip, selectedDate === ad.date && s.dateChipActive]}
                    onPress={() => { setSelectedDate(ad.date); setSelectedSlot('') }}
                    activeOpacity={0.75}
                  >
                    <Text style={[s.dateChipDay, selectedDate === ad.date && s.dateChipTextActive]}>
                      {dayLabel(ad.date)}
                    </Text>
                    <Text style={[s.dateChipNum, selectedDate === ad.date && s.dateChipTextActive]}>
                      {shortDate(ad.date)}
                    </Text>
                  </TouchableOpacity>
                ))}
              </ScrollView>

              {/* Slot section */}
              <Text style={s.slotSectionLabel}>
                Select a time slot{'  '}
                <Text style={s.slotSectionSub}>({SLOT_MINUTES} min each)</Text>
              </Text>

              {expandedSlots.length === 0 ? (
                <Text style={s.noSlots}>No slots available for this date</Text>
              ) : (
                <View style={s.slotGrid}>
                  {expandedSlots.map(sl => {
                    const past     = isSlotPast(sl.start, selectedDate)
                    const booked   = activeDate?.booked_slots?.includes(sl.start) ?? false
                    const disabled = past || booked
                    return (
                      <TouchableOpacity
                        key={sl.start}
                        style={[
                          s.slotChip,
                          selectedSlot === sl.start && s.slotChipActive,
                          disabled && s.slotChipDisabled,
                        ]}
                        onPress={() => { if (!disabled) setSelectedSlot(sl.start) }}
                        activeOpacity={disabled ? 1 : 0.75}
                      >
                        <Text style={[
                          s.slotText,
                          selectedSlot === sl.start && s.slotTextActive,
                          disabled && s.slotTextDisabled,
                        ]}>
                          {fmtTime(sl.start)} – {fmtTime(sl.end)}
                        </Text>
                        {booked && <Text style={s.slotBadge}>Booked</Text>}
                      </TouchableOpacity>
                    )
                  })}
                </View>
              )}

              <View style={{ height: 72 }} />
            </ScrollView>

            {/* Fade hint — slots continue below */}
            <LinearGradient
              colors={['rgba(255,255,255,0)', 'rgba(255,255,255,0.92)']}
              style={s.slotFade}
              pointerEvents="none"
            />
            </View>

            {/* Wallet balance hint */}
            {user?.wallet_balance != null && (
              <Text style={s.walletHint}>
                💰 Wallet balance: ₹{Number(user.wallet_balance).toLocaleString('en-IN', { minimumFractionDigits: 2 })}
              </Text>
            )}

            {/* Pay with Wallet */}
            <TouchableOpacity
              style={[s.walletBtn,
                (!selectedDate || !selectedSlot || walletBooking || booking ||
                  (user?.wallet_balance != null && profile?.appointment_fee != null &&
                   Number(user.wallet_balance) < Number(profile.appointment_fee))
                ) && s.bookBtnDisabled]}
              onPress={handleBookWithWallet}
              activeOpacity={0.85}
              disabled={!selectedDate || !selectedSlot || walletBooking || booking ||
                (user?.wallet_balance != null && profile?.appointment_fee != null &&
                 Number(user.wallet_balance) < Number(profile.appointment_fee))}
            >
              {walletBooking
                ? <ActivityIndicator color="#006E1B" />
                : <Text style={s.walletBtnText}>
                    {user?.wallet_balance != null && profile?.appointment_fee != null &&
                     Number(user.wallet_balance) < Number(profile.appointment_fee)
                      ? 'Insufficient Wallet Balance'
                      : `Pay with Wallet  ₹${profile.appointment_fee ?? ''}`}
                  </Text>
              }
            </TouchableOpacity>

            {/* Confirm & Pay via Razorpay */}
            <TouchableOpacity
              style={[s.confirmBtn, (!selectedDate || !selectedSlot || booking || walletBooking) && s.bookBtnDisabled]}
              onPress={handleBook}
              activeOpacity={0.85}
              disabled={!selectedDate || !selectedSlot || booking || walletBooking}
            >
              {booking
                ? <ActivityIndicator color="#fff" />
                : <Text style={s.confirmBtnText}>Pay via Razorpay  {profile.appointment_fee != null ? `₹${profile.appointment_fee}` : ''}</Text>
              }
            </TouchableOpacity>
          </Pressable>
        </Pressable>
      </Modal>

      {/* ── Razorpay WebView ── */}
      {paymentHtml && (
        <Modal visible animationType="slide" onRequestClose={() => setPaymentHtml(null)}>
          <WebView
            source={{ html: paymentHtml }}
            onMessage={handlePaymentMessage}
            style={{ flex: 1 }}
            javaScriptEnabled
            domStorageEnabled
            originWhitelist={['*']}
            allowsInlineMediaPlayback
            mediaPlaybackRequiresUserAction={false}
            startInLoadingState
            renderLoading={() => (
              <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: '#F7FAF7' }}>
                <ActivityIndicator size="large" color={Colors.primaryDark} />
              </View>
            )}
          />
        </Modal>
      )}
    </View>
  )
}

const s = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.background },
  scroll:    { paddingBottom: 20 },
  center:    { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 12, padding: Spacing.lg },
  errorText: { fontSize: FontSize.body, color: Colors.error, textAlign: 'center' },
  retryBtn:  { backgroundColor: Colors.primary, paddingHorizontal: 20, paddingVertical: 10, borderRadius: Radius.md },
  retryText: { fontSize: FontSize.body, color: Colors.textInverse, fontWeight: FontWeight.semibold },

  /* Hero */
  heroCard: {
    margin: Spacing.md,
    backgroundColor: Colors.surface,
    borderRadius: Radius.xl,
    padding: Spacing.md,
    gap: 16,
    ...(Platform.OS !== 'web' ? {
      shadowColor: '#000', shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.07, shadowRadius: 10, elevation: 3,
    } : { boxShadow: '0px 2px 12px rgba(0,0,0,0.07)' } as object),
  },
  heroTop:   { flexDirection: 'row', gap: 14, alignItems: 'flex-start' },
  avatarWrap: { position: 'relative' },
  avatar:    { width: 88, height: 88, borderRadius: 44 },
  avatarFallback: { backgroundColor: Colors.primaryLight, alignItems: 'center', justifyContent: 'center' },
  avatarInitials: { fontSize: FontSize.sectionHeading, fontWeight: FontWeight.bold, color: Colors.primary },
  onlineDot: {
    position: 'absolute', bottom: 4, right: 4,
    width: 14, height: 14, borderRadius: 7,
    backgroundColor: Colors.success,
    borderWidth: 2, borderColor: Colors.surface,
  },
  heroInfo:  { flex: 1, gap: 4 },
  nameRow:   { flexDirection: 'row', alignItems: 'center', gap: 6 },
  name:      { fontSize: FontSize.cardHeading, fontWeight: FontWeight.bold, color: Colors.text, flex: 1 },
  title:     { fontSize: FontSize.caption, color: Colors.primary, fontWeight: FontWeight.semibold },
  location:  { fontSize: FontSize.label, color: Colors.textSecondary },

  statsRow:  { flexDirection: 'row', alignItems: 'center', backgroundColor: Colors.background, borderRadius: Radius.lg, padding: 12 },
  stat:      { flex: 1, alignItems: 'center', gap: 2 },
  statVal:   { fontSize: FontSize.body, fontWeight: FontWeight.bold, color: Colors.text },
  statLabel: { fontSize: FontSize.label, color: Colors.textMuted },
  statDivider: { width: 1, height: 32, backgroundColor: Colors.border },

  /* Sections */
  section: {
    marginHorizontal: Spacing.md,
    marginBottom: Spacing.md,
    backgroundColor: Colors.surface,
    borderRadius: Radius.xl,
    padding: Spacing.md,
    gap: 12,
    ...(Platform.OS !== 'web' ? {
      shadowColor: '#000', shadowOffset: { width: 0, height: 1 }, shadowOpacity: 0.06, shadowRadius: 8, elevation: 2,
    } : { boxShadow: '0px 1px 8px rgba(0,0,0,0.06)' } as object),
  },
  sectionTitleRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  sectionTitle: { fontSize: FontSize.body, fontWeight: FontWeight.bold, color: Colors.text },
  aboutText: { fontSize: FontSize.caption, color: Colors.textSecondary, lineHeight: LineHeight.caption },

  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  chip: {
    backgroundColor: Colors.primaryLight,
    paddingHorizontal: 12, paddingVertical: 6,
    borderRadius: Radius.full,
  },
  chipText: { fontSize: FontSize.label, color: Colors.primary, fontWeight: FontWeight.semibold },
  chipAlt:  { backgroundColor: Colors.background, borderWidth: 1, borderColor: Colors.border },
  chipAltText: { fontSize: FontSize.label, color: Colors.text },

  listRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  listText: { fontSize: FontSize.caption, color: Colors.text, flex: 1 },

  educRow: { flexDirection: 'row', gap: 12, alignItems: 'flex-start' },
  educDot: { width: 8, height: 8, borderRadius: 4, backgroundColor: Colors.primary, marginTop: 6 },
  educInfo: { flex: 1, gap: 2 },
  educDegree: { fontSize: FontSize.caption, fontWeight: FontWeight.semibold, color: Colors.text },
  educCollege: { fontSize: FontSize.label, color: Colors.textSecondary },

  /* Awards */
  awardIcon: { fontSize: 14, marginTop: 2 },

  /* Reviews */
  reviewAvgRow:   { flexDirection: 'row', alignItems: 'center', gap: 14, marginBottom: 4 },
  reviewBigNum:   { fontSize: 42, fontWeight: FontWeight.bold, color: Colors.text },
  reviewStarsLg:  { fontSize: 20, color: Colors.warning, letterSpacing: 1 },
  reviewCountText:{ fontSize: FontSize.caption, color: Colors.textSecondary },
  reviewCard: {
    backgroundColor: Colors.background, borderRadius: Radius.lg, padding: 14, gap: 8,
    borderWidth: 1, borderColor: Colors.border,
  },
  reviewHeader:     { flexDirection: 'row', alignItems: 'center', gap: 10 },
  reviewAvatar: {
    width: 38, height: 38, borderRadius: 19,
    backgroundColor: Colors.primaryLight, alignItems: 'center', justifyContent: 'center',
  },
  reviewAvatarText: { fontSize: FontSize.body, fontWeight: FontWeight.bold, color: Colors.primary },
  reviewerName:     { fontSize: FontSize.caption, fontWeight: FontWeight.semibold, color: Colors.text },
  reviewStars:      { fontSize: 13, color: Colors.warning, marginTop: 2 },
  reviewDate:       { fontSize: 10, color: Colors.textMuted },
  reviewComment:    { fontSize: FontSize.caption, color: Colors.textSecondary, lineHeight: 20 },

  /* Footer */
  footer: {
    flexDirection: 'row', alignItems: 'center',
    paddingHorizontal: Spacing.md, paddingTop: 12,
    backgroundColor: Colors.surface, gap: 12,
    borderTopWidth: 1, borderTopColor: Colors.border,
    ...(Platform.OS !== 'web' ? {
      shadowColor: '#000', shadowOffset: { width: 0, height: -2 }, shadowOpacity: 0.06, shadowRadius: 8, elevation: 8,
    } : { boxShadow: '0px -2px 8px rgba(0,0,0,0.06)' } as object),
  },
  footerFee:      { gap: 2 },
  footerFeeLabel: { fontSize: FontSize.label, color: Colors.textMuted },
  footerFeeVal:   { fontSize: FontSize.cardHeading, fontWeight: FontWeight.bold, color: Colors.text },
  bookBtn: {
    flex: 1, backgroundColor: Colors.primaryDark,
    paddingVertical: 14, borderRadius: Radius.md, alignItems: 'center',
    ...(Platform.OS !== 'web' ? {
      shadowColor: Colors.primaryDark, shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.3, shadowRadius: 8, elevation: 4,
    } : {}),
  },
  bookBtnDisabled: { backgroundColor: Colors.border },
  bookBtnText: { fontSize: FontSize.body, fontWeight: FontWeight.bold, color: Colors.textInverse },

  /* Booking sheet */
  sheetOverlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.4)', justifyContent: 'flex-end' },
  sheet: {
    backgroundColor: Colors.surface,
    borderTopLeftRadius: 24, borderTopRightRadius: 24,
    paddingHorizontal: Spacing.md,
    paddingTop: 12,
    height: '75%',
  },
  sheetHandle:  { width: 40, height: 4, borderRadius: 2, backgroundColor: Colors.border, alignSelf: 'center', marginBottom: 12 },
  sheetTitle:   { fontSize: FontSize.body, fontWeight: FontWeight.bold, color: Colors.text, textAlign: 'center', marginBottom: 16 },
  sheetScrollWrap: { flex: 1 },
  sheetScroll:     { flex: 1 },
  slotFade: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    height: 68,
    pointerEvents: 'none',
  },

  dateList: { gap: 8, paddingBottom: 16, paddingHorizontal: 2 },
  dateChip: {
    minWidth: 68, paddingHorizontal: 10, paddingVertical: 10, borderRadius: Radius.lg,
    backgroundColor: Colors.background, borderWidth: 1, borderColor: Colors.border,
    alignItems: 'center', gap: 2,
  },
  dateChipActive:     { backgroundColor: Colors.primaryDark, borderColor: Colors.primaryDark },
  dateChipDay:        { fontSize: 11, color: Colors.textMuted, fontWeight: FontWeight.medium },
  dateChipNum:        { fontSize: FontSize.caption, color: Colors.text, fontWeight: FontWeight.bold },
  dateChipTextActive: { color: Colors.textInverse },

  slotSectionLabel: { fontSize: FontSize.caption, fontWeight: FontWeight.semibold, color: Colors.text, marginBottom: 10 },
  slotSectionSub:   { fontSize: FontSize.label, color: Colors.textMuted, fontWeight: FontWeight.regular },

  slotGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  slotChip: {
    width: Math.floor((Dimensions.get('window').width - Spacing.md * 2 - 10) / 2),
    paddingVertical: 12,
    borderRadius: Radius.md, borderWidth: 1, borderColor: Colors.border,
    backgroundColor: Colors.background, alignItems: 'center',
  },
  slotChipActive:   { backgroundColor: Colors.primaryDark, borderColor: Colors.primaryDark },
  slotChipDisabled: { backgroundColor: Colors.background, borderColor: Colors.border, opacity: 0.38 },
  slotText:         { fontSize: 11, color: Colors.text, fontWeight: FontWeight.medium, textAlign: 'center' },
  slotTextActive:   { color: Colors.textInverse },
  slotTextDisabled: { color: Colors.textMuted },
  slotBadge:        { fontSize: 9, color: Colors.error, fontWeight: FontWeight.semibold, marginTop: 2 },

  noSlots: { textAlign: 'center', color: Colors.textMuted, fontSize: FontSize.caption, paddingVertical: 16 },

  confirmBtn: {
    backgroundColor: Colors.primaryDark,
    paddingVertical: 14, borderRadius: Radius.md, alignItems: 'center', marginTop: 8,
  },
  confirmBtnText: { fontSize: FontSize.body, fontWeight: FontWeight.bold, color: Colors.textInverse },

  walletHint: {
    fontSize: FontSize.caption, color: Colors.textMuted, textAlign: 'center', marginTop: 12,
  },
  walletBtn: {
    backgroundColor: Colors.primaryLight,
    borderWidth: 1.5, borderColor: Colors.primary,
    paddingVertical: 14, borderRadius: Radius.md, alignItems: 'center', marginTop: 8,
  },
  walletBtnText: { fontSize: FontSize.body, fontWeight: FontWeight.bold, color: Colors.primary },
})
