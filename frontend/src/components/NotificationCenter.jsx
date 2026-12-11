import { useEffect } from 'react'
import { NOTIFICATION_TYPES } from '../services/notificationsApi'
import { formatTimestamp } from '../utils/formatters'
import {
  BellIcon,
  CheckCircleIcon,
  CheckIcon,
  ClockIcon,
  CloseIcon,
  PackageIcon,
  RefreshIcon,
  TruckIcon,
  XCircleIcon,
} from './Icons'

const TYPE_META = {
  [NOTIFICATION_TYPES.ORDER_PLACED]: {
    label: 'Order Placed',
    icon: PackageIcon,
    tone: 'text-[var(--accent-highlight)] bg-[var(--accent-soft)] border-[var(--accent-border)]',
  },
  [NOTIFICATION_TYPES.ORDER_PROCESSING]: {
    label: 'Order Processing',
    icon: ClockIcon,
    tone: 'text-amber-300 bg-amber-500/12 border-amber-500/30',
  },
  [NOTIFICATION_TYPES.ORDER_SHIPPED]: {
    label: 'Order Shipped',
    icon: TruckIcon,
    tone: 'text-sky-300 bg-sky-500/12 border-sky-500/30',
  },
  [NOTIFICATION_TYPES.ORDER_DELIVERED]: {
    label: 'Order Delivered',
    icon: CheckCircleIcon,
    tone: 'text-emerald-300 bg-emerald-500/12 border-emerald-500/30',
  },
  [NOTIFICATION_TYPES.ORDER_CANCELLED]: {
    label: 'Order Cancelled',
    icon: XCircleIcon,
    tone: 'text-rose-300 bg-rose-500/12 border-rose-500/30',
  },
}

