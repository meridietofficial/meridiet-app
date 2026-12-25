import React, { useCallback, useEffect, useRef, useState } from 'react'
import {
  View, Text, StyleSheet, TouchableOpacity, Animated, Platform, NativeModules,
} from 'react-native'
import * as Device from 'expo-device'
import { useNavigation, NavigationProp } from '@react-navigation/native'
import { Ionicons } from '@expo/vector-icons'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { Colors, FontSize, FontWeight } from '../theme/colors'
import type { UserStackParamList } from '../navigation/types'

type IconName = React.ComponentProps<typeof Ionicons>['name']

type Banner = {
  title: string
  body: string
  type: string
}

function bannerIcon(type: string): { name: IconName; color: string } {
  if (type === 'appointment') return { name: 'calendar-outline',    color: '#006E1B' }
  if (type === 'diet_plan')   return { name: 'nutrition-outline',   color: '#F59E0B' }
  if (type === 'payment')     return { name: 'card-outline',        color: '#3B82F6' }
  return                             { name: 'notifications-outline', color: '#6B7280' }
}

export default function NotificationListener() {
  const insets        = useSafeAreaInsets()
  const [banner, setBanner] = useState<Banner | null>(null)
  const slideY        = useRef(new Animated.Value(-120)).current
  const hideTimer     = useRef<ReturnType<typeof setTimeout> | null>(null)

  let navigation: NavigationProp<UserStackParamList> | null = null
  try {
    // eslint-disable-next-line react-hooks/rules-of-hooks
    navigation = useNavigation<NavigationProp<UserStackParamList>>()
  } catch {}

  const dismissBanner = useCallback(() => {
    Animated.timing(slideY, {
      toValue: -120,
      duration: 260,
      useNativeDriver: true,
    }).start(() => setBanner(null))
  }, [slideY])

  const showBanner = useCallback((b: Banner) => {
    if (hideTimer.current) clearTimeout(hideTimer.current)
    setBanner(b)
    slideY.setValue(-120)
    Animated.spring(slideY, {
      toValue: 0,
      useNativeDriver: true,
      bounciness: 4,
    }).start()
    hideTimer.current = setTimeout(dismissBanner, 4500)
  }, [slideY, dismissBanner])

  const handleBannerPress = () => {
    dismissBanner()
    if (navigation) {
      try { navigation.navigate('Notifications') } catch {}
    }
  }

  useEffect(() => {
    if (Platform.OS === 'web') return
    if (!Device.isDevice) return
    if (!NativeModules.ExpoPushTokenManager) return

    const Notifications = require('expo-notifications')

    // Foreground: show in-app banner
    const foregroundSub = Notifications.addNotificationReceivedListener((notification: any) => {
      const { title, body, data } = notification.request.content
      showBanner({
        title: title ?? 'New Notification',
        body:  body  ?? '',
        type:  (data as any)?.type ?? 'general',
      })
    })

    // Background/quit tap: navigate when user taps the system notification
    const responseSub = Notifications.addNotificationResponseReceivedListener((response: any) => {
      const data = response.notification.request.content.data as any
      if (navigation && data?.type === 'appointment' && data?.appointment_id) {
        try { navigation.navigate('Notifications') } catch {}
      } else if (navigation) {
        try { navigation.navigate('Notifications') } catch {}
      }
    })

    return () => {
      foregroundSub.remove()
      responseSub.remove()
      if (hideTimer.current) clearTimeout(hideTimer.current)
    }
  }, [navigation, showBanner])

  if (!banner) return null

  const icon = bannerIcon(banner.type)
  const topOffset = insets.top + 8

  return (
    <Animated.View
      style={[s.wrapper, { top: topOffset, transform: [{ translateY: slideY }] }]}
      pointerEvents="box-none"
    >
      <TouchableOpacity style={s.card} onPress={handleBannerPress} activeOpacity={0.9}>
        <View style={s.iconWrap}>
          <Ionicons name={icon.name} size={20} color={icon.color} />
        </View>
        <View style={s.textWrap}>
          <Text style={s.title} numberOfLines={1}>{banner.title}</Text>
          <Text style={s.body}  numberOfLines={2}>{banner.body}</Text>
        </View>
        <TouchableOpacity onPress={dismissBanner} hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}>
          <Ionicons name="close" size={16} color={Colors.textMuted} />
        </TouchableOpacity>
      </TouchableOpacity>
    </Animated.View>
  )
}

const s = StyleSheet.create({
  wrapper: {
    position: 'absolute',
    left: 12,
    right: 12,
    zIndex: 99999,
  },
  card: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    backgroundColor: Colors.surface,
    borderRadius: 14,
    paddingHorizontal: 14,
    paddingVertical: 12,
    borderLeftWidth: 4,
    borderLeftColor: Colors.primary,
    ...Platform.select({
      web:     { boxShadow: '0px 4px 16px rgba(0,0,0,0.14)' } as object,
      default: { shadowColor: '#000', shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.14, shadowRadius: 12, elevation: 10 },
    }),
  },
  iconWrap: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: Colors.primaryLight,
    alignItems: 'center',
    justifyContent: 'center',
    flexShrink: 0,
  },
  textWrap: {
    flex: 1,
    gap: 2,
  },
  title: {
    fontSize: FontSize.body,
    fontWeight: FontWeight.bold,
    color: Colors.text,
  },
  body: {
    fontSize: FontSize.small,
    color: Colors.textMuted,
    lineHeight: 17,
  },
})
