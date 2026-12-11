import { useState } from 'react'
import { HERO_IMAGE, PRODUCT_IMAGES } from '../utils/productMedia'
import {
  ArrowRightIcon,
  BoltIcon,
  ReceiptIcon,
  ShieldCheckIcon,
  TruckIcon,
} from './Icons'
import Button from './ui/Button'

export default function HeroSection({
  onExploreClick,
  onViewOrders,
  productCount,
}) {
  const [imgSrc, setImgSrc] = useState(HERO_IMAGE)

  return (
    <section className="relative overflow-hidden border-b border-[var(--border-subtle)] bg-[var(--bg-elevated)]">
      <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 sm:py-14 lg:px-8 lg:py-16">
        <div className="grid items-center gap-8 lg:grid-cols-12 lg:gap-12">
          {/* Copy Column */}
          <div className="lg:col-span-6">
            <div className="inline-flex items-center gap-2 rounded-full border border-[var(--border-default)] bg-[var(--bg-surface)] px-3 py-1 text-xs font-medium text-[var(--text-secondary)]">
              <BoltIcon className="h-3.5 w-3.5 text-[var(--accent-highlight)]" />
              <span>Real-time inventory &amp; instant Kafka order dispatch</span>
            </div>

            <h1 className="mt-5 text-3xl font-extrabold tracking-tight text-[var(--text-primary)] sm:text-5xl lg:leading-[1.08]">
              Precision electronics for work and play.
            </h1>

            <p className="mt-4 max-w-xl text-base leading-relaxed text-[var(--text-secondary)] sm:text-lg">
              Explore performance laptops, pro-grade peripherals, and studio
              hardware backed by live stock validation and transactional order
              streaming.
            </p>

            <div className="mt-7 flex flex-wrap items-center gap-3">
              <Button size="lg" onClick={onExploreClick}>
                <span>Shop Now</span>
                <ArrowRightIcon className="h-4 w-4" />
              </Button>

              <Button variant="secondary" size="lg" onClick={onViewOrders}>
                <ReceiptIcon className="h-4 w-4 text-[var(--text-secondary)]" />
                <span>Order History</span>
              </Button>
            </div>

            {/* Trust / Spec Strip */}
            <dl className="mt-9 grid grid-cols-2 gap-4 border-t border-[var(--border-subtle)] pt-6 sm:grid-cols-3">
              <div>
                <dt className="flex items-center gap-1.5 text-xs font-medium text-[var(--text-muted)]">
                  <TruckIcon className="h-3.5 w-3.5 text-[var(--accent-highlight)]" />
                  <span>Shipping</span>
                </dt>
                <dd className="mt-1 text-sm font-semibold text-[var(--text-primary)]">
                  Free over ₹2,500
                </dd>
              </div>
              <div>
                <dt className="flex items-center gap-1.5 text-xs font-medium text-[var(--text-muted)]">
                  <ShieldCheckIcon className="h-3.5 w-3.5 text-emerald-400" />
                  <span>Checkout</span>
                </dt>
                <dd className="mt-1 text-sm font-semibold text-[var(--text-primary)]">
                  Transactional Outbox
                </dd>
              </div>
              <div className="col-span-2 sm:col-span-1">
                <dt className="flex items-center gap-1.5 text-xs font-medium text-[var(--text-muted)]">
                  <BoltIcon className="h-3.5 w-3.5 text-[var(--accent-highlight)]" />
                  <span>Live Catalog</span>
                </dt>
                <dd className="mt-1 text-sm font-semibold text-[var(--text-primary)] tabular-nums">
                  {productCount > 0 ? `${productCount} products ready` : 'Synced with API'}
                </dd>
              </div>
            </dl>
          </div>

          {/* Visual Showcase Column */}
          <div className="lg:col-span-6">
            <div className="relative overflow-hidden rounded-[var(--radius-xl)] border border-[var(--border-default)] bg-[var(--bg-canvas)] shadow-[var(--shadow-card)]">
              <div className="aspect-[16/10] w-full overflow-hidden">
                <img
                  src={imgSrc}
                  onError={() => {
                    if (imgSrc !== PRODUCT_IMAGES.laptop) {
                      setImgSrc(PRODUCT_IMAGES.laptop)
                    }
                  }}
                  alt="Flagship dark studio laptop and desktop electronics setup"
                  className="h-full w-full object-cover object-center transition duration-500 hover:scale-[1.02]"
                />
              </div>

              <div className="flex items-center justify-between border-t border-[var(--border-subtle)] bg-[var(--bg-surface)]/90 px-5 py-3.5 backdrop-blur-md">
                <div>
                  <p className="text-xs font-semibold text-[var(--text-primary)]">
                    ShopStream Flagship Collection
                  </p>
                  <p className="text-[11px] text-[var(--text-secondary)]">
                    Direct FastAPI stock checks · Instant ORD receipt
                  </p>
                </div>
                <button
                  type="button"
                  onClick={onExploreClick}
                  className="inline-flex items-center gap-1 text-xs font-semibold text-[var(--accent-highlight)] hover:underline"
                >
                  <span>Browse</span>
                  <ArrowRightIcon className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  )
}