export default function NotificationCenter({
  isOpen,
  onClose,
  notifications,
  apiSupported,
  unavailableReason,
  isLoading,
  error,
  onRefresh,
  onMarkAsRead,
  onMarkAllAsRead,
  onNavigateOrders,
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

  const unreadCount = notifications.filter((item) => !item.is_read).length

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end"
      role="dialog"
      aria-modal="true"
      aria-label="Notification Centre"
    >
      {/* Backdrop */}
      <div
        className="fixed inset-0 bg-black/65 backdrop-blur-xs transition-opacity"
        onClick={onClose}
      />

      {/* Side Panel */}
      <aside className="relative z-10 flex h-full w-full max-w-md flex-col border-l border-[var(--border-subtle)] bg-[var(--bg-elevated)] shadow-[var(--shadow-drawer)]">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-[var(--border-subtle)] px-5 py-4">
          <div className="flex items-center gap-2.5">
            <BellIcon className="h-5 w-5 text-[var(--accent-highlight)]" />
            <h2 className="text-base font-bold text-[var(--text-primary)]">
              Notifications
            </h2>
            {unreadCount > 0 && (
              <span className="rounded-full bg-[var(--accent-soft)] px-2 py-0.5 text-[11px] font-semibold text-[var(--accent-highlight)] tabular-nums">
                {unreadCount} unread
              </span>
            )}
          </div>

          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={onRefresh}
              disabled={isLoading}
              aria-label="Refresh notifications"
              className="rounded-[var(--radius-sm)] p-1.5 text-[var(--text-muted)] transition hover:bg-[var(--bg-surface)] hover:text-[var(--text-primary)] disabled:opacity-40"
            >
              <RefreshIcon className={`h-4 w-4 ${isLoading ? 'animate-spin' : ''}`} />
            </button>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close notifications"
              className="rounded-[var(--radius-sm)] p-1.5 text-[var(--text-muted)] transition hover:bg-[var(--bg-surface)] hover:text-[var(--text-primary)]"
            >
              <CloseIcon className="h-5 w-5" />
            </button>
          </div>
        </div>

        {/* Mark All Read Toolbar (only when supported and unread exist) */}
        {apiSupported && notifications.length > 0 && (
          <div className="flex items-center justify-between border-b border-[var(--border-subtle)] bg-[var(--bg-surface)]/50 px-5 py-2.5 text-xs">
            <span className="text-[var(--text-muted)]">
              {notifications.length} total
            </span>
            <button
              type="button"
              onClick={onMarkAllAsRead}
              disabled={unreadCount === 0}
              className="inline-flex items-center gap-1 font-semibold text-[var(--accent-highlight)] transition hover:underline disabled:cursor-not-allowed disabled:opacity-40 disabled:no-underline"
            >
              <CheckIcon className="h-3.5 w-3.5" />
              <span>Mark all as read</span>
            </button>
          </div>
        )}

        {/* Body */}
        <div className="flex-1 overflow-y-auto px-5 py-4">
          {isLoading && notifications.length === 0 ? (
            <div className="space-y-3 animate-pulse">
              {Array.from({ length: 3 }).map((_, idx) => (
                <div
                  key={idx}
                  className="h-20 rounded-[var(--radius-lg)] border border-[var(--border-subtle)] bg-[var(--bg-surface)]"
                />
              ))}
            </div>
          ) : error ? (
            <div className="rounded-[var(--radius-lg)] border border-rose-500/30 bg-rose-500/10 p-5 text-sm text-rose-200">
              <p className="font-semibold">Unable to load notifications</p>
              <p className="mt-1 text-xs text-rose-300">{error}</p>
              <button
                type="button"
                onClick={onRefresh}
                className="mt-3 rounded-[var(--radius-sm)] bg-rose-500 px-3 py-1.5 text-xs font-semibold text-white hover:bg-rose-400"
              >
                Retry
              </button>
            </div>
          ) : !apiSupported ? (
            <div className="flex h-full flex-col items-center justify-center py-10 text-center">
              <div className="flex h-14 w-14 items-center justify-center rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-muted)]">
                <BellIcon className="h-6 w-6" />
              </div>
              <h3 className="mt-4 text-base font-bold text-[var(--text-primary)]">
                Customer Notification Feed Unavailable
              </h3>
              <p className="mt-2 max-w-xs text-xs leading-relaxed text-[var(--text-secondary)]">
                {unavailableReason ||
                  'FastAPI does not yet expose customer-facing notification endpoints.'}
              </p>

              <div className="mt-5 w-full rounded-[var(--radius-lg)] border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-4 text-left text-[11px] text-[var(--text-secondary)]">
                <p className="font-semibold text-[var(--text-primary)]">
                  Verified Backend Architecture
                </p>
                <ul className="mt-2 space-y-1.5 list-disc pl-4 text-[var(--text-muted)]">
                  <li>
                    <code className="text-[var(--text-secondary)]">notification_logs</code>{' '}
                    records Kafka <code className="text-[var(--text-secondary)]">orders</code> events internally.
                  </li>
                  <li>
                    Missing REST APIs:{' '}
                    <code className="text-[var(--accent-highlight)]">GET /notifications</code>,{' '}
                    <code className="text-[var(--accent-highlight)]">PATCH /notifications/&#123;id&#125;/read</code>.
                  </li>
                </ul>
              </div>

              <button
                type="button"
                onClick={() => {
                  onClose()
                  onNavigateOrders()
                }}
                className="mt-5 rounded-[var(--radius-md)] border border-[var(--border-default)] bg-[var(--bg-surface)] px-4 py-2 text-xs font-semibold text-[var(--text-primary)] transition hover:bg-[var(--bg-surface-hover)]"
              >
                View Order History Instead
              </button>
            </div>
          ) : notifications.length === 0 ? (
            <div className="flex h-full flex-col items-center justify-center py-12 text-center">
              <div className="flex h-14 w-14 items-center justify-center rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-muted)]">
                <BellIcon className="h-6 w-6" />
              </div>
              <h3 className="mt-4 text-base font-bold text-[var(--text-primary)]">
                No notifications yet
              </h3>
              <p className="mt-1.5 max-w-xs text-xs leading-relaxed text-[var(--text-secondary)]">
                Order placement, shipping, and delivery updates will appear here
                as your orders progress.
              </p>
            </div>
          ) : (
            <ul className="space-y-2.5">
              {notifications.map((item) => {
                const meta =
                  TYPE_META[item.notification_type] ||
                  TYPE_META[NOTIFICATION_TYPES.ORDER_PLACED]
                const IconComponent = meta.icon

                return (
                  <li
                    key={item.id}
                    className={`rounded-[var(--radius-lg)] border p-4 transition ${
                      item.is_read
                        ? 'border-[var(--border-subtle)] bg-[var(--bg-canvas)]/50 opacity-75'
                        : 'border-[var(--border-default)] bg-[var(--bg-surface)]'
                    }`}
                  >
                    <div className="flex items-start gap-3">
                      <div
                        className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-[var(--radius-md)] border ${meta.tone}`}
                      >
                        <IconComponent className="h-4 w-4" />
                      </div>

                      <div className="min-w-0 flex-1">
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-xs font-bold text-[var(--text-primary)]">
                            {item.title || meta.label}
                          </span>
                          {!item.is_read && (
                            <span
                              className="h-2 w-2 shrink-0 rounded-full bg-[var(--accent-primary)]"
                              aria-label="Unread"
                            />
                          )}
                        </div>

                        <p className="mt-1 text-xs leading-relaxed text-[var(--text-secondary)]">
                          {item.message ||
                            (item.order_id
                              ? `Order ${item.order_id} status update.`
                              : 'Order status notification.')}
                        </p>

                        <div className="mt-2.5 flex items-center justify-between gap-2 text-[11px] text-[var(--text-muted)]">
                          <span>{formatTimestamp(item.created_at)}</span>
                          {!item.is_read && (
                            <button
                              type="button"
                              onClick={() => onMarkAsRead(item.id)}
                              className="font-semibold text-[var(--accent-highlight)] hover:underline"
                            >
                              Mark read
                            </button>
                          )}
                        </div>
                      </div>
                    </div>
                  </li>
                )
              })}
            </ul>
          )}
        </div>
      </aside>
    </div>
  )
}
