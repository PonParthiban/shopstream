import { useMemo } from 'react'
import { AlertTriangleIcon, PackageIcon, SearchIcon } from './Icons'
import ProductCard from './ProductCard'
import SectionHeader from './ui/SectionHeader'
import StateCard from './ui/StateCard'

const SORT_OPTIONS = [
  { value: 'featured', label: 'Featured' },
  { value: 'price-asc', label: 'Price: Low to High' },
  { value: 'price-desc', label: 'Price: High to Low' },
  { value: 'popularity', label: 'Popularity (Orders)' },
  { value: 'newest', label: 'Newest' },
]

function ProductSkeletonGrid() {
  return (
    <div
      className="mt-8 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3"
      aria-label="Loading products"
    >
      {Array.from({ length: 6 }).map((_, index) => (
        <div
          key={index}
          className="flex flex-col overflow-hidden rounded-[var(--radius-lg)] border border-[var(--border-subtle)] bg-[var(--bg-elevated)] animate-pulse"
        >
          <div className="aspect-[4/3] bg-[var(--bg-surface)]" />
          <div className="flex flex-1 flex-col space-y-3 p-5">
            <div className="flex items-center justify-between">
              <div className="h-3 w-20 rounded bg-[var(--bg-surface)]" />
              <div className="h-3 w-16 rounded bg-[var(--bg-surface)]" />
            </div>
            <div className="h-5 w-3/4 rounded bg-[var(--bg-surface)]" />
            <div className="space-y-1.5">
              <div className="h-3.5 w-full rounded bg-[var(--bg-surface)]/70" />
              <div className="h-3.5 w-5/6 rounded bg-[var(--bg-surface)]/70" />
            </div>
            <div className="mt-auto flex items-center justify-between border-t border-[var(--border-subtle)] pt-4">
              <div className="h-6 w-24 rounded bg-[var(--bg-surface)]" />
              <div className="h-9 w-24 rounded-[var(--radius-md)] bg-[var(--bg-surface)]" />
            </div>
          </div>
        </div>
      ))}
    </div>
  )
}

