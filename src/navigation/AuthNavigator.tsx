import React from 'react'
import { createNativeStackNavigator } from '@react-navigation/native-stack'
import type { AuthStackParamList } from './types'

import RoleSelectionScreen    from '../screens/auth/RoleSelectionScreen'
import LoginScreen             from '../screens/auth/LoginScreen'
import RegisterScreen          from '../screens/auth/RegisterScreen'
import OtpVerificationScreen      from '../screens/auth/OtpVerificationScreen'
import ForgotPasswordScreen          from '../screens/auth/ForgotPasswordScreen'
import RegistrationCompleteScreen    from '../screens/auth/RegistrationCompleteScreen'
import DietitianRegisterScreen              from '../screens/auth/DietitianRegisterScreen'
import DietitianRegistrationCompleteScreen  from '../screens/auth/DietitianRegistrationCompleteScreen'

const Stack = createNativeStackNavigator<AuthStackParamList>()

export default function AuthNavigator() {
  return (
    <Stack.Navigator screenOptions={{ headerShown: false }}>
      <Stack.Screen name="RoleSelection"  component={RoleSelectionScreen} />
      <Stack.Screen name="Login"          component={LoginScreen} />
      <Stack.Screen name="Register"          component={RegisterScreen} />
      <Stack.Screen name="OtpVerification"      component={OtpVerificationScreen} />
      <Stack.Screen name="RegistrationComplete" component={RegistrationCompleteScreen} />
      <Stack.Screen name="DietitianRegister"              component={DietitianRegisterScreen} />
      <Stack.Screen name="DietitianRegistrationComplete"  component={DietitianRegistrationCompleteScreen} />
      <Stack.Screen name="ForgotPassword"      component={ForgotPasswordScreen} />
    </Stack.Navigator>
  )
}
