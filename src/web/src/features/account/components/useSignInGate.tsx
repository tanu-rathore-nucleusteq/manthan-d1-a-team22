import { useState } from 'react'

import { useCustomerAuth } from '../../../auth/CustomerAuthContext'
import { SignInDialog } from './SignInDialog'

/**
 * Before a customer who isn't signed in continues, offer to sign in once. Whether they sign in
 * or carry on without an account, the flow then resumes exactly as before. Render `dialog`.
 */
export function useSignInGate(email: string) {
  const { customer, guest, continueAsGuest } = useCustomerAuth()
  const [pending, setPending] = useState<(() => void) | null>(null)

  const gate = (next: () => void) => {
    if (customer || guest) next()
    else setPending(() => next)
  }

  const resume = () => {
    pending?.()
    setPending(null)
  }

  const dialog = (
    <SignInDialog
      open={pending !== null}
      defaultEmail={email}
      onSignedIn={resume}
      onContinueAsGuest={() => {
        continueAsGuest()
        resume()
      }}
      onClose={() => setPending(null)}
    />
  )

  return { gate, dialog }
}
