import { useEffect, useId, useState } from 'react'
import { Link } from 'react-router-dom'
import { PARKING_STATUS, REPORT_STATUS, TONE_CLASSES } from '../../lib/constants'
import { cn, getParkingStatus } from '../../lib/utils'

/* ---------------------------------- Icon --------------------------------- */

export function Icon({ name, className = '', filled = false, size }) {
  return (
    <span
      className={cn('material-symbols-outlined', filled && 'filled', className)}
      style={size ? { fontSize: size } : undefined}
      aria-hidden="true"
    >
      {name}
    </span>
  )
}

/* --------------------------------- Button -------------------------------- */

const BUTTON_VARIANTS = {
  primary:
    'bg-light-primary text-light-on-primary hover:bg-light-primary-container disabled:bg-light-surface-container-high disabled:text-light-on-surface-variant',
  gold: 'bg-gold-accent text-on-gold-accent hover:opacity-90 disabled:opacity-50',
  outline:
    'border border-light-outline-variant bg-light-surface text-light-primary hover:bg-light-surface-container-low disabled:opacity-50',
  ghost:
    'bg-transparent text-light-on-surface hover:bg-light-surface-container disabled:opacity-50',
  danger: 'bg-light-error text-light-on-error hover:opacity-90 disabled:opacity-50',
  subtle: 'bg-light-surface-container text-light-primary hover:bg-light-surface-container-high',
}

const BUTTON_SIZES = {
  sm: 'px-3 py-1.5 text-label-sm gap-1.5',
  md: 'px-4 py-2.5 text-label-lg gap-2',
  lg: 'px-6 py-3 text-label-lg gap-2',
}

export function Button({
  as,
  to,
  href,
  variant = 'primary',
  size = 'md',
  icon,
  iconRight,
  loading = false,
  disabled = false,
  className,
  children,
  type = 'button',
  ...props
}) {
  const classes = cn(
    'inline-flex items-center justify-center rounded font-label transition-all duration-state-change focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-light-primary disabled:cursor-not-allowed',
    BUTTON_VARIANTS[variant] || BUTTON_VARIANTS.primary,
    BUTTON_SIZES[size] || BUTTON_SIZES.md,
    className,
  )

  const content = (
    <>
      {loading ? (
        <span className="h-4 w-4 animate-spin rounded-full border-2 border-current border-t-transparent" />
      ) : (
        icon && <Icon name={icon} className="text-[1.15em]" />
      )}
      {children}
      {iconRight && !loading && <Icon name={iconRight} className="text-[1.15em]" />}
    </>
  )

  if (to) {
    return (
      <Link to={to} className={classes} {...props}>
        {content}
      </Link>
    )
  }
  if (href) {
    return (
      <a href={href} className={classes} {...props}>
        {content}
      </a>
    )
  }
  const Component = as || 'button'
  return (
    <Component
      type={Component === 'button' ? type : undefined}
      className={classes}
      disabled={Component === 'button' ? disabled || loading : undefined}
      {...props}
    >
      {content}
    </Component>
  )
}

/* ---------------------------------- Card --------------------------------- */

export function Card({ className, children, interactive = false, ...props }) {
  return (
    <div
      className={cn(
        'rounded-md border border-light-outline-variant bg-light-surface-container-lowest',
        interactive &&
          'transition-all duration-state-change hover:-translate-y-0.5 hover:border-light-primary hover:shadow-card',
        className,
      )}
      {...props}
    >
      {children}
    </div>
  )
}

export function CardHeader({ title, description, action, className }) {
  return (
    <div className={cn('flex flex-wrap items-start justify-between gap-3', className)}>
      <div>
        <h2 className="font-headline text-headline-sm text-light-on-surface">{title}</h2>
        {description && (
          <p className="mt-1 font-body text-body-sm text-light-on-surface-variant">{description}</p>
        )}
      </div>
      {action}
    </div>
  )
}

/* --------------------------------- Badge --------------------------------- */

