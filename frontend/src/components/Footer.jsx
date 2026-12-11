import { BoltIcon } from './Icons'

const CURRENT_YEAR = new Date().getFullYear()

export default function Footer({ onNavigateHome, onNavigateOrders }) {
  return (
    <footer className="border-t border-[var(--border-subtle)] bg-[var(--bg-elevated)]">
      <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
        <div className="grid gap-8 sm:grid-cols-2 lg:grid-cols-4">
          <div className="sm:col-span-2">
            <div className="flex items-center gap-2.5 font-bold text-[var(--text-primary)]">
              <span className="flex h-7 w-7 items-center justify-center rounded-[var(--radius-sm)] bg-[var(--accent-primary)] text-white">
                <BoltIcon className="h-4 w-4" />
              </span>
              <span className="text-lg tracking-tight">
                Shop<span className="text-[var(--accent-highlight)]">Stream</span>
              </span>
            </div>
            <p className="mt-3 max-w-md text-sm leading-relaxed text-[var(--text-secondary)]">
              Precision electronics storefront backed by FastAPI, PostgreSQL
              Transactional Outbox, and Redpanda/Kafka event streaming.
            </p>
          </div>

          <div>
            <h3 className="text-xs font-semibold uppercase tracking-wider text-[var(--text-muted)]">
              Storefront
            </h3>
            <ul className="mt-3 space-y-2 text-sm text-[var(--text-secondary)]">
              <li>
                <button
                  type="button"
                  onClick={() => {
                    onNavigateHome?.()
                    window.setTimeout(() => {
                      document
                        .getElementById('products')
                        ?.scrollIntoView({ behavior: 'smooth' })
                    }, 50)
                  }}
                  className="transition hover:text-[var(--text-primary)]"
                >
                  All Products
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => {
                    onNavigateHome?.()
                    window.setTimeout(() => {
                      document
                        .getElementById('categories')
                        ?.scrollIntoView({ behavior: 'smooth' })
                    }, 50)
                  }}
                  className="transition hover:text-[var(--text-primary)]"
                >
                  Hardware Categories
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={onNavigateOrders}
                  className="transition hover:text-[var(--text-primary)]"
                >
                  Order History &amp; Tracking
                </button>
              </li>
            </ul>
          </div>

          <div>
            <h3 className="text-xs font-semibold uppercase tracking-wider text-[var(--text-muted)]">
              Guarantees
            </h3>
            <ul className="mt-3 space-y-2 text-sm text-[var(--text-secondary)]">
              <li>Free express shipping over ₹2,500</li>
              <li>Atomic PostgreSQL stock locking</li>
              <li>Durable Kafka order receipts</li>
            </ul>
          </div>
        </div>

        <div className="mt-10 flex flex-col items-center justify-between gap-3 border-t border-[var(--border-subtle)] pt-6 text-xs text-[var(--text-muted)] sm:flex-row">
          <p>© {CURRENT_YEAR} ShopStream Electronics. All rights reserved.</p>
          <p>Powered by React, FastAPI &amp; Redpanda/Kafka</p>
        </div>
      </div>
    </footer>
  )
}
