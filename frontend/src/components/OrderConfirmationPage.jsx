import { formatINR, formatTimestamp } from '../utils/formatters'
import {
  ArrowRightIcon,
  BoltIcon,
  CheckCircleIcon,
  TruckIcon,
} from './Icons'

const PAYMENT_LABELS = {
  upi: 'UPI / Instant Pay',
  card: 'Credit / Debit Card',
  cod: 'Cash on Delivery',
}

export default function OrderConfirmationPage({
  confirmation,
  onContinueShopping,
}) {
  if (!confirmation) return null

  const { customer, orders, totals } = confirmation

  return (
    <main className="mx-auto max-w-4xl px-4 py-10 sm:px-6 sm:py-14 lg:px-8">
      {/* Success Banner */}
      <div className="overflow-hidden rounded-3xl border border-emerald-200 bg-white shadow-sm">
        <div className="bg-gradient-to-r from-emerald-600 to-teal-600 px-6 py-8 text-white sm:px-8">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-start gap-4">
              <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-white/15 backdrop-blur-sm">
                <CheckCircleIcon className="h-7 w-7 text-white" />
              </div>
              <div>
                <span className="inline-flex items-center gap-1.5 rounded-full bg-white/15 px-3 py-0.5 text-xs font-semibold">
                  <BoltIcon className="h-3.5 w-3.5" />
                  Order Saved
                </span>
                <h1 className="mt-2 text-2xl font-extrabold sm:text-3xl">
                  Thank you, {customer.fullName}!
                </h1>
                <p className="mt-1 text-sm text-emerald-50">
                  {orders.length === 1
                    ? 'Your order has been saved in PostgreSQL and queued in the outbox for processing.'
                    : `All ${orders.length} line-item orders have been saved in PostgreSQL and queued in the outbox for processing.`}
                </p>
              </div>
            </div>

            <div className="rounded-2xl bg-white/10 px-4 py-3 text-left sm:text-right">
              <div className="text-xs font-medium text-emerald-100">
                Total Amount
              </div>
              <div className="text-2xl font-extrabold">
                {formatINR(totals.total)}
              </div>
            </div>
          </div>
        </div>

        {/* Shipping & Payment Details */}
        <div className="grid gap-6 border-b border-slate-200 bg-slate-50/70 px-6 py-6 sm:grid-cols-2 sm:px-8">
          <div>
            <h2 className="text-xs font-bold uppercase tracking-wider text-slate-500">
              Delivery Address
            </h2>
            <p className="mt-2 text-sm font-semibold text-slate-900">
              {customer.fullName}
            </p>
            <p className="mt-0.5 text-sm text-slate-600">{customer.address}</p>
            <p className="text-sm text-slate-600">
              {customer.city}, {customer.state} - {customer.postalCode}
            </p>
            <p className="mt-1 text-xs text-slate-500">
              {customer.email} · {customer.phone}
            </p>
          </div>

          <div>
            <h2 className="text-xs font-bold uppercase tracking-wider text-slate-500">
              Fulfillment &amp; Payment
            </h2>
            <div className="mt-2 space-y-1.5 text-sm text-slate-700">
              <p>
                <span className="font-medium text-slate-500">Method: </span>
                <span className="font-semibold text-slate-900">
                  {PAYMENT_LABELS[customer.paymentMethod] || customer.paymentMethod}
                </span>
              </p>
              <p>
                <span className="font-medium text-slate-500">Shipping: </span>
                <span className="font-semibold text-slate-900">
                  {totals.shipping === 0 ? 'Free Express' : formatINR(totals.shipping)}
                </span>
              </p>
              <p className="inline-flex items-center gap-1.5 text-xs font-medium text-emerald-700 pt-1">
                <TruckIcon className="h-4 w-4" />
                <span>Estimated dispatch within 24 hours</span>
              </p>
            </div>
          </div>
        </div>

        {/* Confirmed Orders */}
        <div className="px-6 py-6 sm:px-8">
          <h2 className="text-base font-bold text-slate-900">
            Order Details ({orders.length})
          </h2>

          <ul className="mt-4 space-y-3">
            {orders.map((order) => {
              const unitPrice =
                typeof order.price === 'number'
                  ? order.price
                  : order.quantity
                    ? order.total / order.quantity
                    : 0

              return (
                <li
                  key={order.order_id || order.event_id}
                  className="flex flex-col gap-3 rounded-2xl border border-slate-200 bg-white p-4 sm:flex-row sm:items-center sm:justify-between"
                >
                  <div className="flex items-start gap-3.5">
                    <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-slate-100 text-2xl">
                      {order.icon || '📦'}
                    </div>
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-mono text-xs font-bold text-indigo-700 bg-indigo-50 px-2 py-0.5 rounded-md">
                          {order.order_id}
                        </span>
                        <span className="text-sm font-bold text-slate-900">
                          {order.product}
                        </span>
                      </div>
                      <p className="mt-1 text-xs text-slate-500">
                        Qty:{' '}
                        <strong className="text-slate-700">
                          {order.quantity}
                        </strong>{' '}
                        × {formatINR(unitPrice)} · Placed{' '}
                        {formatTimestamp(order.created_at)}
                      </p>
                      <p className="mt-1 font-mono text-[11px] text-slate-400 break-all">
                        event_id: {order.event_id}
                      </p>
                    </div>
                  </div>

                  <div className="text-left sm:text-right shrink-0">
                    <div className="text-base font-extrabold text-slate-900">
                      {formatINR(order.total)}
                    </div>
                    <div className="mt-1 flex flex-wrap items-center gap-1.5 sm:justify-end">
                      <span className="inline-flex rounded-full bg-emerald-50 px-2 py-0.5 text-[11px] font-semibold capitalize text-emerald-700">
                        Status: {order.status || 'processed'}
                      </span>
                      {order.event_status && (
                        <span className="inline-flex rounded-full bg-slate-100 px-2 py-0.5 text-[11px] font-medium capitalize text-slate-600">
                          Outbox: {order.event_status}
                        </span>
                      )}
                    </div>
                  </div>
                </li>
              )
            })}
          </ul>

          {/* Action */}
          <div className="mt-8 flex flex-col items-center justify-between gap-4 border-t border-slate-100 pt-6 sm:flex-row">
            <p className="text-xs text-slate-500">
              Keep your Order IDs above for tracking and support.
            </p>
            <button
              type="button"
              onClick={onContinueShopping}
              className="inline-flex w-full sm:w-auto items-center justify-center gap-2 rounded-xl bg-slate-900 px-6 py-3 text-sm font-semibold text-white transition hover:bg-slate-800"
            >
              <span>Continue Shopping</span>
              <ArrowRightIcon className="h-4 w-4" />
            </button>
          </div>
        </div>
      </div>
    </main>
  )
}
