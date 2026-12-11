import Button from './Button'

/**
 * Unified empty / error / informational card for resilient API states.
 */
export default function StateCard({
  icon,
  title,
  description,
  actionLabel,
  onAction,
  tone = 'neutral',
  role,
  className = '',
}) {
  const toneClasses =
    tone === 'error'
      ? 'border-rose-500/30 bg-rose-500/8'
      : 'border-[var(--border-subtle)] bg-[var(--bg-elevated)]'

  const iconContainerClasses =
    tone === 'error'
      ? 'bg-rose-500/15 text-rose-400 border-rose-500/30'
      : 'bg-[var(--bg-surface)] text-[var(--text-secondary)] border-[var(--border-subtle)]'

  return (
    <div
      role={role}
      className={`rounded-[var(--radius-xl)] border px-6 py-12 text-center ${toneClasses} ${className}`}
    >
      {icon && (
        <div
          className={`mx-auto flex h-12 w-12 items-center justify-center rounded-2xl border ${iconContainerClasses}`}
        >
          {icon}
        </div>
      )}
      <h3 className="mt-4 text-lg font-semibold text-[var(--text-primary)]">
        {title}
      </h3>
      {description && (
        <p className="mx-auto mt-1.5 max-w-md text-sm leading-relaxed text-[var(--text-secondary)]">
          {description}
        </p>
      )}
      {actionLabel && onAction && (
        <div className="mt-5">
          <Button
            variant={tone === 'error' ? 'danger' : 'primary'}
            onClick={onAction}
          >
            {actionLabel}
          </Button>
        </div>
      )}
    </div>
  )
}
