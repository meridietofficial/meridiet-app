import apiClient from './client'
import ENDPOINTS from './endpoints'

export type EarningsSummary = {
  total_earned: number
  monthly_earned: number
  pending_payout: number
  total_paid_out: number
  wallet_balance: number
}

export type Transaction = {
  id: number
  amount: number
  type: 'credit' | 'debit'
  description: string
  status: string
  created_at: string
}

const earningsApi = {
  summary: () =>
    apiClient.apiGet<{ success: true; data: EarningsSummary }>(
      ENDPOINTS.earnings.summary
    ),

  transactions: (page = 1) =>
    apiClient.apiGet<{ success: true; data: Transaction[] }>(
      `${ENDPOINTS.earnings.transactions}?page=${page}`
    ),

  walletTransactions: (page = 1) =>
    apiClient.apiGet<{ success: true; data: Transaction[] }>(
      `${ENDPOINTS.earnings.walletTransactions}?page=${page}`
    ),

  wallet: () =>
    apiClient.apiGet<{ success: true; data: { balance: number } }>(
      ENDPOINTS.earnings.wallet
    ),

  requestWithdrawal: (body: { amount: number; account_id: number }) =>
    apiClient.apiPost<{ success: true; message: string }>(
      ENDPOINTS.withdrawal.request,
      body
    ),
}

export default earningsApi