export default function ProductCatalog({
  products,
  orderCounts = {},
  isLoading,
  error,
  onRetry,
  search,
  selectedCategory,
  onSelectCategory,
  sortBy,
  onSortChange,
  onResetFilters,
  getItemQuantity,
  onSelectProduct,
  onAddToCart,
  onIncrement,
  onDecrement,
}) {
  const categories = useMemo(() => {
    const unique = Array.from(
      new Set(products.map((product) => product.category).filter(Boolean))
    )
    return ['All', ...unique]
  }, [products])

  const activeCategory = categories.includes(selectedCategory)
    ? selectedCategory
    : 'All'

  const filteredAndSorted = useMemo(() => {
    const query = search.trim().toLowerCase()

    const filtered = products.filter((product) => {
      const matchesCategory =
        activeCategory === 'All' || product.category === activeCategory

      if (!matchesCategory) return false
      if (!query) return true

      return (
        product.name.toLowerCase().includes(query) ||
        product.category.toLowerCase().includes(query) ||
        product.description.toLowerCase().includes(query) ||
        (Array.isArray(product.specs) &&
          product.specs.some((spec) => spec.toLowerCase().includes(query)))
      )
    })

    const sorted = [...filtered]
    if (sortBy === 'price-asc') {
      sorted.sort((a, b) => a.price - b.price)
    } else if (sortBy === 'price-desc') {
      sorted.sort((a, b) => b.price - a.price)
    } else if (sortBy === 'popularity') {
      sorted.sort(
        (a, b) =>
          (orderCounts[b.id] || 0) - (orderCounts[a.id] || 0) ||
          (b.stock ?? 0) - (a.stock ?? 0)
      )
    } else if (sortBy === 'newest') {
      sorted.sort((a, b) => b.id - a.id)
    }

    return sorted
  }, [products, search, activeCategory, sortBy, orderCounts])

  return (
    <section
      id="products"
      className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8"
    >
      {/* Header & Filter Bar */}
      <div className="flex flex-col gap-5 border-b border-[var(--border-subtle)] pb-6">
        <SectionHeader
          eyebrow="Hardware Catalog"
          title="All Products"
          subtitle={
            isLoading && products.length === 0
              ? 'Loading live inventory from FastAPI...'
              : `Showing ${filteredAndSorted.length} of ${products.length} products${
                  search.trim() ? ` matching "${search.trim()}"` : ''
                }`
          }
          action={
            <div className="flex items-center gap-2.5">
              <label
                htmlFor="product-sort"
                className="text-xs font-medium text-[var(--text-muted)]"
              >
                Sort by
              </label>
              <select
                id="product-sort"
                value={sortBy}
                onChange={(e) => onSortChange(e.target.value)}
                className="h-9 rounded-[var(--radius-md)] border border-[var(--border-default)] bg-[var(--bg-surface)] px-3 text-xs font-semibold text-[var(--text-primary)] focus:border-[var(--accent-primary)] focus:outline-none"
              >
                {SORT_OPTIONS.map((opt) => (
                  <option key={opt.value} value={opt.value}>
                    {opt.label}
                  </option>
                ))}
              </select>
            </div>
          }
        />

        {/* Category Filter Tabs */}
        <div
          className="no-scrollbar flex items-center gap-2 overflow-x-auto pb-1"
          role="tablist"
          aria-label="Filter catalog by category"
        >
          {categories.map((category) => {
            const active = activeCategory === category
            return (
              <button
                key={category}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => onSelectCategory(category)}
                className={`shrink-0 rounded-full px-3.5 py-1.5 text-xs font-semibold transition ${
                  active
                    ? 'bg-[var(--accent-primary)] text-white shadow-sm shadow-blue-500/20'
                    : 'border border-[var(--border-subtle)] bg-[var(--bg-elevated)] text-[var(--text-secondary)] hover:border-[var(--border-default)] hover:text-[var(--text-primary)]'
                }`}
              >
                {category}
              </button>
            )
          })}
        </div>
      </div>

      {/* Background refresh warning */}
      {error && products.length > 0 && (
        <div
          role="alert"
          className="mt-6 flex flex-col gap-3 rounded-[var(--radius-lg)] border border-amber-500/30 bg-amber-500/10 px-5 py-4 text-sm text-amber-200 sm:flex-row sm:items-center sm:justify-between"
        >
          <span>Unable to refresh latest catalog: {error}</span>
          <button
            type="button"
            onClick={onRetry}
            className="shrink-0 self-start rounded-[var(--radius-sm)] bg-amber-500 px-3 py-1.5 text-xs font-semibold text-slate-950 transition hover:bg-amber-400 sm:self-auto"
          >
            Retry
          </button>
        </div>
      )}

      {/* States */}
      {isLoading && products.length === 0 ? (
        <ProductSkeletonGrid />
      ) : error && products.length === 0 ? (
        <StateCard
          tone="error"
          role="alert"
          className="mt-8"
          icon={<AlertTriangleIcon className="h-6 w-6" />}
          title="Failed to Load Products"
          description={error}
          actionLabel="Retry Loading Products"
          onAction={onRetry}
        />
      ) : products.length === 0 ? (
        <StateCard
          className="mt-8"
          icon={<PackageIcon className="h-6 w-6" />}
          title="No Products Available"
          description="The FastAPI backend returned an empty catalog. Seed products in PostgreSQL or refresh to check again."
          actionLabel="Refresh Catalog"
          onAction={onRetry}
        />
      ) : filteredAndSorted.length > 0 ? (
        <div className="mt-8 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {filteredAndSorted.map((product) => (
            <ProductCard
              key={product.id}
              product={product}
              cartQuantity={getItemQuantity(product.id)}
              orderCount={orderCounts[product.id] || 0}
              onSelectProduct={onSelectProduct}
              onAddToCart={onAddToCart}
              onIncrement={onIncrement}
              onDecrement={onDecrement}
            />
          ))}
        </div>
      ) : (
        <StateCard
          className="mt-8"
          icon={<SearchIcon className="h-6 w-6" />}
          title="No Matching Products Found"
          description="Try adjusting your search keywords or switching back to all categories."
          actionLabel="Reset Filters"
          onAction={onResetFilters}
        />
      )}
    </section>
  )
}
