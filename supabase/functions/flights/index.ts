import { createClient } from 'npm:@supabase/supabase-js@2'
import { handle } from './core.ts'

const secret = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? JSON.parse(Deno.env.get('SUPABASE_SECRET_KEYS') ?? '{}').default
const db = createClient(Deno.env.get('SUPABASE_URL')!, secret, { auth: { persistSession: false } })

Deno.serve(req => handle(req, {
  user: async token => (await db.auth.getUser(token)).data.user?.id ?? null,
  cached: async key => {
    const since = new Date(Date.now() - 3 * 3600000).toISOString()
    return (await db.from('flight_cache').select('body').eq('key', key).gt('created_at', since).maybeSingle()).data?.body ?? null
  },
  store: async (key, body) => { await db.from('flight_cache').upsert({ key, body, created_at: body.fetchedAt }) },
  take: async u => {
    const { data, error } = await db.rpc('take_flight_search', { u })
    if (error) throw error
    return data
  },
  search: async query => {
    const key = Deno.env.get('SERPAPI_KEY')
    if (!key) throw new Error('Falta el secreto SERPAPI_KEY')
    const res = await fetch(`https://serpapi.com/search.json?${new URLSearchParams({ ...query, api_key: key })}`, { signal: AbortSignal.timeout(60000) })
    return { status: res.status, json: await res.json() }
  },
}))
