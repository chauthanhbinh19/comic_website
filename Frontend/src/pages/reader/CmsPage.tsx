import { useParams } from 'react-router-dom'
import { useGet } from '@/lib/hooks'
import type { Obj } from '@/lib/types'
import { ErrorBox, Loading } from '@/components/common'

// content is sanitised by the API (allow-list HTML) before it is stored
export default function CmsPage() {
  const { slug = '' } = useParams()
  const q = useGet<Obj>(`/pages/${slug}`)
  if (q.isLoading) return <Loading />
  if (q.error || !q.data) return <ErrorBox error={q.error} />
  return (
    <article className="mx-auto max-w-3xl">
      <h1 className="mb-6 text-3xl font-bold">{q.data.title}</h1>
      <div className="space-y-4 text-sm leading-relaxed [&_a]:text-primary [&_a]:underline [&_h2]:mt-6 [&_h2]:text-xl [&_h2]:font-semibold [&_h3]:mt-4 [&_h3]:font-semibold [&_li]:ml-5 [&_li]:list-disc [&_ol_li]:list-decimal" dangerouslySetInnerHTML={{ __html: q.data.content ?? '' }} />
    </article>
  )
}
