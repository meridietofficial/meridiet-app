import apiClient from './client'
import ENDPOINTS from './endpoints'
import type { Transaction } from './earnings'

const walletApi = {
  balance: () =>
    apiClient.apiGet<{ success: true; data: { balance: number } }>(
      ENDPOINTS.wallet.balance
    ),

  transactions: (page = 1) =>
    apiClient.apiGet<{ success: true; data: Transaction[] }>(
      `${ENDPOINTS.wallet.transactions}?page=${page}`
    ),

  createTopup: (body: { amount: number }) =>
    apiClient.apiPost<{ success: true; data: { order_id: string; amount: number; key: string } }>(
      ENDPOINTS.walletTopup.createOrder,
      body
    ),
}

export default walletApi
