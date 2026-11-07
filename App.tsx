import React, { useState, useEffect } from 'react'
import { Platform } from 'react-native'
import { SafeAreaProvider } from 'react-native-safe-area-context'

// Suppress React Native Web warning from @react-navigation/elements
// which still passes pointerEvents as a prop instead of in style.
if (Platform.OS === 'web') {
  const originalWarn = console.warn.bind(console)
  console.warn = (...args: any[]) => {
    if (typeof args[0] === 'string' && args[0].includes('props.pointerEvents is deprecated')) return
    originalWarn(...args)
  }
}
import { AuthProvider } from './src/context/AuthContext'
import { ToastProvider } from './src/components/Toast'
import AppNavigator from './src/navigation/AppNavigator'
import logoutSignal from './src/utils/logoutSignal'

export default function App() {
  const [appKey, setAppKey] = useState(0)
  useEffect(() => {
    // When logout fires, increment appKey → AuthProvider remounts with clean state
    // → NavigationContainer remounts → WelcomeScreen is shown
    logoutSignal.register(() => setAppKey(k => k + 1))
  }, [])

  return (
    <SafeAreaProvider>
      <AuthProvider key={appKey}>
        <ToastProvider>
          <AppNavigator />
        </ToastProvider>
      </AuthProvider>
    </SafeAreaProvider>
  )
}
