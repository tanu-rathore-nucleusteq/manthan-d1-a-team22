import type { ReturnRightBackend } from './backend'
import { api, apiBaseUrl } from './client'
import { toApiError } from './errors'

/** Unwraps an openapi-fetch result, turning any non-2xx answer into an ApiError. */
async function call<T>(request: Promise<{ data?: T; error?: unknown; response: Response }>) {
  const { data, error, response } = await request
  if (!response.ok || data === undefined) throw toApiError(response.status, error)
  return data
}

const customer = (email: string) => ({ 'X-Customer-Email': email })

/** Largest page the API serves; the queues are short, so one page holds them all. */
const ALL = { page: 1, size: 100 }

/**
 * The live ReturnRight API (docs/api.md). Every implemented endpoint the screens use is
 * called here.
 */
export function createHttpBackend(): ReturnRightBackend {
  return {
    login: (body) => call(api.POST('/api/v1/auth/login', { body })),

    lookupOrder: (body) => call(api.POST('/api/v1/orders/lookup', { body })),

    createReturn: (body) => call(api.POST('/api/v1/returns', { body })),

    // multipart/form-data: posted with fetch so the browser sets the boundary itself.
    async uploadReturnPhoto(returnCode, email, returnItemId, photo) {
      const form = new FormData()
      form.append('email', email)
      form.append('return_item_id', String(returnItemId))
      form.append('photo', photo)
      const response = await fetch(
        `${apiBaseUrl}/api/v1/returns/${encodeURIComponent(returnCode)}/photo`,
        { method: 'POST', body: form },
      )
      if (!response.ok) throw toApiError(response.status, await response.json().catch(() => null))
    },

    getReturn: (returnCode, { email }) =>
      call(
        api.GET('/api/v1/returns/{return_code}', {
          params: { path: { return_code: returnCode }, header: customer(email) },
        }),
      ),

    getLabel: (returnCode, { email }) =>
      call(
        api.GET('/api/v1/returns/{return_code}/label', {
          params: { path: { return_code: returnCode }, header: customer(email) },
        }),
      ),

    getLabelPdf: (returnCode, { email }) =>
      call(
        api.GET('/api/v1/returns/{return_code}/label.pdf', {
          params: { path: { return_code: returnCode }, header: customer(email) },
          parseAs: 'blob',
        }),
      ),

    markShipped: (returnCode, body) =>
      call(
        api.POST('/api/v1/returns/{return_code}/ship', {
          params: { path: { return_code: returnCode } },
          body,
        }),
      ),

    customerLogin: (body) => call(api.POST('/api/v1/auth/customer/login', { body })),

    listMyOrders: () => call(api.GET('/api/v1/me/orders')),

    listMyReturns: () => call(api.GET('/api/v1/me/returns')),

    listWarehouseQueue: (status) =>
      call(api.GET('/api/v1/warehouse/returns', { params: { query: { status, ...ALL } } })),

    getReturnForStaff: (returnCode) =>
      call(
        api.GET('/api/v1/warehouse/returns/{return_code}', {
          params: { path: { return_code: returnCode } },
        }),
      ),

    markReceived: (returnCode) =>
      call(
        api.POST('/api/v1/warehouse/returns/{return_code}/receive', {
          params: { path: { return_code: returnCode } },
        }),
      ),

    inspectReturn: (returnCode, body) =>
      call(
        api.POST('/api/v1/warehouse/returns/{return_code}/inspection', {
          params: { path: { return_code: returnCode } },
          body,
        }),
      ),

    listPendingApprovals: async () =>
      (await call(api.GET('/api/v1/finance/approvals', { params: { query: ALL } }))).items,

    decideApproval: (returnCode, body) =>
      call(
        api.POST('/api/v1/finance/approvals/{return_code}/decision', {
          params: { path: { return_code: returnCode } },
          body,
        }),
      ),

    async listLedger() {
      // The ledger screen shows totals, so it needs every entry, not only the first page.
      const first = await call(api.GET('/api/v1/finance/ledger', { params: { query: ALL } }))
      const items = [...first.items]
      for (let page = 2; items.length < first.total; page++) {
        const next = await call(
          api.GET('/api/v1/finance/ledger', { params: { query: { ...ALL, page } } }),
        )
        if (next.items.length === 0) break
        items.push(...next.items)
      }
      return { ...first, items, size: items.length }
    },

    getDashboard: () => call(api.GET('/api/v1/dashboard')),

    listStaff: () => call(api.GET('/api/v1/staff')),

    createStaff: (body) => call(api.POST('/api/v1/staff', { body })),

    updateStaff: (staffId, body) =>
      call(
        api.PATCH('/api/v1/staff/{staff_id}', { params: { path: { staff_id: staffId } }, body }),
      ),
  }
}