export function Badge({ tone = 'neutral', icon, children, className }) {
  return (
    <span
      className={cn(
        'inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 font-label text-label-sm whitespace-nowrap',
        TONE_CLASSES[tone] || TONE_CLASSES.neutral,
        className,
      )}
    >
      {icon && <Icon name={icon} className="text-[1.1em]" />}
      {children}
    </span>
  )
}

export function ParkingStatusBadge({ location, className }) {
  const status = getParkingStatus(location)
  return (
    <Badge tone={status.tone} icon={status.icon} className={className}>
      {status.label}
    </Badge>
  )
}

export function ReportStatusBadge({ status, className }) {
  const meta = REPORT_STATUS[status] || REPORT_STATUS.baru
  return (
    <Badge tone={meta.tone} icon={meta.icon} className={className}>
      {meta.label}
    </Badge>
  )
}

export function StatusDot({ tone = 'neutral', label }) {
  return (
    <span className="inline-flex items-center gap-1.5 font-body text-body-sm text-light-on-surface-variant">
      <span
        className={cn(
          'h-2.5 w-2.5 rounded-full',
          tone === 'success' && 'bg-success',
          tone === 'warning' && 'bg-warning',
          tone === 'error' && 'bg-light-error',
          tone === 'info' && 'bg-light-tertiary',
          tone === 'neutral' && 'bg-light-outline',
        )}
      />
      {label}
    </span>
  )
}

/* ------------------------------- PageHeader ------------------------------ */

export function Breadcrumb({ items = [] }) {
  return (
    <nav aria-label="Breadcrumb" className="flex flex-wrap items-center gap-1.5 font-body text-body-sm">
      {items.map((item, index) => (
        <span key={`${item.label}-${index}`} className="inline-flex items-center gap-1.5">
          {index > 0 && (
            <Icon name="chevron_right" className="text-[1em] text-light-outline" />
          )}
          {item.to ? (
            <Link to={item.to} className="text-light-on-surface-variant transition-colors hover:text-light-primary">
              {item.label}
            </Link>
          ) : (
            <span className="text-light-on-surface">{item.label}</span>
          )}
        </span>
      ))}
    </nav>
  )
}

