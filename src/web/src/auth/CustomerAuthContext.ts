import { createContext, useContext } from 'react'

import type { CustomerSession } from './customerSession'

export interface CustomerAuthContextValue {
  customer: CustomerSession | null
  /** The customer chose to carry on with the order number and email only. */
  guest: boolean
  signIn: (session: CustomerSession) => void
  signOut: () => void
  continueAsGuest: () => void
}

export const CustomerAuthContext = createContext<CustomerAuthContextValue | null>(null)

export function useCustomerAuth(): CustomerAuthContextValue {
  const value = useContext(CustomerAuthContext)
  if (!value) throw new Error('useCustomerAuth must be used inside <CustomerAuthProvider>')
  return value
}
