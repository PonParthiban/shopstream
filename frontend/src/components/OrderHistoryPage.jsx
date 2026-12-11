import { useCallback, useEffect, useMemo, useState } from 'react'
import { fetchOrderById, fetchOrders } from '../services/ordersApi'
import { formatINR, formatTimestamp } from '../utils/formatters'
import { resolveProductImage } from '../utils/productMedia'
import {
  AlertTriangleIcon,
  ArrowLeftIcon,
  CheckCircleIcon,
  ClockIcon,
  PackageIcon,
  ReceiptIcon,
  RefreshIcon,
  SearchIcon,
  TruckIcon,
  XCircleIcon,
} from './Icons'
import Badge from './ui/Badge'
import Button from './ui/Button'
import StateCard from './ui/StateCard'

const STATUS_FILTERS = [
  'All',
  'processed',
  'shipped',
  'delivered',
  'cancelled',
  'rejected',
]

function getStatusVariant(status) {
  switch ((status || '').toLowerCase()) {
    case 'delivered':
      return 'success'
    case 'shipped':
      return 'accent'
    case 'processed':
      return 'neutral'
    case 'cancelled':
    case 'rejected':
      return 'danger'
    default:
      return 'neutral'
  }
}

const TIMELINE_STEPS = [
  { key: 'placed', label: 'Order Placed', detail: 'Recorded in PostgreSQL' },
  { key: 'processed', label: 'Processed', detail: 'Stock locked & outbox queued' },
  { key: 'shipped', label: 'Shipped', detail: 'Dispatched from fulfillment' },
  { key: 'delivered', label: 'Delivered', detail: 'Completed' },
]

function getActiveStepIndex(status) {
  switch ((status || '').toLowerCase()) {
    case 'delivered':
      return 3
    case 'shipped':
      return 2
    case 'processed':
      return 1
    default:
      return 0
  }
}

