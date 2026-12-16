const ENDPOINTS = {
  auth: {
    register:       '/auth/register',
    login:          '/auth/login',
    google:         '/auth/google',
    forgotPassword: '/auth/forgot-password',
    resetPassword:  '/auth/reset-password',
    sendOtp:        '/auth/send-otp',
    verifyOtp:      '/auth/verify-otp',
    resendOtp:      '/auth/resend-otp',
  },
  dietForm: {
    create: '/diet-form',
    update: '/diet-form',
    submit: '/diet-form',
    myAll:  '/diet-form/my/all',
  },
  user: {
    profile:        '/user/profile',
    updateAvatar:   '/user/avatar',
    changePassword: '/user/change-password',
  },
  dietitian: {
    register:         '/dietitian/register',
    profile:          '/dietitian/profile',
    changePassword:   '/dietitian/change-password',
    onlineStatus:     '/dietitian/online-status',
    syncOfflineSlots: '/dietitian/sync-offline-slots',
    deleteAccount:    '/dietitian/account',
    awsKeys:          '/aws-keys',
    specializations:  '/dietitians/specializations',
    list:             '/dietitians',
  },
  consultation: {
    fee: '/consultation-fee',
  },
  coupons: {
    validate: '/coupons/validate',
  },
  payment: {
    createOrder: '/payment/create-order',
    verify:      '/payment/verify',
    failed:      '/payment/failed',
  },
  wallet: {
    balance:      '/wallet/balance',
    transactions: '/wallet/transactions',
  },
  dietPlan: {
    subscriptionStatus: '/diet-plan/subscription-status',
    redeemMonth:        '/diet-plan/redeem-month',
    get:                '/diet-plan',
  },
  appointment: {
    slots:            '/appointments/slots',
    createOrder:      '/appointments/create-order',
    verify:           '/appointments/verify',
    failed:           '/appointments/failed',
    testCreateOrder:  '/appointments/test-create-order',
    testVerify:       '/appointments/test-verify',
    testFailed:       '/appointments/test-failed',
    my:               '/appointments/my',
    dietitianList:    '/appointments/dietitian',
    single:           '/appointments',
    updateStatus:     '/appointments',
    clientsList:      '/appointments/clients',
    dietitianSessions:'/appointments/dietitian/sessions',
    joinCall:         '/appointments',
    leaveCall:        '/appointments',
    dashboardStats:   '/appointments/dietitian/dashboard',
    dietitianReviews: '/appointments/dietitian/reviews',
    offlineCreate:    '/appointments/offline',
  },
  followUps: {
    list: '/follow-ups',
  },
  earnings: {
    summary:            '/dietitian/earnings/summary',
    monthlyRevenue:     '/dietitian/earnings/monthly-revenue',
    byPlan:             '/dietitian/earnings/by-plan',
    payout:             '/dietitian/earnings/payout',
    transactions:       '/dietitian/earnings/transactions',
    walletTransactions: '/dietitian/earnings/wallet-transactions',
    wallet:             '/dietitian/earnings/wallet',
  },
  dietitianDietPlan: {
    list:   '/dietitian/diet-forms',
    single: '/dietitian/diet-forms',
  },
  manualDietPlan: {
    create: '/dietitian/diet-plans/manual',
    list:   '/dietitian/diet-plans/manual',
  },
  walletTopup: {
    createOrder: '/wallet/topup/create-order',
    verify:      '/wallet/topup/verify',
    failed:      '/wallet/topup/failed',
  },
  withdrawal: {
    request: '/dietitian/withdraw',
    list:    '/dietitian/withdrawals',
  },
  accounts: {
    list: '/dietitian/accounts',
  },
  banks: {
    list: '/banks',
  },
} as const

export default ENDPOINTS
