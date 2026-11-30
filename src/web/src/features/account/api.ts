import { useMutation, useQuery } from '@tanstack/react-query'

import { backend } from '../../api/backend'
import type { CustomerLoginRequest } from '../../api/types'
import { useCustomerAuth } from '../../auth/CustomerAuthContext'

export const accountKeys = {
  orders: (email: string) => ['account', email, 'orders'] as const,
  returns: (email: string) => ['account', email, 'returns'] as const,
}

/** Signs the customer in and keeps the session for this tab. */
export function useCustomerLogin() {
  const { signIn } = useCustomerAuth()
  return useMutation({
    mutationFn: (body: CustomerLoginRequest) => backend.customerLogin(body),
    onSuccess: (token) =>
      signIn({ token: token.access_token, name: token.full_name, email: token.email }),
  })
}

export function useMyOrders() {
  const { customer } = useCustomerAuth()
  return useQuery({
    queryKey: accountKeys.orders(customer?.email ?? ''),
    queryFn: () => backend.listMyOrders(),
    enabled: Boolean(customer),
  })
}

export function useMyReturns() {
  const { customer } = useCustomerAuth()
  return useQuery({
    queryKey: accountKeys.returns(customer?.email ?? ''),
    queryFn: () => backend.listMyReturns(),
    enabled: Boolean(customer),
  })
}
