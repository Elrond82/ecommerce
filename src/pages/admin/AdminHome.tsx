import { useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { formatPrice } from '@/lib/format'
import { supabase } from '@/lib/supabase'

type SaleOrder = {
  total_cents: number
  created_at: string
}

type MonthSale = {
  key: string
  label: string
  count: number
  total_cents: number
}

function monthKey(iso: string) {
  const date = new Date(iso)
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`
}

function capital(value: string) {
  return value.replace(/^\p{L}/u, (letter) => letter.toUpperCase())
}

function salesByMonth(orders: SaleOrder[]): MonthSale[] {
  const months = new Map<string, MonthSale>()
  for (const order of orders) {
    const date = new Date(order.created_at)
    const key = monthKey(order.created_at)
    const current = months.get(key) ?? {
      key,
      label: capital(date.toLocaleDateString('es-AR', { month: 'long', year: 'numeric' })),
      count: 0,
      total_cents: 0,
    }
    current.count += 1
    current.total_cents += order.total_cents
    months.set(key, current)
  }
  return [...months.values()].sort((a, b) => b.key.localeCompare(a.key))
}

export function AdminHome() {
  const [stats, setStats] = useState({ products: 0, categories: 0, orders: 0 })
  const [saleOrders, setSaleOrders] = useState<SaleOrder[]>([])
  const [salesError, setSalesError] = useState<string | null>(null)

  useEffect(() => {
    void Promise.all([
      supabase.from('products').select('id', { count: 'exact', head: true }),
      supabase.from('categories').select('id', { count: 'exact', head: true }),
      supabase.from('orders').select('id', { count: 'exact', head: true }),
      supabase.from('orders').select('total_cents, created_at').eq('status', 'paid'),
    ]).then(([products, categories, orders, sales]) => {
      setStats({
        products: products.count ?? 0,
        categories: categories.count ?? 0,
        orders: orders.count ?? 0,
      })
      setSalesError(sales.error?.message ?? null)
      setSaleOrders((sales.data as SaleOrder[]) ?? [])
    })
  }, [])

  const months = useMemo(() => salesByMonth(saleOrders), [saleOrders])
  const soldCents = months.reduce((sum, month) => sum + month.total_cents, 0)
  const soldCount = months.reduce((sum, month) => sum + month.count, 0)

  return (
    <div className="stack">
      <div>
        <h1 className="page-title" style={{ fontSize: '2rem' }}>
          Panel
        </h1>
        <p className="page-sub">Administrá catálogo, categorías, envíos y ventas.</p>
      </div>
      <div className="product-grid">
        <div className="panel">
          <div className="muted">Productos</div>
          <strong style={{ fontSize: '2rem' }}>{stats.products}</strong>
        </div>
        <div className="panel">
          <div className="muted">Categorías</div>
          <strong style={{ fontSize: '2rem' }}>{stats.categories}</strong>
        </div>
        <div className="panel">
          <div className="muted">Pedidos</div>
          <strong style={{ fontSize: '2rem' }}>{stats.orders}</strong>
        </div>
        <div className="panel">
          <div className="muted">Monto vendido</div>
          <strong style={{ fontSize: '2rem' }}>{formatPrice(soldCents)}</strong>
        </div>
      </div>
      <div style={{ display: 'flex', gap: '0.7rem', flexWrap: 'wrap' }}>
        <Link className="btn btn-primary" to="/admin/productos">
          Cargar producto
        </Link>
        <Link className="btn btn-ghost" to="/admin/categorias">
          Nueva categoría
        </Link>
      </div>

      <div className="panel stack">
        <h2 style={{ margin: 0 }}>Ventas por mes</h2>
        <p className="muted">Pedidos pagados. El detalle de cada mes está en otra página.</p>
        {salesError && <p className="error">{salesError}</p>}
        <div className="summary-row total">
          <span>
            Total vendido · {soldCount} {soldCount === 1 ? 'venta' : 'ventas'}
          </span>
          <span>{formatPrice(soldCents)}</span>
        </div>
        {months.length === 0 ? (
          <p className="muted">Todavía no hay ventas cobradas.</p>
        ) : (
          <table className="table">
            <thead>
              <tr>
                <th>Mes</th>
                <th className="num">Ventas</th>
                <th className="num">Monto</th>
                <th />
              </tr>
            </thead>
            <tbody>
              {months.map((month) => (
                <tr key={month.key}>
                  <td>{month.label}</td>
                  <td className="num">{month.count}</td>
                  <td className="num">{formatPrice(month.total_cents)}</td>
                  <td className="num">
                    <Link className="btn btn-primary" to={`/admin/ventas/${month.key}`}>
                      Ver detalles
                    </Link>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  )
}
