import apiClient from './client'
import ENDPOINTS from './endpoints'

export type WalletTransaction = {
  id: number
  type: 'credit' | 'debit'
  source: 'reward' | 'subscription' | 'purchase' | 'recharge' | 'admin_credit' | 'admin_debit'
  amount: number
  balance_after: number
  description: string | null
  created_at: string
}

const walletApi = {
  balance: () =>
    apiClient.apiGet<{ success: true; data: { wallet_balance: number } }>(
      ENDPOINTS.wallet.balance
    ),

  transactions: (page = 1) =>
    apiClient.apiGet<{ success: true; data: { transactions: WalletTransaction[]; total: number; page: number; limit: number } }>(
      `${ENDPOINTS.wallet.transactions}?page=${page}`
    ),

  createTopup: (body: { amount: number }) =>
    apiClient.apiPost<{ success: true; data: { order_id: string; amount: number; key: string } }>(
      ENDPOINTS.walletTopup.createOrder,
      body
    ),
}

export default walletApi
