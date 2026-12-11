import { useState } from 'react'
import { submitCartOrders } from '../services/ordersApi'
import { formatINR } from '../utils/formatters'
import { resolveProductImage } from '../utils/productMedia'
import {
  ArrowLeftIcon,
  BoltIcon,
  CartIcon,
  MinusIcon,
  PlusIcon,
  ShieldCheckIcon,
  TrashIcon,
} from './Icons'
import Button from './ui/Button'
import StateCard from './ui/StateCard'

const INITIAL_FORM = {
  fullName: '',
  email: '',
  phone: '',
  address: '',
  city: '',
  state: '',
  postalCode: '',
  paymentMethod: 'upi',
}

const PAYMENT_OPTIONS = [
  { id: 'upi', label: 'UPI / Instant Pay', hint: 'GPay, PhonePe, BHIM' },
  { id: 'card', label: 'Credit / Debit Card', hint: 'Visa, Mastercard, RuPay' },
  { id: 'cod', label: 'Cash on Delivery', hint: 'Pay upon delivery' },
]

function validateForm(values) {
  const errors = {}
  if (!values.fullName.trim()) errors.fullName = 'Full name is required'
  if (!values.email.trim() || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(values.email)) {
    errors.email = 'Valid email address is required'
  }
  if (!values.phone.trim() || values.phone.replace(/\D/g, '').length < 10) {
    errors.phone = 'Enter a valid 10-digit phone number'
  }
  if (!values.address.trim()) errors.address = 'Street address is required'
  if (!values.city.trim()) errors.city = 'City is required'
  if (!values.state.trim()) errors.state = 'State is required'
  if (!values.postalCode.trim() || !/^\d{5,6}$/.test(values.postalCode.trim())) {
    errors.postalCode = 'Enter a valid 5 or 6 digit PIN code'
  }
  return errors
}

function inputClasses(hasError) {
  return `mt-1.5 h-10 w-full rounded-[var(--radius-md)] border bg-[var(--bg-surface)] px-3.5 text-sm text-[var(--text-primary)] placeholder:text-[var(--text-muted)] transition focus:outline-none focus:ring-2 ${
    hasError
      ? 'border-rose-500/70 focus:border-rose-400 focus:ring-rose-500/15'
      : 'border-[var(--border-default)] focus:border-[var(--accent-primary)] focus:ring-[var(--accent-soft)]'
  }`
}

