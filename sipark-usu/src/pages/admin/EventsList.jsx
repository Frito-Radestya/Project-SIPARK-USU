import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { useAuth } from '../../context/AuthContext'
import { useToast } from '../../context/ToastContext'
import { useCollection } from '../../hooks/useData'
import { EVENT_CATEGORIES } from '../../lib/constants'
import { deleteDocById, logActivity } from '../../lib/store'
import {
  downloadCSV,
  formatDateTime,
  formatNumber,
  paginate,
  relativeEventImpact,
} from '../../lib/utils'
import {
  Badge,
  Button,
  Card,
  ConfirmDialog,
  DataModeNotice,
  EmptyState,
  Icon,
  LoadingState,
  PageHeader,
  Pagination,
  SearchInput,
  Select,
  SmartImage,
  StatCard,
  Table,
  Td,
  Th,
} from '../../components/ui'

export default function EventsList() {
  const { user } = useAuth()
  const { toast } = useToast()
  const { data: events, loading, reload } = useCollection('events')

  const [search, setSearch] = useState('')
  const [category, setCategory] = useState('semua')
  const [statusFilter, setStatusFilter] = useState('semua')
  const [page, setPage] = useState(1)

  const [deleteTarget, setDeleteTarget] = useState(null)
  const [deleting, setDeleting] = useState(false)

  const filtered = useMemo(() => {
    const keyword = search.trim().toLowerCase()
    return events.filter((item) => {
      if (category !== 'semua' && item.category !== category) return false
      if (statusFilter !== 'semua' && item.eventStatus !== statusFilter) return false
      if (!keyword) return true
      return `${item.name} ${item.venue} ${item.description}`.toLowerCase().includes(keyword)
    })
  }, [events, search, category, statusFilter])

  const result = paginate(filtered, page, 8)

  const upcomingCount = events.filter((item) => item.eventStatus === 'akan_datang').length
  const totalVehiclesEstimated = events.reduce(
    (total, item) => total + Number(item.estimatedMotorcycles || 0) + Number(item.estimatedCars || 0),
    0,
  )

  async function handleDelete() {
    if (!deleteTarget) return
    setDeleting(true)
    try {
      await deleteDocById('events', deleteTarget.id)
      await logActivity({
        actor: user,
        action: `Menghapus kegiatan ${deleteTarget.name}`,
        entityType: 'event',
        entityId: deleteTarget.id,
        metadata: { venue: deleteTarget.venue },
      })
      toast('Kegiatan berhasil dihapus.', 'success')
      setDeleteTarget(null)
      await reload()
    } catch (error) {
      console.error(error)
      toast('Gagal menghapus kegiatan.', 'error')
    } finally {
      setDeleting(false)
    }
  }

  function exportCSV() {
    const rows = filtered.map((e) => ({
      Nama: e.name,
      Kategori: e.category,
      Lokasi: e.venue,
      'Waktu Mulai': e.startAt,
      'Waktu Selesai': e.endAt,
      'Estimasi Hadir': e.estimatedAttendees,
      'Estimasi Motor': e.estimatedMotorcycles,
      'Estimasi Mobil': e.estimatedCars,
      Status: e.eventStatus,
      Publikasi: e.publicationStatus,
    }))
    downloadCSV('kegiatan-kampus.csv', rows)
  }

  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        eyebrow="Manajemen Kegiatan"
        title="Agenda & Kegiatan Kampus"
        description="Kelola agenda wisuda, seminar, dan acara kampus yang berdampak terhadap kebutuhan dan rekayasa arus parkir."
        breadcrumb={[{ label: 'Dashboard Admin', to: '/admin/dashboard' }, { label: 'Kegiatan' }]}
        actions={
          <>
            <Button to="/admin/events/simulator" variant="outline" icon="calculate">
              Simulator Parkir
            </Button>
            <Button variant="outline" icon="download" onClick={exportCSV} disabled={!filtered.length}>
              Ekspor CSV
            </Button>
            <Button to="/admin/events/create" icon="add">
              Tambah Kegiatan
            </Button>
          </>
        }
      />

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <StatCard label="Total Kegiatan" value={formatNumber(events.length)} icon="event" />
        <StatCard label="Kegiatan Mendatang" value={formatNumber(upcomingCount)} icon="upcoming" tone="warning" />
        <StatCard
          label="Total Estimasi Kendaraan"
          value={formatNumber(totalVehiclesEstimated)}
          icon="directions_car"
          hint="Motor dan mobil akumulatif"
        />
      </div>

      <Card className="p-4">
        <div className="grid grid-cols-1 gap-3 md:grid-cols-3">
          <SearchInput
            value={search}
            onChange={(value) => {
              setSearch(value)
              setPage(1)
            }}
            placeholder="Cari nama kegiatan atau lokasi…"
          />
          <Select
            value={category}
            onChange={(e) => {
              setCategory(e.target.value)
              setPage(1)
            }}
            aria-label="Filter kategori"
          >
            <option value="semua">Semua kategori</option>
            {EVENT_CATEGORIES.map((c) => (
              <option key={c} value={c}>{c}</option>
            ))}
          </Select>
          <Select
            value={statusFilter}
            onChange={(e) => {
              setStatusFilter(e.target.value)
              setPage(1)
            }}
            aria-label="Filter status kegiatan"
          >
            <option value="semua">Semua status</option>
            <option value="akan_datang">Akan Datang</option>
            <option value="berlangsung">Sedang Berlangsung</option>
            <option value="selesai">Selesai</option>
          </Select>
        </div>
      </Card>

      <Card>
        {loading ? (
          <LoadingState />
        ) : filtered.length === 0 ? (
          <EmptyState
            icon="event_busy"
            title="Tidak ada kegiatan"
            description="Tambahkan kegiatan baru atau sesuaikan filter pencarian Anda."
            action={<Button to="/admin/events/create" icon="add">Tambah Kegiatan</Button>}
          />
        ) : (
          <>
            <Table minWidth="min-w-[950px]">
              <thead>
                <tr>
                  <Th>Nama Kegiatan & Banner</Th>
                  <Th>Kategori & Lokasi</Th>
                  <Th>Jadwal Pelaksanaan</Th>
                  <Th align="right">Estimasi Kendaraan</Th>
                  <Th>Dampak</Th>
                  <Th>Status</Th>
                  <Th align="right">Aksi</Th>
                </tr>
              </thead>
              <tbody>
                {result.items.map((event) => {
                  const impact = relativeEventImpact(event)
                  const totalEst = Number(event.estimatedMotorcycles || 0) + Number(event.estimatedCars || 0)
                  return (
                    <tr key={event.id} className="transition-colors hover:bg-light-surface-container-low">
                      <Td>
                        <div className="flex items-center gap-3">
                          <SmartImage
                            src={event.bannerUrl}
                            alt={event.name}
                            icon="event"
                            className="h-12 w-16 shrink-0 rounded object-cover"
                          />
                          <div className="min-w-0">
                            <Link
                              to={`/events/${event.id}`}
                              className="font-label text-label-lg text-light-on-surface hover:text-light-primary hover:underline"
                            >
                              {event.name}
                            </Link>
                            <p className="font-body text-body-sm text-light-outline">
                              Publikasi: {event.publicationStatus === 'published' ? 'Dipublikasikan' : 'Draf'}
                            </p>
                          </div>
                        </div>
                      </Td>
                      <Td>
                        <Badge tone="neutral">{event.category}</Badge>
                        <p className="mt-1 font-body text-body-sm text-light-on-surface-variant">{event.venue}</p>
                      </Td>
                      <Td className="whitespace-nowrap font-body text-body-sm">
                        <p>{formatDateTime(event.startAt)}</p>
                        <p className="text-light-outline">s/d {formatDateTime(event.endAt)}</p>
                      </Td>
                      <Td align="right" className="font-mono text-mono-md tabular-nums">
                        <p>{formatNumber(totalEst)} unit</p>
                        <p className="text-[11px] text-light-outline">
                          M: {formatNumber(event.estimatedMotorcycles)} • C: {formatNumber(event.estimatedCars)}
                        </p>
                      </Td>
                      <Td>
                        <Badge tone={impact.tone}>{impact.label}</Badge>
                      </Td>
                      <Td>
                        <Badge
                          tone={
                            event.eventStatus === 'berlangsung'
                              ? 'warning'
                              : event.eventStatus === 'akan_datang'
                                ? 'info'
                                : 'neutral'
                          }
                        >
                          {event.eventStatus === 'berlangsung'
                            ? 'Berlangsung'
                            : event.eventStatus === 'akan_datang'
                              ? 'Akan Datang'
                              : 'Selesai'}
                        </Badge>
                      </Td>
                      <Td align="right">
                        <div className="flex items-center justify-end gap-1">
                          <Button to={`/admin/events/${event.id}/edit`} variant="ghost" size="sm" icon="edit">
                            Edit
                          </Button>
                          <button
                            type="button"
                            onClick={() => setDeleteTarget(event)}
                            className="rounded p-1.5 text-light-on-surface-variant transition-colors hover:bg-light-error-container hover:text-light-error"
                            aria-label={`Hapus ${event.name}`}
                          >
                            <Icon name="delete" className="text-title-md" />
                          </button>
                        </div>
                      </Td>
                    </tr>
                  )
                })}
              </tbody>
            </Table>
            <Pagination page={result.page} totalPages={result.totalPages} onChange={setPage} total={result.total} />
          </>
        )}
      </Card>

      <DataModeNotice />

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleDelete}
        title="Hapus Kegiatan?"
        description={`Kegiatan "${deleteTarget?.name}" beserta keterkaitan simulasi akan dihapus.`}
        confirmLabel="Hapus"
        loading={deleting}
      />
    </div>
  )
}
