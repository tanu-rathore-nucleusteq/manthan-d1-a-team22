import createClient, { type Middleware } from 'openapi-fetch'

import { getCustomerSession, storeCustomerSession } from '../auth/customerSession'
import { getStoredSession, storeSession } from '../auth/session'
import type { paths } from './schema'

export const apiBaseUrl = import.meta.env.VITE_API_BASE_URL ?? ''

/** Typed client for the ReturnRight API. Types come from src/api/schema.d.ts (npm run gen:api). */
export const api = createClient<paths>({ baseUrl: apiBaseUrl })

/** Turns a path the API returns, such as a photo_url, into a URL the browser can load. */
export function apiAssetUrl(path: string): string {
  return /^https?:\/\//.test(path) ? path : `${apiBaseUrl}${path}`
}

/**
 * Customer routes (account, orders, returns) take the customer token; every other call the staff
 * one. Signed in, the API refuses an order or return that isn't on the customer's account.
 */
const isCustomerCall = (request: Request) =>
  /\/api\/v1\/(me|orders|returns)(\/|$)/.test(new URL(request.url, window.location.origin).pathname)

const authHeader: Middleware = {
  onRequest({ request }) {
    const session = isCustomerCall(request) ? getCustomerSession() : getStoredSession()
    if (session) request.headers.set('Authorization', `Bearer ${session.token}`)
    return request
  },
  onResponse({ request, response }) {
    if (response.status !== 401 || !request.headers.has('Authorization')) return response
    if (isCustomerCall(request)) {
      // An expired customer token: forget it; the account page asks the customer to sign in.
      storeCustomerSession(null)
    } else if (!request.url.endsWith('/auth/login')) {
      // A staff token that expired or was revoked: drop the session and go to the login page.
      storeSession(null)
      if (window.location.pathname !== '/login') window.location.assign('/login')
    }
    return response
  },
}

api.use(authHeader)
