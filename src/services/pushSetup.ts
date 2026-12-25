import { Platform, NativeModules } from 'react-native'
import * as Device from 'expo-device'
import apiClient from '../api/client'
import ENDPOINTS from '../api/endpoints'

const PROJECT_ID = '2f727a34-f9b7-4039-a19e-6f6178f67d0c'

// Check the native module is actually compiled into the binary.
// If the app was built before expo-notifications was installed, it won't be there.
function isPushAvailable(): boolean {
  if (Platform.OS === 'web') return false
  if (!Device.isDevice) return false
  return !!NativeModules.ExpoPushTokenManager
}

export function setupNotificationHandler(): void {
  if (!isPushAvailable()) return
  // Dynamic require so the import never runs when the native module is absent
  const Notifications = require('expo-notifications')
  Notifications.setNotificationHandler({
    handleNotification: async () => ({
      shouldShowAlert:  true,
      shouldPlaySound:  true,
      shouldSetBadge:   true,
      shouldShowBanner: true,
      shouldShowList:   true,
    }),
  })
}

export async function registerPushToken(): Promise<void> {
  if (!isPushAvailable()) return

  try {
    const Notifications = require('expo-notifications')

    const { status: existing } = await Notifications.getPermissionsAsync()
    let finalStatus = existing

    if (existing !== 'granted') {
      const { status } = await Notifications.requestPermissionsAsync()
      finalStatus = status
    }

    if (finalStatus !== 'granted') return

    const tokenData = await Notifications.getExpoPushTokenAsync({ projectId: PROJECT_ID })
    const token = tokenData.data

    await apiClient.apiPost(ENDPOINTS.user.deviceToken, { token })
  } catch (err) {
    console.warn('[push] registerPushToken failed:', err)
  }
}
