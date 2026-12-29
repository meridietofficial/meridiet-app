import type { Appointment } from '../api/appointment'

export type AuthStackParamList = {
  RoleSelection: undefined
  Login: { role: 'user' | 'dietitian' }
  Register: { role: 'user' | 'dietitian' }
  OtpVerification: { phone_code: string; phone_number: string; role: 'user' | 'dietitian'; pendingData?: Record<string, unknown> }
  RegistrationComplete: { role: 'user' | 'dietitian' }
  DietitianRegister: undefined
  DietitianRegistrationComplete: undefined
  ForgotPassword: undefined
}

export type UserTabParamList = {
  Home: undefined
  Consult: undefined
  DietPlan: undefined
  Appointment: undefined
  Profile: undefined
}

export type UserStackParamList = {
  Tabs: undefined
  DietitianProfile: { id: number }
  AppointmentDetail: { appointment: Appointment }
  VideoCall: { appId: string; channel: string; token: string; uid: number; appointmentId: number }
  ChangePassword: undefined
  DeleteAccount: undefined
  Wallet: undefined
  BMICalculator: undefined
  CalorieCalculator: undefined
  BlogList: undefined
  BlogPost: { slug: string }
  Notifications: undefined
  DietForm: {
    resumeFormId?: number
    resumeStep?: number
    resumeData?: { planType?: number | null; fullName?: string | null; city?: string | null; state?: string | null }
  } | undefined
}

export type DietitianTabParamList = {
  Dashboard: undefined
  Appointments: undefined
  DietPlans: undefined
  Earnings: undefined
  Profile: undefined
}

export type DietitianStackParamList = {
  Tabs: undefined
  AppointmentDetail: { id: number }
  VideoCall: { appId: string; channel: string; token: string; uid: number; appointmentId: number }
  Clients: undefined
  Chat: undefined
  Reviews: undefined
  Settings: undefined
  DietitianWallet: undefined
  EditProfile: undefined
  ChangePassword: undefined
}
