import { formatINR, getDiscountPercent } from '../utils/formatters'
import { MinusIcon, PlusIcon, StarIcon } from './Icons'

export default function ProductCard({
  product,
  cartQuantity,
  onAddToCart,
  onIncrement,
  onDecrement,
}) {
  const discountPercent = getDiscountPercent(product.price, product.originalPrice)

  return (
    <article className="group flex flex-col overflow-hidden rounded-2xl border border-slate-200/90 bg-white transition duration-200 hover:-translate-y-0.5 hover:border-slate-300 hover:shadow-xl hover:shadow-slate-200/60">
      {/* Product Visual */}
      <div
        className={`relative flex h-48 items-center justify-center bg-gradient-to-br ${product.gradient} p-6`}
      >
        {product.badge && (
          <span className="absolute left-3.5 top-3.5 rounded-full bg-slate-900/85 px-2.5 py-1 text-[11px] font-semibold text-white backdrop-blur-sm">
            {product.badge}
          </span>
        )}

        {discountPercent > 0 && (
          <span className="absolute right-3.5 top-3.5 rounded-full bg-emerald-600 px-2.5 py-1 text-[11px] font-bold text-white">
            -{discountPercent}%
          </span>
        )}

        <span
          className="text-7xl transition duration-300 group-hover:scale-110 select-none"
          role="img"
          aria-label={product.name}
        >
          {product.icon}
        </span>
      </div>

      {/* Content */}
      <div className="flex flex-1 flex-col p-5">
        <div className="flex items-center justify-between gap-2">
          <span className="text-xs font-semibold uppercase tracking-wider text-indigo-600">
            {product.category}
          </span>

          <div className="flex items-center gap-1 text-xs font-medium text-slate-600">
            <StarIcon className="h-3.5 w-3.5 text-amber-400" />
            <span className="font-semibold text-slate-800">{product.rating}</span>
            <span className="text-slate-400">({product.reviews})</span>
          </div>
        </div>

        <h3 className="mt-1.5 text-lg font-bold text-slate-900 leading-snug">
          {product.name}
        </h3>

        <p className="mt-2 line-clamp-2 text-sm text-slate-600 leading-relaxed">
          {product.description}
        </p>

        {/* Specs tags */}
        <div className="mt-3 flex flex-wrap gap-1.5">
          {product.specs.map((spec) => (
            <span
              key={spec}
              className="rounded-md bg-slate-100 px-2 py-0.5 text-[11px] font-medium text-slate-600"
            >
              {spec}
            </span>
          ))}
        </div>

        {/* Price + Action */}
        <div className="mt-auto flex items-end justify-between gap-3 pt-5">
          <div>
            <div className="text-xl font-extrabold text-slate-900">
              {formatINR(product.price)}
            </div>
            {product.originalPrice > product.price && (
              <div className="text-xs text-slate-400 line-through">
                {formatINR(product.originalPrice)}
              </div>
            )}
          </div>

          {cartQuantity > 0 ? (
            <div className="inline-flex items-center rounded-xl border border-indigo-200 bg-indigo-50 p-1">
              <button
                type="button"
                onClick={() => onDecrement(product.id)}
                aria-label={`Decrease quantity of ${product.name}`}
                className="flex h-8 w-8 items-center justify-center rounded-lg text-indigo-700 transition hover:bg-indigo-100"
              >
                <MinusIcon className="h-3.5 w-3.5" />
              </button>
              <span className="min-w-[28px] text-center text-sm font-bold text-indigo-900">
                {cartQuantity}
              </span>
              <button
                type="button"
                onClick={() => onIncrement(product.id)}
                aria-label={`Increase quantity of ${product.name}`}
                className="flex h-8 w-8 items-center justify-center rounded-lg text-indigo-700 transition hover:bg-indigo-100"
              >
                <PlusIcon className="h-3.5 w-3.5" />
              </button>
            </div>
          ) : (
            <button
              type="button"
              onClick={() => onAddToCart(product)}
              className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-indigo-700 active:scale-[0.98]"
            >
              <PlusIcon className="h-4 w-4" />
              <span>Add</span>
            </button>
          )}
        </div>
      </div>
    </article>
  )
}
