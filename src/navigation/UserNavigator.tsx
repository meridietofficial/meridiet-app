import React from 'react'
import { View, Text, TouchableOpacity, StyleSheet, Platform } from 'react-native'
import Svg, { Path } from 'react-native-svg'
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs'
import { createNativeStackNavigator } from '@react-navigation/native-stack'
import type { BottomTabBarProps } from '@react-navigation/bottom-tabs'
import type { NativeStackNavigationProp } from '@react-navigation/native-stack'
import { Ionicons } from '@expo/vector-icons'
import { useSafeAreaInsets } from 'react-native-safe-area-context'

import HomeScreen                from '../screens/user/HomeScreen'
import ConsultDietitianScreen   from '../screens/user/ConsultDietitianScreen'
import DietitianProfileScreen   from '../screens/user/DietitianProfileScreen'
import DietPlanScreen           from '../screens/user/DietPlanScreen'
import ProfileScreen            from '../screens/user/ProfileScreen'
import AppointmentScreen        from '../screens/user/AppointmentScreen'
import AppointmentDetailScreen  from '../screens/user/AppointmentDetailScreen'
import VideoCallScreen          from '../screens/user/VideoCallScreen'
import BMICalculatorScreen      from '../screens/user/BMICalculatorScreen'
import CalorieCalculatorScreen  from '../screens/user/CalorieCalculatorScreen'
import BlogListScreen           from '../screens/user/BlogListScreen'
import BlogPostScreen           from '../screens/user/BlogPostScreen'
import DietFormScreen           from '../screens/user/DietFormScreen'
import WalletScreen             from '../screens/user/WalletScreen'
import ChangePasswordScreen     from '../screens/user/ChangePasswordScreen'
import DeleteAccountScreen      from '../screens/user/DeleteAccountScreen'
import NotificationScreen       from '../screens/user/NotificationScreen'

import type { UserTabParamList, UserStackParamList } from './types'

const Tab   = createBottomTabNavigator<UserTabParamList>()
const Stack = createNativeStackNavigator<UserStackParamList>()

type IconName = React.ComponentProps<typeof Ionicons>['name']

const GREEN    = '#006E1B'
const W        = 332   // bar width
const H        = 69    // bar height
const R        = 24    // corner radius
const FAB_SIZE = 60    // FAB diameter
const OVERLAP  = 30    // px the FAB overlaps into the bar from the top

// FAB circle center: (W/2, -(FAB_SIZE/2 - OVERLAP)) = (166, -14) relative to bar top
// Notch arc uses radius = FAB_SIZE/2 + 2 for 2px clearance on all sides
const ARC_R = FAB_SIZE / 2 + 2                                       // 32
const CY    = -(FAB_SIZE / 2 - OVERLAP)                              // -14 (above bar)
// Arc endpoints where the circle at (W/2, CY) with radius ARC_R intersects y=0
const AX1   = Math.round(W / 2 - Math.sqrt(ARC_R ** 2 - CY ** 2))  // ≈ 137
const AX2   = Math.round(W / 2 + Math.sqrt(ARC_R ** 2 - CY ** 2))  // ≈ 195

// SVG path: notched rounded rectangle
// The arc A command (rx ry x-rot large-arc sweep x y):
//   sweep=1 = clockwise = goes DOWN through the notch then back up
//   large-arc=0 = minor arc (the short bottom curve, not the long top one)
const BAR_PATH = [
  `M ${R} 0`,
  `L ${AX1} 0`,
  `A ${ARC_R} ${ARC_R} 0 0 1 ${AX2} 0`,
  `L ${W - R} 0`,
  `Q ${W} 0 ${W} ${R}`,
  `L ${W} ${H - R}`,
  `Q ${W} ${H} ${W - R} ${H}`,
  `L ${R} ${H}`,
  `Q 0 ${H} 0 ${H - R}`,
  `L 0 ${R}`,
  `Q 0 0 ${R} 0`,
  'Z',
].join(' ')

const TAB_CONFIG: Record<string, { icon: IconName; iconActive: IconName; label: string }> = {
  Home:     { icon: 'home-outline',       iconActive: 'home',           label: 'Home'      },
  Consult:  { icon: 'people-outline',     iconActive: 'people',         label: 'Consult'   },
  DietPlan: { icon: 'add',               iconActive: 'add',            label: 'Diet Plan' },
  Appointment: { icon: 'calendar-outline', iconActive: 'calendar',       label: 'Appointment' },
  Profile:  { icon: 'person-outline',    iconActive: 'person',         label: 'Profile'   },
}

