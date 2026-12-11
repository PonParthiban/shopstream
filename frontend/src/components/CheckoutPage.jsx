import { useState } from 'react'
import { submitCartOrders } from '../services/ordersApi'
import { formatINR } from '../utils/formatters'
import {
  ArrowLeftIcon,
  BoltIcon,
  MinusIcon,
  PlusIcon,
  ShieldCheckIcon,
  TrashIcon,
} from './Icons'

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
  { id: 'cod', label: 'Cash on Delivery', hint: 'Pay upon arrival' },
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
          `${confirmedOrders.length} item(s) were ordered, but ${failedItems.length} item(s) could not be placed. Review the errors below before retrying.`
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
      <main className="mx-auto max-w-3xl px-4 py-16 sm:px-6 text-center">
        <div className="rounded-2xl border border-slate-200 bg-white p-10 shadow-sm">
          <p className="text-4xl" aria-hidden="true">
            🛒
          </p>
          <h1 className="mt-4 text-2xl font-bold text-slate-900">
            Your cart is empty
          </h1>
          <p className="mt-2 text-sm text-slate-500">
            Add at least one item to your cart before proceeding to checkout.
          </p>
          <button
            type="button"
            onClick={onBackToStore}
            className="mt-6 inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-indigo-700"
          >
            <ArrowLeftIcon className="h-4 w-4" />
            <span>Back to Storefront</span>
          </button>
        </div>
      </main>
    )
  }

  return (
    <main className="mx-auto max-w-7xl px-4 py-8 sm:px-6 sm:py-10 lg:px-8">
      {/* Top Bar */}
      <div className="mb-8 flex flex-wrap items-center justify-between gap-4">
        <div>
          <button
            type="button"
            onClick={onBackToStore}
            className="inline-flex items-center gap-1.5 text-sm font-semibold text-indigo-600 hover:text-indigo-700"
          >
            <ArrowLeftIcon className="h-4 w-4" />
            <span>Continue Shopping</span>
          </button>
          <h1 className="mt-2 text-2xl font-extrabold tracking-tight text-slate-900 sm:text-3xl">
            Checkout
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            Complete your shipping details to place your order with ShopStream.
          </p>
        </div>
      </div>

      {submitError && (
        <div
          role="alert"
          className="mb-6 rounded-2xl border border-rose-200 bg-rose-50 px-5 py-4 text-sm text-rose-800"
        >
          <p className="font-semibold">
            {partialOrders.length > 0
              ? 'Partial Order Placed — Action Needed'
              : 'Order Submission Failed'}
          </p>
          <p className="mt-1">{submitError}</p>

          {failedDetails.length > 0 && (
            <ul className="mt-2.5 list-disc space-y-1 pl-5 text-xs text-rose-700">
              {failedDetails.map((failure) => (
                <li key={failure.item.id}>
                  <span className="font-semibold">{failure.item.name}</span> (Qty:{' '}
                  {failure.item.quantity}): {failure.error}
                </li>
              ))}
            </ul>
          )}

          {partialOrders.length > 0 && (
            <div className="mt-3 rounded-xl border border-emerald-200 bg-emerald-50 px-3.5 py-2.5 text-xs text-emerald-900">
              <p className="font-semibold">Already placed and removed from cart:</p>
              <ul className="mt-1 space-y-0.5">
                {partialOrders.map((order) => (
                  <li key={order.order_id}>
                    <span className="font-mono font-bold">{order.order_id}</span> —{' '}
                    {order.product} (Qty: {order.quantity}, Status: {order.status})
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>
      )}

      <div className="grid gap-8 lg:grid-cols-12">
        {/* Left: Shipping & Payment Form */}
        <form
          id="checkout-form"
          onSubmit={handleSubmit}
          noValidate
          className="space-y-6 lg:col-span-7"
        >
          {/* Contact & Delivery */}
          <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs">
            <h2 className="text-lg font-bold text-slate-900">
              1. Contact &amp; Shipping Information
            </h2>

            <div className="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div className="sm:col-span-2">
                <label
                  htmlFor="fullName"
                  className="block text-xs font-semibold uppercase tracking-wide text-slate-600"
                >
                  Full Name
                </label>
                <input
                  id="fullName"
                  type="text"
                  value={form.fullName}
                  onChange={(e) => handleFieldChange('fullName', e.target.value)}
                  placeholder="Aarav Sharma"
                  className={`mt-1.5 w-full rounded-xl border px-3.5 py-2.5 text-sm text-slate-900 focus:outline-none focus:ring-4 ${
                    errors.fullName
                      ? 'border-rose-400 focus:border-rose-500 focus:ring-rose-500/10'
                      : 'border-slate-200 focus:border-indigo-500 focus:ring-indigo-500/10'
                  }`}
                />
                {errors.fullName && (
                  <p className="mt-1 text-xs text-rose-600">{errors.fullName}</p>
                )}
              </div>

              <div>
                <label
                  htmlFor="email"
                  className="block text-xs font-semibold uppercase tracking-wide text-slate-600"
                >
                  Email Address
                </label>
                <input
                  id="email"
                  type="email"
                  value={form.email}
                  onChange={(e) => handleFieldChange('email', e.target.value)}
                  placeholder="aarav@example.com"
                  className={`mt-1.5 w-full rounded-xl border px-3.5 py-2.5 text-sm text-slate-900 focus:outline-none focus:ring-4 ${
                    errors.email
                      ? 'border-rose-400 focus:border-rose-500 focus:ring-rose-500/10'
                      : 'border-slate-200 focus:border-indigo-500 focus:ring-indigo-500/10'
                  }`}
                />
                {errors.email && (
                  <p className="mt-1 text-xs text-rose-600">{errors.email}</p>
                )}
              </div>

              <div>
                <label
                  htmlFor="phone"
                  className="block text-xs font-semibold uppercase tracking-wide text-slate-600"
                >
                  Phone Number
                </label>
                <input
                  id="phone"
                  type="tel"
                  value={form.phone}
                  onChange={(e) => handleFieldChange('phone', e.target.value)}
                  placeholder="+91 98765 43210"
                  className={`mt-1.5 w-full rounded-xl border px-3.5 py-2.5 text-sm text-slate-900 focus:outline-none focus:ring-4 ${
                    errors.phone
                      ? 'border-rose-400 focus:border-rose-500 focus:ring-rose-500/10'
                      : 'border-slate-200 focus:border-indigo-500 focus:ring-indigo-500/10'
                  }`}
                />
                {errors.phone && (
                  <p className="mt-1 text-xs text-rose-600">{errors.phone}</p>
                )}
              </div>

              <div className="sm:col-span-2">
                <label
                  htmlFor="address"
                  className="block text-xs font-semibold uppercase tracking-wide text-slate-600"
                >
                  Street Address
                </label>
                <input
                  id="address"
                  type="text"
                  value={form.address}
                  onChange={(e) => handleFieldChange('address', e.target.value)}
                  placeholder="42 MG Road, Indiranagar"
                  className={`mt-1.5 w-full rounded-xl border px-3.5 py-2.5 text-sm text-slate-900 focus:outline-none focus:ring-4 ${
                    errors.address
                      ? 'border-rose-400 focus:border-rose-500 focus:ring-rose-500/10'
                      : 'border-slate-200 focus:border-indigo-500 focus:ring-indigo-500/10'
                  }`}
                />
                {errors.address && (
                  <p className="mt-1 text-xs text-rose-600">{errors.address}</p>
                )}
              </div>

              <div>
                <label
                  htmlFor="city"
                  className="block text-xs font-semibold uppercase tracking-wide text-slate-600"
                >
                  City
                </label>
                <input
                  id="city"
                  type="text"
                  value={form.city}
                  onChange={(e) => handleFieldChange('city', e.target.value)}
                  placeholder="Bengaluru"
                  className={`mt-1.5 w-full rounded-xl border px-3.5 py-2.5 text-sm text-slate-900 focus:outline-none focus:ring-4 ${
                    errors.city
                      ? 'border-rose-400 focus:border-rose-500 focus:ring-rose-500/10'
                      : 'border-slate-200 focus:border-indigo-500 focus:ring-indigo-500/10'
                  }`}
                />
                {errors.city && (
                  <p className="mt-1 text-xs text-rose-600">{errors.city}</p>
                )}
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label
                    htmlFor="state"
                    className="block text-xs font-semibold uppercase tracking-wide text-slate-600"
                  >
                    State
                  </label>
                  <input
                    id="state"
                    type="text"
                    value={form.state}
                    onChange={(e) => handleFieldChange('state', e.target.value)}
                    placeholder="Karnataka"
                    className={`mt-1.5 w-full rounded-xl border px-3.5 py-2.5 text-sm text-slate-900 focus:outline-none focus:ring-4 ${
                      errors.state
                        ? 'border-rose-400 focus:border-rose-500 focus:ring-rose-500/10'
                        : 'border-slate-200 focus:border-indigo-500 focus:ring-indigo-500/10'
                    }`}
                  />
                  {errors.state && (
                    <p className="mt-1 text-xs text-rose-600">{errors.state}</p>
                  )}
                </div>

                <div>
                  <label
                    htmlFor="postalCode"
                    className="block text-xs font-semibold uppercase tracking-wide text-slate-600"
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
                    className={`mt-1.5 w-full rounded-xl border px-3.5 py-2.5 text-sm text-slate-900 focus:outline-none focus:ring-4 ${
                      errors.postalCode
                        ? 'border-rose-400 focus:border-rose-500 focus:ring-rose-500/10'
                        : 'border-slate-200 focus:border-indigo-500 focus:ring-indigo-500/10'
                    }`}
                  />
                  {errors.postalCode && (
                    <p className="mt-1 text-xs text-rose-600">
                      {errors.postalCode}
                    </p>
                  )}
                </div>
              </div>
            </div>
          </section>

          {/* Payment Method */}
          <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs">
            <h2 className="text-lg font-bold text-slate-900">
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
                    className={`rounded-xl border p-3.5 text-left transition ${
                      selected
                        ? 'border-indigo-600 bg-indigo-50/70 ring-2 ring-indigo-600/20'
                        : 'border-slate-200 bg-white hover:border-slate-300'
                    }`}
                  >
                    <div className="text-sm font-semibold text-slate-900">
                      {option.label}
                    </div>
                    <div className="mt-0.5 text-xs text-slate-500">
                      {option.hint}
                    </div>
                  </button>
                )
              })}
            </div>
          </section>
        </form>

        {/* Right: Order Summary */}
        <aside className="lg:col-span-5">
          <div className="sticky top-24 rounded-2xl border border-slate-200 bg-white p-6 shadow-xs">
            <h2 className="text-lg font-bold text-slate-900">
              Order Summary ({summary.itemCount} items)
            </h2>

            <ul className="mt-4 divide-y divide-slate-100">
              {items.map((item) => (
                <li key={item.id} className="flex items-center gap-3.5 py-3.5">
                  <div
                    className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br ${item.gradient || 'from-slate-100 to-slate-200'} text-2xl`}
                  >
                    {item.icon}
                  </div>

                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-semibold text-slate-900">
                      {item.name}
                    </p>
                    <p className="text-xs text-slate-500">
                      {formatINR(item.price)} each
                    </p>
                    {typeof item.stock === 'number' &&
                      item.quantity > item.stock && (
                        <p className="mt-0.5 text-xs font-medium text-amber-700">
                          {item.stock === 0
                            ? 'Out of stock'
                            : `Only ${item.stock} left in stock`}
                        </p>
                      )}
                  </div>

                  <div className="flex items-center gap-2">
                    <div className="inline-flex items-center rounded-lg border border-slate-200 bg-slate-50 p-0.5">
                      <button
                        type="button"
                        onClick={() => onDecrement(item.id)}
                        disabled={isSubmitting}
                        aria-label={`Decrease quantity of ${item.name}`}
                        className="flex h-6 w-6 items-center justify-center rounded text-slate-700 hover:bg-white disabled:opacity-50"
                      >
                        <MinusIcon className="h-3 w-3" />
                      </button>
                      <span className="min-w-[22px] text-center text-xs font-bold text-slate-900">
                        {item.quantity}
                      </span>
                      <button
                        type="button"
                        onClick={() => onIncrement(item.id)}
                        disabled={isSubmitting}
                        aria-label={`Increase quantity of ${item.name}`}
                        className="flex h-6 w-6 items-center justify-center rounded text-slate-700 hover:bg-white disabled:opacity-50"
                      >
                        <PlusIcon className="h-3 w-3" />
                      </button>
                    </div>

                    <button
                      type="button"
                      onClick={() => onRemove(item.id)}
                      disabled={isSubmitting}
                      aria-label={`Remove ${item.name}`}
                      className="rounded p-1 text-slate-400 hover:text-rose-600 disabled:opacity-50"
                    >
                      <TrashIcon className="h-4 w-4" />
                    </button>
                  </div>
                </li>
              ))}
            </ul>

            <dl className="mt-4 space-y-2.5 border-t border-slate-200 pt-4 text-sm">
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
                    <span className="font-semibold text-emerald-600">Free</span>
                  ) : (
                    formatINR(summary.shipping)
                  )}
                </dd>
              </div>
              <div className="flex justify-between border-t border-slate-200 pt-3 text-base font-extrabold text-slate-900">
                <dt>Total Payable</dt>
                <dd>{formatINR(summary.total)}</dd>
              </div>
            </dl>

            <button
              type="submit"
              form="checkout-form"
              disabled={isSubmitting}
              className="mt-6 flex w-full items-center justify-center gap-2 rounded-xl bg-indigo-600 px-5 py-3.5 text-sm font-semibold text-white shadow-sm transition hover:bg-indigo-700 disabled:cursor-not-allowed disabled:bg-indigo-400"
            >
              <BoltIcon className="h-4 w-4" />
              <span>
                {isSubmitting
                  ? 'Placing Order...'
                  : `Place Order · ${formatINR(summary.total)}`}
              </span>
            </button>

            <div className="mt-4 flex items-center justify-center gap-2 text-xs text-slate-500">
              <ShieldCheckIcon className="h-4 w-4 text-emerald-600" />
              <span>Saved transactionally via FastAPI &amp; PostgreSQL Outbox</span>
            </div>
          </div>
        </aside>
      </div>
    </main>
  )
}
