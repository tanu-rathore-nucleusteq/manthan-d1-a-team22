import { useEffect } from 'react'
import { Link, useNavigate } from 'react-router'

import { ApiError } from '../../../api/errors'
import { useCustomerAuth } from '../../../auth/CustomerAuthContext'
import type { CustomerSession } from '../../../auth/customerSession'
import { RefundStatusBadge, StatusBadge } from '../../../components/ui/Badge'
import { Button } from '../../../components/ui/Button'
import { Card } from '../../../components/ui/Card'
import { EmptyState } from '../../../components/ui/EmptyState'
import { ErrorState } from '../../../components/ui/ErrorState'
import { Icon } from '../../../components/ui/Icon'
import { LoadingState } from '../../../components/ui/LoadingState'
import { PageHeader } from '../../../components/ui/PageHeader'
import { formatDate, formatInr } from '../../../lib/format'
import { saveProof } from '../../returns/customerProof'
import { useMyOrders, useMyReturns } from '../api'
import { SignInForm } from '../components/SignInForm'

export function AccountPage() {
  const { customer } = useCustomerAuth()
  return customer ? <Account customer={customer} /> : <SignIn />
}

function SignIn() {
  return (
    <div className="narrow narrow--centered">
      <span className="hero-icon">
        <Icon name="user" size={26} />
      </span>
      <h1 className="display display--sm">Your returns account</h1>
      <p className="lead">
        Sign in with the email you order with to see all your orders and returns.
      </p>
      <Card className="card--raised">
        <SignInForm onSignedIn={() => undefined} />
      </Card>
      <p className="fine-print">
        No account? You can still <Link to="/returns">start a return</Link> or{' '}
        <Link to="/returns/track">track one</Link> with your order number and email.
      </p>
    </div>
  )
}

function Account({ customer }: { customer: CustomerSession }) {
  const navigate = useNavigate()
  const { signOut } = useCustomerAuth()
  const orders = useMyOrders()
  const returns = useMyReturns()

  // The token lasts 30 minutes; once it expires, show the sign-in form again.
  const expired = [orders.error, returns.error].some(
    (error) => error instanceof ApiError && error.status === 401,
  )
  useEffect(() => {
    if (expired) signOut()
  }, [expired, signOut])

  // The return pages ask for the order email; the account already proved it.
  const openReturn = (code: string, page = '') => {
    saveProof(code, customer.email)
    navigate(`/returns/${code}${page}`)
  }

  return (
    <>
      <PageHeader
        title="My account"
        subtitle={`Signed in as ${customer.name} (${customer.email})`}
        actions={
          <Button variant="secondary" onClick={signOut}>
            <Icon name="logOut" size={16} />
            Sign out
          </Button>
        }
      />

      <Card
        title="Your orders"
        description="Choose an order to start a return. We check every item against the policy."
        flush
      >
        {orders.isPending && <LoadingState lines={3} />}
        {orders.isError && !expired && (
          <ErrorState error={orders.error} onRetry={() => orders.refetch()} />
        )}
        {orders.data && orders.data.length === 0 && (
          <EmptyState icon="package" title="No orders yet" />
        )}
        {orders.data && orders.data.length > 0 && (
          <div className="table-wrap">
            <table className="table">
              <caption className="visually-hidden">Your orders</caption>
              <thead>
                <tr>
                  <th scope="col">Order</th>
                  <th scope="col">Delivered</th>
                  <th scope="col" className="num">
                    Items
                  </th>
                  <th scope="col" className="num">
                    Can return
                  </th>
                  <th scope="col" className="num">
                    Total
                  </th>
                  <th scope="col">
                    <span className="visually-hidden">Action</span>
                  </th>
                </tr>
              </thead>
              <tbody>
                {orders.data.map((o) => (
                  <tr key={o.order_number}>
                    <td className="mono">{o.order_number}</td>
                    <td className="muted">{formatDate(o.delivered_on)}</td>
                    <td className="num">{o.item_count}</td>
                    <td className="num">{o.returnable_count}</td>
                    <td className="num">{formatInr(o.total_amount)}</td>
                    <td className="actions-cell">
                      {o.returnable_count > 0 ? (
                        <Button
                          size="sm"
                          variant="secondary"
                          onClick={() =>
                            navigate('/returns', { state: { orderNumber: o.order_number } })
                          }
                        >
                          Return items
                        </Button>
                      ) : (
                        <span className="muted">Nothing to return</span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>

      <Card title="Your returns" description="Status and refund for every return." flush>
        {returns.isPending && <LoadingState lines={3} />}
        {returns.isError && !expired && (
          <ErrorState error={returns.error} onRetry={() => returns.refetch()} />
        )}
        {returns.data && returns.data.length === 0 && (
          <EmptyState icon="rotateCcw" title="No returns yet" />
        )}
        {returns.data && returns.data.length > 0 && (
          <div className="table-wrap">
            <table className="table">
              <caption className="visually-hidden">Your returns</caption>
              <thead>
                <tr>
                  <th scope="col">Return</th>
                  <th scope="col">Order</th>
                  <th scope="col">Status</th>
                  <th scope="col">Refund</th>
                  <th scope="col" className="num">
                    Amount
                  </th>
                  <th scope="col">Requested</th>
                  <th scope="col">
                    <span className="visually-hidden">Action</span>
                  </th>
                </tr>
              </thead>
              <tbody>
                {returns.data.map((r) => (
                  <tr key={r.return_code}>
                    <td>
                      <button
                        type="button"
                        className="link-btn mono"
                        onClick={() => openReturn(r.return_code)}
                      >
                        {r.return_code}
                      </button>
                    </td>
                    <td className="mono">{r.order_number}</td>
                    <td>
                      <StatusBadge status={r.status} />
                    </td>
                    <td>
                      {r.refund_status ? (
                        <RefundStatusBadge status={r.refund_status} />
                      ) : (
                        <span className="muted">Not yet</span>
                      )}
                    </td>
                    <td className="num">{formatInr(r.refund_total)}</td>
                    <td className="muted">{formatDate(r.created_at)}</td>
                    <td className="actions-cell">
                      <Button
                        size="sm"
                        variant="secondary"
                        onClick={() =>
                          openReturn(r.return_code, r.status === 'approved' ? '/label' : '')
                        }
                      >
                        {r.status === 'approved' ? 'Label' : 'Track'}
                      </Button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>
    </>
  )
}
