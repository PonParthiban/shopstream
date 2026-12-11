const RAW_API_BASE = import.meta.env.VITE_API_BASE_URL || '/api'
const API_BASE = RAW_API_BASE.replace(/\/+$/, '')

const CATEGORY_STYLES = {
  electronics: { icon: '💻', gradient: 'from-sky-50 to-indigo-100' },
  audio: { icon: '🎧', gradient: 'from-rose-50 to-pink-100' },
  wearables: { icon: '⌚', gradient: 'from-amber-50 to-orange-100' },
  accessories: { icon: '🔌', gradient: 'from-emerald-50 to-teal-100' },
  cameras: { icon: '📷', gradient: 'from-yellow-50 to-amber-100' },
  gaming: { icon: '🎮', gradient: 'from-fuchsia-50 to-pink-100' },
}

const FALLBACK_GRADIENTS = [
  'from-sky-50 to-indigo-100',
  'from-violet-50 to-purple-100',
  'from-rose-50 to-pink-100',
  'from-amber-50 to-orange-100',
  'from-emerald-50 to-teal-100',
  'from-cyan-50 to-sky-100',
]

const KEYWORD_ICONS = [
  [/laptop|macbook|notebook|ultrabook/i, '💻'],
  [/phone|smartphone|mobile/i, '📱'],
  [/headphone|headset/i, '🎧'],
  [/earbud|airpod|tws/i, '🎵'],
  [/watch|smartwatch|band/i, '⌚'],
  [/camera|mirrorless|dslr/i, '📷'],
  [/keyboard/i, '⌨️'],
  [/mouse/i, '🖱️'],
  [/hub|dock|cable|charger|adapter/i, '🔌'],
  [/monitor|display|screen/i, '🖥️'],
  [/speaker|soundbar/i, '🔊'],
  [/tablet|ipad/i, '📲'],
]

/**
 * Custom error carrying HTTP status and parsed FastAPI detail message.
 */
export class ApiError extends Error {
  constructor(message, status = 0, data = null) {
    super(message)
    this.name = 'ApiError'
    this.status = status
    this.data = data
  }
}

function extractErrorMessage(data, fallback) {
  if (!data) return fallback
  if (typeof data.detail === 'string' && data.detail.trim()) {
    return data.detail
  }
  if (Array.isArray(data.detail) && data.detail.length > 0) {
    return data.detail
      .map((item) => item?.msg || item?.message || JSON.stringify(item))
      .join('; ')
  }
  if (typeof data.message === 'string' && data.message.trim()) {
    return data.message
  }
  return fallback
}

async function requestJson(path, options = {}, networkErrorMessage) {
  let response
  try {
    response = await fetch(`${API_BASE}${path}`, options)
  } catch {
    throw new ApiError(
      networkErrorMessage ||
        'Unable to reach the ShopStream API. Please ensure the FastAPI backend is running on http://localhost:8000.',
      0
    )
  }

  let data = null
  try {
    data = await response.json()
  } catch {
    data = null
  }

  if (!response.ok) {
    const fallback = `Request failed with status ${response.status}`
    throw new ApiError(extractErrorMessage(data, fallback), response.status, data)
  }

  return data
}

function resolveProductIcon(name, categoryKey) {
  for (const [pattern, icon] of KEYWORD_ICONS) {
    if (pattern.test(name)) return icon
  }
  return CATEGORY_STYLES[categoryKey]?.icon || '📦'
}

/**
 * Normalize a backend Product record for consistent UI rendering.
 */
