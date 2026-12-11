const BADGE_CLASSES = {
  neutral:
    'border border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-secondary)]',
  accent:
    'border border-[var(--accent-border)] bg-[var(--accent-soft)] text-[var(--accent-highlight)]',
  success:
    'border border-emerald-500/30 bg-emerald-500/12 text-emerald-300',
  warning:
    'border border-amber-500/30 bg-amber-500/12 text-amber-300',
  danger:
    'border border-rose-500/30 bg-rose-500/12 text-rose-300',
}

/**
 * Reusable pill badge for status, stock, and category labels.
 */
export default function Badge({
  children,
  variant = 'neutral',
  className = '',
}) {
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-[11px] font-semibold tracking-wide ${BADGE_CLASSES[variant] || BADGE_CLASSES.neutral} ${className}`}
    >
      {children}
    </span>
  )
}
