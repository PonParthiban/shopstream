import { BoltIcon } from './Icons'

const CURRENT_YEAR = new Date().getFullYear()

export default function Footer() {
  return (
    <footer className="border-t border-slate-200 bg-white">
      <div className="mx-auto flex max-w-7xl flex-col items-center justify-between gap-4 px-4 py-8 text-sm text-slate-500 sm:flex-row sm:px-6 lg:px-8">
        <div className="flex items-center gap-2 font-semibold text-slate-800">
          <span className="flex h-6 w-6 items-center justify-center rounded-lg bg-indigo-600 text-white">
            <BoltIcon className="h-3.5 w-3.5" />
          </span>
          <span>ShopStream</span>
        </div>

        <p className="text-center text-xs sm:text-sm">
          © {CURRENT_YEAR} ShopStream. Event-driven commerce powered
          by FastAPI &amp; Redpanda/Kafka.
        </p>
      </div>
    </footer>
  )
}
