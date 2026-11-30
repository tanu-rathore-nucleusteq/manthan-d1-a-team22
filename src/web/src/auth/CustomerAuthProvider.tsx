import { useMemo, useState, type ReactNode } from 'react'

import { CustomerAuthContext } from './CustomerAuthContext'
import {
  getCustomerSession,
  isGuest,
  storeCustomerSession,
  storeGuest,
  type CustomerSession,
} from './customerSession'

export function CustomerAuthProvider({ children }: { children: ReactNode }) {
  const [customer, setCustomer] = useState<CustomerSession | null>(getCustomerSession)
  const [guest, setGuest] = useState(isGuest)

  const value = useMemo(
    () => ({
      customer,
      guest,
      signIn: (next: CustomerSession) => {
        storeCustomerSession(next)
        setCustomer(next)
      },
      signOut: () => {
        storeCustomerSession(null)
        setCustomer(null)
      },
      continueAsGuest: () => {
        storeGuest()
        setGuest(true)
      },
    }),
    [customer, guest],
  )

  return <CustomerAuthContext value={value}>{children}</CustomerAuthContext>
}
