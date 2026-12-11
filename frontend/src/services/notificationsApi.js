import { ApiError } from './ordersApi'

const RAW_API_BASE = import.meta.env.VITE_API_BASE_URL || '/api'
const API_BASE = RAW_API_BASE.replace(/\/+$/, '')

/**
 * Customer-facing notification types aligned with order lifecycle.
 */
export const NOTIFICATION_TYPES = {
  ORDER_PLACED: 'order_placed',
  ORDER_PROCESSING: 'order_processing',
  ORDER_SHIPPED: 'order_shipped',
  ORDER_DELIVERED: 'order_delivered',
  ORDER_CANCELLED: 'order_cancelled',
}

/**
 * Expected backend API contract for customer-facing notifications.
 *
 * Current Backend Gap (verified in backend/main.py and backend/models.py):
 * - `notification_logs` table exists in PostgreSQL (`id`, `event_id`, `order_id`,
 *   `notification_type`, `status`, `created_at`) and is populated by
 *   `notification_service.py` from the Kafka `orders` topic.
 * - However, `backend/main.py` does NOT expose any `/notifications` REST endpoints
 *   and `NotificationLog` has no `is_read` / `read_at` or `message` columns.
 *
 * Expected endpoints once implemented on FastAPI:
 * - GET    /notifications              -> Array<{ id, event_id, order_id, notification_type, title?, message?, status, is_read, created_at }>
 * - PATCH  /notifications/{id}/read    -> { id, is_read: true, read_at }
 * - POST   /notifications/read-all     -> { updated_count }
 */
export const EXPECTED_NOTIFICATION_API_CONTRACT = {
  listEndpoint: 'GET /notifications',
  markReadEndpoint: 'PATCH /notifications/{id}/read',
  markAllReadEndpoint: 'POST /notifications/read-all',
  missingBackendFields: ['is_read', 'read_at', 'title', 'message'],
}

function normalizeNotification(raw) {
  return {
    id: raw.id ?? raw.event_id,
    event_id: raw.event_id || null,
    order_id: raw.order_id || null,
    notification_type: raw.notification_type || NOTIFICATION_TYPES.ORDER_PLACED,
    title: raw.title || null,
    message: raw.message || null,
    status: raw.status || 'sent',
    is_read: Boolean(raw.is_read),
    read_at: raw.read_at || null,
    created_at: raw.created_at || null,
  }
}

/**
 * Attempt to fetch customer notifications from FastAPI if `/notifications` exists.
 * Returns { supported: boolean, notifications: Array, reason: string | null }.
 * Never fabricates notifications when the endpoint is absent (404/405).
 */
export async function fetchNotifications() {
  let response
  try {
    response = await fetch(`${API_BASE}/notifications`)
  } catch {
    throw new ApiError(
      'Unable to reach the ShopStream notification API.',
      0
    )
  }

  if (response.status === 404 || response.status === 405 || response.status === 501) {
    return {
      supported: false,
      notifications: [],
      reason:
        'Backend endpoint GET /notifications is not implemented yet. Notifications are currently logged internally in PostgreSQL (notification_logs) by the Kafka consumer.',
    }
  }

  let data = null
  try {
    data = await response.json()
  } catch {
    data = null
  }

  if (!response.ok) {
    throw new ApiError(
      data?.detail || `Failed to load notifications (${response.status})`,
      response.status,
      data
    )
  }

  const list = Array.isArray(data)
    ? data
    : Array.isArray(data?.notifications)
      ? data.notifications
      : []

  return {
    supported: true,
    notifications: list.map(normalizeNotification),
    reason: null,
  }
}

/**
 * Mark a single notification as read (PATCH /notifications/{id}/read).
 */
export async function markNotificationAsRead(notificationId) {
  const response = await fetch(
    `${API_BASE}/notifications/${encodeURIComponent(notificationId)}/read`,
    { method: 'PATCH' }
  )

  if (!response.ok) {
    throw new ApiError(
      `Unable to mark notification as read (${response.status})`,
      response.status
    )
  }

  return response.json().catch(() => ({ id: notificationId, is_read: true }))
}

/**
 * Mark all notifications as read (POST /notifications/read-all).
 */
export async function markAllNotificationsAsRead() {
  const response = await fetch(`${API_BASE}/notifications/read-all`, {
    method: 'POST',
  })

  if (!response.ok) {
    throw new ApiError(
      `Unable to mark all notifications as read (${response.status})`,
      response.status
    )
  }

  return response.json().catch(() => ({ ok: true }))
}