function CustomTabBar({ state, navigation }: BottomTabBarProps) {
  const insets = useSafeAreaInsets()

  const onPress = (routeKey: string, routeName: string, focused: boolean) => {
    const event = navigation.emit({ type: 'tabPress', target: routeKey, canPreventDefault: true })
    if (!event.defaultPrevented) navigation.navigate(routeName)
  }

  const dietPlanRoute = state.routes.find(r => r.name === 'DietPlan')
  const dietPlanFocused = dietPlanRoute ? state.index === state.routes.indexOf(dietPlanRoute) : false

  return (
    <View style={[styles.wrap, { bottom: Math.max(insets.bottom + 12, 20) }]}>
      <View style={styles.container}>

        {/* FAB — overlaps the bar from above */}
        {dietPlanRoute && (
          <TouchableOpacity
            style={styles.fab}
            onPress={() => navigation.getParent<NativeStackNavigationProp<UserStackParamList>>()?.navigate('DietForm')}
            activeOpacity={0.85}
          >
            <Ionicons name="add" size={34} color="#fff" />
          </TouchableOpacity>
        )}

        {/* Bar — SVG notched background + tab items */}
        <View style={styles.bar}>
          {/* Notched background shape */}
          <Svg
            width={W}
            height={H}
            style={StyleSheet.absoluteFill}
            viewBox={`0 0 ${W} ${H}`}
          >
            <Path d={BAR_PATH} fill="rgba(255,255,255,0.95)" />
          </Svg>

          {/* Tab items */}
          {state.routes.map((route, index) => {
            const focused = state.index === index
            const cfg     = TAB_CONFIG[route.name]
            if (!cfg) return null
            const isFAB = route.name === 'DietPlan'

            // Center slot: invisible icon-sized spacer + label keeps text on same baseline as other tabs
            if (isFAB) {
              return (
                <View key={route.key} style={styles.tabItem}>
                  <View style={{ width: 22, height: 22 }} />
                  <Text style={[styles.label, focused && styles.labelActive]}>
                    {cfg.label}
                  </Text>
                </View>
              )
            }

            return (
              <TouchableOpacity
                key={route.key}
                style={styles.tabItem}
                onPress={() => onPress(route.key, route.name, focused)}
                onLongPress={() => navigation.emit({ type: 'tabLongPress', target: route.key })}
                activeOpacity={0.7}
              >
                <Ionicons
                  name={focused ? cfg.iconActive : cfg.icon}
                  size={22}
                  color={focused ? GREEN : '#98A2B3'}
                />
                <Text style={[styles.label, focused && styles.labelActive]}>
                  {cfg.label}
                </Text>
              </TouchableOpacity>
            )
          })}
        </View>

      </View>
    </View>
  )
}

function UserTabs() {
  return (
    <Tab.Navigator
      tabBar={props => <CustomTabBar {...props} />}
      screenOptions={{ headerShown: false }}
    >
      <Tab.Screen name="Home"     component={HomeScreen} />
      <Tab.Screen name="Consult"  component={ConsultDietitianScreen} />
      <Tab.Screen name="DietPlan" component={DietPlanScreen} />
      <Tab.Screen name="Appointment" component={AppointmentScreen} />
      <Tab.Screen name="Profile"  component={ProfileScreen} />
    </Tab.Navigator>
  )
}

export default function UserNavigator() {
  return (
    <Stack.Navigator screenOptions={{ headerShown: false }}>
      <Stack.Screen name="Tabs"              component={UserTabs} />
      <Stack.Screen name="DietitianProfile"   component={DietitianProfileScreen} />
      <Stack.Screen name="AppointmentDetail" component={AppointmentDetailScreen} />
      <Stack.Screen name="VideoCall"         component={VideoCallScreen} options={{ orientation: 'portrait' }} />
      <Stack.Screen name="Wallet"            component={WalletScreen} />
      <Stack.Screen name="ChangePassword"   component={ChangePasswordScreen} />
      <Stack.Screen name="DeleteAccount"    component={DeleteAccountScreen} />
      <Stack.Screen name="Notifications"    component={NotificationScreen} />
      <Stack.Screen name="BMICalculator"     component={BMICalculatorScreen} />
      <Stack.Screen name="CalorieCalculator" component={CalorieCalculatorScreen} />
      <Stack.Screen name="BlogList"          component={BlogListScreen} />
      <Stack.Screen name="BlogPost"          component={BlogPostScreen} />
      <Stack.Screen name="DietForm"          component={DietFormScreen} />
    </Stack.Navigator>
  )
}

const styles = StyleSheet.create({
  wrap: {
    position: 'absolute',
    left: 0,
    right: 0,
    alignItems: 'center',
    // paddingTop makes room for the FAB that pops above the bar
    paddingTop: FAB_SIZE - OVERLAP + 8,
  },
  container: {
    width: W,
    alignItems: 'center',
    overflow: 'visible',
  },
  fab: {
    position: 'absolute',
    width: FAB_SIZE,
    height: FAB_SIZE,
    borderRadius: FAB_SIZE / 2,
    // center sits -(FAB_SIZE/2 - OVERLAP) above bar top = CY = -14
    top: -(FAB_SIZE / 2 - OVERLAP) - FAB_SIZE / 2,  // = -(FAB_SIZE - OVERLAP) = -44
    left: (W - FAB_SIZE) / 2,
    backgroundColor: GREEN,
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 10,
    ...Platform.select({
      web:     { boxShadow: '0px 4px 12px rgba(0,110,27,0.45)' } as object,
      default: { shadowColor: GREEN, shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.45, shadowRadius: 10, elevation: 12 },
    }),
  },
  bar: {
    width: W,
    height: H,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-evenly',
    paddingHorizontal: 8,
    // shadow follows the SVG shape on iOS; rectangular on Android
    ...Platform.select({
      web:     { filter: 'drop-shadow(0px 4px 4px rgba(0,0,0,0.25))' } as object,
      default: { shadowColor: '#000', shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.18, shadowRadius: 8, elevation: 10 },
    }),
  },
  tabItem: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 3,
    paddingTop: 4,
  },
  label: {
    fontFamily: 'Inter',
    fontSize: 12,
    fontWeight: '400',
    lineHeight: 14,
    letterSpacing: -0.7,
    color: '#667085',
  },
  labelActive: {
    color: GREEN,
    fontWeight: '600',
  },
})
