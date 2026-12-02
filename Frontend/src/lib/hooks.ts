import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { errMsg, get, getPage } from './api'
import { toast } from './toast'
import type { Paged } from './types'

type Params = Record<string, unknown>

export function useGet<T>(url: string | null, params?: Params, opts: { enabled?: boolean } = {}) {
  return useQuery({ queryKey: [url, params], queryFn: () => get<T>(url as string, params), enabled: url !== null && (opts.enabled ?? true) })
}
export function usePaged<T>(url: string | null, params?: Params, opts: { enabled?: boolean } = {}) {
  return useQuery<Paged<T>>({
    queryKey: [url, params],
    queryFn: () => getPage<T>(url as string, params),
    enabled: url !== null && (opts.enabled ?? true),
    placeholderData: keepPreviousData,
  })
}

interface ActionOpts<TData, TVars> { success?: string; onDone?: (data: TData, vars: TVars) => void; noInvalidate?: boolean }
// mutation + toast on error + refetch every active query on success (simple and always consistent)
export function useAction<TVars = void, TData = unknown>(fn: (v: TVars) => Promise<TData>, opts: ActionOpts<TData, TVars> = {}) {
  const qc = useQueryClient()
  return useMutation<TData, unknown, TVars>({
    mutationFn: fn,
    onSuccess: (d, v) => {
      if (opts.success) toast.success(opts.success)
      if (!opts.noInvalidate) void qc.invalidateQueries()
      opts.onDone?.(d, v)
    },
    onError: (e) => toast.error(errMsg(e)),
  })
}
