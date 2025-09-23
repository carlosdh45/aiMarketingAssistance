// apps/web/server/api/waitlist.post.ts
import { createClient } from '@supabase/supabase-js'

type Body = {
  name?: string
  email: string
  company?: string
  niche?: string
  use_case?: string
}

export default defineEventHandler(async (event) => {
  const body = await readBody<Body>(event)

  if (!body?.email) {
    throw createError({ statusCode: 400, statusMessage: 'Email is required' })
  }

  // runtimeConfig toma las vars del .env
  const config = useRuntimeConfig()

  // Cliente sólo en servidor (usa service role secret)
  const supabase = createClient(
    config.public.supabaseUrl,       // NUXT_PUBLIC_SUPABASE_URL
    config.supabaseServiceRole       // NUXT_SUPABASE_SERVICE_ROLE (secreta)
  )

  const { error } = await supabase.from('waitlist').insert({
    name: body.name?.trim() || null,
    email: body.email.trim(),
    company: body.company?.trim() || null,
    niche: body.niche?.trim() || null,
    use_case: body.use_case?.trim() || null,
  })

  if (error) {
    // Si ya existe el email (índice unique), respondemos OK para buena UX
    if (error.message.toLowerCase().includes('duplicate')) {
      return { ok: true, duplicate: true }
    }
    throw createError({ statusCode: 500, statusMessage: error.message })
  }

  return { ok: true }
})
