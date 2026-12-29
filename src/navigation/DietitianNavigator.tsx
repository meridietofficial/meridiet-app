import React from 'react'
import { View, Text, TouchableOpacity, StyleSheet, Platform } from 'react-native'
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs'
import { createNativeStackNavigator } from '@react-navigation/native-stack'
import type { BottomTabBarProps } from '@react-navigation/bottom-tabs'
import { Ionicons } from '@expo/vector-icons'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { Colors, FontSize, Radius } from '../theme/colors'

import DashboardScreen        from '../screens/dietitian/DashboardScreen'
import AppointmentsScreen     from '../screens/dietitian/AppointmentsScreen'
import EarningsScreen         from '../screens/dietitian/EarningsScreen'
import DietitianProfileScreen from '../screens/dietitian/ProfileScreen'
import DietitianWalletScreen          from '../screens/dietitian/WalletScreen'
import DietitianChangePasswordScreen  from '../screens/dietitian/ChangePasswordScreen'
import DietitianAppointmentDetailScreen from '../screens/dietitian/AppointmentDetailScreen'
import VideoCallScreen                from '../screens/user/VideoCallScreen'

import type { DietitianTabParamList, DietitianStackParamList } from './types'

const Tab   = createBottomTabNavigator<DietitianTabParamList>()
const Stack = createNativeStackNavigator<DietitianStackParamList>()

type IconName = React.ComponentProps<typeof Ionicons>['name']

const TAB_CONFIG: Record<string, { icon: IconName; iconActive: IconName; label: string }> = {
  Dashboard:    { icon: 'grid-outline',         iconActive: 'grid',             label: 'Dashboard' },
  Appointments: { icon: 'calendar-outline',     iconActive: 'calendar',         label: 'Bookings' },
  DietPlans:    { icon: 'document-text-outline',iconActive: 'document-text',    label: 'Plans' },
  Earnings:     { icon: 'bar-chart-outline',    iconActive: 'bar-chart',        label: 'Earnings' },
  Profile:      { icon: 'person-circle-outline',iconActive: 'person-circle',    label: 'Profile' },
}

function PlaceholderScreen() {
  return null
}

function CustomTabBar({ state, descriptors, navigation }: BottomTabBarProps) {
  const insets = useSafeAreaInsets()
  return (
    <View style={[styles.tabBarWrap, { paddingBottom: insets.bottom + 12 }]}>
      <View style={styles.tabBar}>
        {state.routes.map((route, index) => {
          const focused = state.index === index
          const cfg = TAB_CONFIG[route.name]
          if (!cfg) return null

          return (
            <TouchableOpacity
              key={route.key}
              style={styles.tabItem}
              onPress={() => {
                const event = navigation.emit({ type: 'tabPress', target: route.key, canPreventDefault: true })
                if (!focused && !event.defaultPrevented) navigation.navigate(route.name)
              }}
              onLongPress={() => navigation.emit({ type: 'tabLongPress', target: route.key })}
              activeOpacity={0.7}
            >
              <View style={[styles.iconWrap, focused && styles.iconWrapActive]}>
                <Ionicons
                  name={focused ? cfg.iconActive : cfg.icon}
                  size={22}
                  color={focused ? Colors.textInverse : Colors.textMuted}
                />
              </View>
              <Text style={[styles.tabLabel, focused && styles.tabLabelActive]}>
                {cfg.label}
              </Text>
            </TouchableOpacity>
          )
        })}
      </View>
    </View>
  )
}

function DietitianTabs() {
  return (
    <Tab.Navigator
      tabBar={props => <CustomTabBar {...props} />}
      screenOptions={{ headerShown: false }}
    >
      <Tab.Screen name="Dashboard"    component={DashboardScreen} />
      <Tab.Screen name="Appointments" component={AppointmentsScreen} />
      <Tab.Screen name="DietPlans"    component={PlaceholderScreen} />
      <Tab.Screen name="Earnings"     component={EarningsScreen} />
      <Tab.Screen name="Profile"      component={DietitianProfileScreen} />
    </Tab.Navigator>
  )
}

export default function DietitianNavigator() {
  return (
    <Stack.Navigator screenOptions={{ headerShown: false }}>
      <Stack.Screen name="Tabs"                component={DietitianTabs} />
      <Stack.Screen name="AppointmentDetail"   component={DietitianAppointmentDetailScreen} />
      <Stack.Screen name="VideoCall"           component={VideoCallScreen} options={{ gestureEnabled: false }} />
      <Stack.Screen name="DietitianWallet"     component={DietitianWalletScreen} />
      <Stack.Screen name="ChangePassword"      component={DietitianChangePasswordScreen} />
    </Stack.Navigator>
  )
}

const styles = StyleSheet.create({
  tabBarWrap: {
    paddingHorizontal: 16,
    paddingTop: 8,
    backgroundColor: 'transparent',
  },
  tabBar: {
    flexDirection: 'row',
    backgroundColor: Colors.surface,
    borderRadius: Radius.xl,
    paddingVertical: 8,
    paddingHorizontal: 8,
    ...Platform.select({
      web:     { boxShadow: '0px 8px 24px rgba(0,0,0,0.12)' },
      default: { shadowColor: '#000', shadowOffset: { width: 0, height: 8 }, shadowOpacity: 0.12, shadowRadius: 24, elevation: 12 },
    }),
    borderWidth: 1,
    borderColor: Colors.border,
  },
  tabItem: {
    flex: 1,
    alignItems: 'center',
    gap: 4,
  },
  iconWrap: {
    width: 44,
    height: 32,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
  },
  iconWrapActive: {
    backgroundColor: Colors.primary,
    width: 56,
    borderRadius: 14,
  },
  tabLabel: {
    fontSize: 10,
    fontWeight: '600',
    color: Colors.textMuted,
  },
  tabLabelActive: {
    color: Colors.primary,
  },
})
