/**
 * The signed-in customer (POST /auth/customer/login). Kept apart from the staff session: the
 * customer token is sent only on the customer routes. Signing in is optional, so we also remember
 * when the customer chose to carry on without an account and don't ask again in this tab, until
 * they sign out.
 */
export interface CustomerSession {
  token: string
  name: string
  email: string
}

const KEY = 'returnright.customer'
const GUEST_KEY = 'returnright.customer.guest'

export function getCustomerSession(): CustomerSession | null {
  try {
    const raw = sessionStorage.getItem(KEY)
    return raw ? (JSON.parse(raw) as CustomerSession) : null
  } catch {
    return null
  }
}

export function storeCustomerSession(session: CustomerSession | null): void {
  try {
    if (session) sessionStorage.setItem(KEY, JSON.stringify(session))
    else sessionStorage.removeItem(KEY)
  } catch {
    // Storage blocked (private mode): the session lives in memory only.
  }
}

export function isGuest(): boolean {
  try {
    return sessionStorage.getItem(GUEST_KEY) === 'true'
  } catch {
    return false
  }
}

export function storeGuest(guest: boolean): void {
  try {
    if (guest) sessionStorage.setItem(GUEST_KEY, 'true')
    else sessionStorage.removeItem(GUEST_KEY)
  } catch {
    // Storage blocked: the customer is asked again after a reload.
  }
}
