import { useEffect } from 'react'
import { formatINR } from '../utils/formatters'
import { resolveProductImage } from '../utils/productMedia'
import {
  ArrowRightIcon,
  CartIcon,
  CloseIcon,
  MinusIcon,
  PlusIcon,
  TrashIcon,
  TruckIcon,
} from './Icons'
import Button from './ui/Button'

export default function CartDrawer({
  isOpen,
  onClose,
  items,
  summary,
  onIncrement,
  onDecrement,
  onRemove,
  onClearCart,
  onCheckout,
  onSelectProduct,
}) {
  useEffect(() => {
    if (!isOpen) return

    const handleKeyDown = (event) => {
      if (event.key === 'Escape') {
        onClose()
      }
    }

    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [isOpen, onClose])

  if (!isOpen) return null

  const progressPercent = Math.min(
    100,
    Math.round((summary.subtotal / summary.freeShippingThreshold) * 100)
  )

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end"
      role="dialog"
      aria-modal="true"
      aria-label="Shopping Cart"
    >
      {/* Backdrop */}
      <div
        className="fixed inset-0 bg-black/70 backdrop-blur-xs transition-opacity"
        onClick={onClose}
      />

      {/* Drawer Panel */}
      <aside className="relative z-10 flex h-full w-full max-w-md flex-col border-l border-[var(--border-subtle)] bg-[var(--bg-elevated)] shadow-[var(--shadow-drawer)]">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-[var(--border-subtle)] px-5 py-4">
          <div className="flex items-center gap-2.5">
            <CartIcon className="h-5 w-5 text-[var(--accent-highlight)]" />
            <h2 className="text-base font-bold text-[var(--text-primary)]">
              Shopping Cart{' '}
              <span className="text-sm font-medium text-[var(--text-muted)] tabular-nums">
                ({summary.itemCount})
              </span>
            </h2>
          </div>

          <div className="flex items-center gap-2">
            {items.length > 0 && (
              <button
                type="button"
                onClick={onClearCart}
                className="rounded-[var(--radius-sm)] px-2.5 py-1 text-xs font-medium text-[var(--text-muted)] transition hover:bg-[var(--bg-surface)] hover:text-rose-400"
              >
                Clear all
              </button>
            )}
            <button
              type="button"
              onClick={onClose}
              aria-label="Close cart"
              className="rounded-[var(--radius-sm)] p-1.5 text-[var(--text-muted)] transition hover:bg-[var(--bg-surface)] hover:text-[var(--text-primary)]"
            >
              <CloseIcon className="h-5 w-5" />
            </button>
          </div>
        </div>

        {/* Free Shipping Progress */}
        {items.length > 0 && (
          <div className="border-b border-[var(--border-subtle)] bg-[var(--bg-surface)]/60 px-5 py-3">
            <div className="flex items-center gap-2 text-xs font-medium text-[var(--text-secondary)]">
              <TruckIcon className="h-4 w-4 shrink-0 text-[var(--accent-highlight)]" />
              {summary.remainingForFreeShipping > 0 ? (
                <span>
                  Add{' '}
                  <strong className="text-[var(--text-primary)] tabular-nums">
                    {formatINR(summary.remainingForFreeShipping)}
                  </strong>{' '}
                  more for free express shipping
                </span>
              ) : (
                <span className="font-semibold text-emerald-400">
                  Free express shipping unlocked
                </span>
              )}
            </div>
            <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-[var(--bg-canvas)]">
              <div
                className={`h-full rounded-full transition-all duration-300 ${
                  summary.remainingForFreeShipping === 0
                    ? 'bg-emerald-500'
                    : 'bg-[var(--accent-primary)]'
                }`}
                style={{ width: `${progressPercent}%` }}
              />
            </div>
          </div>
        )}

        {/* Items List */}
        <div className="flex-1 overflow-y-auto px-5 py-4">
          {items.length === 0 ? (
            <div className="flex h-full flex-col items-center justify-center py-12 text-center">
              <div className="flex h-14 w-14 items-center justify-center rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-muted)]">
                <CartIcon className="h-6 w-6" />
              </div>
              <h3 className="mt-4 text-base font-bold text-[var(--text-primary)]">
                Your cart is empty
              </h3>
              <p className="mt-1.5 max-w-xs text-sm text-[var(--text-secondary)]">
                Browse laptops, peripherals, and electronics from the live
                catalog to get started.
              </p>
              <Button className="mt-6" onClick={onClose}>
                Browse Catalog
              </Button>
            </div>
          ) : (
            <ul className="divide-y divide-[var(--border-subtle)]">
              {items.map((item) => {
                const hasStock = typeof item.stock === 'number'
                const exceedsStock = hasStock && item.quantity > item.stock
                const atStockLimit = hasStock && item.quantity >= item.stock

                return (
                  <li key={item.id} className="flex gap-3.5 py-4">
                    <button
                      type="button"
                      onClick={() => {
                        if (onSelectProduct) {
                          onClose()
                          onSelectProduct(item)
                        }
                      }}
                      className="h-16 w-20 shrink-0 overflow-hidden rounded-[var(--radius-md)] border border-[var(--border-subtle)] bg-[#111318]"
                    >
                      <img
                        src={resolveProductImage(item)}
                        alt={item.name}
                        className="h-full w-full object-cover"
                      />
                    </button>

                    <div className="flex flex-1 flex-col min-w-0">
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0">
                          <button
                            type="button"
                            onClick={() => {
                              if (onSelectProduct) {
                                onClose()
                                onSelectProduct(item)
                              }
                            }}
                            className="truncate text-left text-sm font-semibold text-[var(--text-primary)] hover:text-[var(--accent-highlight)] block w-full"
                          >
                            {item.name}
                          </button>
                          <p className="mt-0.5 text-xs text-[var(--text-muted)] tabular-nums">
                            {formatINR(item.price)} each
                          </p>
                          {exceedsStock && (
                            <p className="mt-1 text-xs font-medium text-amber-400">
                              {item.stock === 0
                                ? 'Currently out of stock'
                                : `Only ${item.stock} available in stock`}
                            </p>
                          )}
                        </div>

                        <button
                          type="button"
                          onClick={() => onRemove(item.id)}
                          aria-label={`Remove ${item.name} from cart`}
                          className="rounded-[var(--radius-sm)] p-1 text-[var(--text-muted)] transition hover:bg-rose-500/15 hover:text-rose-400"
                        >
                          <TrashIcon className="h-4 w-4" />
                        </button>
                      </div>

                      <div className="mt-3 flex items-center justify-between">
                        <div className="inline-flex items-center rounded-[var(--radius-sm)] border border-[var(--border-default)] bg-[var(--bg-surface)] p-0.5">
                          <button
                            type="button"
                            onClick={() => onDecrement(item.id)}
                            aria-label={`Decrease quantity of ${item.name}`}
                            className="flex h-7 w-7 items-center justify-center rounded text-[var(--text-secondary)] transition hover:bg-[var(--bg-surface-hover)] hover:text-[var(--text-primary)]"
                          >
                            <MinusIcon className="h-3.5 w-3.5" />
                          </button>
                          <span className="min-w-[28px] text-center text-xs font-bold text-[var(--text-primary)] tabular-nums">
                            {item.quantity}
                          </span>
                          <button
                            type="button"
                            disabled={atStockLimit}
                            onClick={() => onIncrement(item.id)}
                            aria-label={`Increase quantity of ${item.name}`}
                            className="flex h-7 w-7 items-center justify-center rounded text-[var(--text-secondary)] transition hover:bg-[var(--bg-surface-hover)] hover:text-[var(--text-primary)] disabled:opacity-40"
                          >
                            <PlusIcon className="h-3.5 w-3.5" />
                          </button>
                        </div>

                        <span className="text-sm font-bold text-[var(--text-primary)] tabular-nums">
                          {formatINR(item.price * item.quantity)}
                        </span>
                      </div>
                    </div>
                  </li>
                )
              })}
            </ul>
          )}
        </div>

        {/* Summary Footer */}
        {items.length > 0 && (
          <div className="border-t border-[var(--border-subtle)] bg-[var(--bg-surface)]/70 px-5 py-4">
            <dl className="space-y-2 text-sm">
              <div className="flex justify-between text-[var(--text-secondary)]">
                <dt>Subtotal</dt>
                <dd className="font-medium text-[var(--text-primary)] tabular-nums">
                  {formatINR(summary.subtotal)}
                </dd>
              </div>
              <div className="flex justify-between text-[var(--text-secondary)]">
                <dt>Shipping</dt>
                <dd className="font-medium text-[var(--text-primary)] tabular-nums">
                  {summary.shipping === 0 ? (
                    <span className="font-semibold text-emerald-400">Free</span>
                  ) : (
                    formatINR(summary.shipping)
                  )}
                </dd>
              </div>
              <div className="flex justify-between border-t border-[var(--border-subtle)] pt-2.5 text-base font-bold text-[var(--text-primary)]">
                <dt>Total</dt>
                <dd className="tabular-nums">{formatINR(summary.total)}</dd>
              </div>
            </dl>

            <Button
              size="lg"
              onClick={onCheckout}
              className="mt-4 w-full"
            >
              <span>Proceed to Checkout</span>
              <ArrowRightIcon className="h-4 w-4" />
            </Button>
          </div>
        )}
      </aside>
    </div>
  )
}
