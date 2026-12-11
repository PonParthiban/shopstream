import { useEffect } from 'react'
import { formatINR } from '../utils/formatters'
import {
  ArrowRightIcon,
  CartIcon,
  CloseIcon,
  MinusIcon,
  PlusIcon,
  TrashIcon,
  TruckIcon,
} from './Icons'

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
}) {
  // Close drawer on Escape key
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
        className="fixed inset-0 bg-slate-900/50 backdrop-blur-xs transition-opacity"
        onClick={onClose}
      />

      {/* Drawer Panel */}
      <aside className="relative z-10 flex h-full w-full max-w-md flex-col bg-white shadow-2xl">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-slate-200 px-5 py-4">
          <div className="flex items-center gap-2.5">
            <CartIcon className="h-5 w-5 text-indigo-600" />
            <h2 className="text-lg font-bold text-slate-900">
              Your Cart ({summary.itemCount})
            </h2>
          </div>

          <div className="flex items-center gap-2">
            {items.length > 0 && (
              <button
                type="button"
                onClick={onClearCart}
                className="rounded-lg px-2.5 py-1 text-xs font-medium text-slate-500 transition hover:bg-slate-100 hover:text-rose-600"
              >
                Clear all
              </button>
            )}
            <button
              type="button"
              onClick={onClose}
              aria-label="Close cart"
              className="rounded-lg p-1.5 text-slate-400 transition hover:bg-slate-100 hover:text-slate-700"
            >
              <CloseIcon className="h-5 w-5" />
            </button>
          </div>
        </div>

        {/* Free Shipping Bar */}
        {items.length > 0 && (
          <div className="border-b border-slate-100 bg-slate-50 px-5 py-3">
            <div className="flex items-center gap-2 text-xs font-medium text-slate-700">
              <TruckIcon className="h-4 w-4 shrink-0 text-indigo-600" />
              {summary.remainingForFreeShipping > 0 ? (
                <span>
                  Add{' '}
                  <strong className="text-slate-900">
                    {formatINR(summary.remainingForFreeShipping)}
                  </strong>{' '}
                  more for free shipping
                </span>
              ) : (
                <span className="text-emerald-700 font-semibold">
                  You unlocked free express shipping!
                </span>
              )}
            </div>
            <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-slate-200">
              <div
                className={`h-full rounded-full transition-all duration-300 ${
                  summary.remainingForFreeShipping === 0
                    ? 'bg-emerald-500'
                    : 'bg-indigo-600'
                }`}
                style={{ width: `${progressPercent}%` }}
              />
            </div>
          </div>
        )}

        {/* Cart Items */}
        <div className="flex-1 overflow-y-auto px-5 py-4">
          {items.length === 0 ? (
            <div className="flex h-full flex-col items-center justify-center text-center py-12">
              <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-slate-100 text-3xl">
                🛒
              </div>
              <h3 className="mt-4 text-base font-bold text-slate-900">
                Your cart is empty
              </h3>
              <p className="mt-1 max-w-xs text-sm text-slate-500">
                Explore our electronics and accessories to add items to your cart.
              </p>
              <button
                type="button"
                onClick={onClose}
                className="mt-6 rounded-xl bg-indigo-600 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-indigo-700"
              >
                Browse Products
              </button>
            </div>
          ) : (
            <ul className="divide-y divide-slate-100">
              {items.map((item) => (
                <li key={item.id} className="flex gap-4 py-4">
                  <div
                    className={`flex h-16 w-16 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br ${item.gradient || 'from-slate-100 to-slate-200'} text-3xl`}
                  >
                    {item.icon}
                  </div>

                  <div className="flex flex-1 flex-col">
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <h3 className="text-sm font-semibold text-slate-900">
                          {item.name}
                        </h3>
                        <p className="mt-0.5 text-xs text-slate-500">
                          {formatINR(item.price)} each
                        </p>
                        {typeof item.stock === 'number' &&
                          item.quantity > item.stock && (
                            <p className="mt-1 text-xs font-medium text-amber-700">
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
                        className="rounded-lg p-1 text-slate-400 transition hover:bg-rose-50 hover:text-rose-600"
                      >
                        <TrashIcon className="h-4 w-4" />
                      </button>
                    </div>

                    <div className="mt-3 flex items-center justify-between">
                      {/* Quantity controls */}
                      <div className="inline-flex items-center rounded-lg border border-slate-200 bg-slate-50 p-0.5">
                        <button
                          type="button"
                          onClick={() => onDecrement(item.id)}
                          aria-label={`Decrease quantity of ${item.name}`}
                          className="flex h-7 w-7 items-center justify-center rounded-md text-slate-700 transition hover:bg-white"
                        >
                          <MinusIcon className="h-3.5 w-3.5" />
                        </button>
                        <span className="min-w-[28px] text-center text-xs font-bold text-slate-900">
                          {item.quantity}
                        </span>
                        <button
                          type="button"
                          onClick={() => onIncrement(item.id)}
                          aria-label={`Increase quantity of ${item.name}`}
                          className="flex h-7 w-7 items-center justify-center rounded-md text-slate-700 transition hover:bg-white"
                        >
                          <PlusIcon className="h-3.5 w-3.5" />
                        </button>
                      </div>

                      <span className="text-sm font-bold text-slate-900">
                        {formatINR(item.price * item.quantity)}
                      </span>
                    </div>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </div>

        {/* Summary & Checkout CTA */}
        {items.length > 0 && (
          <div className="border-t border-slate-200 bg-slate-50/80 px-5 py-4">
            <dl className="space-y-2 text-sm">
              <div className="flex justify-between text-slate-600">
                <dt>Subtotal</dt>
                <dd className="font-medium text-slate-900">
                  {formatINR(summary.subtotal)}
                </dd>
              </div>
              <div className="flex justify-between text-slate-600">
                <dt>Shipping</dt>
                <dd className="font-medium text-slate-900">
                  {summary.shipping === 0 ? (
                    <span className="text-emerald-600 font-semibold">Free</span>
                  ) : (
                    formatINR(summary.shipping)
                  )}
                </dd>
              </div>
              <div className="flex justify-between border-t border-slate-200 pt-2.5 text-base font-bold text-slate-900">
                <dt>Total</dt>
                <dd>{formatINR(summary.total)}</dd>
              </div>
            </dl>

            <button
              type="button"
              onClick={onCheckout}
              className="mt-4 flex w-full items-center justify-center gap-2 rounded-xl bg-indigo-600 px-5 py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-indigo-700 active:scale-[0.99]"
            >
              <span>Proceed to Checkout</span>
              <ArrowRightIcon className="h-4 w-4" />
            </button>
          </div>
        )}
      </aside>
    </div>
  )
}