export function normalizeProduct(rawProduct) {
  const id = Number(rawProduct.id)
  const name = typeof rawProduct.name === 'string' && rawProduct.name.trim()
    ? rawProduct.name.trim()
    : `Product #${id}`
  const category =
    typeof rawProduct.category === 'string' && rawProduct.category.trim()
      ? rawProduct.category.trim()
      : 'General'
  const categoryKey = category.toLowerCase()
  const stock = Number.isFinite(Number(rawProduct.stock))
    ? Math.max(0, Number(rawProduct.stock))
    : 0
  const price = Number.isFinite(Number(rawProduct.price))
    ? Number(rawProduct.price)
    : 0

  return {
    id,
    name,
    description:
      typeof rawProduct.description === 'string' && rawProduct.description.trim()
        ? rawProduct.description.trim()
        : 'No description provided.',
    price,
    stock,
    category,
    icon: rawProduct.icon || resolveProductIcon(name, categoryKey),
    gradient:
      rawProduct.gradient ||
      CATEGORY_STYLES[categoryKey]?.gradient ||
      FALLBACK_GRADIENTS[Math.abs(id || 0) % FALLBACK_GRADIENTS.length],
    specs: Array.isArray(rawProduct.specs) ? rawProduct.specs : [],
    rating: typeof rawProduct.rating === 'number' ? rawProduct.rating : null,
    reviews: typeof rawProduct.reviews === 'number' ? rawProduct.reviews : null,
    originalPrice:
      typeof rawProduct.originalPrice === 'number'
        ? rawProduct.originalPrice
        : null,
    badge: rawProduct.badge || null,
  }
}

/**
 * Check FastAPI backend health (GET /health).
 */
export async function checkApiHealth() {
  try {
    const data = await requestJson('/health')
    return data?.status === 'healthy'
  } catch {
    return false
  }
}

/**
 * Fetch all products from FastAPI backend (GET /products).
 */
export async function fetchProducts() {
  const data = await requestJson(
    '/products',
    {},
    'Unable to load products. Please ensure the FastAPI backend is running on http://localhost:8000.'
  )
  if (!Array.isArray(data)) {
    throw new ApiError('Unexpected product catalog response from server.', 500, data)
  }
  return data.map(normalizeProduct)
}

/**
 * Fetch a single product by ID (GET /products/{product_id}).
 */
export async function fetchProductById(productId) {
  const data = await requestJson(`/products/${encodeURIComponent(productId)}`)
  return normalizeProduct(data)
}

/**
 * Place a single line-item order with FastAPI (POST /orders).
 * Payload matches backend OrderRequest schema: { product_id, quantity }.
 */
export async function submitOrder({ product_id, quantity }) {
  return requestJson(
    '/orders',
    {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        product_id: Number(product_id),
        quantity: Number(quantity),
      }),
    },
    'Unable to reach the ShopStream order API. Please ensure the FastAPI backend is running on http://localhost:8000.'
  )
}

/**
 * Submit all cart items sequentially to POST /orders.
 * Returns { confirmedOrders, failedItems } so partial successes are preserved safely.
 */
export async function submitCartOrders(cartItems) {
  const confirmedOrders = []
  const failedItems = []

  for (const item of cartItems) {
    try {
      const result = await submitOrder({
        product_id: item.id,
        quantity: item.quantity,
      })

      const order = result?.order || {}
      const unitPrice =
        order.quantity > 0 && typeof order.total === 'number'
          ? order.total / order.quantity
          : item.price

      confirmedOrders.push({
        ...order,
        product_id: item.id,
        price: item.price ?? unitPrice,
        event_status: result?.event_status || 'pending',
        message: result?.message || 'Order created successfully',
        created_at: order.created_at || new Date().toISOString(),
        icon: item.icon,
        category: item.category,
      })
    } catch (error) {
      failedItems.push({
        item,
        status: error?.status || 0,
        error: error?.message || 'Order request failed',
      })
    }
  }

  return { confirmedOrders, failedItems }
}

/**
 * Fetch all orders from FastAPI backend (GET /orders).
 */
export async function fetchOrders() {
  const data = await requestJson('/orders')
  return Array.isArray(data) ? data : []
}

/**
 * Fetch a single order by order_id (GET /orders/{order_id}).
 */
export async function fetchOrderById(orderId) {
  return requestJson(`/orders/${encodeURIComponent(orderId)}`)
}

/**
 * Fetch chronological tracking history for an order (GET /orders/{order_id}/tracking).
 */
export async function fetchOrderTracking(orderId) {
  return requestJson(`/orders/${encodeURIComponent(orderId)}/tracking`)
}
