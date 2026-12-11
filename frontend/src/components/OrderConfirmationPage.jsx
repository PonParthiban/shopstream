import { formatINR, formatTimestamp } from '../utils/formatters'
import { resolveProductImage } from '../utils/productMedia'
import {
  ArrowRightIcon,
  BoltIcon,
  CheckCircleIcon,
  ReceiptIcon,
  TruckIcon,
} from './Icons'
import Badge from './ui/Badge'
import Button from './ui/Button'

const PAYMENT_LABELS = {
  upi: 'UPI / Instant Pay',
  card: 'Credit / Debit Card',
  cod: 'Cash on Delivery',
}

export default function OrderConfirmationPage({
  confirmation,
  onContinueShopping,
  onViewOrderHistory,
  onTrackOrder,
}) {
  if (!confirmation) return null

  const { customer, orders, totals } = confirmation

  return (
    <main className="mx-auto max-w-4xl px-4 py-10 sm:px-6 sm:py-14 lg:px-8">
      <div className="overflow-hidden rounded-[var(--radius-xl)] border border-[var(--border-default)] bg-[var(--bg-elevated)] shadow-[var(--shadow-card)]">
        {/* Confirmation Header */}
        <div className="border-b border-[var(--border-subtle)] bg-[var(--bg-surface)] px-6 py-7 sm:px-8">
          <div className="flex flex-col gap-5 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-start gap-4">
              <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl border border-emerald-500/30 bg-emerald-500/15 text-emerald-400">
                <CheckCircleIcon className="h-6 w-6" />
              </div>
              <div>
                <Badge variant="success">
                  <BoltIcon className="h-3 w-3" />
                  <span>Confirmed in PostgreSQL</span>
                </Badge>
                <h1 className="mt-2.5 text-2xl font-extrabold tracking-tight text-[var(--text-primary)] sm:text-3xl">
                  Thank you, {customer.fullName}
                </h1>
                <p className="mt-1 text-sm text-[var(--text-secondary)]">
                  {orders.length === 1
                    ? 'Your order has been persisted and queued in the transactional outbox.'
                    : `All ${orders.length} line-item orders have been persisted and queued in the transactional outbox.`}
                </p>
              </div>
            </div>

            <div className="rounded-[var(--radius-lg)] border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-5 py-3.5 text-left sm:text-right">
              <div className="text-[11px] font-semibold uppercase tracking-wider text-[var(--text-muted)]">
                Total Amount
              </div>
              <div className="mt-0.5 text-2xl font-extrabold text-[var(--text-primary)] tabular-nums">
                {formatINR(totals.total)}
              </div>
            </div>
          </div>
        </div>

        {/* Shipping & Payment Summary */}
        <div className="grid gap-6 border-b border-[var(--border-subtle)] bg-[var(--bg-canvas)]/40 px-6 py-6 sm:grid-cols-2 sm:px-8">
          <div>
            <h2 className="text-[11px] font-semibold uppercase tracking-wider text-[var(--text-muted)]">
              Delivery Address
            </h2>
            <p className="mt-2 text-sm font-semibold text-[var(--text-primary)]">
              {customer.fullName}
            </p>
            <p className="mt-0.5 text-sm text-[var(--text-secondary)]">
              {customer.address}
            </p>
            <p className="text-sm text-[var(--text-secondary)]">
              {customer.city}, {customer.state} - {customer.postalCode}
            </p>
            <p className="mt-1.5 text-xs text-[var(--text-muted)]">
              {customer.email} · {customer.phone}
            </p>
          </div>

          <div>
            <h2 className="text-[11px] font-semibold uppercase tracking-wider text-[var(--text-muted)]">
              Payment &amp; Shipping
            </h2>
            <div className="mt-2 space-y-1.5 text-sm text-[var(--text-secondary)]">
              <p>
                <span className="text-[var(--text-muted)]">Method: </span>
                <span className="font-semibold text-[var(--text-primary)]">
                  {PAYMENT_LABELS[customer.paymentMethod] || customer.paymentMethod}
                </span>
              </p>
              <p>
                <span className="text-[var(--text-muted)]">Shipping: </span>
                <span className="font-semibold text-[var(--text-primary)] tabular-nums">
                  {totals.shipping === 0
                    ? 'Free Express'
                    : formatINR(totals.shipping)}
                </span>
              </p>
              <p className="inline-flex items-center gap-1.5 pt-1 text-xs font-medium text-emerald-400">
                <TruckIcon className="h-4 w-4" />
                <span>Order events dispatched to Kafka outbox</span>
              </p>
            </div>
          </div>
        </div>

        {/* Confirmed Backend Orders */}
        <div className="px-6 py-6 sm:px-8">
          <h2 className="text-base font-bold text-[var(--text-primary)]">
            Backend Order Receipts ({orders.length})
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
                  className="flex flex-col gap-4 rounded-[var(--radius-lg)] border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-4 sm:flex-row sm:items-center sm:justify-between"
                >
                  <div className="flex items-start gap-3.5">
                    <div className="h-14 w-16 shrink-0 overflow-hidden rounded-[var(--radius-md)] border border-[var(--border-subtle)] bg-[#111318]">
                      <img
                        src={resolveProductImage({
                          name: order.product,
                          category: order.category,
                        })}
                        alt={order.product}
                        className="h-full w-full object-cover"
                      />
                    </div>
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="rounded-md border border-[var(--accent-border)] bg-[var(--accent-soft)] px-2 py-0.5 font-mono text-xs font-bold text-[var(--accent-highlight)]">
                          {order.order_id}
                        </span>
                        <span className="text-sm font-bold text-[var(--text-primary)]">
                          {order.product}
                        </span>
                      </div>
                      <p className="mt-1 text-xs text-[var(--text-secondary)] tabular-nums">
                        Qty:{' '}
                        <strong className="text-[var(--text-primary)]">
                          {order.quantity}
                        </strong>{' '}
                        × {formatINR(unitPrice)} · {formatTimestamp(order.created_at)}
                      </p>
                      <p className="mt-1 break-all font-mono text-[11px] text-[var(--text-muted)]">
                        event_id: {order.event_id}
                      </p>
                    </div>
                  </div>

                  <div className="shrink-0 text-left sm:text-right">
                    <div className="text-base font-extrabold text-[var(--text-primary)] tabular-nums">
                      {formatINR(order.total)}
                    </div>
                    <div className="mt-1.5 flex flex-wrap items-center gap-1.5 sm:justify-end">
                      <Badge variant="success" className="capitalize">
                        {order.status || 'processed'}
                      </Badge>
                      {order.event_status && (
                        <Badge variant="neutral" className="capitalize">
                          Outbox: {order.event_status}
                        </Badge>
                      )}
                      {order.order_id && onTrackOrder && (
                        <button
                          type="button"
                          onClick={() => onTrackOrder(order.order_id)}
                          className="ml-1 text-xs font-semibold text-[var(--accent-highlight)] hover:underline"
                        >
                          Track Order
                        </button>
                      )}
                    </div>
                  </div>
                </li>
              )
            })}
          </ul>

          <div className="mt-8 flex flex-col items-center justify-between gap-3 border-t border-[var(--border-subtle)] pt-6 sm:flex-row">
            <p className="text-xs text-[var(--text-muted)]">
              Use your Order IDs above to inspect live status in Order History.
            </p>
            <div className="flex w-full flex-col gap-2.5 sm:w-auto sm:flex-row">
              <Button variant="secondary" onClick={onViewOrderHistory}>
                <ReceiptIcon className="h-4 w-4" />
                <span>View Order History</span>
              </Button>
              <Button onClick={onContinueShopping}>
                <span>Continue Shopping</span>
                <ArrowRightIcon className="h-4 w-4" />
              </Button>
            </div>
          </div>
        </div>
      </div>
    </main>
  )
}
