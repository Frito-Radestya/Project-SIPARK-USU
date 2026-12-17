import { useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useAuth } from '../../context/AuthContext'
import { useToast } from '../../context/ToastContext'
import { useCollection } from '../../hooks/useData'
import { NOTIFICATION_TYPES } from '../../lib/constants'
import { updateDocById } from '../../lib/store'
import { formatDateTime, formatNumber, timeAgo } from '../../lib/utils'
import {
  Badge,
  Button,
  Card,
  DataModeNotice,
  EmptyState,
  Icon,
  LoadingState,
  PageHeader,
  Tabs,
} from '../../components/ui'

const TYPE_OPTIONS = [
  { value: 'semua', label: 'Semua tipe' },
  ...Object.entries(NOTIFICATION_TYPES).map(([value, meta]) => ({ value, label: meta.label })),
]

function resolveLink(item, role) {
  if (item.targetType === 'report') {
    if (role === 'admin') return `/admin/reports/${item.targetId}`
    if (role === 'officer') return `/officer/tasks/${item.targetId}`
    return `/dashboard/reports/${item.targetId}`
  }
  if (item.targetType === 'announcement') return `/announcements/${item.targetId}`
  if (item.targetType === 'event') return `/events/${item.targetId}`
  return null
}

export default function Notifications() {
  const { user } = useAuth()
  const { toast } = useToast()
  const navigate = useNavigate()
  const { data: notifications, loading, setData } = useCollection('notifications', {
    where: { field: 'userId', value: user?.id },
    filter: (item) => item.userId === user?.id,
  })

  const [tab, setTab] = useState('semua')
  const [type, setType] = useState('semua')
  const [busy, setBusy] = useState(false)

  const unread = notifications.filter((item) => !item.readAt)

  const filtered = useMemo(
    () =>
      notifications.filter((item) => {
        if (tab === 'belum' && item.readAt) return false
        if (tab === 'sudah' && !item.readAt) return false
        if (type !== 'semua' && item.type !== type) return false
        return true
      }),
    [notifications, tab, type],
  )

  async function markRead(item, navigateAfter = false) {
    if (!item.readAt) {
      const readAt = new Date().toISOString()
      await updateDocById('notifications', item.id, { readAt })
      setData((current) => current.map((entry) => (entry.id === item.id ? { ...entry, readAt } : entry)))
    }
    if (navigateAfter) {
      const link = resolveLink(item, user?.role)
      if (link) navigate(link)
    }
  }

  async function markAllRead() {
    if (!unread.length) return
    setBusy(true)
    try {
      const readAt = new Date().toISOString()
      await Promise.all(unread.map((item) => updateDocById('notifications', item.id, { readAt })))
      setData((current) => current.map((entry) => ({ ...entry, readAt: entry.readAt || readAt })))
      toast('Semua notifikasi ditandai sudah dibaca.', 'success')
    } catch (error) {
      console.error(error)
      toast('Gagal menandai notifikasi. Coba lagi.', 'error')
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="mx-auto flex max-w-4xl flex-col gap-6">
      <PageHeader
        eyebrow="Notifikasi"
        title="Pusat Notifikasi"
        description="Pembaruan status laporan, tugas, pengumuman, dan informasi sistem kampus."
        breadcrumb={[{ label: 'Dashboard', to: '/dashboard' }, { label: 'Notifikasi' }]}
        actions={
          <Button
            variant="outline"
            icon="done_all"
            onClick={markAllRead}
            loading={busy}
            disabled={!unread.length}
          >
            Tandai semua dibaca
          </Button>
        }
      />

      <Card className="p-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2">
            <Badge tone="warning" icon="mark_email_unread">
              {formatNumber(unread.length)} belum dibaca
            </Badge>
            <Badge tone="neutral" icon="inbox">
              {formatNumber(notifications.length)} total notifikasi
            </Badge>
          </div>
          <div className="flex flex-wrap items-center gap-1.5">
            {TYPE_OPTIONS.map((option) => (
              <button
                key={option.value}
                type="button"
                onClick={() => setType(option.value)}
                className={`rounded-full border px-3 py-1 font-label text-label-sm transition-colors ${
                  type === option.value
                    ? 'border-light-primary bg-light-primary text-light-on-primary'
                    : 'border-light-outline-variant text-light-on-surface-variant hover:bg-light-surface-container'
                }`}
              >
                {option.label}
              </button>
            ))}
          </div>
        </div>

        <Tabs
          className="mt-4"
          active={tab}
          onChange={setTab}
          tabs={[
            { value: 'semua', label: 'Semua', count: notifications.length },
            { value: 'belum', label: 'Belum dibaca', count: unread.length },
            { value: 'sudah', label: 'Sudah dibaca', count: notifications.length - unread.length },
          ]}
        />
      </Card>

      <Card>
        {loading ? (
          <LoadingState />
        ) : filtered.length === 0 ? (
          <EmptyState
            icon="notifications_off"
            title="Tidak ada notifikasi"
            description={
              tab === 'belum' && notifications.length
                ? 'Semua notifikasi sudah Anda baca.'
                : 'Notifikasi akan muncul di sini saat ada pembaruan pada laporan atau informasi kampus.'
            }
          />
        ) : (
          <ul className="divide-y divide-light-outline-variant">
            {filtered.map((item) => {
              const meta = NOTIFICATION_TYPES[item.type] || NOTIFICATION_TYPES.system
              const link = resolveLink(item, user?.role)
              return (
                <li
                  key={item.id}
                  className={`flex gap-3 p-4 transition-colors ${item.readAt ? '' : 'bg-light-surface-container-low'}`}
                >
                  <span
                    className={`mt-0.5 flex h-10 w-10 shrink-0 items-center justify-center rounded-full ${
                      item.readAt ? 'bg-light-surface-container text-light-on-surface-variant' : 'bg-light-primary text-light-on-primary'
                    }`}
                  >
                    <Icon name={meta.icon} className="text-title-md" />
                  </span>

                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <p className={`font-label text-label-lg ${item.readAt ? 'text-light-on-surface' : 'font-semibold text-light-on-surface'}`}>
                        {item.title}
                      </p>
                      {!item.readAt && <span className="h-2 w-2 rounded-full bg-gold-accent" aria-label="Belum dibaca" />}
                      <Badge tone="neutral">{meta.label}</Badge>
                    </div>
                    <p className="mt-1 font-body text-body-sm text-light-on-surface-variant">{item.message}</p>
                    <p className="mt-1 font-body text-body-sm text-light-outline" title={formatDateTime(item.createdAt)}>
                      {timeAgo(item.createdAt)}
                    </p>

                    <div className="mt-2 flex flex-wrap items-center gap-2">
                      {link && (
                        <Button
                          size="sm"
                          variant="outline"
                          iconRight="arrow_forward"
                          onClick={() => markRead(item, true)}
                        >
                          Buka
                        </Button>
                      )}
                      {!item.readAt && (
                        <Button size="sm" variant="ghost" icon="check" onClick={() => markRead(item)}>
                          Tandai dibaca
                        </Button>
                      )}
                    </div>
                  </div>
                </li>
              )
            })}
          </ul>
        )}
      </Card>

      <DataModeNotice />
    </div>
  )
}
