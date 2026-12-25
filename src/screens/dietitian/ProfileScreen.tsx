import React, { useEffect, useState } from 'react'
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Image,
  ActivityIndicator,
  Alert,
  Platform,
} from 'react-native'
import { useAuth } from '../../context/AuthContext'
import dietitianApi, { type DietitianProfile } from '../../api/dietitian'
import AppHeader from '../../components/AppHeader'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { Colors, FontSize, LineHeight, FontWeight, Radius, Spacing } from '../../theme/colors'

export default function DietitianProfileScreen({ navigation }: any) {
  const insets = useSafeAreaInsets()
  const { clearAuth } = useAuth()
  const [profile, setProfile] = useState<DietitianProfile | null>(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => { loadProfile() }, [])

  async function loadProfile() {
    try {
      const res = await dietitianApi.myProfile()
      setProfile(res.data)
    } catch {}
    finally { setLoading(false) }
  }

  function handleLogout() {
    if (Platform.OS === 'web') {
      if (window.confirm('Are you sure you want to log out?')) clearAuth()
      return
    }
    Alert.alert('Log Out', 'Are you sure?', [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Log Out', style: 'destructive', onPress: clearAuth },
    ])
  }

  if (loading) return (
    <View style={styles.center}>
      <ActivityIndicator size="large" color={Colors.primary} />
    </View>
  )

  return (
    <View style={styles.container}>
      <AppHeader
        rightIcon="create-outline"
        onRightPress={() => navigation.navigate('EditProfile')}
      />

      <ScrollView contentContainerStyle={[styles.content, { paddingBottom: insets.bottom + 100 }]} showsVerticalScrollIndicator={false}>
        {/* Profile Header */}
        <View style={styles.profileCard}>
          {profile?.avatar_url ? (
            <Image source={{ uri: profile.avatar_url }} style={styles.avatar} />
          ) : (
            <View style={[styles.avatar, styles.avatarFallback]}>
              <Text style={styles.avatarInitials}>
                {profile?.full_name?.split(' ').map(w => w[0]).join('').slice(0, 2).toUpperCase() ?? 'Dr'}
              </Text>
            </View>
          )}
          <Text style={styles.profileName}>{profile?.full_name}</Text>
          {profile?.location && <Text style={styles.profileCity}>📍 {profile.location}</Text>}
          {profile?.experience != null && (
            <Text style={styles.profileExp}>{profile.experience}+ years experience</Text>
          )}
          <View style={styles.ratingRow}>
            <Text style={styles.ratingText}>⭐ {profile?.rating && profile.rating > 0 ? profile.rating.toFixed(1) : '—'}</Text>
            <Text style={styles.reviewCount}>({profile?.reviews ?? 0} reviews)</Text>
          </View>
        </View>

        {/* Bio */}
        {profile?.about && (
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>About</Text>
            <Text style={styles.bioText}>{profile.about}</Text>
          </View>
        )}

        {/* Specializations */}
        {(profile?.specialization?.length ?? 0) > 0 && (
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Specializations</Text>
            <View style={styles.tags}>
              {profile!.specialization.map(s => (
                <View key={s} style={styles.tag}>
                  <Text style={styles.tagText}>{s}</Text>
                </View>
              ))}
            </View>
          </View>
        )}

        {/* Degrees */}
        {(profile?.education?.length ?? 0) > 0 && (
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Qualifications</Text>
            {profile!.education.map((d, i) => (
              <View key={i} style={styles.degreeRow}>
                <Text style={styles.degreeIcon}>🎓</Text>
                <Text style={styles.degreeText}>{d.degree}{d.college ? ` — ${d.college}` : ''}</Text>
              </View>
            ))}
          </View>
        )}

        {/* Languages */}
        {(profile?.languages?.length ?? 0) > 0 && (
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Languages</Text>
            <Text style={styles.langText}>{profile!.languages.join(' • ')}</Text>
          </View>
        )}

        {/* Settings Links */}
        <View style={styles.menuCard}>
          {[
            { icon: '⚙️', label: 'Settings',      screen: 'Settings' },
            { icon: '💰', label: 'Wallet',          screen: 'DietitianWallet' },
            { icon: '🔒', label: 'Change Password', screen: 'ChangePassword' },
          ].map((item, idx, arr) => (
            <TouchableOpacity
              key={item.label}
              style={[styles.menuRow, idx < arr.length - 1 && styles.menuRowBorder]}
              onPress={() => navigation.navigate(item.screen)}
            >
              <Text style={styles.menuIcon}>{item.icon}</Text>
              <Text style={styles.menuLabel}>{item.label}</Text>
              <Text style={styles.menuArrow}>›</Text>
            </TouchableOpacity>
          ))}
        </View>

        <TouchableOpacity style={styles.logoutBtn} onPress={handleLogout}>
          <Text style={styles.logoutText}>Log Out</Text>
        </TouchableOpacity>
      </ScrollView>
    </View>
  )
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.background },
  center:    { flex: 1, alignItems: 'center', justifyContent: 'center' },
  topBar: {
    paddingTop: 54,
    paddingHorizontal: Spacing.lg,
    paddingBottom: Spacing.md,
    backgroundColor: Colors.surface,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    ...(Platform.OS !== 'web' ? {
      shadowColor: Colors.shadow,
      shadowOffset: { width: 0, height: 2 },
      shadowOpacity: 1,
      shadowRadius: 4,
      elevation: 3,
    } : { boxShadow: '0px 2px 8px rgba(0,0,0,0.08)' } as object),
  },
  screenTitle: { fontSize: FontSize.pageTitle, lineHeight: LineHeight.pageTitle, fontWeight: FontWeight.bold, color: Colors.text },
  editBtn:     { fontSize: FontSize.body, lineHeight: LineHeight.body, fontWeight: FontWeight.bold, color: Colors.primary },
  content:     { padding: Spacing.lg, gap: 16 },
  profileCard: {
    backgroundColor: Colors.surface,
    borderRadius: Radius.xl,
    padding: Spacing.lg,
    alignItems: 'center',
    gap: 8,
    ...(Platform.OS !== 'web' ? {
      shadowColor: Colors.shadow,
      shadowOffset: { width: 0, height: 2 },
      shadowOpacity: 1,
      shadowRadius: 6,
      elevation: 3,
    } : { boxShadow: '0px 2px 12px rgba(0,0,0,0.08)' } as object),
  },
  avatar: { width: 88, height: 88, borderRadius: 44 },
  avatarFallback: {
    backgroundColor: Colors.primaryLight,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarInitials: { fontSize: FontSize.pageTitle, lineHeight: LineHeight.pageTitle, fontWeight: FontWeight.bold, color: Colors.primary },
  profileName: { fontSize: FontSize.sectionHeading, lineHeight: LineHeight.sectionHeading, fontWeight: FontWeight.bold, color: Colors.text },
  profileCity: { fontSize: FontSize.caption, lineHeight: LineHeight.caption, color: Colors.textSecondary },
  profileExp:  { fontSize: FontSize.caption, lineHeight: LineHeight.caption, color: Colors.textMuted },
  ratingRow:   { flexDirection: 'row', alignItems: 'center', gap: 6 },
  ratingText:  { fontSize: FontSize.body, lineHeight: LineHeight.body, fontWeight: FontWeight.bold, color: Colors.text },
  reviewCount: { fontSize: FontSize.caption, lineHeight: LineHeight.caption, color: Colors.textMuted },
  section: {
    backgroundColor: Colors.surface,
    borderRadius: Radius.lg,
    padding: Spacing.md,
    gap: 10,
    ...(Platform.OS !== 'web' ? {
      shadowColor: Colors.shadow,
      shadowOffset: { width: 0, height: 1 },
      shadowOpacity: 1,
      shadowRadius: 3,
      elevation: 1,
    } : { boxShadow: '0px 1px 6px rgba(0,0,0,0.08)' } as object),
  },
  sectionTitle: { fontSize: FontSize.body, lineHeight: LineHeight.body, fontWeight: FontWeight.bold, color: Colors.text },
  bioText:      { fontSize: FontSize.body, lineHeight: LineHeight.body, color: Colors.textSecondary, lineHeight: 22 },
  tags:         { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  tag: {
    backgroundColor: Colors.primaryLight,
    paddingHorizontal: 12,
    paddingVertical: 5,
    borderRadius: Radius.full,
  },
  tagText:    { fontSize: FontSize.caption, lineHeight: LineHeight.caption, color: Colors.primary, fontWeight: FontWeight.semibold },
  degreeRow:  { flexDirection: 'row', alignItems: 'center', gap: 8 },
  degreeIcon: { fontSize: 18 },
  degreeText: { fontSize: FontSize.body, lineHeight: LineHeight.body, color: Colors.text },
  langText:   { fontSize: FontSize.body, lineHeight: LineHeight.body, color: Colors.textSecondary },
  menuCard: {
    backgroundColor: Colors.surface,
    borderRadius: Radius.lg,
    overflow: 'hidden',
    ...(Platform.OS !== 'web' ? {
      shadowColor: Colors.shadow,
      shadowOffset: { width: 0, height: 1 },
      shadowOpacity: 1,
      shadowRadius: 3,
      elevation: 1,
    } : { boxShadow: '0px 1px 6px rgba(0,0,0,0.08)' } as object),
  },
  menuRow:       { flexDirection: 'row', alignItems: 'center', paddingHorizontal: Spacing.md, paddingVertical: 16, gap: 12 },
  menuRowBorder: { borderBottomWidth: 1, borderBottomColor: Colors.borderLight },
  menuIcon:      { fontSize: 20 },
  menuLabel:     { flex: 1, fontSize: FontSize.body, lineHeight: LineHeight.body, color: Colors.text, fontWeight: FontWeight.medium },
  menuArrow:     { fontSize: FontSize.sectionHeading, lineHeight: LineHeight.sectionHeading, color: Colors.textMuted },
  logoutBtn: {
    backgroundColor: Colors.errorLight,
    borderRadius: Radius.md,
    paddingVertical: 14,
    alignItems: 'center',
  },
  logoutText: { fontSize: FontSize.body, lineHeight: LineHeight.body, fontWeight: FontWeight.bold, color: Colors.error },
})
