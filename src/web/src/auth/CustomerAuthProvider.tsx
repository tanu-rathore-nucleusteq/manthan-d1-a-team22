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
      // Signing out starts the tab afresh: the next return or tracking asks again.
      signOut: () => {
        storeCustomerSession(null)
        setCustomer(null)
        storeGuest(false)
        setGuest(false)
      },
      continueAsGuest: () => {
        storeGuest(true)
        setGuest(true)
      },
    }),
    [customer, guest],
  )

  return <CustomerAuthContext value={value}>{children}</CustomerAuthContext>
}
