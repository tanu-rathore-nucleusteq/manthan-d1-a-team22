import { useEffect, useRef } from 'react'

import { Button } from '../../../components/ui/Button'
import { SignInForm } from './SignInForm'

/**
 * Asked once when a customer who isn't signed in continues. Signing in is optional: "Continue
 * without signing in" carries on with the order number and email, exactly as before.
 */
export function SignInDialog({
  open,
  defaultEmail,
  onSignedIn,
  onContinueAsGuest,
  onClose,
}: {
  open: boolean
  defaultEmail: string
  onSignedIn: () => void
  onContinueAsGuest: () => void
  onClose: () => void
}) {
  const ref = useRef<HTMLDialogElement>(null)

  useEffect(() => {
    const dialog = ref.current
    if (!dialog) return
    if (open && !dialog.open) dialog.showModal()
    if (!open && dialog.open) dialog.close()
  }, [open])

  return (
    <dialog
      ref={ref}
      className="dialog"
      aria-labelledby="sign-in-title"
      onCancel={(e) => {
        e.preventDefault()
        onClose()
      }}
    >
      <div className="dialog__content">
        <h2 id="sign-in-title" className="dialog__title">
          Sign in to keep track of your returns
        </h2>
        <p className="dialog__body">
          With an account you see all your orders and returns in one place. You can also carry on
          with just your order number and email.
        </p>
        {open && (
          <SignInForm
            defaultEmail={defaultEmail}
            onSignedIn={onSignedIn}
            actions={
              <Button variant="secondary" onClick={onContinueAsGuest}>
                Continue without signing in
              </Button>
            }
          />
        )}
      </div>
    </dialog>
  )
}
