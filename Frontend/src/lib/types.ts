// Loose API shapes: only the fields the UI relies on are typed, the rest is passed through.
// eslint-disable-next-line @typescript-eslint/no-explicit-any
export type Obj = Record<string, any>

export interface Role { id?: number; name: string; scope: 'admin' | 'reader'; level?: number; display_name?: string }
export interface User {
  id: number; email: string; username?: string | null; display_name: string | null; avatar_url?: string | null; status: string
  role?: Role; permissions?: string[]; email_verified_at?: string | null; birthdate?: string | null; phone?: string | null; created_at: string
}
export interface AuthorRef { id: number; name: string; slug: string; role?: string; avatar_url?: string | null; is_verified?: boolean }
export interface Category { id: number; name: string; slug: string; parent_id?: number | null; children?: Category[] }
export interface Tag { id: number; name: string; slug: string; usage_count?: number }
export interface Book extends Obj {
  id: number; title: string; slug: string; cover_url?: string | null; content_type: string; status: string; chapter_count: number
  view_count: number; rating_avg: number; rating_count: number; access_type: string; is_exclusive: boolean; age_rating: string
  authors?: AuthorRef[]; last_chapter_at?: string | null
}
export interface ChapterItem {
  id: number; number: number; title: string | null; access_type: 'free' | 'paid' | 'membership'; price: number; required_tier: number
  published_at?: string | null; locked?: boolean; access_reason?: string; read?: boolean; status?: string; sort_order?: number
}
export interface Wallet { balance: number; promo_balance: number; points: number; status: string }
export interface Plan extends Obj { id: number; name: string; price: number; duration_days: number; tier_level: number; benefits?: { label: string }[] }
export interface Membership extends Obj { id: number; status: string; expires_at: string; started_at: string; auto_renew: boolean; free_unlocks_remaining: number; plan: Plan }
export interface NotificationItem { id: number; type: string; title: string; body?: string | null; link_url?: string | null; read_at: string | null; created_at: string }
export interface Meta { page?: number; limit?: number; total?: number; total_pages?: number; [k: string]: unknown }
export interface Paged<T> { rows: T[]; meta: Meta }
