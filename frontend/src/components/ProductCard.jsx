import { resolveProductImage } from '../utils/productMedia'
import { formatINR, getDiscountPercent } from '../utils/formatters'
import { MinusIcon, PlusIcon, StarIcon } from './Icons'
import Badge from './ui/Badge'

export default function ProductCard({
  product,
  cartQuantity,
  orderCount = 0,
  onSelectProduct,
  onAddToCart,
  onIncrement,
  onDecrement,
}) {
  const discountPercent = getDiscountPercent(product.price, product.originalPrice)
  const hasStockField = typeof product.stock === 'number'
  const isOutOfStock = hasStockField && product.stock <= 0
  const isLowStock = hasStockField && product.stock > 0 && product.stock <= 5
  const atStockLimit = hasStockField && cartQuantity >= product.stock
  const imageSrc = resolveProductImage(product)

  return (
    <article className="group flex flex-col overflow-hidden rounded-[var(--radius-lg)] border border-[var(--border-subtle)] bg-[var(--bg-elevated)] transition duration-200 hover:-translate-y-0.5 hover:border-[var(--border-strong)] hover:shadow-[var(--shadow-card)]">
      {/* Product Studio Image */}
      <button
        type="button"
        onClick={() => onSelectProduct?.(product)}
        aria-label={`View details for ${product.name}`}
        className="relative block aspect-[4/3] w-full overflow-hidden border-b border-[var(--border-subtle)] bg-[#111318] text-left focus:outline-none"
      >
        <img
          src={imageSrc}
          alt={product.name}
          loading="lazy"
          className={`h-full w-full object-cover object-center transition duration-300 group-hover:scale-[1.04] ${
            isOutOfStock ? 'opacity-50 grayscale' : ''
          }`}
        />

        {/* Top Badges */}
        <div className="pointer-events-none absolute inset-x-3 top-3 flex items-start justify-between gap-2">
          {isOutOfStock ? (
            <Badge variant="danger">Out of Stock</Badge>
          ) : isLowStock ? (
            <Badge variant="warning">Only {product.stock} left</Badge>
          ) : product.badge ? (
            <Badge variant="accent">{product.badge}</Badge>
          ) : orderCount > 0 ? (
            <Badge variant="neutral">{orderCount} ordered</Badge>
          ) : (
            <span />
          )}

          {discountPercent > 0 && (
            <Badge variant="success">-{discountPercent}%</Badge>
          )}
        </div>
      </button>

      {/* Card Body */}
      <div className="flex flex-1 flex-col p-5">
        <div className="flex items-center justify-between gap-2">
          <span className="text-[11px] font-semibold uppercase tracking-[0.1em] text-[var(--accent-highlight)]">
            {product.category}
          </span>

          <div className="flex items-center gap-2 text-xs">
            {typeof product.rating === 'number' && (
              <div className="flex items-center gap-1 text-[var(--text-secondary)]">
                <StarIcon className="h-3.5 w-3.5 text-amber-400" />
                <span className="font-semibold text-[var(--text-primary)] tabular-nums">
                  {product.rating}
                </span>
                {typeof product.reviews === 'number' && (
                  <span className="text-[var(--text-muted)]">({product.reviews})</span>
                )}
              </div>
            )}

            {hasStockField && !isOutOfStock && (
              <span className="text-[11px] font-medium text-emerald-400 tabular-nums">
                {product.stock} in stock
              </span>
            )}
          </div>
        </div>

        <h3 className="mt-2 text-base font-bold leading-snug text-[var(--text-primary)]">
          <button
            type="button"
            onClick={() => onSelectProduct?.(product)}
            className="text-left transition hover:text-[var(--accent-highlight)] focus:outline-none"
          >
            {product.name}
          </button>
        </h3>

        <p className="mt-1.5 line-clamp-2 text-sm leading-relaxed text-[var(--text-secondary)]">
          {product.description}
        </p>

        {/* Backend-provided specs (rendered only when present) */}
        {Array.isArray(product.specs) && product.specs.length > 0 && (
          <div className="mt-3 flex flex-wrap gap-1.5">
            {product.specs.slice(0, 3).map((spec) => (
              <span
                key={spec}
                className="rounded-md border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-2 py-0.5 text-[11px] font-medium text-[var(--text-secondary)]"
              >
                {spec}
              </span>
            ))}
          </div>
        )}

        {/* Price + Action */}
        <div className="mt-auto flex items-end justify-between gap-3 border-t border-[var(--border-subtle)] pt-4 mt-5">
          <div>
            <div className="text-lg font-extrabold tracking-tight text-[var(--text-primary)] tabular-nums">
              {formatINR(product.price)}
            </div>
            {typeof product.originalPrice === 'number' &&
              product.originalPrice > product.price && (
                <div className="text-xs text-[var(--text-muted)] line-through tabular-nums">
                  {formatINR(product.originalPrice)}
                </div>
              )}
          </div>

          {cartQuantity > 0 ? (
            <div className="inline-flex items-center rounded-[var(--radius-md)] border border-[var(--accent-border)] bg-[var(--accent-soft)] p-0.5">
              <button
                type="button"
                onClick={() => onDecrement(product.id)}
                aria-label={`Decrease quantity of ${product.name}`}
                className="flex h-8 w-8 items-center justify-center rounded-[var(--radius-sm)] text-[var(--accent-highlight)] transition hover:bg-[var(--accent-primary)]/20"
              >
                <MinusIcon className="h-3.5 w-3.5" />
              </button>
              <span className="min-w-[28px] text-center text-xs font-bold text-[var(--text-primary)] tabular-nums">
                {cartQuantity}
              </span>
              <button
                type="button"
                onClick={() => onIncrement(product.id)}
                disabled={atStockLimit}
                aria-label={`Increase quantity of ${product.name}`}
                title={atStockLimit ? `Maximum stock (${product.stock}) reached` : undefined}
                className="flex h-8 w-8 items-center justify-center rounded-[var(--radius-sm)] text-[var(--accent-highlight)] transition hover:bg-[var(--accent-primary)]/20 disabled:cursor-not-allowed disabled:opacity-40"
              >
                <PlusIcon className="h-3.5 w-3.5" />
              </button>
            </div>
          ) : (
            <button
              type="button"
              onClick={() => onAddToCart(product)}
              disabled={isOutOfStock}
              className={`inline-flex h-9 items-center gap-1.5 rounded-[var(--radius-md)] px-3.5 text-xs font-semibold transition ${
                isOutOfStock
                  ? 'cursor-not-allowed border border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-muted)]'
                  : 'bg-[var(--accent-primary)] text-white shadow-sm shadow-blue-500/20 hover:bg-[var(--accent-primary-hover)] active:scale-[0.98]'
              }`}
            >
              {!isOutOfStock && <PlusIcon className="h-3.5 w-3.5" />}
              <span>{isOutOfStock ? 'Unavailable' : 'Add to Cart'}</span>
            </button>
          )}
        </div>
      </div>
    </article>
  )
}