export function PageHeader({ eyebrow, title, description, actions, breadcrumb, className }) {
  return (
    <div className={cn('flex flex-col gap-4', className)}>
      {breadcrumb && <Breadcrumb items={breadcrumb} />}
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div className="max-w-3xl">
          {eyebrow && (
            <span className="font-label text-label-sm uppercase tracking-wider text-light-primary">
              {eyebrow}
            </span>
          )}
          <h1 className="mt-1 font-headline text-headline-lg-mobile text-light-on-surface md:text-headline-lg">
            {title}
          </h1>
          {description && (
            <p className="mt-2 max-w-2xl font-body text-body-md text-light-on-surface-variant text-pretty">
              {description}
            </p>
          )}
        </div>
        {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
      </div>
    </div>
  )
}

/* -------------------------------- StatCard ------------------------------- */

export function StatCard({ label, value, icon, hint, tone = 'neutral', to, className }) {
  const content = (
    <Card
      interactive={Boolean(to)}
      className={cn('flex items-center gap-4 p-5', className)}
    >
      {icon && (
        <div
          className={cn(
            'flex h-12 w-12 shrink-0 items-center justify-center rounded-md',
            tone === 'success'
              ? 'bg-success-container text-on-success-container'
              : tone === 'warning'
                ? 'bg-warning-container text-on-warning-container'
                : tone === 'error'
                  ? 'bg-light-error-container text-light-on-error-container'
                  : 'bg-light-surface-container-low text-light-primary',
          )}
        >
          <Icon name={icon} className="text-headline-md" />
        </div>
      )}
      <div className="min-w-0">
        <p className="font-body text-body-sm text-light-on-surface-variant">{label}</p>
        <p
          className={cn(
            'mt-0.5 truncate font-headline text-headline-md tabular-nums',
            tone === 'success' && 'text-success',
            tone === 'warning' && 'text-warning',
            tone === 'error' && 'text-light-error',
            tone === 'neutral' && 'text-light-primary',
          )}
        >
          {value}
        </p>
        {hint && <p className="mt-0.5 font-body text-body-sm text-light-outline">{hint}</p>}
      </div>
    </Card>
  )
  if (to) return <Link to={to}>{content}</Link>
  return content
}

/* --------------------------------- Inputs -------------------------------- */

const FIELD_BASE =
  'w-full rounded border border-light-outline-variant bg-light-surface px-3.5 py-2.5 font-body text-body-md text-light-on-surface placeholder:text-light-outline transition-colors focus:border-light-primary focus:outline-none focus:ring-2 focus:ring-light-primary/15 disabled:bg-light-surface-container-low disabled:text-light-outline'

export function FormField({ label, htmlFor, required, hint, error, children, className }) {
  return (
    <div className={cn('flex flex-col gap-1.5', className)}>
      {label && (
        <label htmlFor={htmlFor} className="font-label text-label-lg text-light-on-surface">
          {label}
          {required && <span className="ml-0.5 text-light-error">*</span>}
        </label>
      )}
      {children}
      {hint && !error && <p className="font-body text-body-sm text-light-on-surface-variant">{hint}</p>}
      {error && (
        <p className="flex items-center gap-1 font-body text-body-sm text-light-error">
          <Icon name="error" className="text-[1.1em]" />
          {error}
        </p>
      )}
    </div>
  )
}

export function Input({ className, ...props }) {
  return <input className={cn(FIELD_BASE, className)} {...props} />
}

export function Textarea({ className, rows = 4, ...props }) {
  return <textarea rows={rows} className={cn(FIELD_BASE, 'resize-y', className)} {...props} />
}

export function Select({ className, children, ...props }) {
  return (
    <select className={cn(FIELD_BASE, 'appearance-none bg-[length:18px] pr-10', className)} {...props}>
      {children}
    </select>
  )
}

export function SearchInput({ value, onChange, placeholder = 'Cari…', className, id }) {
  return (
    <div className={cn('relative', className)}>
      <Icon
        name="search"
        className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-title-md text-light-outline"
      />
      <input
        id={id}
        type="search"
        value={value}
        onChange={(event) => onChange(event.target.value)}
        placeholder={placeholder}
        className={cn(FIELD_BASE, 'pl-10')}
      />
    </div>
  )
}

export function Checkbox({ label, id, className, ...props }) {
  const generatedId = useId()
  const inputId = id || generatedId
  return (
    <label htmlFor={inputId} className={cn('flex cursor-pointer items-start gap-2.5', className)}>
      <input
        id={inputId}
        type="checkbox"
        className="mt-0.5 h-4 w-4 rounded border-light-outline text-light-primary focus:ring-light-primary"
        {...props}
      />
      <span className="font-body text-body-sm text-light-on-surface-variant">{label}</span>
    </label>
  )
}

/* -------------------------------- Feedback ------------------------------- */

export function Alert({ tone = 'info', title, children, className, icon }) {
  const defaultIcon = {
    success: 'check_circle',
    error: 'error',
    warning: 'warning',
    info: 'info',
  }[tone]
  return (
    <div
      role="status"
      className={cn(
        'flex items-start gap-3 rounded-md border p-4',
        tone === 'success' && 'border-success/30 bg-success-container',
        tone === 'error' && 'border-light-error/30 bg-light-error-container',
        tone === 'warning' && 'border-warning/30 bg-warning-container',
        tone === 'info' && 'border-light-outline-variant bg-light-surface-container-low',
        className,
      )}
    >
      <Icon
        name={icon || defaultIcon}
        className={cn(
          'mt-0.5 text-title-md',
          tone === 'success' && 'text-success',
          tone === 'error' && 'text-light-error',
          tone === 'warning' && 'text-warning',
          tone === 'info' && 'text-light-primary',
        )}
      />
      <div className="min-w-0 flex-1">
        {title && (
          <p
            className={cn(
              'font-label text-label-lg',
              tone === 'success' && 'text-on-success-container',
              tone === 'error' && 'text-on-error-container',
              tone === 'warning' && 'text-on-warning-container',
              tone === 'info' && 'text-light-on-surface',
            )}
          >
            {title}
          </p>
        )}
        {children && (
          <div
            className={cn(
              'mt-0.5 font-body text-body-sm',
              tone === 'success' && 'text-on-success-container',
              tone === 'error' && 'text-on-error-container',
              tone === 'warning' && 'text-on-warning-container',
              tone === 'info' && 'text-light-on-surface-variant',
            )}
          >
            {children}
          </div>
        )}
      </div>
    </div>
  )
}

export function EmptyState({ icon = 'inbox', title, description, action, className }) {
  return (
    <div className={cn('flex flex-col items-center justify-center gap-3 px-6 py-14 text-center', className)}>
      <div className="flex h-14 w-14 items-center justify-center rounded-full bg-light-surface-container-low text-light-primary">
        <Icon name={icon} className="text-headline-md" />
      </div>
      <div>
        <p className="font-headline text-headline-sm text-light-on-surface">{title}</p>
        {description && (
          <p className="mx-auto mt-1 max-w-md font-body text-body-sm text-light-on-surface-variant">
            {description}
          </p>
        )}
      </div>
      {action}
    </div>
  )
}

export function ErrorState({ title = 'Terjadi kesalahan', description, onRetry }) {
  return (
    <EmptyState
      icon="cloud_off"
      title={title}
      description={description || 'Data tidak dapat dimuat. Periksa koneksi Anda lalu coba lagi.'}
      action={
        onRetry && (
          <Button variant="outline" icon="refresh" onClick={onRetry}>
            Coba lagi
          </Button>
        )
      }
    />
  )
}

export function Skeleton({ className }) {
  return <div className={cn('animate-pulse rounded bg-light-surface-container', className)} />
}

export function LoadingState({ label = 'Memuat data…', className }) {
  return (
    <div className={cn('flex items-center justify-center gap-3 py-14', className)}>
      <span className="h-5 w-5 animate-spin rounded-full border-2 border-light-primary border-t-transparent" />
      <span className="font-body text-body-sm text-light-on-surface-variant">{label}</span>
    </div>
  )
}

export function TableSkeleton({ rows = 5 }) {
  return (
    <div className="space-y-2 p-4">
      {Array.from({ length: rows }).map((_, index) => (
        <Skeleton key={index} className="h-10 w-full" />
      ))}
    </div>
  )
}

/* --------------------------------- Modal --------------------------------- */

export function Modal({ open, onClose, title, description, children, footer, size = 'md' }) {
  useEffect(() => {
    if (!open) return undefined
    const onKeyDown = (event) => {
      if (event.key === 'Escape') onClose?.()
    }
    document.addEventListener('keydown', onKeyDown)
    document.body.style.overflow = 'hidden'
    return () => {
      document.removeEventListener('keydown', onKeyDown)
      document.body.style.overflow = ''
    }
  }, [open, onClose])

  if (!open) return null

  const widths = { sm: 'max-w-md', md: 'max-w-xl', lg: 'max-w-3xl' }

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center p-4">
      <div className="absolute inset-0 bg-light-primary-container/50 backdrop-blur-sm" onClick={onClose} />
      <div
        role="dialog"
        aria-modal="true"
        aria-label={title}
        className={cn(
          'relative z-10 w-full overflow-hidden rounded-lg border border-light-outline-variant bg-light-surface-container-lowest shadow-float animate-slide-up',
          widths[size],
        )}
      >
        <div className="flex items-start justify-between gap-4 border-b border-light-outline-variant p-5">
          <div>
            <h2 className="font-headline text-headline-sm text-light-on-surface">{title}</h2>
            {description && (
              <p className="mt-1 font-body text-body-sm text-light-on-surface-variant">{description}</p>
            )}
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded p-1 text-light-on-surface-variant transition-colors hover:bg-light-surface-container"
            aria-label="Tutup dialog"
          >
            <Icon name="close" className="text-title-md" />
          </button>
        </div>
        <div className="max-h-[70vh] overflow-y-auto p-5">{children}</div>
        {footer && (
          <div className="flex flex-wrap items-center justify-end gap-2 border-t border-light-outline-variant bg-light-surface-container-low p-4">
            {footer}
          </div>
        )}
      </div>
    </div>
  )
}

