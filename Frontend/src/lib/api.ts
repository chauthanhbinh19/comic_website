import axios, { AxiosError, type InternalAxiosRequestConfig } from 'axios'
import type { Meta, Paged } from './types'

export const API_URL: string = import.meta.env.VITE_API_URL ?? 'http://localhost:3000/api/v1'

export class ApiError extends Error {
  status: number
  code: string
  details?: unknown
  constructor(status: number, code: string, message: string, details?: unknown) {
    super(message)
    this.status = status
    this.code = code
    this.details = details
  }
}

// ---- access token lives in memory only; the refresh token is an httpOnly cookie set by the API ----
let accessToken: string | null = null
export const setAccessToken = (t: string | null) => { accessToken = t }
export const getAccessToken = () => accessToken

type AuthLostHandler = () => void
let onAuthLost: AuthLostHandler = () => {}
export const setAuthLostHandler = (fn: AuthLostHandler) => { onAuthLost = fn }

export const http = axios.create({ baseURL: API_URL, withCredentials: true, timeout: 30000 })

http.interceptors.request.use((cfg: InternalAxiosRequestConfig) => {
  if (accessToken) cfg.headers.Authorization = `Bearer ${accessToken}`
  return cfg
})

let refreshing: Promise<string | null> | null = null
export function refreshSession(): Promise<string | null> {
  if (!refreshing) {
    refreshing = axios
      .post(`${API_URL}/auth/refresh`, {}, { withCredentials: true })
      .then((r) => { const t = r.data.data.access_token as string; setAccessToken(t); return t })
      .catch(() => { setAccessToken(null); return null })
      .finally(() => { refreshing = null })
  }
  return refreshing
}

export function toApiError(e: unknown): ApiError {
  if (e instanceof ApiError) return e
  if (axios.isAxiosError(e)) {
    const body = e.response?.data as { error?: { code?: string; message?: string; details?: unknown } } | undefined
    if (body?.error) return new ApiError(e.response?.status ?? 500, body.error.code ?? 'ERROR', body.error.message ?? 'Có lỗi xảy ra', body.error.details)
    if (e.code === 'ERR_NETWORK') return new ApiError(0, 'NETWORK', 'Không kết nối được máy chủ')
    if (e.code === 'ECONNABORTED') return new ApiError(0, 'TIMEOUT', 'Máy chủ phản hồi quá lâu')
  }
  return new ApiError(500, 'UNKNOWN', e instanceof Error ? e.message : 'Có lỗi xảy ra')
}
export const errMsg = (e: unknown) => {
  const err = toApiError(e)
  if (Array.isArray(err.details) && err.details.length) {
    return `${err.message}: ${(err.details as unknown[]).map((d) => (typeof d === 'string' ? d : `${(d as { field: string }).field}: ${(d as { message: string }).message}`)).join('; ')}`
  }
  return err.message
}

http.interceptors.response.use(
  (r) => r,
  async (error: AxiosError) => {
    const cfg = error.config as (InternalAxiosRequestConfig & { _retried?: boolean }) | undefined
    const code = (error.response?.data as { error?: { code?: string } } | undefined)?.error?.code
    const isAuthCall = cfg?.url?.includes('/auth/')
    if (error.response?.status === 401 && cfg && !cfg._retried && !isAuthCall && code !== 'INVALID_CREDENTIALS') {
      cfg._retried = true
      const t = await refreshSession()
      if (t) { cfg.headers.Authorization = `Bearer ${t}`; return http(cfg) }
      onAuthLost()
    }
    return Promise.reject(toApiError(error))
  },
)

// ---- typed helpers: unwrap { success, data, meta } ----
type Params = Record<string, unknown>
const clean = (p?: Params) => {
  if (!p) return undefined
  const o: Params = {}
  for (const [k, v] of Object.entries(p)) if (v !== undefined && v !== null && v !== '') o[k] = Array.isArray(v) ? v.join(',') : v
  return o
}
export async function get<T>(url: string, params?: Params): Promise<T> {
  return (await http.get(url, { params: clean(params) })).data.data as T
}
export async function getPage<T>(url: string, params?: Params): Promise<Paged<T>> {
  const body = (await http.get(url, { params: clean(params) })).data as { data: T[]; meta?: Meta }
  return { rows: body.data, meta: body.meta ?? {} }
}
export async function post<T = unknown>(url: string, body?: unknown, headers?: Record<string, string>): Promise<T> {
  return (await http.post(url, body ?? {}, { headers })).data?.data as T
}
export async function put<T = unknown>(url: string, body?: unknown): Promise<T> { return (await http.put(url, body ?? {})).data?.data as T }
export async function patch<T = unknown>(url: string, body?: unknown): Promise<T> { return (await http.patch(url, body ?? {})).data?.data as T }
export async function del<T = unknown>(url: string, params?: Params): Promise<T> { return (await http.delete(url, { params: clean(params) })).data?.data as T }

export async function upload<T = unknown>(url: string, field: string, files: File[]): Promise<T> {
  const fd = new FormData()
  for (const f of files) fd.append(field, f)
  return (await http.post(url, fd, { headers: { 'Content-Type': 'multipart/form-data' }, timeout: 120000 })).data.data as T
}
export async function download(url: string, params: Params | undefined, filename: string) {
  const res = await http.get(url, { params: clean(params), responseType: 'blob' })
  const href = URL.createObjectURL(res.data as Blob)
  const a = document.createElement('a')
  a.href = href; a.download = filename; a.click()
  URL.revokeObjectURL(href)
}
