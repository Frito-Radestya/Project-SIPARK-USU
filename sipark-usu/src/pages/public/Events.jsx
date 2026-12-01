import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { useCollection } from '../../hooks/useData'
import { EVENT_CATEGORIES } from '../../lib/constants'
import { formatDate, formatNumber, relativeEventImpact } from '../../lib/utils'
import {
  Badge,
  Button,
  Card,
  EmptyState,
  Icon,
  LoadingState,
  PageHeader,
  SearchInput,
  Select,
  SmartImage,
} from '../../components/ui'

function dayKey(date) {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`
}

function EventStatusBadge({ status }) {
  const map = {
    akan_datang: { tone: 'gold', label: 'Akan datang' },
    berlangsung: { tone: 'success', label: 'Berlangsung' },
    selesai: { tone: 'neutral', label: 'Selesai' },
    dibatalkan: { tone: 'error', label: 'Dibatalkan' },
  }
  const meta = map[status] || map.akan_datang
  return <Badge tone={meta.tone}>{meta.label}</Badge>
}

export default function Events() {
  const { data: events, loading } = useCollection('events')
  const [search, setSearch] = useState('')
  const [category, setCategory] = useState('semua')
  const [selectedDay, setSelectedDay] = useState(null)
  const [cursor, setCursor] = useState(() => {
    const now = new Date()
    return new Date(now.getFullYear(), now.getMonth(), 1)
  })

  const published = useMemo(
    () =>
      events
        .filter((event) => event.publicationStatus === 'published')
        .sort((a, b) => new Date(a.startAt) - new Date(b.startAt)),
    [events],
  )

  const filtered = useMemo(() => {
    const term = search.trim().toLowerCase()
    return published.filter((event) => {
      if (term && !`${event.name} ${event.venue} ${event.description}`.toLowerCase().includes(term)) return false
      if (category !== 'semua' && event.category !== category) return false
      if (selectedDay && dayKey(new Date(event.startAt)) !== selectedDay) return false
      return true
    })
  }, [published, search, category, selectedDay])

  const monthEvents = published.filter((event) => {
    const date = new Date(event.startAt)
    return date.getMonth() === cursor.getMonth() && date.getFullYear() === cursor.getFullYear()
  })

  const daysInMonth = new Date(cursor.getFullYear(), cursor.getMonth() + 1, 0).getDate()
  const firstWeekday = (new Date(cursor.getFullYear(), cursor.getMonth(), 1).getDay() + 6) % 7
  const todayKey = dayKey(new Date())

  const eventsByDay = monthEvents.reduce((acc, event) => {
    const key = dayKey(new Date(event.startAt))
    acc[key] = acc[key] || []
    acc[key].push(event)
    return acc
  }, {})

  function moveMonth(delta) {
    setCursor(new Date(cursor.getFullYear(), cursor.getMonth() + delta, 1))
    setSelectedDay(null)
  }

  return (
    <div className="bg-light-surface-container-low pb-section">
      <div className="border-b border-light-outline-variant bg-light-surface">
        <div className="mx-auto max-w-7xl px-page-margin py-10">
          <PageHeader
            eyebrow="Agenda Kampus"
            title="Kalender Kegiatan Kampus"
            description="Pantau kegiatan yang berpotensi memengaruhi kapasitas parkir. Informasi estimasi kendaraan membantu Anda merencanakan perjalanan."
            breadcrumb={[{ label: 'Beranda', to: '/' }, { label: 'Agenda Kegiatan' }]}
          />
        </div>
      </div>

      <div className="mx-auto max-w-7xl px-page-margin py-6">
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          <Card className="p-5 lg:col-span-5">
            <div className="flex items-center justify-between">
              <button
                type="button"
                onClick={() => moveMonth(-1)}
                className="rounded border border-light-outline-variant p-1.5 text-light-on-surface-variant hover:bg-light-surface-container-low"
                aria-label="Bulan sebelumnya"
              >
                <Icon name="chevron_left" className="text-title-md" />
              </button>
              <h2 className="font-headline text-headline-sm capitalize text-light-on-surface">
                {new Intl.DateTimeFormat('id-ID', { month: 'long', year: 'numeric' }).format(cursor)}
              </h2>
              <button
                type="button"
                onClick={() => moveMonth(1)}
                className="rounded border border-light-outline-variant p-1.5 text-light-on-surface-variant hover:bg-light-surface-container-low"
                aria-label="Bulan berikutnya"
              >
                <Icon name="chevron_right" className="text-title-md" />
              </button>
            </div>

            <div className="mt-4 grid grid-cols-7 gap-1 text-center">
              {['Sen', 'Sel', 'Rab', 'Kam', 'Jum', 'Sab', 'Min'].map((day) => (
                <span key={day} className="py-1 font-label text-label-sm text-light-on-surface-variant">
                  {day}
                </span>
              ))}
              {Array.from({ length: firstWeekday }).map((_, index) => (
                <span key={`empty-${index}`} />
              ))}
              {Array.from({ length: daysInMonth }).map((_, index) => {
                const day = index + 1
                const key = dayKey(new Date(cursor.getFullYear(), cursor.getMonth(), day))
                const dayEvents = eventsByDay[key] || []
                const isSelected = selectedDay === key
                return (
                  <button
                    key={key}
                    type="button"
                    onClick={() => setSelectedDay(isSelected ? null : key)}
                    className={`relative flex aspect-square flex-col items-center justify-center rounded text-body-sm transition-colors ${
                      isSelected
                        ? 'bg-light-primary text-light-on-primary'
                        : dayEvents.length
                          ? 'bg-light-surface-container-low text-light-on-surface hover:bg-light-surface-container'
                          : 'text-light-on-surface-variant hover:bg-light-surface-container-low'
                    } ${key === todayKey ? 'ring-1 ring-light-primary' : ''}`}
                  >
                    <span className="tabular-nums">{day}</span>
                    {dayEvents.length > 0 && (
                      <span className={`mt-0.5 h-1.5 w-1.5 rounded-full ${isSelected ? 'bg-gold-accent' : 'bg-light-primary'}`} />
                    )}
                  </button>
                )
              })}
            </div>

            <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-light-outline-variant pt-3">
              <p className="font-body text-body-sm text-light-on-surface-variant">
                {monthEvents.length} kegiatan pada bulan ini
              </p>
              {selectedDay && (
                <button
                  type="button"
                  onClick={() => setSelectedDay(null)}
                  className="font-label text-label-sm text-light-primary hover:underline"
                >
                  Tampilkan semua tanggal
                </button>
              )}
            </div>
          </Card>

          <div className="lg:col-span-7">
            <Card className="mb-5 p-4">
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <SearchInput value={search} onChange={setSearch} placeholder="Cari kegiatan atau lokasi…" />
                <Select value={category} onChange={(event) => setCategory(event.target.value)} aria-label="Filter kategori kegiatan">
                  <option value="semua">Semua kategori</option>
                  {EVENT_CATEGORIES.map((item) => (
                    <option key={item} value={item}>{item}</option>
                  ))}
                </Select>
              </div>
            </Card>

            {loading ? (
              <LoadingState />
            ) : filtered.length === 0 ? (
              <Card>
                <EmptyState
                  icon="event_busy"
                  title="Tidak ada kegiatan"
                  description="Tidak ada kegiatan yang sesuai dengan filter atau tanggal yang dipilih."
                  action={
                    <Button variant="outline" onClick={() => { setSearch(''); setCategory('semua'); setSelectedDay(null) }}>
                      Reset filter
                    </Button>
                  }
                />
              </Card>
            ) : (
              <div className="flex flex-col gap-4">
                {filtered.map((event) => {
                  const impact = relativeEventImpact(event)
                  return (
                    <Card key={event.id} className="overflow-hidden" interactive>
                      <div className="flex flex-col sm:flex-row">
                        <div className="relative h-40 w-full shrink-0 sm:h-auto sm:w-44">
                          <SmartImage src={event.bannerUrl} alt={event.name} className="h-full w-full object-cover" icon="event" />
                        </div>
                        <div className="flex flex-1 flex-col p-4">
                          <div className="flex flex-wrap items-center gap-2">
                            <Badge tone="gold">{event.category}</Badge>
                            <EventStatusBadge status={event.eventStatus} />
                            <Badge tone={impact.tone}>{impact.label}</Badge>
                          </div>
                          <Link to={`/events/${event.id}`} className="mt-2 font-title text-title-md text-light-on-surface hover:text-light-primary">
                            {event.name}
                          </Link>
                          <div className="mt-1 flex flex-wrap gap-x-4 gap-y-1 font-body text-body-sm text-light-on-surface-variant">
                            <span className="inline-flex items-center gap-1">
                              <Icon name="event" className="text-[1.1em]" />
                              {formatDate(event.startAt, { day: 'numeric', month: 'short', year: 'numeric' })}
                            </span>
                            <span className="inline-flex items-center gap-1">
                              <Icon name="schedule" className="text-[1.1em]" />
                              {new Intl.DateTimeFormat('id-ID', { hour: '2-digit', minute: '2-digit', hour12: false, timeZone: 'Asia/Jakarta' }).format(new Date(event.startAt))} WIB
                            </span>
                            <span className="inline-flex items-center gap-1">
                              <Icon name="location_on" className="text-[1.1em]" />
                              {event.venue}
                            </span>
                          </div>
                          <p className="mt-2 line-clamp-2 font-body text-body-sm text-light-on-surface-variant">{event.description}</p>
                          <div className="mt-auto flex flex-wrap items-center justify-between gap-2 pt-3">
                            <span className="font-body text-body-sm text-light-on-surface-variant">
                              Estimasi {formatNumber(event.estimatedAttendees)} peserta •{' '}
                              {formatNumber(event.estimatedMotorcycles + event.estimatedCars)} kendaraan
                            </span>
                            <Link to={`/events/${event.id}`} className="inline-flex items-center gap-1 font-label text-label-sm text-light-primary hover:underline">
                              Lihat detail
                              <Icon name="arrow_forward" className="text-[1.1em]" />
                            </Link>
                          </div>
                        </div>
                      </div>
                    </Card>
                  )
                })}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}
