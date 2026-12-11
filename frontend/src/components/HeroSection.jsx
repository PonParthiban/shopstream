import { ArrowRightIcon, BoltIcon, ShieldCheckIcon, TruckIcon } from './Icons'

export default function HeroSection({ onExploreClick }) {
  return (
    <section className="relative overflow-hidden bg-slate-900 text-white">
      {/* Subtle decorative gradients */}
      <div
        className="pointer-events-none absolute -top-24 right-0 h-96 w-96 rounded-full bg-indigo-500/20 blur-3xl"
        aria-hidden="true"
      />
      <div
        className="pointer-events-none absolute -bottom-24 left-0 h-80 w-80 rounded-full bg-sky-500/15 blur-3xl"
        aria-hidden="true"
      />

      <div className="relative mx-auto max-w-7xl px-4 py-12 sm:px-6 sm:py-16 lg:px-8 lg:py-20">
        <div className="grid items-center gap-10 lg:grid-cols-12">
          <div className="lg:col-span-7">
            <div className="inline-flex items-center gap-2 rounded-full border border-indigo-400/30 bg-indigo-500/10 px-3.5 py-1 text-xs font-semibold text-indigo-200">
              <BoltIcon className="h-3.5 w-3.5 text-indigo-300" />
              <span>Real-Time Order Streaming via Redpanda &amp; Kafka</span>
            </div>

            <h1 className="mt-5 text-3xl font-extrabold tracking-tight sm:text-5xl lg:text-[3.25rem] lg:leading-[1.1]">
              Next-gen tech gear,{' '}
              <span className="bg-gradient-to-r from-indigo-300 via-sky-300 to-emerald-300 bg-clip-text text-transparent">
                delivered at stream speed.
              </span>
            </h1>

            <p className="mt-4 max-w-2xl text-base text-slate-300 sm:text-lg">
              Shop curated electronics, audio gear, and everyday desk essentials.
              Every checkout publishes an instant, durable order event straight
              to our Kafka pipeline.
            </p>

            <div className="mt-8 flex flex-wrap items-center gap-4">
              <button
                type="button"
                onClick={onExploreClick}
                className="inline-flex items-center gap-2 rounded-xl bg-indigo-500 px-6 py-3 text-sm font-semibold text-white shadow-lg shadow-indigo-500/25 transition hover:bg-indigo-400 active:scale-[0.98]"
              >
                <span>Explore Catalog</span>
                <ArrowRightIcon className="h-4 w-4" />
              </button>

              <div className="flex items-center gap-2 text-sm text-slate-300">
                <TruckIcon className="h-4 w-4 text-emerald-400" />
                <span>Free delivery on orders ₹2,500+</span>
              </div>
            </div>
          </div>

          {/* Feature Highlights Card */}
          <div className="lg:col-span-5">
            <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2 lg:grid-cols-1">
              <div className="rounded-2xl border border-white/10 bg-white/5 p-4 backdrop-blur-sm">
                <div className="flex items-start gap-3.5">
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-indigo-500/20 text-indigo-300">
                    <BoltIcon className="h-5 w-5" />
                  </div>
                  <div>
                    <h2 className="text-sm font-semibold text-white">
                      Event-Driven Checkout
                    </h2>
                    <p className="mt-1 text-xs leading-relaxed text-slate-300">
                      Orders are validated by FastAPI and immediately flushed to
                      the <code className="text-indigo-300">orders</code> Kafka topic.
                    </p>
                  </div>
                </div>
              </div>

              <div className="rounded-2xl border border-white/10 bg-white/5 p-4 backdrop-blur-sm">
                <div className="flex items-start gap-3.5">
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-emerald-500/20 text-emerald-300">
                    <ShieldCheckIcon className="h-5 w-5" />
                  </div>
                  <div>
                    <h2 className="text-sm font-semibold text-white">
                      Guaranteed Order Receipt
                    </h2>
                    <p className="mt-1 text-xs leading-relaxed text-slate-300">
                      Receive unique Kafka order IDs and event UUIDs the moment
                      your purchase is confirmed.
                    </p>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  )
}
