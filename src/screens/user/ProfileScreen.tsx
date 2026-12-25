import React from 'react'
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Alert,
  Platform,
  Image,
  Linking,
} from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { useAuth } from '../../context/AuthContext'
import AppHeader from '../../components/AppHeader'
import { Colors, FontSize, LineHeight, FontWeight, Radius, Spacing } from '../../theme/colors'

const MENU_ITEMS: { icon: string; label: string; screen: string | null; url?: string }[] = [
  { icon: '📋', label: 'My Appointments',    screen: 'Appointment' },
  { icon: '🥗', label: 'My Diet Plans',      screen: 'DietPlan' },
  { icon: '💰', label: 'Wallet',             screen: 'Wallet' },
  { icon: '🔒', label: 'Change Password',    screen: 'ChangePassword' },
  { icon: '📜', label: 'Privacy Policy',     screen: null, url: 'https://www.meridiet.com/privacy-policy' },
  { icon: '📄', label: 'Terms & Conditions', screen: null, url: 'https://www.meridiet.com/terms-conditions' },
  { icon: '💳', label: 'Refund Policy',      screen: null, url: 'https://www.meridiet.com/refund-policy' },
]

export default function ProfileScreen({ navigation }: any) {
  const { user, clearAuth } = useAuth()
  const insets = useSafeAreaInsets()

  function handleLogout() {
    if (Platform.OS === 'web') {
      if (window.confirm('Are you sure you want to log out?')) clearAuth()
      return
    }
    Alert.alert('Log Out', 'Are you sure you want to log out?', [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Log Out', style: 'destructive', onPress: () => clearAuth() },
    ])
  }


  return (
    <View style={styles.container}>
      <AppHeader />

      <ScrollView
        style={styles.body}
        contentContainerStyle={[styles.bodyContent, { paddingBottom: insets.bottom + 140 }]}
        showsVerticalScrollIndicator={false}
      >
        {/* Avatar & Name */}
        <View style={styles.profileCard}>
          <View style={styles.avatarWrap}>
            {user?.avatar_url ? (
              <Image source={{ uri: user.avatar_url }} style={styles.avatar} />
            ) : (
              <View style={[styles.avatar, styles.avatarFallback]}>
                <Text style={styles.avatarInitials}>
                  {user?.full_name?.split(' ').map(w => w[0]).join('').slice(0, 2).toUpperCase() ?? 'ME'}
                </Text>
              </View>
            )}
          </View>
          <Text style={styles.profileName}>{user?.full_name ?? 'User'}</Text>
          <Text style={styles.profileEmail}>{user?.email ?? ''}</Text>
          {user?.phone_number && (
            <Text style={styles.profilePhone}>📱 {user.phone_code} {user.phone_number}</Text>
          )}
          {user?.wallet_balance !== undefined && (
            <View style={styles.walletBadge}>
              <Text style={styles.walletBadgeText}>💰 Wallet: ₹{user.wallet_balance}</Text>
            </View>
          )}
        </View>

        {/* Menu */}
        <View style={styles.menuCard}>
          {MENU_ITEMS.map((item, idx) => (
            <TouchableOpacity
              key={item.label}
              style={[styles.menuRow, idx < MENU_ITEMS.length - 1 && styles.menuRowBorder]}
              onPress={() => {
                if (item.url) { Linking.openURL(item.url); return }
                if (item.screen) navigation.navigate(item.screen)
              }}
              activeOpacity={0.7}
            >
              <Text style={styles.menuIcon}>{item.icon}</Text>
              <Text style={styles.menuLabel}>{item.label}</Text>
              <Text style={styles.menuArrow}>›</Text>
            </TouchableOpacity>
          ))}
        </View>

        <TouchableOpacity style={styles.deleteBtn} onPress={() => navigation.navigate('DeleteAccount')} activeOpacity={0.8}>
          <Text style={styles.deleteText}>Delete Account</Text>
        </TouchableOpacity>

        <TouchableOpacity style={styles.logoutBtn} onPress={handleLogout} activeOpacity={0.8}>
          <Text style={styles.logoutText}>Log Out</Text>
        </TouchableOpacity>

        <Text style={styles.version}>MeriDiet v1.0.0</Text>
      </ScrollView>
    </View>
  )
}

const styles = StyleSheet.create({
  container:   { flex: 1, backgroundColor: Colors.background },
  body:        { flex: 1 },
  bodyContent: { padding: Spacing.lg, gap: 16 },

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
  avatarWrap: {},
  avatar: { width: 80, height: 80, borderRadius: 40 },
  avatarFallback: {
    backgroundColor: Colors.primaryLight,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarInitials: { fontSize: FontSize.pageTitle, lineHeight: LineHeight.pageTitle, fontWeight: FontWeight.bold, color: Colors.primary },
  profileName:  { fontSize: FontSize.sectionHeading, lineHeight: LineHeight.sectionHeading, fontWeight: FontWeight.bold, color: Colors.text },
  profileEmail: { fontSize: FontSize.body, lineHeight: LineHeight.body, color: Colors.textSecondary },
  profilePhone: { fontSize: FontSize.caption, lineHeight: LineHeight.caption, color: Colors.textMuted },
  walletBadge: {
    backgroundColor: Colors.successLight,
    paddingHorizontal: 14,
    paddingVertical: 6,
    borderRadius: Radius.full,
    marginTop: 4,
  },
  walletBadgeText: { fontSize: FontSize.caption, lineHeight: LineHeight.caption, color: Colors.success, fontWeight: FontWeight.bold },

  menuCard: {
    backgroundColor: Colors.surface,
    borderRadius: Radius.lg,
    overflow: 'hidden',
    ...(Platform.OS !== 'web' ? {
      shadowColor: Colors.shadow,
      shadowOffset: { width: 0, height: 2 },
      shadowOpacity: 1,
      shadowRadius: 4,
      elevation: 2,
    } : { boxShadow: '0px 2px 8px rgba(0,0,0,0.08)' } as object),
  },
  menuRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: Spacing.md,
    paddingVertical: 16,
    gap: 12,
  },
  menuRowBorder: { borderBottomWidth: 1, borderBottomColor: Colors.borderLight },
  menuIcon:  { fontSize: 20 },
  menuLabel: { flex: 1, fontSize: FontSize.body, lineHeight: LineHeight.body, color: Colors.text, fontWeight: FontWeight.medium },
  menuArrow: { fontSize: FontSize.sectionHeading, lineHeight: LineHeight.sectionHeading, color: Colors.textMuted },

  logoutBtn: {
    borderWidth: 2,
    borderColor: Colors.error,
    borderRadius: Radius.md,
    paddingVertical: 14,
    alignItems: 'center',
  },
  logoutText: { fontSize: FontSize.body, lineHeight: LineHeight.body, fontWeight: FontWeight.bold, color: Colors.error },

  deleteBtn: {
    backgroundColor: Colors.errorLight,
    borderRadius: Radius.md,
    paddingVertical: 14,
    alignItems: 'center',
  },
  deleteText: { fontSize: FontSize.body, lineHeight: LineHeight.body, fontWeight: FontWeight.bold, color: Colors.error },

  version: { textAlign: 'center', fontSize: FontSize.label, lineHeight: LineHeight.label, color: Colors.textMuted },
})
