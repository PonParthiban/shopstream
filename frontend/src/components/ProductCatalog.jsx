import { useMemo } from 'react'
import { CATEGORIES } from '../data/products'
import ProductCard from './ProductCard'

const SORT_OPTIONS = [
  { value: 'featured', label: 'Featured' },
  { value: 'price-asc', label: 'Price: Low to High' },
  { value: 'price-desc', label: 'Price: High to Low' },
  { value: 'rating', label: 'Top Rated' },
]

export default function ProductCatalog({
  products,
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
  const filteredAndSorted = useMemo(() => {
    const query = search.trim().toLowerCase()

    const filtered = products.filter((product) => {
      const matchesCategory =
        selectedCategory === 'All' || product.category === selectedCategory

      if (!matchesCategory) return false
      if (!query) return true

      return (
        product.name.toLowerCase().includes(query) ||
        product.category.toLowerCase().includes(query) ||
        product.description.toLowerCase().includes(query) ||
        product.specs.some((spec) => spec.toLowerCase().includes(query))
      )
    })

    const sorted = [...filtered]
    if (sortBy === 'price-asc') {
      sorted.sort((a, b) => a.price - b.price)
    } else if (sortBy === 'price-desc') {
      sorted.sort((a, b) => b.price - a.price)
    } else if (sortBy === 'rating') {
      sorted.sort((a, b) => b.rating - a.rating)
    }

    return sorted
  }, [products, search, selectedCategory, sortBy])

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
            Showing {filteredAndSorted.length} of {products.length} products
            {search.trim() ? ` for "${search.trim()}"` : ''}
          </p>
        </div>

        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          {/* Category Pills */}
          <div
            className="flex items-center gap-2 overflow-x-auto pb-1 sm:pb-0"
            role="tablist"
            aria-label="Product categories"
          >
            {CATEGORIES.map((category) => {
              const active = selectedCategory === category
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

      {/* Product Grid */}
      {filteredAndSorted.length > 0 ? (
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
