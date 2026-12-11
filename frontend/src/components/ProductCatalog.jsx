import { useMemo } from 'react'
import ProductCard from './ProductCard'

const SORT_OPTIONS = [
  { value: 'featured', label: 'Featured' },
  { value: 'price-asc', label: 'Price: Low to High' },
  { value: 'price-desc', label: 'Price: High to Low' },
  { value: 'name-asc', label: 'Name: A to Z' },
  { value: 'stock-desc', label: 'In Stock First' },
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
          className="flex flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white animate-pulse"
        >
          <div className="h-48 bg-slate-200/80" />
          <div className="flex flex-1 flex-col p-5 space-y-3">
            <div className="flex items-center justify-between">
              <div className="h-3 w-20 rounded bg-slate-200" />
              <div className="h-4 w-16 rounded-full bg-slate-200" />
            </div>
            <div className="h-5 w-3/4 rounded bg-slate-200" />
            <div className="space-y-1.5">
              <div className="h-3.5 w-full rounded bg-slate-100" />
              <div className="h-3.5 w-5/6 rounded bg-slate-100" />
            </div>
            <div className="mt-auto flex items-center justify-between pt-4">
              <div className="h-6 w-24 rounded bg-slate-200" />
              <div className="h-10 w-20 rounded-xl bg-slate-200" />
            </div>
          </div>
        </div>
      ))}
    </div>
  )
}

export default function ProductCatalog({
  products,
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
    } else if (sortBy === 'name-asc') {
      sorted.sort((a, b) => a.name.localeCompare(b.name))
    } else if (sortBy === 'stock-desc') {
      sorted.sort((a, b) => (b.stock ?? 0) - (a.stock ?? 0))
    }

    return sorted
  }, [products, search, activeCategory, sortBy])

  return (
    <main
      id="products"
      className="mx-auto max-w-7xl px-4 py-10 sm:px-6 sm:py-12 lg:px-8"
    >
      {/* Section Header & Controls */}
      <div className="flex flex-col gap-5 border-b border-slate-200 pb-6 lg:flex-row lg:items-center lg:justify-between">
        <div>
          <h2 className="text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
            Featured Products
          </h2>
          <p className="mt-1 text-sm text-slate-500">
            {isLoading && products.length === 0
              ? 'Loading products from ShopStream backend...'
              : `Showing ${filteredAndSorted.length} of ${products.length} products${
                  search.trim() ? ` for "${search.trim()}"` : ''
                }`}
          </p>
        </div>

        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          {/* Category Pills */}
          <div
            className="flex items-center gap-2 overflow-x-auto pb-1 sm:pb-0"
            role="tablist"
            aria-label="Product categories"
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
                      ? 'bg-slate-900 text-white shadow-sm'
                      : 'bg-white text-slate-600 border border-slate-200 hover:border-slate-300 hover:bg-slate-50'
                  }`}
                >
                  {category}
                </button>
              )
            })}
          </div>

          {/* Sort Dropdown */}
          <div className="flex items-center gap-2 shrink-0">
            <label
              htmlFor="product-sort"
              className="text-xs font-medium text-slate-500"
            >
              Sort:
            </label>
            <select
              id="product-sort"
              value={sortBy}
              onChange={(e) => onSortChange(e.target.value)}
              className="rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/15"
            >
              {SORT_OPTIONS.map((opt) => (
                <option key={opt.value} value={opt.value}>
                  {opt.label}
                </option>
              ))}
            </select>
          </div>
        </div>
      </div>

      {/* Background refresh warning if products already exist */}
      {error && products.length > 0 && (
        <div
          role="alert"
          className="mt-6 flex flex-col gap-3 rounded-2xl border border-amber-200 bg-amber-50 px-5 py-4 text-sm text-amber-900 sm:flex-row sm:items-center sm:justify-between"
        >
          <span>Unable to refresh latest catalog: {error}</span>
          <button
            type="button"
            onClick={onRetry}
            className="shrink-0 self-start rounded-lg bg-amber-900 px-3 py-1.5 text-xs font-semibold text-white transition hover:bg-amber-800 sm:self-auto"
          >
            Retry
          </button>
        </div>
      )}

      {/* Loading / Error / Product Grid */}
      {isLoading && products.length === 0 ? (
        <ProductSkeletonGrid />
      ) : error && products.length === 0 ? (
        <div
          role="alert"
          className="mt-10 rounded-2xl border border-rose-200 bg-rose-50 px-6 py-12 text-center"
        >
          <p className="text-3xl" aria-hidden="true">
            ⚠️
          </p>
          <h3 className="mt-3 text-lg font-semibold text-rose-900">
            Failed to Load Products
          </h3>
          <p className="mx-auto mt-1 max-w-md text-sm text-rose-700">{error}</p>
          <button
            type="button"
            onClick={onRetry}
            className="mt-5 rounded-xl bg-rose-600 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-rose-700"
          >
            Retry Loading Products
          </button>
        </div>
      ) : products.length === 0 ? (
        <div className="mt-10 rounded-2xl border border-dashed border-slate-300 bg-white px-6 py-14 text-center">
          <p className="text-3xl" aria-hidden="true">
            📦
          </p>
          <h3 className="mt-3 text-lg font-semibold text-slate-900">
            No products available yet
          </h3>
          <p className="mt-1 text-sm text-slate-500">
            The backend catalog returned no products. Add products in FastAPI or refresh to check again.
          </p>
          <button
            type="button"
            onClick={onRetry}
            className="mt-5 rounded-xl bg-indigo-600 px-4 py-2 text-sm font-semibold text-white transition hover:bg-indigo-700"
          >
            Refresh Catalog
          </button>
        </div>
      ) : filteredAndSorted.length > 0 ? (
        <div className="mt-8 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {filteredAndSorted.map((product) => (
            <ProductCard
              key={product.id}
              product={product}
              cartQuantity={getItemQuantity(product.id)}
              onAddToCart={onAddToCart}
              onIncrement={onIncrement}
              onDecrement={onDecrement}
            />
          ))}
        </div>
      ) : (
        <div className="mt-10 rounded-2xl border border-dashed border-slate-300 bg-white px-6 py-14 text-center">
          <p className="text-3xl" aria-hidden="true">
            🔍
          </p>
          <h3 className="mt-3 text-lg font-semibold text-slate-900">
            No matching products found
          </h3>
          <p className="mt-1 text-sm text-slate-500">
            Try adjusting your search query or switching categories.
          </p>
          <button
            type="button"
            onClick={onResetFilters}
            className="mt-5 rounded-xl bg-indigo-600 px-4 py-2 text-sm font-semibold text-white transition hover:bg-indigo-700"
          >
            Reset Filters
          </button>
        </div>
      )}
    </main>
  )
}
