import { useEffect, useMemo, useState } from 'react'
import { fetchProductById } from '../services/ordersApi'
import { formatINR, getDiscountPercent } from '../utils/formatters'
import { resolveProductImage } from '../utils/productMedia'
import {
  AlertTriangleIcon,
  ArrowLeftIcon,
  CartIcon,
  ChevronRightIcon,
  MinusIcon,
  PlusIcon,
  ShieldCheckIcon,
  TruckIcon,
} from './Icons'
import ProductCard from './ProductCard'
import Badge from './ui/Badge'
import Button from './ui/Button'
import StateCard from './ui/StateCard'

export default function ProductDetailPage({
  productId,
  catalogProducts,
  orderCounts = {},
  getItemQuantity,
  onBackToStore,
  onSelectProduct,
  onAddToCartWithQty,
  onIncrement,
  onDecrement,
  onOpenCart,
}) {
  const initialFromCatalog = useMemo(
    () => catalogProducts.find((item) => item.id === Number(productId)) || null,
    [catalogProducts, productId]
  )

  const [product, setProduct] = useState(initialFromCatalog)
  const [isLoading, setIsLoading] = useState(!initialFromCatalog)
  const [error, setError] = useState('')
  const [selectedQty, setSelectedQty] = useState(1)

  useEffect(() => {
    let active = true

    fetchProductById(productId)
      .then((fresh) => {
        if (!active) return
        setProduct(fresh)
        setError('')
      })
      .catch((err) => {
        if (!active) return
        if (!initialFromCatalog) {
          setError(err?.message || 'Unable to load product details.')
        }
      })
      .finally(() => {
        if (active) setIsLoading(false)
      })

    return () => {
      active = false
    }
  }, [productId, initialFromCatalog])

  const relatedProducts = useMemo(() => {
    if (!product) return []
    const sameCategory = catalogProducts.filter(
      (item) => item.id !== product.id && item.category === product.category
    )
    const fallback = catalogProducts.filter(
      (item) => item.id !== product.id && item.category !== product.category
    )
    return [...sameCategory, ...fallback].slice(0, 3)
  }, [catalogProducts, product])

  if (isLoading && !product) {
    return (
      <main className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
        <div className="grid gap-8 lg:grid-cols-12 animate-pulse">
          <div className="aspect-[4/3] rounded-[var(--radius-xl)] bg-[var(--bg-elevated)] lg:col-span-6" />
          <div className="space-y-4 lg:col-span-6">
            <div className="h-4 w-24 rounded bg-[var(--bg-surface)]" />
            <div className="h-9 w-3/4 rounded bg-[var(--bg-surface)]" />
            <div className="h-20 w-full rounded bg-[var(--bg-surface)]" />
            <div className="h-11 w-48 rounded bg-[var(--bg-surface)]" />
          </div>
        </div>
      </main>
    )
  }

  if (error || !product) {
    return (
      <main className="mx-auto max-w-3xl px-4 py-14 sm:px-6">
        <StateCard
          tone="error"
          role="alert"
          icon={<AlertTriangleIcon className="h-6 w-6" />}
          title="Product Unavailable"
          description={error || 'The requested product could not be found.'}
          actionLabel="Back to Storefront"
          onAction={onBackToStore}
        />
      </main>
    )
  }

  const cartQty = getItemQuantity(product.id)
  const hasStockField = typeof product.stock === 'number'
  const isOutOfStock = hasStockField && product.stock <= 0
  const isLowStock = hasStockField && product.stock > 0 && product.stock <= 5
  const maxAddable = hasStockField
    ? Math.max(0, product.stock - cartQty)
    : 99
  const effectiveQty = Math.min(selectedQty, Math.max(1, maxAddable))
  const discountPercent = getDiscountPercent(product.price, product.originalPrice)
  const orderCount = orderCounts[product.id] || 0

  const handleAdd = () => {
    if (isOutOfStock || maxAddable <= 0) return
    onAddToCartWithQty(product, effectiveQty)
    setSelectedQty(1)
  }

  return (
    <main className="mx-auto max-w-7xl px-4 py-8 sm:px-6 sm:py-12 lg:px-8">
      {/* Breadcrumb */}
      <nav
        aria-label="Breadcrumb"
        className="mb-6 flex flex-wrap items-center gap-2 text-xs text-[var(--text-muted)]"
      >
        <button
          type="button"
          onClick={onBackToStore}
          className="inline-flex items-center gap-1.5 font-medium text-[var(--text-secondary)] transition hover:text-[var(--text-primary)]"
        >
          <ArrowLeftIcon className="h-3.5 w-3.5" />
          <span>Catalog</span>
        </button>
        <ChevronRightIcon className="h-3.5 w-3.5" />
        <span className="text-[var(--text-secondary)]">{product.category}</span>
        <ChevronRightIcon className="h-3.5 w-3.5" />
        <span className="font-medium text-[var(--text-primary)]">
          {product.name}
        </span>
      </nav>

      {/* Product Detail Grid */}
      <div className="grid gap-8 lg:grid-cols-12 lg:gap-12">
        {/* Left: Studio Product Image */}
        <div className="lg:col-span-6">
          <div className="overflow-hidden rounded-[var(--radius-xl)] border border-[var(--border-subtle)] bg-[var(--bg-elevated)] shadow-[var(--shadow-card)]">
            <div className="relative aspect-[4/3] bg-[#111318]">
              <img
                src={resolveProductImage(product)}
                alt={product.name}
                className={`h-full w-full object-cover object-center ${
                  isOutOfStock ? 'opacity-50 grayscale' : ''
                }`}
              />
              {discountPercent > 0 && (
                <div className="absolute right-4 top-4">
                  <Badge variant="success">Save {discountPercent}%</Badge>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Right: Product Info & Actions */}
        <div className="flex flex-col lg:col-span-6">
          <div className="flex flex-wrap items-center gap-2">
            <Badge variant="accent">{product.category}</Badge>
            {isOutOfStock ? (
              <Badge variant="danger">Out of Stock</Badge>
            ) : isLowStock ? (
              <Badge variant="warning">Only {product.stock} left</Badge>
            ) : (
              <Badge variant="success">{product.stock} in stock</Badge>
            )}
            {orderCount > 0 && (
              <Badge variant="neutral">{orderCount} units ordered</Badge>
            )}
          </div>

          <h1 className="mt-4 text-2xl font-extrabold tracking-tight text-[var(--text-primary)] sm:text-4xl">
            {product.name}
          </h1>

          <div className="mt-4 flex items-baseline gap-3">
            <span className="text-3xl font-extrabold tracking-tight text-[var(--text-primary)] tabular-nums">
              {formatINR(product.price)}
            </span>
            {typeof product.originalPrice === 'number' &&
              product.originalPrice > product.price && (
                <span className="text-base text-[var(--text-muted)] line-through tabular-nums">
                  {formatINR(product.originalPrice)}
                </span>
              )}
          </div>

          <p className="mt-5 text-sm leading-relaxed text-[var(--text-secondary)] sm:text-base">
            {product.description}
          </p>

          {/* Backend Specs if provided */}
          {Array.isArray(product.specs) && product.specs.length > 0 && (
            <div className="mt-6">
              <h2 className="text-xs font-semibold uppercase tracking-wider text-[var(--text-muted)]">
                Specifications
              </h2>
              <ul className="mt-2.5 grid grid-cols-1 gap-2 sm:grid-cols-2">
                {product.specs.map((spec) => (
                  <li
                    key={spec}
                    className="rounded-[var(--radius-md)] border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3.5 py-2 text-xs font-medium text-[var(--text-primary)]"
                  >
                    {spec}
                  </li>
                ))}
              </ul>
            </div>
          )}

          {/* Purchase Controls */}
          <div className="mt-7 rounded-[var(--radius-lg)] border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-5">
            <div className="flex flex-col gap-4 sm:flex-row sm:items-center">
              {/* Quantity Selector */}
              <div>
                <span className="block text-[11px] font-semibold uppercase tracking-wider text-[var(--text-muted)]">
                  Quantity
                </span>
                <div className="mt-1.5 inline-flex items-center rounded-[var(--radius-md)] border border-[var(--border-default)] bg-[var(--bg-surface)] p-1">
                  <button
                    type="button"
                    disabled={isOutOfStock || effectiveQty <= 1}
                    onClick={() => setSelectedQty((q) => Math.max(1, q - 1))}
                    aria-label="Decrease quantity"
                    className="flex h-8 w-8 items-center justify-center rounded-[var(--radius-sm)] text-[var(--text-secondary)] transition hover:bg-[var(--bg-surface-hover)] hover:text-[var(--text-primary)] disabled:opacity-40"
                  >
                    <MinusIcon className="h-3.5 w-3.5" />
                  </button>
                  <span className="min-w-[34px] text-center text-sm font-bold text-[var(--text-primary)] tabular-nums">
                    {isOutOfStock ? 0 : effectiveQty}
                  </span>
                  <button
                    type="button"
                    disabled={isOutOfStock || effectiveQty >= maxAddable}
                    onClick={() =>
                      setSelectedQty((q) => Math.min(maxAddable, q + 1))
                    }
                    aria-label="Increase quantity"
                    className="flex h-8 w-8 items-center justify-center rounded-[var(--radius-sm)] text-[var(--text-secondary)] transition hover:bg-[var(--bg-surface-hover)] hover:text-[var(--text-primary)] disabled:opacity-40"
                  >
                    <PlusIcon className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>

              {/* Add to Cart */}
              <div className="flex flex-1 flex-col gap-2 sm:pt-5">
                <Button
                  size="lg"
                  disabled={isOutOfStock || maxAddable <= 0}
                  onClick={handleAdd}
                  className="w-full"
                >
                  <CartIcon className="h-4 w-4" />
                  <span>
                    {isOutOfStock
                      ? 'Out of Stock'
                      : maxAddable <= 0
                        ? `All ${product.stock} in Cart`
                        : `Add to Cart · ${formatINR(product.price * effectiveQty)}`}
                  </span>
                </Button>
              </div>
            </div>

            {cartQty > 0 && (
              <div className="mt-4 flex items-center justify-between border-t border-[var(--border-subtle)] pt-3 text-xs">
                <span className="text-[var(--text-secondary)]">
                  Currently <strong className="text-[var(--text-primary)]">{cartQty}</strong> in your cart
                </span>
                <button
                  type="button"
                  onClick={onOpenCart}
                  className="font-semibold text-[var(--accent-highlight)] hover:underline"
                >
                  Open Cart Drawer
                </button>
              </div>
            )}
          </div>

          {/* Product Metadata Table (strictly backend fields) */}
          <dl className="mt-6 divide-y divide-[var(--border-subtle)] rounded-[var(--radius-lg)] border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-5 text-xs">
            <div className="flex items-center justify-between py-3">
              <dt className="text-[var(--text-muted)]">Product ID</dt>
              <dd className="font-mono font-semibold text-[var(--text-primary)]">
                #{product.id}
              </dd>
            </div>
            <div className="flex items-center justify-between py-3">
              <dt className="text-[var(--text-muted)]">Category</dt>
              <dd className="font-medium text-[var(--text-primary)]">
                {product.category}
              </dd>
            </div>
            <div className="flex items-center justify-between py-3">
              <dt className="flex items-center gap-1.5 text-[var(--text-muted)]">
                <TruckIcon className="h-3.5 w-3.5" />
                <span>Delivery</span>
              </dt>
              <dd className="font-medium text-[var(--text-primary)]">
                {product.price >= 2500
                  ? 'Qualifies for free express shipping'
                  : 'Free shipping on carts ₹2,500+'}
              </dd>
            </div>
            <div className="flex items-center justify-between py-3">
              <dt className="flex items-center gap-1.5 text-[var(--text-muted)]">
                <ShieldCheckIcon className="h-3.5 w-3.5 text-emerald-400" />
                <span>Inventory Guarantee</span>
              </dt>
              <dd className="font-medium text-[var(--text-primary)]">
                Verified at checkout via PostgreSQL
              </dd>
            </div>
          </dl>
        </div>
      </div>

      {/* Related Products */}
      {relatedProducts.length > 0 && (
        <section className="mt-14 border-t border-[var(--border-subtle)] pt-10">
          <h2 className="text-xl font-bold tracking-tight text-[var(--text-primary)]">
            More in the Storefront
          </h2>
          <div className="mt-6 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {relatedProducts.map((related) => (
              <ProductCard
                key={related.id}
                product={related}
                cartQuantity={getItemQuantity(related.id)}
                orderCount={orderCounts[related.id] || 0}
                onSelectProduct={onSelectProduct}
                onAddToCart={(prod) => onAddToCartWithQty(prod, 1)}
                onIncrement={onIncrement}
                onDecrement={onDecrement}
              />
            ))}
          </div>
        </section>
      )}
    </main>
  )
}
