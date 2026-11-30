import type { ReactNode } from 'react'

import type { CustomerSession } from '../../../auth/customerSession'

/**
 * Under the order and tracking forms. Signed in, the form uses the account's email, so say so and
 * offer to sign out to use another one; otherwise offer to sign in.
 */
export function AccountEmailNote({
  customer,
  onSignIn,
  onSignOut,
  children,
}: {
  customer: CustomerSession | null
  onSignIn: () => void
  onSignOut: () => void
  children: ReactNode
}) {
  if (!customer) {
    return (
      <p className="fine-print">
        Have an account?{' '}
        <button type="button" className="link-btn" onClick={onSignIn}>
          Sign in
        </button>{' '}
        to see all your orders and returns.
      </p>
    )
  }
  return (
    <p className="fine-print">
      Signed in as {customer.name}, so we use your account's email.{' '}
      <button type="button" className="link-btn" onClick={onSignOut}>
        Sign out
      </button>{' '}
      to use another email. {children}
    </p>
  )
}