export default function OrderHistoryPage({ onBackToStore }) {
  const [orders, setOrders] = useState([])
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState('')
  const [searchQuery, setSearchQuery] = useState('')
  const [statusFilter, setStatusFilter] = useState('All')
  const [selectedOrder, setSelectedOrder] = useState(null)
  const [detailLoading, setDetailLoading] = useState(false)

  const loadOrders = useCallback(async () => {
    setIsLoading(true)
    setError('')
    try {
      const data = await fetchOrders()
      setOrders(data)
      setSelectedOrder((prev) => {
        if (!prev) return data[0] || null
        return data.find((o) => o.order_id === prev.order_id) || data[0] || null
      })
    } catch (err) {
      setError(
        err?.message || 'Unable to load order history from the FastAPI backend.'
      )
    } finally {
      setIsLoading(false)
    }
  }, [])

  useEffect(() => {
    let active = true

    fetchOrders()
      .then((data) => {
        if (!active) return
        setOrders(data)
        setSelectedOrder((prev) => {
          if (!prev) return data[0] || null
          return data.find((o) => o.order_id === prev.order_id) || data[0] || null
        })
      })
      .catch((err) => {
        if (!active) return
        setError(
          err?.message || 'Unable to load order history from the FastAPI backend.'
        )
      })
      .finally(() => {
        if (active) setIsLoading(false)
      })

    return () => {
      active = false
    }
  }, [])

  const handleSelectOrder = async (order) => {
    setSelectedOrder(order)
    setDetailLoading(true)
    try {
      const fresh = await fetchOrderById(order.order_id)
      if (fresh) {
        setSelectedOrder(fresh)
      }
    } catch {
      // Keep list record if single lookup fails transiently
    } finally {
      setDetailLoading(false)
    }
  }

  const filteredOrders = useMemo(() => {
    const query = searchQuery.trim().toLowerCase()
    return orders.filter((order) => {
      const matchesStatus =
        statusFilter === 'All' ||
        (order.status || '').toLowerCase() === statusFilter
      if (!matchesStatus) return false
      if (!query) return true
      return (
        (order.order_id || '').toLowerCase().includes(query) ||
        (order.product || '').toLowerCase().includes(query) ||
        (order.event_id || '').toLowerCase().includes(query)
      )
    })
  }, [orders, searchQuery, statusFilter])

  const isTerminalNegative =
    selectedOrder &&
    ['cancelled', 'rejected'].includes((selectedOrder.status || '').toLowerCase())

  return (
    <main className="mx-auto max-w-7xl px-4 py-8 sm:px-6 sm:py-10 lg:px-8">
      {/* Header */}
      <div className="mb-8 flex flex-col gap-4 border-b border-[var(--border-subtle)] pb-6 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <button
            type="button"
            onClick={onBackToStore}
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-[var(--accent-highlight)] hover:underline"
          >
            <ArrowLeftIcon className="h-3.5 w-3.5" />
            <span>Back to Storefront</span>
          </button>
          <h1 className="mt-2 text-2xl font-extrabold tracking-tight text-[var(--text-primary)] sm:text-3xl">
            Order History &amp; Tracking
          </h1>
          <p className="mt-1 text-sm text-[var(--text-secondary)]">
            Live order records retrieved from FastAPI (<code className="text-[var(--accent-highlight)]">GET /orders</code>).
          </p>
        </div>

        <Button
          variant="secondary"
          size="sm"
          onClick={loadOrders}
          disabled={isLoading}
        >
          <RefreshIcon className={`h-3.5 w-3.5 ${isLoading ? 'animate-spin' : ''}`} />
          <span>Refresh Orders</span>
        </Button>
      </div>

      {isLoading && orders.length === 0 ? (
        <div className="grid gap-6 lg:grid-cols-12 animate-pulse">
          <div className="space-y-3 lg:col-span-5">
            {Array.from({ length: 4 }).map((_, i) => (
              <div
                key={i}
                className="h-24 rounded-[var(--radius-lg)] bg-[var(--bg-elevated)] border border-[var(--border-subtle)]"
              />
            ))}
          </div>
          <div className="h-80 rounded-[var(--radius-xl)] bg-[var(--bg-elevated)] border border-[var(--border-subtle)] lg:col-span-7" />
        </div>
      ) : error && orders.length === 0 ? (
        <StateCard
          tone="error"
          role="alert"
          icon={<AlertTriangleIcon className="h-6 w-6" />}
          title="Unable to Load Orders"
          description={error}
          actionLabel="Retry"
          onAction={loadOrders}
        />
      ) : orders.length === 0 ? (
        <StateCard
          icon={<ReceiptIcon className="h-6 w-6" />}
          title="No orders placed yet"
          description="Once you place an order through checkout, your order receipts and live backend statuses will appear here."
          actionLabel="Explore Catalog"
          onAction={onBackToStore}
        />
      ) : (
        <div className="grid gap-8 lg:grid-cols-12">
          {/* Left: Filter & Order List */}
          <div className="space-y-4 lg:col-span-5">
            <div className="relative">
              <SearchIcon className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--text-muted)]" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search by Order ID or product..."
                aria-label="Search orders"
                className="h-10 w-full rounded-[var(--radius-md)] border border-[var(--border-subtle)] bg-[var(--bg-elevated)] pl-10 pr-3 text-sm text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:border-[var(--accent-primary)] focus:outline-none"
              />
            </div>

            <div className="no-scrollbar flex items-center gap-1.5 overflow-x-auto pb-1">
              {STATUS_FILTERS.map((status) => {
                const active = statusFilter === status
                return (
                  <button
                    key={status}
                    type="button"
                    onClick={() => setStatusFilter(status)}
                    className={`shrink-0 rounded-full px-3 py-1 text-xs font-semibold capitalize transition ${
                      active
                        ? 'bg-[var(--accent-primary)] text-white'
                        : 'border border-[var(--border-subtle)] bg-[var(--bg-elevated)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                    }`}
                  >
                    {status}
                  </button>
                )
              })}
            </div>

            {filteredOrders.length === 0 ? (
              <StateCard
                icon={<SearchIcon className="h-5 w-5" />}
                title="No matching orders"
                description="Try clearing your search or status filter."
                actionLabel="Reset Filter"
                onAction={() => {
                  setSearchQuery('')
                  setStatusFilter('All')
                }}
              />
            ) : (
              <ul className="space-y-2.5">
                {filteredOrders.map((order) => {
                  const selected = selectedOrder?.order_id === order.order_id
                  return (
                    <li key={order.order_id || order.id}>
                      <button
                        type="button"
                        onClick={() => handleSelectOrder(order)}
                        className={`w-full rounded-[var(--radius-lg)] border p-4 text-left transition ${
                          selected
                            ? 'border-[var(--accent-primary)] bg-[var(--bg-surface)] ring-1 ring-[var(--accent-primary)]'
                            : 'border-[var(--border-subtle)] bg-[var(--bg-elevated)] hover:border-[var(--border-default)] hover:bg-[var(--bg-surface)]/70'
                        }`}
                      >
                        <div className="flex items-start justify-between gap-2">
                          <div className="min-w-0">
                            <span className="font-mono text-xs font-bold text-[var(--accent-highlight)]">
                              {order.order_id}
                            </span>
                            <h3 className="mt-0.5 truncate text-sm font-semibold text-[var(--text-primary)]">
                              {order.product}
                            </h3>
                          </div>
                          <Badge
                            variant={getStatusVariant(order.status)}
                            className="capitalize shrink-0"
                          >
                            {order.status}
                          </Badge>
                        </div>

                        <div className="mt-2.5 flex items-center justify-between text-xs text-[var(--text-secondary)] tabular-nums">
                          <span>
                            Qty {order.quantity} · {formatTimestamp(order.created_at)}
                          </span>
                          <span className="font-bold text-[var(--text-primary)]">
                            {formatINR(order.total)}
                          </span>
                        </div>
                      </button>
                    </li>
                  )
                })}
              </ul>
            )}
          </div>

          {/* Right: Order Detail & Honest Status Timeline */}
          <div className="lg:col-span-7">
            {selectedOrder ? (
              <section className="sticky top-24 rounded-[var(--radius-xl)] border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-6 shadow-[var(--shadow-card)]">
                <div className="flex flex-wrap items-start justify-between gap-4 border-b border-[var(--border-subtle)] pb-5">
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="rounded-md border border-[var(--accent-border)] bg-[var(--accent-soft)] px-2.5 py-0.5 font-mono text-xs font-bold text-[var(--accent-highlight)]">
                        {selectedOrder.order_id}
                      </span>
                      {detailLoading && (
                        <span className="text-[11px] text-[var(--text-muted)]">
                          Syncing...
                        </span>
                      )}
                    </div>
                    <h2 className="mt-2 text-xl font-bold text-[var(--text-primary)]">
                      {selectedOrder.product}
                    </h2>
                    <p className="mt-1 flex items-center gap-1.5 text-xs text-[var(--text-muted)]">
                      <ClockIcon className="h-3.5 w-3.5" />
                      <span>Placed {formatTimestamp(selectedOrder.created_at)}</span>
                    </p>
                  </div>

                  <div className="text-left sm:text-right">
                    <Badge
                      variant={getStatusVariant(selectedOrder.status)}
                      className="capitalize"
                    >
                      {selectedOrder.status}
                    </Badge>
                    <p className="mt-2 text-xl font-extrabold text-[var(--text-primary)] tabular-nums">
                      {formatINR(selectedOrder.total)}
                    </p>
                  </div>
                </div>

                {/* Product Breakdown */}
                <div className="mt-5 flex items-center gap-4 rounded-[var(--radius-lg)] border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-4">
                  <div className="h-16 w-20 shrink-0 overflow-hidden rounded-[var(--radius-md)] border border-[var(--border-subtle)] bg-[#111318]">
                    <img
                      src={resolveProductImage({ name: selectedOrder.product })}
                      alt={selectedOrder.product}
                      className="h-full w-full object-cover"
                    />
                  </div>
                  <div className="min-w-0 flex-1 text-xs space-y-1">
                    <p className="text-sm font-semibold text-[var(--text-primary)]">
                      {selectedOrder.product}
                    </p>
                    <p className="text-[var(--text-secondary)] tabular-nums">
                      Unit Price: {formatINR(selectedOrder.price)} × Quantity:{' '}
                      {selectedOrder.quantity}
                    </p>
                    {selectedOrder.product_id && (
                      <p className="font-mono text-[11px] text-[var(--text-muted)]">
                        product_id: #{selectedOrder.product_id}
                      </p>
                    )}
                  </div>
                </div>

                {/* Order Status Timeline */}
                <div className="mt-6">
                  <h3 className="text-xs font-semibold uppercase tracking-wider text-[var(--text-muted)]">
                    Order Status Timeline
                  </h3>

                  {isTerminalNegative ? (
                    <div className="mt-3 flex items-start gap-3 rounded-[var(--radius-lg)] border border-rose-500/30 bg-rose-500/10 p-4 text-sm text-rose-200">
                      <XCircleIcon className="h-5 w-5 shrink-0 text-rose-400" />
                      <div>
                        <p className="font-semibold capitalize">
                          Order {selectedOrder.status}
                        </p>
                        <p className="mt-0.5 text-xs text-rose-300">
                          {selectedOrder.status === 'rejected'
                            ? 'This order was rejected during stock validation.'
                            : 'This order has been cancelled.'}
                        </p>
                      </div>
                    </div>
                  ) : (
                    <ol className="mt-4 space-y-4">
                      {TIMELINE_STEPS.map((step, index) => {
                        const activeIndex = getActiveStepIndex(
                          selectedOrder.status
                        )
                        const completed = index <= activeIndex
                        const isCurrent = index === activeIndex

                        return (
                          <li key={step.key} className="flex items-start gap-3.5">
                            <div
                              className={`mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-full border ${
                                completed
                                  ? 'border-emerald-500/40 bg-emerald-500/15 text-emerald-400'
                                  : 'border-[var(--border-default)] bg-[var(--bg-surface)] text-[var(--text-muted)]'
                              }`}
                            >
                              {step.key === 'shipped' ? (
                                <TruckIcon className="h-3.5 w-3.5" />
                              ) : step.key === 'placed' ? (
                                <PackageIcon className="h-3.5 w-3.5" />
                              ) : (
                                <CheckCircleIcon className="h-3.5 w-3.5" />
                              )}
                            </div>

                            <div className="flex-1">
                              <div className="flex items-center gap-2">
                                <span
                                  className={`text-sm font-semibold ${
                                    completed
                                      ? 'text-[var(--text-primary)]'
                                      : 'text-[var(--text-muted)]'
                                  }`}
                                >
                                  {step.label}
                                </span>
                                {isCurrent && (
                                  <Badge variant="accent">Current</Badge>
                                )}
                              </div>
                              <p className="text-xs text-[var(--text-secondary)]">
                                {index === 0 && selectedOrder.created_at
                                  ? `${step.detail} · ${formatTimestamp(selectedOrder.created_at)}`
                                  : step.detail}
                              </p>
                            </div>
                          </li>
                        )
                      })}
                    </ol>
                  )}

                  <p className="mt-4 rounded-[var(--radius-md)] border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3.5 py-2.5 text-[11px] leading-relaxed text-[var(--text-muted)]">
                    Status reflects the current <code className="text-[var(--text-secondary)]">orders.status</code>{' '}
                    column from FastAPI. Per-stage timestamps and carrier
                    tracking events are not yet provided by the backend.
                  </p>
                </div>

                {/* Metadata Footer */}
                <dl className="mt-6 space-y-2 border-t border-[var(--border-subtle)] pt-4 text-xs">
                  <div className="flex flex-wrap justify-between gap-2">
                    <dt className="text-[var(--text-muted)]">Event UUID</dt>
                    <dd className="font-mono text-[var(--text-secondary)] break-all">
                      {selectedOrder.event_id}
                    </dd>
                  </div>
                </dl>
              </section>
            ) : (
              <StateCard
                icon={<ReceiptIcon className="h-6 w-6" />}
                title="Select an order"
                description="Choose an order from the list to inspect its details and backend status."
              />
            )}
          </div>
        </div>
      )}
    </main>
  )
}
