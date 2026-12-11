import { useCallback, useEffect, useMemo, useState } from 'react'
import CartDrawer from './components/CartDrawer'
import CategoryShowcase from './components/CategoryShowcase'
import CheckoutPage from './components/CheckoutPage'
import Footer from './components/Footer'
import HeroSection from './components/HeroSection'
import HomepageHighlights from './components/HomepageHighlights'
import { CheckCircleIcon } from './components/Icons'
import Navbar from './components/Navbar'
import NotificationCenter from './components/NotificationCenter'
import OrderConfirmationPage from './components/OrderConfirmationPage'
import OrderHistoryPage from './components/OrderHistoryPage'
import ProductCatalog from './components/ProductCatalog'
import ProductDetailPage from './components/ProductDetailPage'
import { useCart } from './hooks/useCart'
import { useRecentlyViewed } from './hooks/useRecentlyViewed'
import {
  fetchNotifications,
  markAllNotificationsAsRead,
  markNotificationAsRead,
} from './services/notificationsApi'
import { checkApiHealth, fetchOrders, fetchProducts } from './services/ordersApi'

function parseHashRoute() {
  const hash = window.location.hash || '#/'
  const productMatch = hash.match(/^#\/product\/(\d+)/)
  if (productMatch) {
    return { view: 'product', productId: Number(productMatch[1]), orderId: null }
  }
  const orderMatch = hash.match(/^#\/orders\/([^/?#]+)/)
  if (orderMatch) {
    return {
      view: 'orders',
      productId: null,
      orderId: decodeURIComponent(orderMatch[1]),
    }
  }
  if (hash.startsWith('#/orders')) {
    return { view: 'orders', productId: null, orderId: null }
  }
  if (hash.startsWith('#/checkout')) {
    return { view: 'checkout', productId: null, orderId: null }
  }
  return { view: 'store', productId: null, orderId: null }
}

export default function App() {
  const initialRoute = parseHashRoute()
  const [view, setView] = useState(initialRoute.view)
  const [selectedProductId, setSelectedProductId] = useState(
    initialRoute.productId
  )
  const [selectedOrderId, setSelectedOrderId] = useState(initialRoute.orderId)
  const [search, setSearch] = useState('')
  const [selectedCategory, setSelectedCategory] = useState('All')
  const [sortBy, setSortBy] = useState('featured')
  const [isCartOpen, setIsCartOpen] = useState(false)
  const [isNotificationsOpen, setIsNotificationsOpen] = useState(false)
  const [confirmation, setConfirmation] = useState(null)
  const [toastMessage, setToastMessage] = useState('')
  const [apiHealthy, setApiHealthy] = useState(null)

  const [products, setProducts] = useState([])
  const [productsLoading, setProductsLoading] = useState(true)
  const [productsError, setProductsError] = useState('')
  const [orders, setOrders] = useState([])

  // Notification state backed strictly by notificationsApi
  const [notifications, setNotifications] = useState([])
  const [notificationsSupported, setNotificationsSupported] = useState(true)
  const [notificationsUnavailableReason, setNotificationsUnavailableReason] =
    useState('')
  const [notificationsLoading, setNotificationsLoading] = useState(false)
  const [notificationsError, setNotificationsError] = useState('')

  const {
    items,
    addItem,
    incrementItem,
    decrementItem,
    removeItem,
    removeItemsByIds,
    syncWithProducts,
    clearCart,
    getItemQuantity,
    summary,
  } = useCart()

  const { recentIds, recordProductView } = useRecentlyViewed()

  const loadProducts = useCallback(async () => {
    setProductsLoading(true)
    setProductsError('')
    try {
      const fetched = await fetchProducts()
      setProducts(fetched)
      syncWithProducts(fetched)
    } catch (error) {
      setProductsError(
        error?.message || 'Unable to load products from the ShopStream API.'
      )
    } finally {
      setProductsLoading(false)
    }
  }, [syncWithProducts])

  const loadOrderCounts = useCallback(async () => {
    try {
      const fetchedOrders = await fetchOrders()
      setOrders(fetchedOrders)
    } catch {
      // Non-blocking: order popularity metrics remain 0 if unavailable
    }
  }, [])

  const loadNotifications = useCallback(async () => {
    setNotificationsLoading(true)
    setNotificationsError('')
    try {
      const result = await fetchNotifications()
      setNotificationsSupported(result.supported)
      setNotificationsUnavailableReason(result.reason || '')
      setNotifications(result.notifications)
    } catch (error) {
      setNotificationsError(
        error?.message || 'Unable to load notifications from backend.'
      )
    } finally {
      setNotificationsLoading(false)
    }
  }, [])

  useEffect(() => {
    let active = true

    fetchProducts()
      .then((fetched) => {
        if (!active) return
        setProducts(fetched)
        syncWithProducts(fetched)
      })
      .catch((error) => {
        if (!active) return
        setProductsError(
          error?.message || 'Unable to load products from the ShopStream API.'
        )
      })
      .finally(() => {
        if (active) setProductsLoading(false)
      })

    fetchOrders()
      .then((fetchedOrders) => {
        if (active) setOrders(fetchedOrders)
      })
      .catch(() => {})

    fetchNotifications()
      .then((result) => {
        if (!active) return
        setNotificationsSupported(result.supported)
        setNotificationsUnavailableReason(result.reason || '')
        setNotifications(result.notifications)
      })
      .catch((error) => {
        if (!active) return
        setNotificationsError(
          error?.message || 'Unable to load notifications from backend.'
        )
      })

    return () => {
      active = false
    }
  }, [syncWithProducts])

  // Sync browser hash navigation
  useEffect(() => {
    const handleHashChange = () => {
      const next = parseHashRoute()
      if (next.view === 'confirmation' && !confirmation) {
        setView('store')
        return
      }
      setView(next.view)
      setSelectedProductId(next.productId)
      setSelectedOrderId(next.orderId)
    }

    window.addEventListener('hashchange', handleHashChange)
    return () => window.removeEventListener('hashchange', handleHashChange)
  }, [confirmation])

  // Poll FastAPI health status cleanly on mount
  useEffect(() => {
    let active = true

    const verifyHealth = async () => {
      const healthy = await checkApiHealth()
      if (active) {
        setApiHealthy(healthy)
      }
    }

    verifyHealth()
    const intervalId = window.setInterval(() => {
      verifyHealth()
      loadNotifications()
    }, 30000)

    return () => {
      active = false
      window.clearInterval(intervalId)
    }
  }, [loadNotifications])

  // Auto-hide toast notification
  useEffect(() => {
    if (!toastMessage) return
    const timer = window.setTimeout(() => setToastMessage(''), 2600)
    return () => window.clearTimeout(timer)
  }, [toastMessage])

  const categories = useMemo(() => {
    const unique = Array.from(
      new Set(products.map((product) => product.category).filter(Boolean))
    )
    return ['All', ...unique]
  }, [products])

  // Compute genuine product order counts from GET /orders
  const orderCounts = useMemo(() => {
    const counts = {}
    for (const order of orders) {
      if (
        order &&
        order.product_id &&
        order.status !== 'rejected' &&
        order.status !== 'cancelled'
      ) {
        counts[order.product_id] =
          (counts[order.product_id] || 0) + (Number(order.quantity) || 1)
      }
    }
    return counts
  }, [orders])

  const recentProducts = useMemo(() => {
    if (!recentIds.length || !products.length) return []
    const byId = new Map(products.map((p) => [p.id, p]))
    return recentIds.map((id) => byId.get(id)).filter(Boolean).slice(0, 3)
  }, [recentIds, products])

  const unreadNotifications = useMemo(
    () => notifications.filter((item) => !item.is_read).length,
    [notifications]
  )

  const handleAddToCart = useCallback(
    (product, quantity = 1) => {
      const currentQty = getItemQuantity(product.id)
      if (
        typeof product.stock === 'number' &&
        currentQty + quantity > product.stock
      ) {
        setToastMessage(`Only ${product.stock} units available in stock`)
        return
      }
      addItem(product, quantity)
      setToastMessage(
        quantity > 1
          ? `Added ${quantity} × ${product.name} to cart`
          : `Added ${product.name} to cart`
      )
    },
    [addItem, getItemQuantity]
  )

  const handleIncrement = useCallback(
    (productId) => {
      const product = products.find((p) => p.id === productId)
      const currentQty = getItemQuantity(productId)
      if (
        product &&
        typeof product.stock === 'number' &&
        currentQty >= product.stock
      ) {
        setToastMessage(`Maximum stock (${product.stock}) reached`)
        return
      }
      incrementItem(productId)
    },
    [products, getItemQuantity, incrementItem]
  )

  const handleExploreClick = useCallback(() => {
    const el = document.getElementById('products')
    if (el) {
      el.scrollIntoView({ behavior: 'smooth' })
    }
  }, [])

  const handleCategoryShowcaseFilter = useCallback(
    ({ category, search: nextSearch }) => {
      setSelectedCategory(category || 'All')
      if (typeof nextSearch === 'string') {
        setSearch(nextSearch)
      }
      document.getElementById('products')?.scrollIntoView({ behavior: 'smooth' })
    },
    []
  )

  const handleResetFilters = useCallback(() => {
    setSearch('')
    setSelectedCategory('All')
    setSortBy('featured')
  }, [])

  const handleSelectProduct = useCallback(
    (product) => {
      if (!product?.id) return
      recordProductView(product.id)
      setSelectedProductId(product.id)
      setView('product')
      window.location.hash = `#/product/${product.id}`
      window.scrollTo({ top: 0, behavior: 'smooth' })
    },
    [recordProductView]
  )

  const handleProceedToCheckout = useCallback(() => {
    setIsCartOpen(false)
    setView('checkout')
    window.location.hash = '#/checkout'
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }, [])

  const handleNavigateHome = useCallback(() => {
    setView('store')
    setSelectedProductId(null)
    window.location.hash = '#/'
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }, [])

  const handleNavigateOrders = useCallback((orderId = null) => {
    const cleanId = typeof orderId === 'string' && orderId.trim() ? orderId.trim() : null
    setSelectedOrderId(cleanId)
    setView('orders')
    window.location.hash = cleanId
      ? `#/orders/${encodeURIComponent(cleanId)}`
      : '#/orders'
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }, [])

  const handleSelectOrderId = useCallback((orderId) => {
    setSelectedOrderId(orderId)
    window.location.hash = orderId
      ? `#/orders/${encodeURIComponent(orderId)}`
      : '#/orders'
  }, [])

  const handleOrderSuccess = useCallback(
    (orderResult) => {
      setConfirmation(orderResult)
      clearCart()
      setView('confirmation')
      loadProducts()
      loadOrderCounts()
      loadNotifications()
      window.setTimeout(loadNotifications, 2500)
      window.scrollTo({ top: 0, behavior: 'smooth' })
    },
    [clearCart, loadProducts, loadOrderCounts, loadNotifications]
  )

  const handlePartialOrderSuccess = useCallback(
    (confirmedProductIds) => {
      removeItemsByIds(confirmedProductIds)
      loadProducts()
      loadOrderCounts()
      loadNotifications()
      window.setTimeout(loadNotifications, 2500)
    },
    [removeItemsByIds, loadProducts, loadOrderCounts, loadNotifications]
  )

  const handleMarkNotificationRead = useCallback(async (id) => {
    try {
      const updated = await markNotificationAsRead(id)
      setNotifications((prev) =>
        prev.map((item) =>
          item.id === id
            ? {
                ...item,
                is_read: true,
                read_at: updated?.read_at || item.read_at,
              }
            : item
        )
      )
    } catch (error) {
      setToastMessage(error?.message || 'Unable to update notification')
    }
  }, [])

  const handleMarkAllNotificationsRead = useCallback(async () => {
    try {
      await markAllNotificationsAsRead()
      setNotifications((prev) =>
        prev.map((item) => ({ ...item, is_read: true }))
      )
    } catch (error) {
      setToastMessage(error?.message || 'Unable to mark all as read')
    }
  }, [])

  return (
    <div className="flex min-h-screen flex-col bg-[var(--bg-canvas)] text-[var(--text-primary)]">
      <Navbar
        search={search}
        onSearchChange={setSearch}
        categories={categories}
        selectedCategory={selectedCategory}
        onSelectCategory={setSelectedCategory}
        cartCount={summary.itemCount}
        unreadNotifications={unreadNotifications}
        onOpenCart={() => setIsCartOpen(true)}
        onToggleNotifications={() => {
          setIsNotificationsOpen((prev) => {
            const next = !prev
            if (next) loadNotifications()
            return next
          })
        }}
        isNotificationsOpen={isNotificationsOpen}
        onNavigateHome={handleNavigateHome}
        onNavigateOrders={handleNavigateOrders}
        currentView={view}
        apiHealthy={apiHealthy}
      />

      <div className="flex-1">
        {view === 'store' && (
          <main>
            <HeroSection
              onExploreClick={handleExploreClick}
              onViewOrders={handleNavigateOrders}
              productCount={products.length}
            />

            <CategoryShowcase
              products={products}
              onSelectCategoryFilter={handleCategoryShowcaseFilter}
              onExploreAll={handleExploreClick}
            />

            <HomepageHighlights
              products={products}
              orderCounts={orderCounts}
              recentProducts={recentProducts}
              getItemQuantity={getItemQuantity}
              onSelectProduct={handleSelectProduct}
              onAddToCart={(prod) => handleAddToCart(prod, 1)}
              onIncrement={handleIncrement}
              onDecrement={decrementItem}
              onExploreCatalog={handleExploreClick}
            />

            <ProductCatalog
              products={products}
              orderCounts={orderCounts}
              isLoading={productsLoading}
              error={productsError}
              onRetry={loadProducts}
              search={search}
              selectedCategory={selectedCategory}
              onSelectCategory={setSelectedCategory}
              sortBy={sortBy}
              onSortChange={setSortBy}
              onResetFilters={handleResetFilters}
              getItemQuantity={getItemQuantity}
              onSelectProduct={handleSelectProduct}
              onAddToCart={(prod) => handleAddToCart(prod, 1)}
              onIncrement={handleIncrement}
              onDecrement={decrementItem}
            />
          </main>
        )}

        {view === 'product' && selectedProductId && (
          <ProductDetailPage
            key={selectedProductId}
            productId={selectedProductId}
            catalogProducts={products}
            orderCounts={orderCounts}
            getItemQuantity={getItemQuantity}
            onBackToStore={handleNavigateHome}
            onSelectProduct={handleSelectProduct}
            onAddToCartWithQty={handleAddToCart}
            onIncrement={handleIncrement}
            onDecrement={decrementItem}
            onOpenCart={() => setIsCartOpen(true)}
          />
        )}

        {view === 'checkout' && (
          <CheckoutPage
            items={items}
            summary={summary}
            onIncrement={handleIncrement}
            onDecrement={decrementItem}
            onRemove={removeItem}
            onBackToStore={handleNavigateHome}
            onOrderSuccess={handleOrderSuccess}
            onPartialOrderSuccess={handlePartialOrderSuccess}
            onRefreshProducts={loadProducts}
          />
        )}

        {view === 'confirmation' && (
          <OrderConfirmationPage
            confirmation={confirmation}
            onContinueShopping={handleNavigateHome}
            onViewOrderHistory={() => handleNavigateOrders()}
            onTrackOrder={(orderId) => handleNavigateOrders(orderId)}
          />
        )}

        {view === 'orders' && (
          <OrderHistoryPage
            initialOrderId={selectedOrderId}
            onSelectOrderId={handleSelectOrderId}
            onBackToStore={handleNavigateHome}
          />
        )}
      </div>

      <Footer
        onNavigateHome={handleNavigateHome}
        onNavigateOrders={handleNavigateOrders}
      />

      <CartDrawer
        isOpen={isCartOpen}
        onClose={() => setIsCartOpen(false)}
        items={items}
        summary={summary}
        onIncrement={handleIncrement}
        onDecrement={decrementItem}
        onRemove={removeItem}
        onClearCart={clearCart}
        onCheckout={handleProceedToCheckout}
        onSelectProduct={handleSelectProduct}
      />

      <NotificationCenter
        isOpen={isNotificationsOpen}
        onClose={() => setIsNotificationsOpen(false)}
        notifications={notifications}
        apiSupported={notificationsSupported}
        unavailableReason={notificationsUnavailableReason}
        isLoading={notificationsLoading}
        error={notificationsError}
        onRefresh={loadNotifications}
        onMarkAsRead={handleMarkNotificationRead}
        onMarkAllAsRead={handleMarkAllNotificationsRead}
        onNavigateOrders={handleNavigateOrders}
      />

      {/* Toast Feedback */}
      {toastMessage && (
        <div
          role="status"
          aria-live="polite"
          className="fixed bottom-5 right-5 z-50 flex items-center gap-2.5 rounded-[var(--radius-md)] border border-[var(--border-default)] bg-[var(--bg-surface)] px-4 py-3 text-xs font-semibold text-[var(--text-primary)] shadow-[var(--shadow-popover)]"
        >
          <CheckCircleIcon className="h-4 w-4 text-emerald-400" />
          <span>{toastMessage}</span>
        </div>
      )}
    </div>
  )
}