export function ConfirmDialog({
  open,
  onClose,
  onConfirm,
  title = 'Konfirmasi tindakan',
  description,
  confirmLabel = 'Ya, lanjutkan',
  cancelLabel = 'Batal',
  tone = 'danger',
  loading = false,
}) {
  return (
    <Modal
      open={open}
      onClose={onClose}
      title={title}
      description={description}
      size="sm"
      footer={
        <>
          <Button variant="outline" onClick={onClose} disabled={loading}>
            {cancelLabel}
          </Button>
          <Button variant={tone} onClick={onConfirm} loading={loading}>
            {confirmLabel}
          </Button>
        </>
      }
    >
      <p className="font-body text-body-md text-light-on-surface-variant">
        Tindakan ini akan dicatat pada activity log sistem. Pastikan Anda telah memeriksa data
        sebelum melanjutkan.
      </p>
    </Modal>
  )
}

/* --------------------------------- Table --------------------------------- */

export function Table({ children, className, minWidth = 'min-w-[720px]' }) {
  return (
    <div className={cn('w-full overflow-x-auto', className)}>
      <table className={cn('w-full border-collapse text-left', minWidth)}>{children}</table>
    </div>
  )
}

export function Th({ children, className, align = 'left' }) {
  return (
    <th
      scope="col"
      className={cn(
        'border-b border-light-outline-variant bg-light-surface-container-low px-4 py-3 font-label text-label-sm uppercase tracking-wide text-light-on-surface-variant',
        align === 'right' && 'text-right',
        align === 'center' && 'text-center',
        className,
      )}
    >
      {children}
    </th>
  )
}

