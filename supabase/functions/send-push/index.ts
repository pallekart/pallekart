// Supabase Edge Function: send an FCM push for a new row in public.notifications.
// Deploy: supabase functions deploy send-push --no-verify-jwt
// Secrets: supabase secrets set FCM_SERVICE_ACCOUNT="$(cat service-account.json)"
//          supabase secrets set PUSH_WEBHOOK_SECRET="your-long-random-secret"
// The webhook must send the same value in the x-webhook-secret header.
// Then add a Database Webhook on notifications INSERT that calls this function.

import { createClient } from 'https://esm.sh/@supabase/supabase-js@2'

type NotificationRow = {
  id: string
  user_id: string
  title_en: string
  title_te: string
  body_en: string
  body_te: string
  link: string
}

type ServiceAccount = {
  project_id: string
  client_email: string
  private_key: string
  token_uri: string
}

const b64url = (bytes: Uint8Array | string) => {
  const text = typeof bytes === 'string' ? bytes : String.fromCharCode(...bytes)
  return btoa(text).replace(/=+$/g, '').replace(/\+/g, '-').replace(/\//g, '_')
}

function derFromPem(pem: string) {
  const body = pem.replace(/-----[^-]+-----/g, '').replace(/\s+/g, '')
  const raw = atob(body)
  const out = new Uint8Array(raw.length)
  for (let i = 0; i < raw.length; i++) out[i] = raw.charCodeAt(i)
  return out
}

async function accessToken(sa: ServiceAccount) {
  const now = Math.floor(Date.now() / 1000)
  const header = b64url(JSON.stringify({ alg: 'RS256', typ: 'JWT' }))
  const claim = b64url(
    JSON.stringify({
      iss: sa.client_email,
      scope: 'https://www.googleapis.com/auth/firebase.messaging',
      aud: sa.token_uri,
      iat: now,
      exp: now + 3600,
    }),
  )
  const key = await crypto.subtle.importKey(
    'pkcs8',
    derFromPem(sa.private_key),
    { name: 'RSASSA-PKCS1-v1_5', hash: 'SHA-256' },
    false,
    ['sign'],
  )
  const signature = new Uint8Array(
    await crypto.subtle.sign('RSASSA-PKCS1-v1_5', key, new TextEncoder().encode(`${header}.${claim}`)),
  )
  const jwt = `${header}.${claim}.${b64url(signature)}`

  const res = await fetch(sa.token_uri, {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: `grant_type=urn:ietf:params:oauth:grant-type:jwt-bearer&assertion=${jwt}`,
  })
  if (!res.ok) throw new Error(`Token request failed: ${await res.text()}`)
  const data = (await res.json()) as { access_token: string }
  return data.access_token
}

Deno.serve(async (req) => {
  try {
    const secret = Deno.env.get('PUSH_WEBHOOK_SECRET')
    if (!secret) return new Response('PUSH_WEBHOOK_SECRET is not set', { status: 500 })
    if (req.headers.get('x-webhook-secret') !== secret) {
      return new Response('Unauthorized', { status: 401 })
    }
    const payload = await req.json()
    // Database webhook sends { type: 'INSERT', record: {...} }.
    const row = (payload.record ?? payload) as NotificationRow
    if (!row?.user_id) return new Response('No notification row', { status: 400 })

    // Base64 avoids shell quote problems with the multi-line JSON key. Raw JSON still works.
    let saRaw = Deno.env.get('FCM_SERVICE_ACCOUNT_BASE64')
    if (saRaw) {
      saRaw = atob(saRaw.replace(/\s+/g, ''))
    } else {
      saRaw = Deno.env.get('FCM_SERVICE_ACCOUNT')
    }
    if (!saRaw) return new Response('FCM_SERVICE_ACCOUNT_BASE64 is not set', { status: 500 })
    saRaw = saRaw.replace(/^\uFEFF/, '')
    let sa: ServiceAccount
    try {
      sa = JSON.parse(saRaw) as ServiceAccount
    } catch {
      return new Response('FCM service account secret is not valid JSON', { status: 500 })
    }

    const supabase = createClient(
      Deno.env.get('SUPABASE_URL') ?? '',
      Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? '',
    )
    const { data: tokens, error } = await supabase
      .from('push_tokens')
      .select('token')
      .eq('user_id', row.user_id)
    if (error) throw error
    if (!tokens?.length) return new Response('No device token', { status: 200 })

    const bearer = await accessToken(sa)
    const url = `https://fcm.googleapis.com/v1/projects/${sa.project_id}/messages:send`

    let sent = 0
    for (const t of tokens) {
      const res = await fetch(url, {
        method: 'POST',
        headers: { Authorization: `Bearer ${bearer}`, 'Content-Type': 'application/json' },
        body: JSON.stringify({
          message: {
            token: t.token,
            notification: { title: row.title_en, body: row.body_en },
            data: {
              link: row.link || '/',
              titleTe: row.title_te,
              bodyTe: row.body_te,
              kind: (row as NotificationRow & { kind?: string }).kind || 'GENERAL',
            },
            webpush: {
              fcm_options: { link: row.link || '/' },
              notification: { icon: '/icon.svg' },
            },
          },
        }),
      })
      if (!res.ok) console.error('FCM send failed', await res.text())
      else sent += 1
    }
    console.log('push sent', sent, 'of', tokens.length)

    return new Response(JSON.stringify({ sent, total: tokens.length }), {
      headers: { 'Content-Type': 'application/json' },
    })
  } catch (err) {
    console.error(err)
    return new Response(`Error: ${(err as Error).message}`, { status: 500 })
  }
})
