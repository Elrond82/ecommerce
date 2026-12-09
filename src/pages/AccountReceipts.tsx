import { useEffect, useState } from 'react'
import { Link, Navigate, useParams } from 'react-router-dom'
import { supabase } from '@/lib/supabase'
import { useAuth } from '@/context/AuthContext'

type NotificationRow = {
  id: string
  subject: string
  body: string
  created_at: string
  email_sent: boolean
}

export function AccountReceipts() {
  const { user, loading } = useAuth()
  const { receiptId } = useParams()
  const [notifications, setNotifications] = useState<NotificationRow[]>([])
  const [ready, setReady] = useState(false)

  useEffect(() => {
    if (!user) return
    void supabase
      .from('order_notifications')
      .select('id, subject, body, created_at, email_sent')
      .eq('recipient_user_id', user.id)
      .eq('recipient_role', 'buyer')
      .order('created_at', { ascending: false })
      .then(({ data }) => {
        setNotifications((data as NotificationRow[]) ?? [])
        setReady(true)
      })
  }, [user])

  if (loading) return <div className="page shell empty">Cargando cuenta…</div>
  if (!user) return <Navigate to="/auth" replace />

  const openReceipt = notifications.find((note) => note.id === receiptId) ?? null

  return (
    <div className="page shell stack">
      <div>
        <Link className="account-receipts-back" to={receiptId ? '/cuenta/comprobantes' : '/cuenta'}>
          {receiptId ? 'Volver a los comprobantes' : 'Volver a la cuenta'}
        </Link>
        <h1 className="page-title">Comprobantes de compra</h1>
      </div>

      {!ready ? (
        <p className="muted">Cargando comprobantes…</p>
      ) : openReceipt ? (
        <article className="panel stack">
          <h2 style={{ margin: 0 }}>{openReceipt.subject}</h2>
          <p className="muted" style={{ margin: 0 }}>
            {new Date(openReceipt.created_at).toLocaleString('es-AR')}
            {openReceipt.email_sent ? ' · enviado por email' : ' · guardado en tu cuenta'}
          </p>
          <pre className="receipt-body">{openReceipt.body}</pre>
        </article>
      ) : receiptId ? (
        <p className="muted">Ese comprobante no está en tu cuenta.</p>
      ) : notifications.length === 0 ? (
        <p className="muted">Todavía no hay comprobantes.</p>
      ) : (
        <div className="account-receipts-list">
          {notifications.map((note) => (
            <Link key={note.id} className="account-receipt-row" to={`/cuenta/comprobantes/${note.id}`}>
              <strong>{note.subject}</strong>
              <span>
                {new Date(note.created_at).toLocaleString('es-AR')}
                {note.email_sent ? ' · enviado por email' : ' · guardado en tu cuenta'}
              </span>
            </Link>
          ))}
        </div>
      )}
    </div>
  )
}