export function Td({ children, className, align = 'left', colSpan }) {
  return (
    <td
      colSpan={colSpan}
      className={cn(
        'border-b border-light-outline-variant px-4 py-3 font-body text-body-sm text-light-on-surface',
        align === 'right' && 'text-right',
        align === 'center' && 'text-center',
        className,
      )}
    >
      {children}
    </td>
  )
}

export function Pagination({ page, totalPages, onChange, total }) {
  if (totalPages <= 1) return null
  const pages = Array.from({ length: totalPages }, (_, index) => index + 1).filter(
    (item) => item === 1 || item === totalPages || Math.abs(item - page) <= 1,
  )
  return (
    <div className="flex flex-wrap items-center justify-between gap-3 border-t border-light-outline-variant px-4 py-3">
      <p className="font-body text-body-sm text-light-on-surface-variant">
        Halaman {page} dari {totalPages}
        {typeof total === 'number' && ` • ${total} data`}
      </p>
      <div className="flex items-center gap-1">
        <button
          type="button"
          onClick={() => onChange(Math.max(1, page - 1))}
          disabled={page === 1}
          className="rounded border border-light-outline-variant p-1.5 text-light-on-surface-variant transition-colors hover:bg-light-surface-container disabled:opacity-40"
          aria-label="Halaman sebelumnya"
        >
          <Icon name="chevron_left" className="text-title-md" />
        </button>
        {pages.map((item, index) => {
          const previous = pages[index - 1]
          const gap = previous && item - previous > 1
          return (
            <span key={item} className="flex items-center gap-1">
              {gap && <span className="px-1 text-light-outline">…</span>}
              <button
                type="button"
                onClick={() => onChange(item)}
                aria-current={item === page ? 'page' : undefined}
                className={cn(
                  'min-w-[32px] rounded px-2 py-1.5 font-label text-label-sm transition-colors',
                  item === page
                    ? 'bg-light-primary text-light-on-primary'
                    : 'border border-light-outline-variant text-light-on-surface hover:bg-light-surface-container',
                )}
              >
                {item}
              </button>
            </span>
          )
        })}
        <button
          type="button"
          onClick={() => onChange(Math.min(totalPages, page + 1))}
          disabled={page === totalPages}
          className="rounded border border-light-outline-variant p-1.5 text-light-on-surface-variant transition-colors hover:bg-light-surface-container disabled:opacity-40"
          aria-label="Halaman berikutnya"
        >
          <Icon name="chevron_right" className="text-title-md" />
        </button>
      </div>
    </div>
  )
}

/* ---------------------------------- Tabs --------------------------------- */

