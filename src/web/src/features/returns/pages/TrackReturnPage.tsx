import { useMutation, useQueryClient } from '@tanstack/react-query'
import { useState, type FormEvent } from 'react'
import { Link, useNavigate } from 'react-router'

import { backend, USE_MOCKS } from '../../../api/backend'
import { ApiError, getErrorMessage } from '../../../api/errors'
import { useCustomerAuth } from '../../../auth/CustomerAuthContext'
import { Alert } from '../../../components/ui/Alert'
import { Button } from '../../../components/ui/Button'
import { Card } from '../../../components/ui/Card'
import { TextField } from '../../../components/ui/Field'
import { Icon } from '../../../components/ui/Icon'
import { isReturnCode, RETURN_CODE_EXAMPLE } from '../../../lib/returnCode'
import { AccountEmailNote } from '../../account/components/AccountEmailNote'
import { useSignInGate } from '../../account/components/useSignInGate'
import { returnKeys } from '../api'
import { saveProof } from '../customerProof'

const EMAIL = /^[^@\s]+@[^@\s]+\.[^@\s]+$/

export function TrackReturnPage() {
  const navigate = useNavigate()
  const queryClient = useQueryClient()
  const { customer, signOut } = useCustomerAuth()
  const [code, setCode] = useState('')
  const [typedEmail, setEmail] = useState('')
  // Signed in, tracking is for the account's own returns: the email is the account's.
  const email = customer?.email ?? typedEmail
  const [errors, setErrors] = useState<{ code?: string; email?: string }>({})
  const signInGate = useSignInGate(email.trim())

  const track = useMutation({
    mutationFn: (input: { code: string; email: string }) =>
      backend.getReturn(input.code, { email: input.email }),
    onSuccess: (detail, input) => {
      saveProof(detail.return_code, input.email)
      queryClient.setQueryData(returnKeys.detail(detail.return_code), detail)
      navigate(`/returns/${detail.return_code}`)
    },
  })

  const submit = (e: FormEvent) => {
    e.preventDefault()
    const next = {
      code: isReturnCode(code)
        ? undefined
        : `Enter the return code from your label, e.g. ${RETURN_CODE_EXAMPLE}.`,
      email: EMAIL.test(email.trim()) ? undefined : 'Enter a valid email address.',
    }
    setErrors(next)
    if (next.code || next.email) return
    const input = { code: code.trim().toUpperCase(), email: email.trim().toLowerCase() }
    signInGate.gate(() => track.mutate(input))
  }

  return (
    <div className="narrow narrow--centered">
      <span className="hero-icon">
        <Icon name="truck" size={26} />
      </span>
      <h1 className="display display--sm">Track a return</h1>
      <p className="lead">Enter your return code and the email you ordered with.</p>
      <Card className="card--raised">
        <form className="stack" onSubmit={submit} noValidate aria-label="Track a return">
          {track.isError && (
            <Alert
              tone="danger"
              title={
                track.error instanceof ApiError && track.error.code === 'not_on_your_account'
                  ? 'Not on your account'
                  : 'Return not found'
              }
            >
              {getErrorMessage(track.error)}
            </Alert>
          )}
          <TextField
            label="Return code"
            placeholder={RETURN_CODE_EXAMPLE}
            autoComplete="off"
            value={code}
            error={errors.code}
            onChange={(e) => setCode(e.target.value)}
          />
          <TextField
            label="Email"
            type="email"
            autoComplete="email"
            value={email}
            readOnly={Boolean(customer)}
            error={errors.email}
            onChange={(e) => setEmail(e.target.value)}
          />
          <Button type="submit" block loading={track.isPending}>
            {!track.isPending && <Icon name="search" size={16} />}
            Track return
          </Button>
          <AccountEmailNote
            customer={customer}
            onSignIn={signInGate.signIn}
            onSignOut={() => {
              signOut()
              track.reset()
            }}
          >
            <Link to="/account">See all your returns</Link>
          </AccountEmailNote>
        </form>
        {signInGate.dialog}
      </Card>
      {USE_MOCKS && (
        <p className="fine-print">
          Demo: try <code>RET-24051</code> with <code>priya.nair@example.com</code>.
        </p>
      )}
    </div>
  )
}
