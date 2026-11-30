import { useState, type FormEvent, type ReactNode } from 'react'

import { USE_MOCKS } from '../../../api/backend'
import { getErrorMessage } from '../../../api/errors'
import { Alert } from '../../../components/ui/Alert'
import { Button } from '../../../components/ui/Button'
import { TextField } from '../../../components/ui/Field'
import { useCustomerLogin } from '../api'

const EMAIL = /^[^@\s]+@[^@\s]+\.[^@\s]+$/

/** Email and password sign-in for customers. `actions` adds buttons next to "Sign in". */
export function SignInForm({
  defaultEmail = '',
  onSignedIn,
  actions,
}: {
  defaultEmail?: string
  onSignedIn: () => void
  actions?: ReactNode
}) {
  const login = useCustomerLogin()
  const [email, setEmail] = useState(defaultEmail)
  const [password, setPassword] = useState('')
  const [errors, setErrors] = useState<{ email?: string; password?: string }>({})

  const submit = (e: FormEvent) => {
    e.preventDefault()
    const next = {
      email: EMAIL.test(email.trim()) ? undefined : 'Enter the email you order with.',
      password: password.length >= 6 ? undefined : 'Enter your password.',
    }
    setErrors(next)
    if (next.email || next.password) return
    login.mutate({ email: email.trim().toLowerCase(), password }, { onSuccess: onSignedIn })
  }

  return (
    <form className="stack" onSubmit={submit} noValidate aria-label="Sign in">
      {login.isError && (
        <Alert tone="danger" title="Couldn't sign you in">
          {getErrorMessage(login.error)}
        </Alert>
      )}
      <TextField
        label="Email"
        type="email"
        autoComplete="email"
        value={email}
        error={errors.email}
        onChange={(e) => setEmail(e.target.value)}
      />
      <TextField
        label="Password"
        type="password"
        autoComplete="current-password"
        value={password}
        error={errors.password}
        onChange={(e) => setPassword(e.target.value)}
      />
      <div className="dialog__actions">
        {actions}
        <Button type="submit" loading={login.isPending}>
          Sign in
        </Button>
      </div>
      {USE_MOCKS && (
        <p className="fine-print">
          Demo: any demo customer, such as <code>asha.verma@example.com</code>, with password{' '}
          <code>demo1234</code>.
        </p>
      )}
    </form>
  )
}