export function Tabs({ tabs, active, onChange, className }) {
  return (
    <div className={cn('flex gap-1 overflow-x-auto border-b border-light-outline-variant', className)}>
      {tabs.map((tab) => (
        <button
          key={tab.value}
          type="button"
          onClick={() => onChange(tab.value)}
          className={cn(
            'whitespace-nowrap border-b-2 px-4 py-2.5 font-label text-label-lg transition-colors',
            active === tab.value
              ? 'border-light-primary text-light-primary'
              : 'border-transparent text-light-on-surface-variant hover:text-light-primary',
          )}
        >
          {tab.label}
          {typeof tab.count === 'number' && (
            <span className="ml-1.5 rounded-full bg-light-surface-container px-1.5 py-0.5 font-mono text-[10px] tabular-nums">
              {tab.count}
            </span>
          )}
        </button>
      ))}
    </div>
  )
}

/* --------------------------------- Others -------------------------------- */

export function Avatar({ name, src, size = 'md', className }) {
  const sizes = { sm: 'h-8 w-8 text-label-sm', md: 'h-10 w-10 text-label-lg', lg: 'h-14 w-14 text-title-md' }
  const label = (name || '?')
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase())
    .join('')
  if (src) {
    return (
      <img
        src={src}
        alt={name || 'Foto profil'}
        className={cn('rounded-full object-cover', sizes[size], className)}
      />
    )
  }
  return (
    <span
      className={cn(
        'inline-flex items-center justify-center rounded-full bg-light-primary font-label text-light-on-primary',
        sizes[size],
        className,
      )}
      aria-label={name}
    >
      {label}
    </span>
  )
}

export function ProgressBar({ value = 0, tone = 'success', className, showLabel = false }) {
  const safe = Math.min(100, Math.max(0, value))
  return (
    <div className={cn('flex items-center gap-2', className)}>
      <div className="h-2 flex-1 overflow-hidden rounded-full bg-light-surface-container">
        <div
          className={cn(
            'h-full rounded-full transition-all duration-500',
            tone === 'success' && 'bg-success',
            tone === 'warning' && 'bg-warning',
            tone === 'error' && 'bg-light-error',
            tone === 'info' && 'bg-light-tertiary',
          )}
          style={{ width: `${safe}%` }}
        />
      </div>
      {showLabel && (
        <span className="w-10 text-right font-mono text-mono-md tabular-nums text-light-on-surface-variant">
          {safe}%
        </span>
      )}
    </div>
  )
}

export function SmartImage({ src, alt, className, icon = 'image', ...props }) {
  const [failed, setFailed] = useState(!src)
  if (failed) {
    return (
      <div
        className={cn(
          'flex items-center justify-center bg-gradient-to-br from-light-surface-container to-light-surface-container-high text-light-primary/50',
          className,
        )}
        role="img"
        aria-label={alt}
      >
        <Icon name={icon} className="text-[2.5rem]" />
      </div>
    )
  }
  return (
    <img
      src={src}
      alt={alt}
      loading="lazy"
      onError={() => setFailed(true)}
      className={className}
      {...props}
    />
  )
}

export function DataModeNotice({ className }) {
  return (
    <div
      className={cn(
        'flex items-start gap-2 rounded border border-dashed border-light-outline-variant bg-light-surface-container-low px-3 py-2 font-body text-body-sm text-light-on-surface-variant',
        className,
      )}
    >
      <Icon name="science" className="mt-0.5 text-title-md text-light-primary" />
      <span>
        Data demonstrasi prototipe. Angka kapasitas berasal dari pembaruan manual/simulasi dan
        bukan pantauan real-time.
      </span>
    </div>
  )
}

export function InfoRow({ label, value, icon, className }) {
  return (
    <div className={cn('flex items-start gap-3', className)}>
      {icon && <Icon name={icon} className="mt-0.5 text-title-md text-light-primary" />}
      <div>
        <p className="font-body text-body-sm text-light-on-surface-variant">{label}</p>
        <p className="font-body text-body-md text-light-on-surface">{value || 'Belum tersedia'}</p>
      </div>
    </div>
  )
}

export { PARKING_STATUS }
