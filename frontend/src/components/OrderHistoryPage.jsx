import { useCallback, useEffect, useMemo, useState } from 'react'
import { fetchOrders, fetchOrderTracking } from '../services/ordersApi'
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

const UPCOMING_STAGE_META = {
  shipped: {
    label: 'Shipped',
    description: 'Awaiting dispatch from fulfillment center',
  },
  delivered: {
    label: 'Delivered',
    description: 'Awaiting final delivery confirmation',
  },
}

function getUpcomingStages(currentStatus) {
  switch ((currentStatus || '').toLowerCase()) {
    case 'processed':
      return ['shipped', 'delivered']
    case 'shipped':
      return ['delivered']
    default:
      return []
  }
}

function formatStatusLabel(status) {
  if (!status) return 'Unknown'
  return status.charAt(0).toUpperCase() + status.slice(1)
}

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

function StageIcon({ status }) {
  switch ((status || '').toLowerCase()) {
    case 'shipped':
      return <TruckIcon className="h-3.5 w-3.5" />
    case 'cancelled':
    case 'rejected':
      return <XCircleIcon className="h-3.5 w-3.5" />
    case 'processed':
      return <PackageIcon className="h-3.5 w-3.5" />
    default:
      return <CheckCircleIcon className="h-3.5 w-3.5" />
  }
}

