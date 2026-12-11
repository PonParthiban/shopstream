import { useCallback, useEffect, useState } from 'react'

const STORAGE_KEY = 'shopstream_recently_viewed_v1'
const MAX_RECENT = 6

function loadInitialIds() {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY)
    if (!raw) return []
    const parsed = JSON.parse(raw)
    if (!Array.isArray(parsed)) return []
    return parsed.filter((id) => Number.isInteger(id) && id > 0).slice(0, MAX_RECENT)
  } catch {
    return []
  }
}

/**
 * Persists recently viewed product IDs locally so users can jump back to inspected products.
 */
export function useRecentlyViewed() {
  const [recentIds, setRecentIds] = useState(loadInitialIds)

  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(recentIds))
    } catch {
      // Ignore storage quota errors
    }
  }, [recentIds])

  const recordProductView = useCallback((productId) => {
    const numericId = Number(productId)
    if (!Number.isInteger(numericId) || numericId <= 0) return

    setRecentIds((prev) => {
      const next = [numericId, ...prev.filter((id) => id !== numericId)]
      return next.slice(0, MAX_RECENT)
    })
  }, [])

  return { recentIds, recordProductView }
}
