import React, { useState, useEffect } from 'react'
import { NavigationContainer } from '@react-navigation/native'
import AsyncStorage from '@react-native-async-storage/async-storage'
import { useAuth } from '../context/AuthContext'
import SplashScreen            from '../screens/SplashScreen'
import WelcomeScreen           from '../screens/WelcomeScreen'
import AuthNavigator           from './AuthNavigator'
import UserNavigator           from './UserNavigator'
import DietitianNavigator      from './DietitianNavigator'
import NotificationListener    from '../components/NotificationListener'

type Phase = 'splash' | 'welcome' | 'app'

// Module-level so splash + welcome only run on first cold start per session,
// not after every logout (which remounts AppNavigator via AuthProvider key).
let _splashShown = false

const SPLASH_DURATION = 2400

export default function AppNavigator() {
  const { user, loading } = useAuth()
  const [phase, setPhase] = useState<Phase>(_splashShown ? 'app' : 'splash')

  useEffect(() => {
    if (_splashShown) return
    _splashShown = true

    const t = setTimeout(async () => {
      const seen = await AsyncStorage.getItem('onboarding_complete')
      setPhase(seen ? 'app' : 'welcome')
    }, SPLASH_DURATION)

    return () => clearTimeout(t)
  }, [])

  if (phase === 'splash') return <SplashScreen />
  if (phase === 'welcome') return <WelcomeScreen onComplete={() => setPhase('app')} />
  if (loading) return <SplashScreen />

  return (
    <NavigationContainer>
      {!user
        ? <AuthNavigator />
        : user.role === 'dietitian'
        ? <DietitianNavigator />
        : <UserNavigator />
      }
      {user && user.role === 'user' && <NotificationListener />}
    </NavigationContainer>
  )
}