export default function OrderHistoryPage({
  initialOrderId = null,
  onSelectOrderId,
  onBackToStore,
}) {
  const [orders, setOrders] = useState([])
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState('')
  const [searchQuery, setSearchQuery] = useState('')
  const [statusFilter, setStatusFilter] = useState('All')
  const [selectedOrderId, setSelectedOrderId] = useState(initialOrderId)
  const [tracking, setTracking] = useState(null)
  const [trackingLoading, setTrackingLoading] = useState(false)
  const [trackingError, setTrackingError] = useState('')

  const activeOrderId = useMemo(() => {
    if (selectedOrderId && orders.some((o) => o.order_id === selectedOrderId)) {
      return selectedOrderId
    }
    if (initialOrderId && orders.some((o) => o.order_id === initialOrderId)) {
      return initialOrderId
    }
    return orders[0]?.order_id || null
  }, [orders, selectedOrderId, initialOrderId])

  const selectedOrder = useMemo(
    () => orders.find((o) => o.order_id === activeOrderId) || null,
    [orders, activeOrderId]
  )

  const loadTracking = useCallback(async (orderId) => {
    if (!orderId) {
      setTracking(null)
      return
    }
    setTrackingLoading(true)
    setTrackingError('')
    try {
      const data = await fetchOrderTracking(orderId)
      setTracking(data)
    } catch (err) {
      setTrackingError(
        err?.message || 'Unable to load tracking timeline from FastAPI.'
      )
      setTracking(null)
    } finally {
      setTrackingLoading(false)
    }
  }, [])

  const loadOrders = useCallback(async () => {
    setIsLoading(true)
    setError('')
    try {
      const data = await fetchOrders()
      setOrders(data)
      const targetId =
        (selectedOrderId && data.some((o) => o.order_id === selectedOrderId)
          ? selectedOrderId
          : initialOrderId && data.some((o) => o.order_id === initialOrderId)
            ? initialOrderId
            : data[0]?.order_id) || null
      if (targetId) {
        await loadTracking(targetId)
      }
    } catch (err) {
      setError(
        err?.message || 'Unable to load order history from the FastAPI backend.'
      )
    } finally {
      setIsLoading(false)
    }
  }, [selectedOrderId, initialOrderId, loadTracking])

  useEffect(() => {
    let active = true

    fetchOrders()
      .then((data) => {
        if (!active) return
        setOrders(data)
        const targetId =
          (initialOrderId && data.some((o) => o.order_id === initialOrderId)
            ? initialOrderId
            : data[0]?.order_id) || null
        if (targetId) {
          setSelectedOrderId(targetId)
          setTrackingLoading(true)
          fetchOrderTracking(targetId)
            .then((trackData) => {
              if (!active) return
              setTracking(trackData)
              setTrackingError('')
            })
            .catch((err) => {
              if (!active) return
              setTrackingError(
                err?.message || 'Unable to load tracking timeline.'
              )
            })
            .finally(() => {
              if (active) setTrackingLoading(false)
            })
        }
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
  }, [initialOrderId])

  const handleSelectOrder = (order) => {
    if (!order?.order_id) return
    setSelectedOrderId(order.order_id)
    onSelectOrderId?.(order.order_id)
    loadTracking(order.order_id)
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

  const currentStatus =
    tracking?.current_status || selectedOrder?.status || 'processed'
  const historyEntries = useMemo(
    () => (Array.isArray(tracking?.history) ? tracking.history : []),
    [tracking]
  )
  const upcomingStages = useMemo(
    () => getUpcomingStages(currentStatus),
    [currentStatus]
  )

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
            Live order records and chronological status history from FastAPI.
          </p>
        </div>

        <Button
          variant="secondary"
          size="sm"
          onClick={loadOrders}
          disabled={isLoading}
        >
          <RefreshIcon
            className={`h-3.5 w-3.5 ${isLoading ? 'animate-spin' : ''}`}
          />
          <span>Refresh Orders</span>
        </Button>
      </div>

      {isLoading && orders.length === 0 ? (
        <div className="grid gap-6 lg:grid-cols-12 animate-pulse">
          <div className="space-y-3 lg:col-span-5">
            {Array.from({ length: 4 }).map((_, i) => (
              <div
                key={i}
                className="h-24 rounded-[var(--radius-lg)] border border-[var(--border-subtle)] bg-[var(--bg-elevated)]"
              />
            ))}
          </div>
          <div className="h-96 rounded-[var(--radius-xl)] border border-[var(--border-subtle)] bg-[var(--bg-elevated)] lg:col-span-7" />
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
          description="Once you place an order through checkout, your order receipts and tracking timeline will appear here."
          actionLabel="Explore Catalog"
          onAction={onBackToStore}
        />
      ) : (
        <div className="grid gap-8 lg:grid-cols-12">
          {/* Left: Search, Filters & Order List */}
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
                  const selected = activeOrderId === order.order_id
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
                            className="shrink-0 capitalize"
                          >
                            {order.status}
                          </Badge>
                        </div>

                        <div className="mt-2.5 flex items-center justify-between text-xs text-[var(--text-secondary)] tabular-nums">
                          <span>
                            Qty {order.quantity} ·{' '}
                            {formatTimestamp(order.created_at)}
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

          {/* Right: Order Details & Persistent Chronological Tracking Timeline */}
          <div className="lg:col-span-7">
            {selectedOrder ? (
              <section className="sticky top-24 rounded-[var(--radius-xl)] border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-6 shadow-[var(--shadow-card)]">
                <div className="flex flex-wrap items-start justify-between gap-4 border-b border-[var(--border-subtle)] pb-5">
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="rounded-md border border-[var(--accent-border)] bg-[var(--accent-soft)] px-2.5 py-0.5 font-mono text-xs font-bold text-[var(--accent-highlight)]">
                        {selectedOrder.order_id}
                      </span>
                      {trackingLoading && (
                        <span className="text-[11px] text-[var(--text-muted)]">
                          Syncing tracking...
                        </span>
                      )}
                    </div>
                    <h2 className="mt-2 text-xl font-bold text-[var(--text-primary)]">
                      {selectedOrder.product}
                    </h2>
                    <p className="mt-1 flex items-center gap-1.5 text-xs text-[var(--text-muted)]">
                      <ClockIcon className="h-3.5 w-3.5" />
                      <span>
                        Placed{' '}
                        {formatTimestamp(
                          tracking?.created_at || selectedOrder.created_at
                        )}
                      </span>
                    </p>
                  </div>

                  <div className="text-left sm:text-right">
                    <Badge
                      variant={getStatusVariant(currentStatus)}
                      className="capitalize"
                    >
                      {currentStatus}
                    </Badge>
                    <p className="mt-2 text-xl font-extrabold text-[var(--text-primary)] tabular-nums">
                      {formatINR(selectedOrder.total)}
                    </p>
                  </div>
                </div>

                {/* Product Summary */}
                <div className="mt-5 flex items-center gap-4 rounded-[var(--radius-lg)] border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-4">
                  <div className="h-16 w-20 shrink-0 overflow-hidden rounded-[var(--radius-md)] border border-[var(--border-subtle)] bg-[#111318]">
                    <img
                      src={resolveProductImage({ name: selectedOrder.product })}
                      alt={selectedOrder.product}
                      className="h-full w-full object-cover"
                    />
                  </div>
                  <div className="min-w-0 flex-1 space-y-1 text-xs">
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

                {/* Estimated Delivery (shown ONLY if backend provides a valid date) */}
                {tracking?.estimated_delivery_date && (
                  <div className="mt-4 flex items-center justify-between rounded-[var(--radius-md)] border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-4 py-3 text-xs">
                    <span className="text-[var(--text-muted)]">
                      Estimated Delivery
                    </span>
                    <span className="font-semibold text-[var(--text-primary)]">
                      {formatTimestamp(tracking.estimated_delivery_date)}
                    </span>
                  </div>
                )}

                {/* Tracking Timeline */}
                <div className="mt-6">
                  <div className="flex items-center justify-between">
                    <h3 className="text-xs font-semibold uppercase tracking-wider text-[var(--text-muted)]">
                      Tracking History
                    </h3>
                    <button
                      type="button"
                      onClick={() => loadTracking(selectedOrder.order_id)}
                      disabled={trackingLoading}
                      className="inline-flex items-center gap-1 text-[11px] font-semibold text-[var(--accent-highlight)] hover:underline disabled:opacity-50"
                    >
                      <RefreshIcon
                        className={`h-3 w-3 ${trackingLoading ? 'animate-spin' : ''}`}
                      />
                      <span>Refresh</span>
                    </button>
                  </div>

                  {trackingLoading && historyEntries.length === 0 ? (
                    <div className="mt-4 space-y-3 animate-pulse">
                      <div className="h-12 rounded-[var(--radius-md)] bg-[var(--bg-surface)]" />
                      <div className="h-12 rounded-[var(--radius-md)] bg-[var(--bg-surface)]" />
                    </div>
                  ) : trackingError ? (
                    <div
                      role="alert"
                      className="mt-4 rounded-[var(--radius-lg)] border border-rose-500/30 bg-rose-500/10 p-4 text-xs text-rose-200"
                    >
                      <p className="font-semibold">{trackingError}</p>
                      <button
                        type="button"
                        onClick={() => loadTracking(selectedOrder.order_id)}
                        className="mt-2 font-semibold text-rose-100 underline"
                      >
                        Retry loading tracking
                      </button>
                    </div>
                  ) : (
                    <ol className="mt-4 space-y-4">
                      {/* Recorded chronological events from PostgreSQL */}
                      {historyEntries.map((entry, idx) => {
                        const isLastRecorded = idx === historyEntries.length - 1
                        const entryStatus = (entry.status || '').toLowerCase()
                        const isNegative =
                          entryStatus === 'cancelled' ||
                          entryStatus === 'rejected'
                        const isCurrent =
                          isLastRecorded &&
                          entryStatus === currentStatus.toLowerCase()

                        let circleClasses =
                          'border-emerald-500/40 bg-emerald-500/15 text-emerald-400'
                        if (isNegative) {
                          circleClasses =
                            'border-rose-500/40 bg-rose-500/15 text-rose-400'
                        } else if (isCurrent && entryStatus !== 'delivered') {
                          circleClasses =
                            'border-[var(--accent-border)] bg-[var(--accent-soft)] text-[var(--accent-highlight)] ring-2 ring-[var(--accent-primary)]/20'
                        }

                        return (
                          <li
                            key={`${entry.id}-${entry.status}-${idx}`}
                            className="flex items-start gap-3.5"
                          >
                            <div
                              className={`mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-full border ${circleClasses}`}
                            >
                              <StageIcon status={entry.status} />
                            </div>

                            <div className="min-w-0 flex-1">
                              <div className="flex flex-wrap items-center gap-2">
                                <span className="text-sm font-semibold text-[var(--text-primary)]">
                                  {formatStatusLabel(entry.status)}
                                </span>
                                {isCurrent ? (
                                  <Badge
                                    variant={
                                      isNegative
                                        ? 'danger'
                                        : entryStatus === 'delivered'
                                          ? 'success'
                                          : 'accent'
                                    }
                                  >
                                    Current
                                  </Badge>
                                ) : (
                                  <Badge variant="success">Completed</Badge>
                                )}
                              </div>
                              <p className="mt-0.5 text-xs text-[var(--text-secondary)]">
                                {entry.description}
                              </p>
                              <p className="mt-1 font-mono text-[11px] text-[var(--text-muted)]">
                                {formatTimestamp(entry.timestamp)}
                              </p>
                            </div>
                          </li>
                        )
                      })}

                      {/* Remaining unreached fulfillment stages */}
                      {upcomingStages.map((stage) => {
                        const meta = UPCOMING_STAGE_META[stage]
                        return (
                          <li
                            key={`upcoming-${stage}`}
                            className="flex items-start gap-3.5 opacity-60"
                          >
                            <div className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-full border border-[var(--border-default)] bg-[var(--bg-surface)] text-[var(--text-muted)]">
                              <StageIcon status={stage} />
                            </div>

                            <div className="min-w-0 flex-1">
                              <div className="flex items-center gap-2">
                                <span className="text-sm font-semibold text-[var(--text-muted)]">
                                  {meta.label}
                                </span>
                                <Badge variant="neutral">Upcoming</Badge>
                              </div>
                              <p className="mt-0.5 text-xs text-[var(--text-muted)]">
                                {meta.description}
                              </p>
                            </div>
                          </li>
                        )
                      })}
                    </ol>
                  )}
                </div>

                {/* Metadata Footer */}
                <dl className="mt-6 space-y-2 border-t border-[var(--border-subtle)] pt-4 text-xs">
                  <div className="flex flex-wrap justify-between gap-2">
                    <dt className="text-[var(--text-muted)]">Event UUID</dt>
                    <dd className="break-all font-mono text-[var(--text-secondary)]">
                      {selectedOrder.event_id}
                    </dd>
                  </div>
                </dl>
              </section>
            ) : (
              <StateCard
                icon={<ReceiptIcon className="h-6 w-6" />}
                title="Select an order"
                description="Choose an order from the list to inspect its details and tracking timeline."
              />
            )}
          </div>
        </div>
      )}
    </main>
  )
}
