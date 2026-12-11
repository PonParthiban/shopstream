import { useCallback, useEffect, useMemo, useState } from 'react'

const STORAGE_KEY = 'shopstream_cart_v1'
const FREE_SHIPPING_THRESHOLD = 2500
const STANDARD_SHIPPING_FEE = 149

function loadInitialCart() {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY)
    if (!raw) return []
    const parsed = JSON.parse(raw)
    if (!Array.isArray(parsed)) return []
    return parsed.filter(
      (item) =>
        item &&
        typeof item.id === 'number' &&
        Number.isInteger(item.id) &&
        item.id > 0 &&
        typeof item.name === 'string' &&
        typeof item.price === 'number' &&
        typeof item.quantity === 'number' &&
        item.quantity > 0
    )
  } catch {
    return []
  }
}

/**
 * Custom hook managing shopping cart state, persistence, and totals.
 */
export function useCart() {
  const [items, setItems] = useState(loadInitialCart)

  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(items))
    } catch {
      // Ignore storage quota or private browsing errors
    }
  }, [items])

  const addItem = useCallback((product, quantityToAdd = 1) => {
    if (typeof product.stock === 'number' && product.stock <= 0) {
      return
    }
    setItems((prev) => {
      const existing = prev.find((item) => item.id === product.id)
      if (existing) {
        return prev.map((item) =>
          item.id === product.id
            ? { ...product, ...item, quantity: item.quantity + quantityToAdd }
            : item
        )
      }
      return [...prev, { ...product, quantity: quantityToAdd }]
    })
  }, [])

  const setItemQuantity = useCallback((productId, nextQuantity) => {
    setItems((prev) => {
      if (nextQuantity <= 0) {
        return prev.filter((item) => item.id !== productId)
      }
      return prev.map((item) =>
        item.id === productId ? { ...item, quantity: nextQuantity } : item
      )
    })
  }, [])

  const incrementItem = useCallback((productId) => {
    setItems((prev) =>
      prev.map((item) =>
        item.id === productId ? { ...item, quantity: item.quantity + 1 } : item
      )
    )
  }, [])

  const decrementItem = useCallback((productId) => {
    setItems((prev) =>
      prev
        .map((item) =>
          item.id === productId ? { ...item, quantity: item.quantity - 1 } : item
        )
        .filter((item) => item.quantity > 0)
    )
  }, [])

  const removeItem = useCallback((productId) => {
    setItems((prev) => prev.filter((item) => item.id !== productId))
  }, [])

  const removeItemsByIds = useCallback((productIds) => {
    const idSet = new Set(productIds)
    setItems((prev) => prev.filter((item) => !idSet.has(item.id)))
  }, [])

  const syncWithProducts = useCallback((latestProducts) => {
    if (!Array.isArray(latestProducts) || latestProducts.length === 0) return
    const productMap = new Map(latestProducts.map((p) => [p.id, p]))
    setItems((prev) =>
      prev.map((item) => {
        const latest = productMap.get(item.id)
        if (!latest) return item
        return {
          ...item,
          name: latest.name,
          price: latest.price,
          stock: latest.stock,
          category: latest.category,
          icon: latest.icon,
          gradient: latest.gradient,
        }
      })
    )
  }, [])

  const clearCart = useCallback(() => {
    setItems([])
  }, [])

  const getItemQuantity = useCallback(
    (productId) => {
      const found = items.find((item) => item.id === productId)
      return found ? found.quantity : 0
    },
    [items]
  )

  const summary = useMemo(() => {
    const itemCount = items.reduce((sum, item) => sum + item.quantity, 0)
    const subtotal = items.reduce(
      (sum, item) => sum + item.price * item.quantity,
      0
    )
    const shipping =
      subtotal === 0 || subtotal >= FREE_SHIPPING_THRESHOLD
        ? 0
        : STANDARD_SHIPPING_FEE
    const total = subtotal + shipping
    const remainingForFreeShipping = Math.max(
      0,
      FREE_SHIPPING_THRESHOLD - subtotal
    )

    return {
      itemCount,
      subtotal,
      shipping,
      total,
      freeShippingThreshold: FREE_SHIPPING_THRESHOLD,
      remainingForFreeShipping,
    }
  }, [items])

  return {
    items,
    addItem,
    setItemQuantity,
    incrementItem,
    decrementItem,
    removeItem,
    removeItemsByIds,
    syncWithProducts,
    clearCart,
    getItemQuantity,
    summary,
  }
}
