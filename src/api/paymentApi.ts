import apiClient from './client'
import ENDPOINTS from './endpoints'

const PLAN_SLUG: Record<string, string> = {
  '1': '1_week',
  '2': '1_month',
  '3': '3_months',
}

export type OrderData = {
  order_id:         string
  key_id:           string
  amount:           number
  final_amount:     number
  discount_applied: number
  currency:         string
  plan:             string
}

type CreateOrderResponse = { success: true; data: OrderData }
type VerifyResponse      = { success: true; message: string }
type FailedResponse      = { success: true; message: string }

const paymentApi = {
  createOrder: (planType: string, formId: number, couponCode?: string) =>
    apiClient.apiPost<CreateOrderResponse>(ENDPOINTS.payment.createOrder, {
      plan:         PLAN_SLUG[planType] ?? '1_month',
      diet_form_id: formId,
      ...(couponCode ? { coupon_code: couponCode } : {}),
    }),

  verify: (data: {
    razorpay_order_id:   string
    razorpay_payment_id: string
    razorpay_signature:  string
  }) =>
    apiClient.apiPost<VerifyResponse>(ENDPOINTS.payment.verify, data),

  failed: (orderId: string) =>
    apiClient.apiPost<FailedResponse>(ENDPOINTS.payment.failed, {
      razorpay_order_id: orderId,
    }),

  purchaseWithWallet: (planType: string, formId: number, couponCode?: string) =>
    apiClient.apiPost<{ success: true; data: { payment_id: number; plan: string; amount: number; final_amount: number } }>(
      ENDPOINTS.payment.purchaseWithWallet, {
        plan:         PLAN_SLUG[planType] ?? '1_month',
        diet_form_id: formId,
        ...(couponCode ? { coupon_code: couponCode } : {}),
      }
    ),
}

export default paymentApi
