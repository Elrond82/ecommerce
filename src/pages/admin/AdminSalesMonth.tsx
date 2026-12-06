import { useEffect, useMemo, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { formatPrice } from '@/lib/format'
import { supabase } from '@/lib/supabase'

type SaleItem = {
  product_name: string
  quantity: number
  line_total_cents: number
}

type SaleOrder = {
  id: string
  total_cents: number
  created_at: string
  buyer_full_name: string | null
  buyer_email: string | null
  shipping_price_cents: number | null
  order_items: SaleItem[] | null
}

type DaySale = {
  key: string
  label: string
  total_cents: number
  orders: SaleOrder[]
}

const MONTH = /^\d{4}-(0[1-9]|1[0-2])$/

function capital(value: string) {
  return value.replace(/^\p{L}/u, (letter) => letter.toUpperCase())
}

function dayKey(iso: string) {
  const date = new Date(iso)
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`
}

function monthBounds(key: string) {
  const [year, month] = key.split('-').map(Number)
  return {
    start: new Date(year, month - 1, 1).toISOString(),
    end: new Date(year, month, 1).toISOString(),
    label: capital(new Date(year, month - 1, 1).toLocaleDateString('es-AR', { month: 'long', year: 'numeric' })),
  }
}

function salesByDay(orders: SaleOrder[]): DaySale[] {
  const days = new Map<string, DaySale>()
  for (const order of orders) {
    const key = dayKey(order.created_at)
    const current = days.get(key) ?? {
      key,
      label: capital(
        new Date(order.created_at).toLocaleDateString('es-AR', {
          weekday: 'long',
          day: 'numeric',
          month: 'long',
        }),
      ),
      total_cents: 0,
      orders: [],
    }
    current.total_cents += order.total_cents
    current.orders.push(order)
    days.set(key, current)
  }
  return [...days.values()]
    .sort((a, b) => b.key.localeCompare(a.key))
    .map((day) => ({
      ...day,
      orders: [...day.orders].sort((a, b) => b.created_at.localeCompare(a.created_at)),
    }))
}

export function AdminSalesMonth() {
  const { month = '' } = useParams()
  const valid = MONTH.test(month)
  const bounds = valid ? monthBounds(month) : null
  const [orders, setOrders] = useState<SaleOrder[]>([])
  const [error, setError] = useState<string | null>(null)
  const [loading, setLoading] = useState(valid)
  const [selectedDay, setSelectedDay] = useState('')

  useEffect(() => {
    if (!bounds) return
    let active = true
    setLoading(true)
    setSelectedDay('')
    void supabase
      .from('orders')
      .select(
        'id, total_cents, created_at, buyer_full_name, buyer_email, shipping_price_cents, order_items (product_name, quantity, line_total_cents)',
      )
      .eq('status', 'paid')
      .gte('created_at', bounds.start)
      .lt('created_at', bounds.end)
      .order('created_at', { ascending: false })
      .then(({ data, error: queryError }) => {
        if (!active) return
        setError(queryError?.message ?? null)
        setOrders((data as SaleOrder[]) ?? [])
        setLoading(false)
      })
    return () => {
      active = false
    }
  }, [bounds?.start, bounds?.end])

  const days = useMemo(() => salesByDay(orders), [orders])
  const selected = days.find((day) => day.key === selectedDay) ?? null
  const monthTotal = orders.reduce((sum, order) => sum + order.total_cents, 0)

  return (
    <div className="stack">
      <div>
        <Link to="/admin">Volver al panel</Link>
        <h1 className="page-title" style={{ fontSize: '2rem' }}>
          {bounds?.label ?? 'Mes'}
        </h1>
      </div>

      {!valid && <p className="error">Ese mes no existe.</p>}
      {error && <p className="error">{error}</p>}
      {loading && <p className="muted">Cargando ventas…</p>}

      {bounds && !loading && !error && (
        <div className="panel stack">
          <div className="summary-row total">
            <span>
              {orders.length} {orders.length === 1 ? 'venta' : 'ventas'} en el mes
            </span>
            <span>{formatPrice(monthTotal)}</span>
          </div>

          {days.length === 0 ? (
            <p className="muted">En este mes no hay ventas cobradas.</p>
          ) : (
            <>
              <label>
                Día
                <select value={selectedDay} onChange={(event) => setSelectedDay(event.target.value)}>
                  <option value="">Elegí un día</option>
                  {days.map((day) => (
                    <option key={day.key} value={day.key}>
                      {day.label} · {day.orders.length}{' '}
                      {day.orders.length === 1 ? 'venta' : 'ventas'} · {formatPrice(day.total_cents)}
                    </option>
                  ))}
                </select>
              </label>
              <p className="muted">
                Cada día muestra cuánto se facturó. Al elegirlo ves qué se vendió ese día.
              </p>
            </>
          )}
        </div>
      )}

      {selected && (
        <div className="panel stack">
          <h2 style={{ margin: 0 }}>{selected.label}</h2>
          <div className="summary-row total">
            <span>Facturado en el día</span>
            <span>{formatPrice(selected.total_cents)}</span>
          </div>
          {selected.orders.map((order) => (
            <article key={order.id} className="sale-order">
              <div className="sale-order-head">
                <strong>
                  {new Date(order.created_at).toLocaleTimeString('es-AR', {
                    hour: '2-digit',
                    minute: '2-digit',
                  })}
                  {' · '}
                  {order.buyer_full_name || 'Comprador'}
                </strong>
                <strong>{formatPrice(order.total_cents)}</strong>
              </div>
              {order.buyer_email && <div className="muted">{order.buyer_email}</div>}
              {(order.order_items ?? []).map((item, index) => (
                <div className="summary-row" key={`${order.id}-${index}`}>
                  <span>
                    {item.product_name} × {item.quantity}
                  </span>
                  <span>{formatPrice(item.line_total_cents)}</span>
                </div>
              ))}
              {(order.shipping_price_cents ?? 0) > 0 && (
                <div className="summary-row">
                  <span>Envío</span>
                  <span>{formatPrice(order.shipping_price_cents ?? 0)}</span>
                </div>
              )}
            </article>
          ))}
        </div>
      )}
    </div>
  )
}
