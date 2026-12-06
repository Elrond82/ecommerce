import { supabase } from '@/lib/supabase'

type SendResult = {
  ok: boolean
  needsActivation: boolean
  message: string
}

export async function sendPurchaseReceipts(input: {
  orderId?: string
  buyerSubject: string
  buyerBody: string
  sellerSubject: string
  sellerBody: string
}) {
  const { data, error } = await supabase.functions.invoke('send-purchase-receipts', {
    body: input,
  })

  if (error || !data?.ok) {
    const fail: SendResult = {
      ok: false,
      needsActivation: false,
      message: error?.message || data?.error || 'No se pudo enviar el mail',
    }
    return { buyer: fail, seller: fail }
  }

  const sent: SendResult = {
    ok: true,
    needsActivation: false,
    message: 'Enviado',
  }
  return { buyer: sent, seller: sent }
}
