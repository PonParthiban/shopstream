import { useMemo, useState } from 'react'
import { formatINR } from '../utils/formatters'
import { resolveProductImage } from '../utils/productMedia'
import { ArrowRightIcon, BoltIcon, TruckIcon } from './Icons'
import ProductCard from './ProductCard'
import Button from './ui/Button'
import SectionHeader from './ui/SectionHeader'

const HIGHLIGHT_TABS = [
  { id: 'featured', label: 'Featured' },
  { id: 'bestsellers', label: 'Best Sellers' },
  { id: 'new', label: 'New Arrivals' },
]

export default function HomepageHighlights({
  products,
  orderCounts = {},
  recentProducts = [],
  getItemQuantity,
  onSelectProduct,
  onAddToCart,
  onIncrement,
  onDecrement,
  onExploreCatalog,
}) {
  const [activeTab, setActiveTab] = useState('featured')

  const displayedProducts = useMemo(() => {
    if (!Array.isArray(products) || products.length === 0) return []

    const copy = [...products]
    if (activeTab === 'bestsellers') {
      copy.sort(
        (a, b) =>
          (orderCounts[b.id] || 0) - (orderCounts[a.id] || 0) ||
          (b.stock ?? 0) - (a.stock ?? 0)
      )
    } else if (activeTab === 'new') {
      copy.sort((a, b) => b.id - a.id)
    } else {
      // Featured: prioritize in-stock items first
      copy.sort((a, b) => {
        const aInStock = a.stock > 0 ? 1 : 0
        const bInStock = b.stock > 0 ? 1 : 0
        return bInStock - aInStock || a.id - b.id
      })
    }

    return copy.slice(0, 3)
  }, [products, orderCounts, activeTab])

  const subtitleByTab = {
    featured: 'Curated hardware directly from your live ShopStream inventory.',
    bestsellers: 'Ranked by verified order volume from FastAPI order history.',
    new: 'Most recently added product records in the ShopStream database.',
  }

  return (
    <>
      {/* Curated Highlights (Featured / Best Sellers / New Arrivals) */}
      {products.length > 0 && (
        <section className="mx-auto max-w-7xl px-4 pt-12 sm:px-6 lg:px-8">
          <SectionHeader
            eyebrow="Curated Selection"
            title="Storefront Highlights"
            subtitle={subtitleByTab[activeTab]}
            action={
              <div
                className="inline-flex rounded-[var(--radius-md)] border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-1"
                role="tablist"
                aria-label="Highlight collections"
              >
                {HIGHLIGHT_TABS.map((tab) => {
                  const active = activeTab === tab.id
                  return (
                    <button
                      key={tab.id}
                      type="button"
                      role="tab"
                      aria-selected={active}
                      onClick={() => setActiveTab(tab.id)}
                      className={`rounded-[var(--radius-sm)] px-3 py-1.5 text-xs font-semibold transition ${
                        active
                          ? 'bg-[var(--bg-surface-hover)] text-[var(--text-primary)] shadow-xs'
                          : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                      }`}
                    >
                      {tab.label}
                    </button>
                  )
                })}
              </div>
            }
          />

          <div className="mt-6 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {displayedProducts.map((product) => (
              <ProductCard
                key={`${activeTab}-${product.id}`}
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
        </section>
      )}

      {/* Promotional Hardware Banner */}
      <section className="mx-auto max-w-7xl px-4 pt-12 sm:px-6 lg:px-8">
        <div className="overflow-hidden rounded-[var(--radius-xl)] border border-[var(--border-default)] bg-[var(--bg-elevated)] p-6 sm:p-8">
          <div className="flex flex-col justify-between gap-6 lg:flex-row lg:items-center">
            <div className="max-w-2xl">
              <div className="inline-flex items-center gap-2 rounded-full border border-[var(--accent-border)] bg-[var(--accent-soft)] px-3 py-1 text-xs font-semibold text-[var(--accent-highlight)]">
                <TruckIcon className="h-3.5 w-3.5" />
                <span>Express Dispatch Benefit</span>
              </div>
              <h2 className="mt-3 text-xl font-bold tracking-tight text-[var(--text-primary)] sm:text-2xl">
                Complimentary shipping on orders above ₹2,500
              </h2>
              <p className="mt-1.5 text-sm leading-relaxed text-[var(--text-secondary)]">
                Every line-item order deducts inventory atomically in PostgreSQL
                and emits a durable event through the Redpanda/Kafka outbox.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-3 shrink-0">
              <Button onClick={onExploreCatalog}>
                <BoltIcon className="h-4 w-4" />
                <span>Shop All Hardware</span>
                <ArrowRightIcon className="h-4 w-4" />
              </Button>
            </div>
          </div>
        </div>
      </section>

      {/* Recently Viewed Products */}
      {recentProducts.length > 0 && (
        <section className="mx-auto max-w-7xl px-4 pt-12 sm:px-6 lg:px-8">
          <SectionHeader
            eyebrow="Your History"
            title="Recently Viewed"
            subtitle="Jump back to hardware you inspected."
          />

          <div className="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {recentProducts.map((product) => (
              <button
                key={`recent-${product.id}`}
                type="button"
                onClick={() => onSelectProduct(product)}
                className="group flex items-center gap-4 rounded-[var(--radius-lg)] border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-3 text-left transition hover:border-[var(--border-strong)] hover:bg-[var(--bg-surface)]"
              >
                <div className="h-16 w-20 shrink-0 overflow-hidden rounded-[var(--radius-md)] border border-[var(--border-subtle)] bg-[#111318]">
                  <img
                    src={resolveProductImage(product)}
                    alt={product.name}
                    loading="lazy"
                    className="h-full w-full object-cover transition duration-300 group-hover:scale-105"
                  />
                </div>
                <div className="min-w-0 flex-1">
                  <p className="text-[11px] font-semibold uppercase tracking-wider text-[var(--accent-highlight)]">
                    {product.category}
                  </p>
                  <h3 className="truncate text-sm font-bold text-[var(--text-primary)]">
                    {product.name}
                  </h3>
                  <p className="mt-0.5 text-sm font-semibold text-[var(--text-secondary)] tabular-nums">
                    {formatINR(product.price)}
                  </p>
                </div>
                <ArrowRightIcon className="h-4 w-4 shrink-0 text-[var(--text-muted)] transition group-hover:translate-x-0.5 group-hover:text-[var(--text-primary)]" />
              </button>
            ))}
          </div>
        </section>
      )}
    </>
  )
}
