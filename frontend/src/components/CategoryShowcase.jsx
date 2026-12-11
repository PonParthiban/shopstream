import { STORE_CATEGORIES } from '../utils/productMedia'
import { ChevronRightIcon } from './Icons'
import SectionHeader from './ui/SectionHeader'

function getMatchingProducts(categoryItem, products) {
  return products.filter((product) => {
    const catLower = (product.category || '').toLowerCase()
    const nameLower = (product.name || '').toLowerCase()
    if (catLower === categoryItem.key.toLowerCase()) return true
    return categoryItem.matchTerms.some(
      (term) => nameLower.includes(term) || catLower.includes(term)
    )
  })
}

export default function CategoryShowcase({
  products,
  onSelectCategoryFilter,
  onExploreAll,
}) {
  return (
    <section
      id="categories"
      className="mx-auto max-w-7xl px-4 pt-12 pb-4 sm:px-6 lg:px-8"
    >
      <SectionHeader
        eyebrow="Browse by Department"
        title="Popular Categories"
        subtitle="Explore our core electronics categories. Counts reflect live FastAPI inventory."
        action={
          <button
            type="button"
            onClick={onExploreAll}
            className="inline-flex items-center gap-1 text-xs font-semibold text-[var(--accent-highlight)] transition hover:underline"
          >
            <span>View full catalog</span>
            <ChevronRightIcon className="h-3.5 w-3.5" />
          </button>
        }
      />

      <div className="mt-6 grid grid-cols-2 gap-3.5 sm:grid-cols-4">
        {STORE_CATEGORIES.map((category) => {
          const matches = getMatchingProducts(category, products)
          const exactBackendCategory = products.find(
            (p) =>
              (p.category || '').toLowerCase() === category.key.toLowerCase()
          )?.category

          const handleClick = () => {
            if (exactBackendCategory) {
              onSelectCategoryFilter({ category: exactBackendCategory, search: '' })
              return
            }
            if (matches.length > 0) {
              const matchedBackendCategory = matches[0].category
              onSelectCategoryFilter({
                category: matchedBackendCategory || 'All',
                search: '',
              })
              return
            }
            onSelectCategoryFilter({ category: category.key, search: '' })
          }

          return (
            <button
              key={category.key}
              type="button"
              onClick={handleClick}
              className="group flex items-center gap-3.5 rounded-[var(--radius-lg)] border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-3 text-left transition duration-200 hover:-translate-y-0.5 hover:border-[var(--border-strong)] hover:bg-[var(--bg-surface)]"
            >
              <div className="h-14 w-14 shrink-0 overflow-hidden rounded-[var(--radius-md)] border border-[var(--border-subtle)] bg-[#111318]">
                <img
                  src={category.image}
                  alt={category.label}
                  loading="lazy"
                  className="h-full w-full object-cover object-center transition duration-300 group-hover:scale-105"
                />
              </div>
              <div className="min-w-0 flex-1">
                <h3 className="truncate text-sm font-semibold text-[var(--text-primary)] group-hover:text-[var(--accent-highlight)]">
                  {category.label}
                </h3>
                <p className="mt-0.5 truncate text-[11px] text-[var(--text-muted)]">
                  {category.tagline}
                </p>
                <p className="mt-1 text-[11px] font-medium text-[var(--text-secondary)] tabular-nums">
                  {matches.length > 0
                    ? `${matches.length} ${matches.length === 1 ? 'item' : 'items'}`
                    : 'Catalog pending'}
                </p>
              </div>
            </button>
          )
        })}
      </div>
    </section>
  )
}
