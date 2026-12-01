import { createClient } from '@supabase/supabase-js'

export type AuthCallbackNotice = {
  tone: 'ok' | 'info'
  text: string
}

function readAuthCallbackNotice(): AuthCallbackNotice | null {
  if (typeof window === 'undefined') return null
  const hash = new URLSearchParams(window.location.hash.replace(/^#/, ''))
  const query = new URLSearchParams(window.location.search)
  const type = hash.get('type') || query.get('type')
  const errorCode = (hash.get('error_code') || query.get('error_code') || '').toLowerCase()
  const errorText = `${hash.get('error_description') || ''} ${query.get('error_description') || ''}`.toLowerCase()

  if (type === 'signup' || type === 'email' || type === 'invite') {
    return {
      tone: 'ok',
      text: 'Listo. Tu cuenta fue activada. Ya podés usar la tienda.',
    }
  }

  if (
    errorCode === 'otp_expired' ||
    errorText.includes('expired') ||
    errorText.includes('invalid') ||
    errorText.includes('already')
  ) {
    return {
      tone: 'info',
      text: 'Tu cuenta ya estaba activada. Ingresá con tu email y contraseña.',
    }
  }

  return null
}

export const authCallbackNotice = readAuthCallbackNotice()

const url = import.meta.env.VITE_SUPABASE_URL
const anonKey = import.meta.env.VITE_SUPABASE_ANON_KEY

if (!url || !anonKey) {
  throw new Error('Faltan VITE_SUPABASE_URL o VITE_SUPABASE_ANON_KEY en .env')
}

export const supabase = createClient(url, anonKey)

export function publicImageUrl(path: string | null | undefined) {
  if (!path) return null
  if (path.startsWith('http')) return path
  const { data } = supabase.storage.from('product-images').getPublicUrl(path)
  return data.publicUrl
}
