import { BoltIcon, CartIcon, CloseIcon, SearchIcon } from './Icons'

export default function Navbar({
  search,
  onSearchChange,
  cartCount,
  onOpenCart,
  onNavigateHome,
  currentView,
  apiHealthy,
}) {
  return (
    <header className="sticky top-0 z-40 border-b border-slate-200/80 bg-white/90 backdrop-blur-md">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="flex h-16 items-center justify-between gap-4">
          {/* Brand */}
          <button
            type="button"
            onClick={onNavigateHome}
            className="flex items-center gap-2.5 text-left focus:outline-none group"
          >
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-indigo-600 text-white shadow-sm shadow-indigo-600/30 transition group-hover:bg-indigo-700">
              <BoltIcon className="h-5 w-5" />
            </div>
            <div>
              <span className="text-xl font-bold tracking-tight text-slate-900">
                Shop<span className="text-indigo-600">Stream</span>
              </span>
              <span className="hidden sm:block text-[11px] font-medium text-slate-500 leading-none">
                Kafka-Powered Store
              </span>
            </div>
          </button>

          {/* Desktop Search Bar */}
          {currentView === 'store' && (
            <div className="hidden md:flex flex-1 max-w-lg">
              <div className="relative w-full">
                <SearchIcon className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                <input
                  type="text"
                  value={search}
                  onChange={(e) => onSearchChange(e.target.value)}
                  placeholder="Search laptops, headphones, accessories..."
                  aria-label="Search products"
                  className="w-full rounded-xl border border-slate-200 bg-slate-50 py-2 pl-10 pr-9 text-sm text-slate-900 placeholder:text-slate-400 transition focus:border-indigo-500 focus:bg-white focus:outline-none focus:ring-4 focus:ring-indigo-500/10"
                />
                {search && (
                  <button
                    type="button"
                    onClick={() => onSearchChange('')}
                    aria-label="Clear search"
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded-md p-1 text-slate-400 hover:bg-slate-200/60 hover:text-slate-600"
                  >
                    <CloseIcon className="h-3.5 w-3.5" />
                  </button>
                )}
              </div>
            </div>
          )}

          {/* Right actions */}
          <div className="flex items-center gap-3">
            {/* API Status Indicator */}
            <div
              className="hidden sm:inline-flex items-center gap-1.5 rounded-full border border-slate-200 bg-slate-50 px-3 py-1 text-xs font-medium text-slate-600"
              title={
                apiHealthy === null
                  ? 'Checking order stream status...'
                  : apiHealthy
                  ? 'FastAPI & Kafka order pipeline ready'
                  : 'Order API offline (start FastAPI on port 8000)'
              }
            >
              <span
                className={`h-2 w-2 rounded-full ${
                  apiHealthy === null
                    ? 'bg-slate-400 animate-pulse'
                    : apiHealthy
                    ? 'bg-emerald-500'
                    : 'bg-amber-500'
                }`}
              />
              <span>
                {apiHealthy === null
                  ? 'Checking API'
                  : apiHealthy
                  ? 'Stream Online'
                  : 'API Offline'}
              </span>
            </div>

            {currentView !== 'store' && (
              <button
                type="button"
                onClick={onNavigateHome}
                className="rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-sm font-medium text-slate-700 transition hover:bg-slate-50"
              >
                Storefront
              </button>
            )}

            <button
              type="button"
              onClick={onOpenCart}
              aria-label={`Open shopping cart with ${cartCount} items`}
              className="relative inline-flex items-center gap-2 rounded-xl bg-slate-900 px-3.5 py-2 text-sm font-semibold text-white shadow-sm transition hover:bg-slate-800 active:scale-[0.98]"
            >
              <CartIcon className="h-4 w-4" />
              <span className="hidden sm:inline">Cart</span>
              <span className="inline-flex h-5 min-w-[20px] items-center justify-center rounded-full bg-indigo-500 px-1.5 text-xs font-bold text-white">
                {cartCount}
              </span>
            </button>
          </div>
        </div>

        {/* Mobile Search Bar */}
        {currentView === 'store' && (
          <div className="pb-3 md:hidden">
            <div className="relative w-full">
              <SearchIcon className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                value={search}
                onChange={(e) => onSearchChange(e.target.value)}
                placeholder="Search products..."
                aria-label="Search products"
                className="w-full rounded-xl border border-slate-200 bg-slate-50 py-2 pl-10 pr-9 text-sm text-slate-900 placeholder:text-slate-400 focus:border-indigo-500 focus:bg-white focus:outline-none focus:ring-4 focus:ring-indigo-500/10"
              />
              {search && (
                <button
                  type="button"
                  onClick={() => onSearchChange('')}
                  aria-label="Clear search"
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded-md p-1 text-slate-400 hover:text-slate-600"
                >
                  <CloseIcon className="h-3.5 w-3.5" />
                </button>
              )}
            </div>
          </div>
        )}
      </div>
    </header>
  )
}
