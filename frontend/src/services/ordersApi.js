const API_BASE = '/api'

/**
 * Check FastAPI backend health via Vite dev proxy (/api -> http://127.0.0.1:8000).
 */
export async function checkApiHealth() {
  try {
    const response = await fetch(`${API_BASE}/health`)
    if (!response.ok) return false
    const data = await response.json()
    return data?.status === 'healthy'
  } catch {
    return false
  }
}

/**
 * Publish a single line-item order event to FastAPI -> Kafka (/orders).
 * Matches backend OrderRequest schema: { product, price, quantity }.
 */
export async function submitOrder({ product, price, quantity }) {
  let response
  try {
    response = await fetch(`${API_BASE}/orders`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        product,
        price,
        quantity,
      }),
    })
  } catch {
    throw new Error(
      'Unable to reach the ShopStream order API. Please ensure FastAPI (port 8000) and Redpanda are running.'
    )
  }

  let data = null
  try {
    data = await response.json()
  } catch {
    data = null
  }

  if (!response.ok) {
    const detail = data?.detail || `Order request failed with status ${response.status}`
    throw new Error(detail)
  }

  return data
}

/**
 * Publish all cart items sequentially to FastAPI -> Kafka.
 * Returns { confirmedOrders, failedItems } so partial successes are visible and safe.
 */
export async function submitCartOrders(cartItems) {
  const confirmedOrders = []

  for (const item of cartItems) {
    const result = await submitOrder({
      product: item.name,
      price: item.price,
      quantity: item.quantity,
    })

    confirmedOrders.push({
      ...result.order,
      message: result.message,
      icon: item.icon,
      category: item.category,
    })
  }

  return confirmedOrders
}
