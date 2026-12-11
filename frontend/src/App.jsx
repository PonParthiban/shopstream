import { useCallback, useEffect, useState } from 'react'
import CartDrawer from './components/CartDrawer'
import CheckoutPage from './components/CheckoutPage'
import Footer from './components/Footer'
import HeroSection from './components/HeroSection'
import { CheckCircleIcon } from './components/Icons'
import Navbar from './components/Navbar'
import OrderConfirmationPage from './components/OrderConfirmationPage'
import ProductCatalog from './components/ProductCatalog'
import { useCart } from './hooks/useCart'
import { checkApiHealth, fetchProducts } from './services/ordersApi'

export default function App() {
  const [view, setView] = useState('store') // 'store' | 'checkout' | 'confirmation'
  const [search, setSearch] = useState('')
  const [selectedCategory, setSelectedCategory] = useState('All')
  const [sortBy, setSortBy] = useState('featured')
  const [isCartOpen, setIsCartOpen] = useState(false)
  const [confirmation, setConfirmation] = useState(null)
  const [toastMessage, setToastMessage] = useState('')
  const [apiHealthy, setApiHealthy] = useState(null)
  const [products, setProducts] = useState([])
  const [productsLoading, setProductsLoading] = useState(true)
  const [productsError, setProductsError] = useState('')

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
        if (active) {
          setProductsLoading(false)
        }
      })

    return () => {
      active = false
    }
  }, [syncWithProducts])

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
    const intervalId = window.setInterval(verifyHealth, 30000)

    return () => {
      active = false
      window.clearInterval(intervalId)
    }
  }, [])

  // Auto-hide toast notification
  useEffect(() => {
    if (!toastMessage) return
    const timer = window.setTimeout(() => setToastMessage(''), 2400)
    return () => window.clearTimeout(timer)
  }, [toastMessage])

  const handleAddToCart = useCallback(
    (product) => {
      addItem(product, 1)
      setToastMessage(`Added ${product.name} to cart`)
    },
    [addItem]
  )

  const handleExploreClick = useCallback(() => {
    const el = document.getElementById('products')
    if (el) {
      el.scrollIntoView({ behavior: 'smooth' })
    }
  }, [])

  const handleResetFilters = useCallback(() => {
    setSearch('')
    setSelectedCategory('All')
    setSortBy('featured')
  }, [])

  const handleProceedToCheckout = useCallback(() => {
    setIsCartOpen(false)
    setView('checkout')
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }, [])

  const handleNavigateHome = useCallback(() => {
    setView('store')
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }, [])

  const handleOrderSuccess = useCallback(
    (orderResult) => {
      setConfirmation(orderResult)
      clearCart()
      setView('confirmation')
      loadProducts()
      window.scrollTo({ top: 0, behavior: 'smooth' })
    },
    [clearCart, loadProducts]
  )

  const handlePartialOrderSuccess = useCallback(
    (confirmedProductIds) => {
      removeItemsByIds(confirmedProductIds)
      loadProducts()
    },
    [removeItemsByIds, loadProducts]
  )

  return (
    <div className="flex min-h-screen flex-col bg-slate-50 text-slate-900">
      <Navbar
        search={search}
        onSearchChange={setSearch}
        cartCount={summary.itemCount}
        onOpenCart={() => setIsCartOpen(true)}
        onNavigateHome={handleNavigateHome}
        currentView={view}
        apiHealthy={apiHealthy}
      />

      <div className="flex-1">
        {view === 'store' && (
          <>
            <HeroSection onExploreClick={handleExploreClick} />
            <ProductCatalog
              products={products}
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
              onAddToCart={handleAddToCart}
              onIncrement={incrementItem}
              onDecrement={decrementItem}
            />
          </>
        )}

        {view === 'checkout' && (
          <CheckoutPage
            items={items}
            summary={summary}
            onIncrement={incrementItem}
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
          />
        )}
      </div>

      <Footer />

      <CartDrawer
        isOpen={isCartOpen}
        onClose={() => setIsCartOpen(false)}
        items={items}
        summary={summary}
        onIncrement={incrementItem}
        onDecrement={decrementItem}
        onRemove={removeItem}
        onClearCart={clearCart}
        onCheckout={handleProceedToCheckout}
      />

      {/* Subtle Add-to-Cart Toast */}
      {toastMessage && (
        <div
          role="status"
          aria-live="polite"
          className="fixed bottom-5 right-5 z-50 flex items-center gap-2 rounded-xl bg-slate-900 px-4 py-3 text-sm font-medium text-white shadow-xl"
        >
          <CheckCircleIcon className="h-4 w-4 text-emerald-400" />
          <span>{toastMessage}</span>
        </div>
      )}
    </div>
  )
}