export default function CheckoutPage({
  items,
  summary,
  onIncrement,
  onDecrement,
  onRemove,
  onBackToStore,
  onOrderSuccess,
  onPartialOrderSuccess,
  onRefreshProducts,
}) {
  const [form, setForm] = useState(INITIAL_FORM)
  const [errors, setErrors] = useState({})
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [submitError, setSubmitError] = useState('')
  const [failedDetails, setFailedDetails] = useState([])
  const [partialOrders, setPartialOrders] = useState([])

  const handleFieldChange = (field, value) => {
    setForm((prev) => ({ ...prev, [field]: value }))
    if (errors[field]) {
      setErrors((prev) => ({ ...prev, [field]: '' }))
    }
  }

  const handleSubmit = async (event) => {
    event.preventDefault()
    setSubmitError('')
    setFailedDetails([])
    setPartialOrders([])

    if (items.length === 0) {
      setSubmitError('Your cart is empty. Add products before placing an order.')
      return
    }

    const validationErrors = validateForm(form)
    if (Object.keys(validationErrors).length > 0) {
      setErrors(validationErrors)
      return
    }

    setIsSubmitting(true)
    try {
      const { confirmedOrders, failedItems } = await submitCartOrders(items)

      if (failedItems.length === 0) {
        onOrderSuccess({
          customer: { ...form },
          orders: confirmedOrders,
          totals: { ...summary },
        })
        return
      }

      setFailedDetails(failedItems)

      if (confirmedOrders.length > 0) {
        setPartialOrders(confirmedOrders)
        onPartialOrderSuccess?.(confirmedOrders.map((order) => order.product_id))
        setSubmitError(
          `${confirmedOrders.length} item(s) succeeded, but ${failedItems.length} item(s) could not be placed. Review the itemized results below before retrying.`
        )
      } else {
        onRefreshProducts?.()
        const hasStockIssue = failedItems.some((entry) =>
          entry.error.toLowerCase().includes('stock')
        )
        setSubmitError(
          hasStockIssue
            ? 'One or more items have insufficient stock. Adjust quantities and try again.'
            : failedItems[0]?.error || 'Could not place your order. Please try again.'
        )
      }
    } catch (error) {
      setSubmitError(
        error?.message || 'Could not submit your order. Please try again.'
      )
    } finally {
      setIsSubmitting(false)
    }
  }

  if (items.length === 0) {
    return (
      <main className="mx-auto max-w-3xl px-4 py-14 sm:px-6">
        <StateCard
          icon={<CartIcon className="h-6 w-6" />}
          title="Your cart is empty"
          description="Add at least one item from the catalog before proceeding to checkout."
          actionLabel="Back to Storefront"
          onAction={onBackToStore}
        />
      </main>
    )
  }

  return (
    <main className="mx-auto max-w-7xl px-4 py-8 sm:px-6 sm:py-10 lg:px-8">
      <div className="mb-8">
        <button
          type="button"
          onClick={onBackToStore}
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-[var(--accent-highlight)] hover:underline"
        >
          <ArrowLeftIcon className="h-3.5 w-3.5" />
          <span>Continue Shopping</span>
        </button>
        <h1 className="mt-2 text-2xl font-extrabold tracking-tight text-[var(--text-primary)] sm:text-3xl">
          Checkout
        </h1>
        <p className="mt-1 text-sm text-[var(--text-secondary)]">
          Each line item submits an individual order to FastAPI for atomic stock
          deduction and outbox event creation.
        </p>
      </div>

      {submitError && (
        <div
          role="alert"
          className="mb-6 rounded-[var(--radius-lg)] border border-rose-500/35 bg-rose-500/10 px-5 py-4 text-sm text-rose-200"
        >
          <p className="font-semibold text-rose-100">
            {partialOrders.length > 0
              ? 'Partial Order Placed — Review Remaining Items'
              : 'Order Submission Failed'}
          </p>
          <p className="mt-1 text-rose-200">{submitError}</p>

          {failedDetails.length > 0 && (
            <ul className="mt-3 list-disc space-y-1 pl-5 text-xs text-rose-300">
              {failedDetails.map((failure) => (
                <li key={failure.item.id}>
                  <span className="font-semibold text-rose-100">
                    {failure.item.name}
                  </span>{' '}
                  (Qty: {failure.item.quantity}): {failure.error}
                </li>
              ))}
            </ul>
          )}

          {partialOrders.length > 0 && (
            <div className="mt-3 rounded-[var(--radius-md)] border border-emerald-500/30 bg-emerald-500/10 px-4 py-3 text-xs text-emerald-200">
              <p className="font-semibold text-emerald-100">
                Confirmed orders (already created and removed from cart):
              </p>
              <ul className="mt-1.5 space-y-1">
                {partialOrders.map((order) => (
                  <li key={order.order_id}>
                    <span className="font-mono font-bold text-emerald-300">
                      {order.order_id}
                    </span>{' '}
                    — {order.product} (Qty: {order.quantity}, Status:{' '}
                    {order.status})
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>
      )}

      <div className="grid gap-8 lg:grid-cols-12">
        {/* Shipping & Payment Form */}
        <form
          id="checkout-form"
          onSubmit={handleSubmit}
          noValidate
          className="space-y-6 lg:col-span-7"
        >
          <section className="rounded-[var(--radius-xl)] border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-6">
            <h2 className="text-base font-bold text-[var(--text-primary)]">
              1. Contact &amp; Shipping Details
            </h2>

            <div className="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div className="sm:col-span-2">
                <label
                  htmlFor="fullName"
                  className="block text-[11px] font-semibold uppercase tracking-wider text-[var(--text-secondary)]"
                >
                  Full Name
                </label>
                <input
                  id="fullName"
                  type="text"
                  value={form.fullName}
                  onChange={(e) => handleFieldChange('fullName', e.target.value)}
                  placeholder="Aarav Sharma"
                  className={inputClasses(Boolean(errors.fullName))}
                />
                {errors.fullName && (
                  <p className="mt-1 text-xs text-rose-400">{errors.fullName}</p>
                )}
              </div>

              <div>
                <label
                  htmlFor="email"
                  className="block text-[11px] font-semibold uppercase tracking-wider text-[var(--text-secondary)]"
                >
                  Email Address
                </label>
                <input
                  id="email"
                  type="email"
                  value={form.email}
                  onChange={(e) => handleFieldChange('email', e.target.value)}
                  placeholder="aarav@example.com"
                  className={inputClasses(Boolean(errors.email))}
                />
                {errors.email && (
                  <p className="mt-1 text-xs text-rose-400">{errors.email}</p>
                )}
              </div>

              <div>
                <label
                  htmlFor="phone"
                  className="block text-[11px] font-semibold uppercase tracking-wider text-[var(--text-secondary)]"
                >
                  Phone Number
                </label>
                <input
                  id="phone"
                  type="tel"
                  value={form.phone}
                  onChange={(e) => handleFieldChange('phone', e.target.value)}
                  placeholder="+91 98765 43210"
                  className={inputClasses(Boolean(errors.phone))}
                />
                {errors.phone && (
                  <p className="mt-1 text-xs text-rose-400">{errors.phone}</p>
                )}
              </div>

              <div className="sm:col-span-2">
                <label
                  htmlFor="address"
                  className="block text-[11px] font-semibold uppercase tracking-wider text-[var(--text-secondary)]"
                >
                  Street Address
                </label>
                <input
                  id="address"
                  type="text"
                  value={form.address}
                  onChange={(e) => handleFieldChange('address', e.target.value)}
                  placeholder="42 MG Road, Indiranagar"
                  className={inputClasses(Boolean(errors.address))}
                />
                {errors.address && (
                  <p className="mt-1 text-xs text-rose-400">{errors.address}</p>
                )}
              </div>

              <div>
                <label
                  htmlFor="city"
                  className="block text-[11px] font-semibold uppercase tracking-wider text-[var(--text-secondary)]"
                >
                  City
                </label>
                <input
                  id="city"
                  type="text"
                  value={form.city}
                  onChange={(e) => handleFieldChange('city', e.target.value)}
                  placeholder="Bengaluru"
                  className={inputClasses(Boolean(errors.city))}
                />
                {errors.city && (
                  <p className="mt-1 text-xs text-rose-400">{errors.city}</p>
                )}
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label
                    htmlFor="state"
                    className="block text-[11px] font-semibold uppercase tracking-wider text-[var(--text-secondary)]"
                  >
                    State
                  </label>
                  <input
                    id="state"
                    type="text"
                    value={form.state}
                    onChange={(e) => handleFieldChange('state', e.target.value)}
                    placeholder="Karnataka"
                    className={inputClasses(Boolean(errors.state))}
                  />
                  {errors.state && (
                    <p className="mt-1 text-xs text-rose-400">{errors.state}</p>
                  )}
                </div>

                <div>
                  <label
                    htmlFor="postalCode"
                    className="block text-[11px] font-semibold uppercase tracking-wider text-[var(--text-secondary)]"
                  >
                    PIN Code
                  </label>
                  <input
                    id="postalCode"
                    type="text"
                    value={form.postalCode}
                    onChange={(e) =>
                      handleFieldChange('postalCode', e.target.value)
                    }
                    placeholder="560038"
                    className={inputClasses(Boolean(errors.postalCode))}
                  />
                  {errors.postalCode && (
                    <p className="mt-1 text-xs text-rose-400">
                      {errors.postalCode}
                    </p>
                  )}
                </div>
              </div>
            </div>
          </section>

          <section className="rounded-[var(--radius-xl)] border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-6">
            <h2 className="text-base font-bold text-[var(--text-primary)]">
              2. Payment Method
            </h2>
            <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-3">
              {PAYMENT_OPTIONS.map((option) => {
                const selected = form.paymentMethod === option.id
                return (
                  <button
                    key={option.id}
                    type="button"
                    onClick={() => handleFieldChange('paymentMethod', option.id)}
                    className={`rounded-[var(--radius-md)] border p-3.5 text-left transition ${
                      selected
                        ? 'border-[var(--accent-primary)] bg-[var(--accent-soft)] ring-1 ring-[var(--accent-primary)]'
                        : 'border-[var(--border-subtle)] bg-[var(--bg-surface)] hover:border-[var(--border-default)]'
                    }`}
                  >
                    <div className="text-sm font-semibold text-[var(--text-primary)]">
                      {option.label}
                    </div>
                    <div className="mt-0.5 text-xs text-[var(--text-muted)]">
                      {option.hint}
                    </div>
                  </button>
                )
              })}
            </div>
          </section>
        </form>

        {/* Order Summary Sidebar */}
        <aside className="lg:col-span-5">
          <div className="sticky top-24 rounded-[var(--radius-xl)] border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-6 shadow-[var(--shadow-card)]">
            <h2 className="text-base font-bold text-[var(--text-primary)]">
              Order Summary{' '}
              <span className="text-sm font-medium text-[var(--text-muted)] tabular-nums">
                ({summary.itemCount} items)
              </span>
            </h2>

            <ul className="mt-4 divide-y divide-[var(--border-subtle)]">
              {items.map((item) => {
                const hasStock = typeof item.stock === 'number'
                const atStockLimit = hasStock && item.quantity >= item.stock

                return (
                  <li key={item.id} className="flex items-center gap-3.5 py-3.5">
                    <div className="h-12 w-14 shrink-0 overflow-hidden rounded-[var(--radius-sm)] border border-[var(--border-subtle)] bg-[#111318]">
                      <img
                        src={resolveProductImage(item)}
                        alt={item.name}
                        className="h-full w-full object-cover"
                      />
                    </div>

                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-semibold text-[var(--text-primary)]">
                        {item.name}
                      </p>
                      <p className="text-xs text-[var(--text-muted)] tabular-nums">
                        {formatINR(item.price)} each
                      </p>
                      {hasStock && item.quantity > item.stock && (
                        <p className="mt-0.5 text-xs font-medium text-amber-400">
                          {item.stock === 0
                            ? 'Out of stock'
                            : `Only ${item.stock} left in stock`}
                        </p>
                      )}
                    </div>

                    <div className="flex items-center gap-2">
                      <div className="inline-flex items-center rounded-[var(--radius-sm)] border border-[var(--border-default)] bg-[var(--bg-surface)] p-0.5">
                        <button
                          type="button"
                          onClick={() => onDecrement(item.id)}
                          disabled={isSubmitting}
                          aria-label={`Decrease quantity of ${item.name}`}
                          className="flex h-6 w-6 items-center justify-center rounded text-[var(--text-secondary)] hover:bg-[var(--bg-surface-hover)] hover:text-[var(--text-primary)] disabled:opacity-40"
                        >
                          <MinusIcon className="h-3 w-3" />
                        </button>
                        <span className="min-w-[22px] text-center text-xs font-bold text-[var(--text-primary)] tabular-nums">
                          {item.quantity}
                        </span>
                        <button
                          type="button"
                          onClick={() => onIncrement(item.id)}
                          disabled={isSubmitting || atStockLimit}
                          aria-label={`Increase quantity of ${item.name}`}
                          className="flex h-6 w-6 items-center justify-center rounded text-[var(--text-secondary)] hover:bg-[var(--bg-surface-hover)] hover:text-[var(--text-primary)] disabled:opacity-40"
                        >
                          <PlusIcon className="h-3 w-3" />
                        </button>
                      </div>

                      <button
                        type="button"
                        onClick={() => onRemove(item.id)}
                        disabled={isSubmitting}
                        aria-label={`Remove ${item.name}`}
                        className="rounded p-1 text-[var(--text-muted)] hover:text-rose-400 disabled:opacity-40"
                      >
                        <TrashIcon className="h-4 w-4" />
                      </button>
                    </div>
                  </li>
                )
              })}
            </ul>

            <dl className="mt-4 space-y-2.5 border-t border-[var(--border-subtle)] pt-4 text-sm">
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
              <div className="flex justify-between border-t border-[var(--border-subtle)] pt-3 text-base font-extrabold text-[var(--text-primary)]">
                <dt>Total Payable</dt>
                <dd className="tabular-nums">{formatINR(summary.total)}</dd>
              </div>
            </dl>

            <Button
              type="submit"
              form="checkout-form"
              size="lg"
              disabled={isSubmitting}
              className="mt-6 w-full"
            >
              <BoltIcon className="h-4 w-4" />
              <span>
                {isSubmitting
                  ? 'Placing Orders...'
                  : `Place Order · ${formatINR(summary.total)}`}
              </span>
            </Button>

            <div className="mt-4 flex items-center justify-center gap-2 text-xs text-[var(--text-muted)]">
              <ShieldCheckIcon className="h-4 w-4 text-emerald-400" />
              <span>Saved transactionally via FastAPI &amp; PostgreSQL Outbox</span>
            </div>
          </div>
        </aside>
      </div>
    </main>
  )
}
