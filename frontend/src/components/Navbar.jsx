import { useState } from 'react'
import {
  BellIcon,
  BoltIcon,
  CartIcon,
  CloseIcon,
  MenuIcon,
  ReceiptIcon,
  SearchIcon,
} from './Icons'

export default function Navbar({
  search,
  onSearchChange,
  categories,
  selectedCategory,
  onSelectCategory,
  cartCount,
  unreadNotifications,
  onOpenCart,
  onToggleNotifications,
  isNotificationsOpen,
  onNavigateHome,
  onNavigateOrders,
  currentView,
  apiHealthy,
}) {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false)

  const handleCategoryNav = (category) => {
    onSelectCategory(category)
    setMobileMenuOpen(false)
    if (currentView !== 'store') {
      onNavigateHome()
      window.setTimeout(() => {
        document.getElementById('products')?.scrollIntoView({ behavior: 'smooth' })
      }, 80)
    } else {
      document.getElementById('products')?.scrollIntoView({ behavior: 'smooth' })
    }
  }

  const handleSearchInput = (value) => {
    onSearchChange(value)
    if (currentView !== 'store' && value.trim()) {
      onNavigateHome()
    }
  }

  const navCategories = (categories || ['All']).slice(0, 5)

  return (
    <header className="sticky top-0 z-40 border-b border-[var(--border-subtle)] bg-[var(--bg-glass)] backdrop-blur-xl">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="flex h-16 items-center justify-between gap-3 lg:gap-6">
          {/* Brand */}
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setMobileMenuOpen((prev) => !prev)}
              aria-label={mobileMenuOpen ? 'Close navigation menu' : 'Open navigation menu'}
              aria-expanded={mobileMenuOpen}
              className="inline-flex h-9 w-9 items-center justify-center rounded-[var(--radius-md)] border border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-secondary)] transition hover:border-[var(--border-default)] hover:text-[var(--text-primary)] lg:hidden"
            >
              {mobileMenuOpen ? (
                <CloseIcon className="h-4 w-4" />
              ) : (
                <MenuIcon className="h-4 w-4" />
              )}
            </button>

            <button
              type="button"
              onClick={() => {
                setMobileMenuOpen(false)
                onNavigateHome()
              }}
              className="group flex items-center gap-2.5 text-left focus:outline-none"
            >
              <div className="flex h-9 w-9 items-center justify-center rounded-[var(--radius-md)] bg-[var(--accent-primary)] text-white shadow-sm shadow-blue-500/25 transition group-hover:bg-[var(--accent-primary-hover)]">
                <BoltIcon className="h-4.5 w-4.5" />
              </div>
              <div>
                <span className="text-lg font-bold tracking-tight text-[var(--text-primary)]">
                  Shop<span className="text-[var(--accent-highlight)]">Stream</span>
                </span>
                <span className="hidden sm:block text-[10px] font-medium uppercase tracking-[0.12em] text-[var(--text-muted)] leading-none mt-0.5">
                  Precision Hardware
                </span>
              </div>
            </button>
          </div>

          {/* Desktop Category Links */}
          <nav
            aria-label="Primary categories"
            className="hidden lg:flex items-center gap-1"
          >
            {navCategories.map((category) => {
              const isActive =
                currentView === 'store' && selectedCategory === category
              return (
                <button
                  key={category}
                  type="button"
                  onClick={() => handleCategoryNav(category)}
                  className={`rounded-[var(--radius-sm)] px-3 py-1.5 text-xs font-medium transition ${
                    isActive
                      ? 'bg-[var(--bg-surface)] text-[var(--text-primary)] border border-[var(--border-default)]'
                      : 'text-[var(--text-secondary)] hover:bg-[var(--bg-surface)]/70 hover:text-[var(--text-primary)] border border-transparent'
                  }`}
                >
                  {category === 'All' ? 'Catalog' : category}
                </button>
              )
            })}
          </nav>

          {/* Desktop Search Bar */}
          <div className="hidden md:flex flex-1 max-w-md">
            <div className="relative w-full">
              <SearchIcon className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--text-muted)]" />
              <input
                type="text"
                value={search}
                onChange={(e) => handleSearchInput(e.target.value)}
                placeholder="Search hardware, peripherals, gear..."
                aria-label="Search products"
                className="h-9.5 w-full rounded-[var(--radius-md)] border border-[var(--border-subtle)] bg-[var(--bg-elevated)] pl-10 pr-9 text-sm text-[var(--text-primary)] placeholder:text-[var(--text-muted)] transition focus:border-[var(--accent-primary)] focus:bg-[var(--bg-surface)] focus:outline-none focus:ring-2 focus:ring-[var(--accent-soft)]"
              />
              {search && (
                <button
                  type="button"
                  onClick={() => onSearchChange('')}
                  aria-label="Clear search"
                  className="absolute right-2 top-1/2 -translate-y-1/2 rounded-md p-1 text-[var(--text-muted)] hover:bg-[var(--bg-surface-hover)] hover:text-[var(--text-primary)]"
                >
                  <CloseIcon className="h-3.5 w-3.5" />
                </button>
              )}
            </div>
          </div>

          {/* Right Actions */}
          <div className="flex items-center gap-2">
            {/* API Status Pill */}
            <div
              className="hidden xl:inline-flex items-center gap-1.5 rounded-full border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-2.5 py-1 text-[11px] font-medium text-[var(--text-secondary)]"
              title={
                apiHealthy === null
                  ? 'Checking FastAPI backend status...'
                  : apiHealthy
                    ? 'FastAPI backend & Kafka pipeline connected'
                    : 'FastAPI backend offline (start server on port 8000)'
              }
            >
              <span
                className={`h-1.5 w-1.5 rounded-full ${
                  apiHealthy === null
                    ? 'bg-slate-400 animate-pulse'
                    : apiHealthy
                      ? 'bg-emerald-400'
                      : 'bg-amber-400'
                }`}
              />
              <span>
                {apiHealthy === null
                  ? 'Checking'
                  : apiHealthy
                    ? 'API Online'
                    : 'API Offline'}
              </span>
            </div>

            {/* Order History Link */}
            <button
              type="button"
              onClick={() => {
                setMobileMenuOpen(false)
                onNavigateOrders()
              }}
              aria-label="View order history"
              className={`hidden sm:inline-flex h-9.5 items-center gap-1.5 rounded-[var(--radius-md)] border px-3 text-xs font-semibold transition ${
                currentView === 'orders'
                  ? 'border-[var(--accent-border)] bg-[var(--accent-soft)] text-[var(--accent-highlight)]'
                  : 'border-[var(--border-subtle)] bg-[var(--bg-elevated)] text-[var(--text-secondary)] hover:border-[var(--border-default)] hover:text-[var(--text-primary)]'
              }`}
            >
              <ReceiptIcon className="h-4 w-4" />
              <span>Orders</span>
            </button>

            {/* Notification Bell */}
            <button
              type="button"
              onClick={onToggleNotifications}
              aria-label={`Notifications${unreadNotifications > 0 ? ` (${unreadNotifications} unread)` : ''}`}
              aria-expanded={isNotificationsOpen}
              className={`relative inline-flex h-9.5 w-9.5 items-center justify-center rounded-[var(--radius-md)] border transition ${
                isNotificationsOpen
                  ? 'border-[var(--accent-border)] bg-[var(--accent-soft)] text-[var(--accent-highlight)]'
                  : 'border-[var(--border-subtle)] bg-[var(--bg-elevated)] text-[var(--text-secondary)] hover:border-[var(--border-default)] hover:text-[var(--text-primary)]'
              }`}
            >
              <BellIcon className="h-4.5 w-4.5" />
              {unreadNotifications > 0 && (
                <span className="absolute -right-1 -top-1 inline-flex h-4 min-w-[16px] items-center justify-center rounded-full bg-[var(--accent-primary)] px-1 text-[10px] font-bold text-white tabular-nums">
                  {unreadNotifications > 99 ? '99+' : unreadNotifications}
                </span>
              )}
            </button>

            {/* Cart Button */}
            <button
              type="button"
              onClick={onOpenCart}
              aria-label={`Open shopping cart with ${cartCount} items`}
              className="relative inline-flex h-9.5 items-center gap-2 rounded-[var(--radius-md)] bg-[var(--accent-primary)] px-3.5 text-xs font-semibold text-white shadow-sm shadow-blue-500/20 transition hover:bg-[var(--accent-primary-hover)] active:scale-[0.98]"
            >
              <CartIcon className="h-4 w-4" />
              <span className="hidden sm:inline">Cart</span>
              <span className="inline-flex h-5 min-w-[20px] items-center justify-center rounded-full bg-white/15 px-1.5 text-[11px] font-bold text-white tabular-nums">
                {cartCount}
              </span>
            </button>
          </div>
        </div>

        {/* Mobile Search Bar */}
        <div className="pb-3 md:hidden">
          <div className="relative w-full">
            <SearchIcon className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--text-muted)]" />
            <input
              type="text"
              value={search}
              onChange={(e) => handleSearchInput(e.target.value)}
              placeholder="Search laptops, mice, headphones..."
              aria-label="Search products"
              className="h-9.5 w-full rounded-[var(--radius-md)] border border-[var(--border-subtle)] bg-[var(--bg-elevated)] pl-10 pr-9 text-sm text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:border-[var(--accent-primary)] focus:bg-[var(--bg-surface)] focus:outline-none"
            />
            {search && (
              <button
                type="button"
                onClick={() => onSearchChange('')}
                aria-label="Clear search"
                className="absolute right-2 top-1/2 -translate-y-1/2 rounded-md p-1 text-[var(--text-muted)] hover:text-[var(--text-primary)]"
              >
                <CloseIcon className="h-3.5 w-3.5" />
              </button>
            )}
          </div>
        </div>

        {/* Mobile Navigation Drawer */}
        {mobileMenuOpen && (
          <div className="border-t border-[var(--border-subtle)] py-3 lg:hidden">
            <div className="flex flex-col gap-1">
              <button
                type="button"
                onClick={() => {
                  setMobileMenuOpen(false)
                  onNavigateHome()
                }}
                className={`flex items-center justify-between rounded-[var(--radius-sm)] px-3 py-2 text-left text-sm font-medium ${
                  currentView === 'store'
                    ? 'bg-[var(--bg-surface)] text-[var(--text-primary)]'
                    : 'text-[var(--text-secondary)] hover:bg-[var(--bg-surface)]'
                }`}
              >
                <span>Storefront</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  setMobileMenuOpen(false)
                  onNavigateOrders()
                }}
                className={`flex items-center justify-between rounded-[var(--radius-sm)] px-3 py-2 text-left text-sm font-medium ${
                  currentView === 'orders'
                    ? 'bg-[var(--bg-surface)] text-[var(--text-primary)]'
                    : 'text-[var(--text-secondary)] hover:bg-[var(--bg-surface)]'
                }`}
              >
                <span>Order History</span>
              </button>

              <div className="mt-2 border-t border-[var(--border-subtle)] pt-2">
                <p className="px-3 pb-1.5 text-[11px] font-semibold uppercase tracking-wider text-[var(--text-muted)]">
                  Categories
                </p>
                <div className="flex flex-wrap gap-1.5 px-2">
                  {(categories || ['All']).map((category) => {
                    const active =
                      currentView === 'store' && selectedCategory === category
                    return (
                      <button
                        key={category}
                        type="button"
                        onClick={() => handleCategoryNav(category)}
                        className={`rounded-full px-3 py-1 text-xs font-medium transition ${
                          active
                            ? 'bg-[var(--accent-primary)] text-white'
                            : 'border border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-secondary)]'
                        }`}
                      >
                        {category}
                      </button>
                    )
                  })}
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    </header>
  )
}
