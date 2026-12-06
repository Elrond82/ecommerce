import { useEffect } from 'react'
import { Link } from 'react-router-dom'
import { ShoppingBag } from 'lucide-react'
import { formatPrice } from '@/lib/format'

type CartAddedModalProps = {
  open: boolean
  productName: string
  quantity: number
  totalCents: number
  onClose: () => void
}

export function CartAddedModal({
  open,
  productName,
  quantity,
  totalCents,
  onClose,
}: CartAddedModalProps) {
  useEffect(() => {
    if (!open) return
    function onKey(event: KeyboardEvent) {
      if (event.key === 'Escape') onClose()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [open, onClose])

  if (!open) return null

  const units = quantity === 1 ? '1 unidad' : `${quantity} unidades`

  return (
    <div className="modal-backdrop" role="presentation" onClick={onClose}>
      <div
        className="modal-card cart-added-card panel"
        role="dialog"
        aria-modal="true"
        aria-labelledby="cart-added-title"
        onClick={(event) => event.stopPropagation()}
      >
        <div className="cart-added-mark" aria-hidden="true">
          <ShoppingBag size={22} />
        </div>
        <p className="cart-added-kicker">Listo</p>
        <h2 id="cart-added-title" style={{ margin: '0.15rem 0 0.8rem' }}>
          Se agregó al carrito
        </h2>
        <p className="cart-added-name">{productName}</p>
        <p className="muted" style={{ margin: '0.25rem 0 0' }}>
          {units}
        </p>
        <p className="cart-added-price">{formatPrice(totalCents)}</p>
        <div style={{ display: 'flex', gap: '0.7rem', flexWrap: 'wrap' }}>
          <Link className="btn btn-primary" to="/carrito" onClick={onClose}>
            Ver carrito
          </Link>
          <button type="button" className="btn btn-ghost" onClick={onClose}>
            Seguir mirando
          </button>
        </div>
      </div>
    </div>
  )
}
