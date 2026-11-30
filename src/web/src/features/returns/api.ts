import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'

import { backend } from '../../api/backend'
import type { CreateReturnRequest, OrderLookupRequest } from '../../api/types'
import { saveBlob } from '../../lib/download'

export const returnKeys = {
  order: (orderNumber: string, email: string) =>
    ['order', orderNumber.toUpperCase(), email] as const,
  detail: (code: string) => ['return', code.toUpperCase()] as const,
  label: (code: string) => ['return', code.toUpperCase(), 'label'] as const,
}

export function useOrderLookup() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (body: OrderLookupRequest) => backend.lookupOrder(body),
    onSuccess: (order, body) =>
      queryClient.setQueryData(returnKeys.order(body.order_number, body.email), order),
  })
}

export function useOrder(orderNumber: string, email: string | null) {
  return useQuery({
    queryKey: returnKeys.order(orderNumber, email ?? ''),
    queryFn: () => backend.lookupOrder({ order_number: orderNumber, email: email! }),
    enabled: Boolean(email),
  })
}

export function useCreateReturn() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: async ({ body, photo }: { body: CreateReturnRequest; photo: File }) => {
      const created = await backend.createReturn(body)
      // The API stores photos per returned item; attach the one photo to each of them. The
      // return exists once created, so a failed upload must not hide it (resubmitting would be
      // refused as a duplicate): the label page shows a warning instead.
      let photoUploaded = true
      try {
        for (const item of created.items) {
          await backend.uploadReturnPhoto(
            created.return_code,
            body.email,
            item.return_item_id,
            photo,
          )
        }
      } catch {
        photoUploaded = false
      }
      return { ...created, photoUploaded }
    },
    onSuccess: (created) => {
      queryClient.setQueryData(returnKeys.detail(created.return_code), created)
      queryClient.invalidateQueries({ queryKey: ['order'] })
    },
  })
}

export function useReturnDetail(code: string, email: string | null) {
  return useQuery({
    queryKey: returnKeys.detail(code),
    queryFn: () => backend.getReturn(code, { email: email! }),
    enabled: Boolean(email),
  })
}

export function useReturnLabel(code: string, email: string | null) {
  return useQuery({
    queryKey: returnKeys.label(code),
    queryFn: () => backend.getLabel(code, { email: email! }),
    enabled: Boolean(email),
    staleTime: Infinity,
  })
}

export function useMarkShipped(code: string) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (email: string) => backend.markShipped(code, { email }),
    onSuccess: (detail) => queryClient.setQueryData(returnKeys.detail(code), detail),
  })
}

/** Fetches the label PDF and hands it to the browser as a download. */
export function useLabelPdf(code: string, email: string) {
  return useMutation({
    mutationFn: () => backend.getLabelPdf(code, { email }),
    onSuccess: (pdf) => saveBlob(pdf, `return-label-${code.toUpperCase()}.pdf`),
  })
}
