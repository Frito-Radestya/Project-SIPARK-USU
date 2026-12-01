import { useMemo, useState } from 'react'
import { useAuth } from '../../context/AuthContext'
import { useToast } from '../../context/ToastContext'
import { useCollection } from '../../hooks/useData'
import { deleteDocById, logActivity } from '../../lib/store'
import { downloadCSV, formatDateTime, formatNumber, paginate } from '../../lib/utils'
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
  StatCard,
  Table,
  Td,
  Th,
} from '../../components/ui'

export default function TemporaryParkingList() {
  const { user } = useAuth()
  const { toast } = useToast()
  const { data: areas, loading, reload } = useCollection('temporary_parking')
  const { data: events } = useCollection('events')
  const { data: users } = useCollection('users')

  const [search, setSearch] = useState('')
  const [status, setStatus] = useState('semua')
  const [page, setPage] = useState(1)

  const [deleteTarget, setDeleteTarget] = useState(null)
  const [deleting, setDeleting] = useState(false)

  const officers = users.filter((u) => u.role === 'officer')

  const filtered = useMemo(() => {
    const keyword = search.trim().toLowerCase()
    return areas.filter((item) => {
      if (status !== 'semua' && item.operationalStatus !== status) return false
      if (!keyword) return true
      return `${item.name} ${item.description || ''}`.toLowerCase().includes(keyword)
    })
  }, [areas, search, status])

  const result = paginate(filtered, page, 8)

  const totalMotor = areas.reduce((t, item) => t + Number(item.motorcycleCapacity || 0), 0)
  const totalCar = areas.reduce((t, item) => t + Number(item.carCapacity || 0), 0)

  function eventName(eventId) {
    return events.find((e) => e.id === eventId)?.name || 'Tidak tertaut'
  }

  function officerName(officerId) {
    return officers.find((o) => o.id === officerId)?.fullName || 'Belum ditugaskan'
  }

  async function handleDelete() {
    if (!deleteTarget) return
    setDeleting(true)
    try {
      await deleteDocById('temporary_parking', deleteTarget.id)
      await logActivity({
        actor: user,
        action: `Menghapus parkir sementara ${deleteTarget.name}`,
        entityType: 'temporary_parking',
        entityId: deleteTarget.id,
        metadata: {},
      })
      toast('Area parkir sementara berhasil dihapus.', 'success')
      setDeleteTarget(null)
      await reload()
    } catch (error) {
      console.error(error)
      toast('Gagal menghapus parkir sementara.', 'error')
    } finally {
      setDeleting(false)
    }
  }

  function exportCSV() {
    const rows = filtered.map((a) => ({
      Nama: a.name,
      Kegiatan: eventName(a.eventId),
      'Kapasitas Motor': a.motorcycleCapacity,
      'Kapasitas Mobil': a.carCapacity,
      Mulai: a.operationalStart,
      Selesai: a.operationalEnd,
      Petugas: officerName(a.assignedOfficerId),
      Status: a.operationalStatus,
    }))
    downloadCSV('parkir-sementara.csv', rows)
  }

  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        eyebrow="Parkir Sementara"
        title="Area Parkir Tambahan & Sementara"
        description="Pengelolaan kantong parkir darurat/insidental saat ada acara besar di kampus USU (wisuda, expo, dll)."
        breadcrumb={[{ label: 'Dashboard Admin', to: '/admin/dashboard' }, { label: 'Parkir Sementara' }]}
        actions={
          <>
            <Button variant="outline" icon="download" onClick={exportCSV} disabled={!filtered.length}>
              Ekspor CSV
            </Button>
            <Button to="/admin/temporary-parking/create" icon="add">
              Tambah Area Sementara
            </Button>
          </>
        }
      />

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <StatCard label="Total Area Sementara" value={formatNumber(areas.length)} icon="car_rental" />
        <StatCard label="Kapasitas Tambahan Motor" value={formatNumber(totalMotor)} icon="two_wheeler" tone="warning" />
        <StatCard label="Kapasitas Tambahan Mobil" value={formatNumber(totalCar)} icon="directions_car" tone="info" />
      </div>

      <Card className="p-4">
        <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
          <SearchInput
            value={search}
            onChange={(val) => {
              setSearch(val)
              setPage(1)
            }}
            placeholder="Cari nama area atau deskripsi…"
          />
          <Select
            value={status}
            onChange={(e) => {
              setStatus(e.target.value)
              setPage(1)
            }}
            aria-label="Filter status operasional"
          >
            <option value="semua">Semua status</option>
            <option value="aktif">Aktif</option>
            <option value="akan_datang">Akan Datang</option>
            <option value="selesai">Selesai</option>
          </Select>
        </div>
      </Card>

      <Card>
        {loading ? (
          <LoadingState />
        ) : filtered.length === 0 ? (
          <EmptyState
            icon="car_rental"
            title="Tidak ada area parkir sementara"
            description="Area sementara biasa dibuka saat ada acara besar seperti wisuda."
            action={<Button to="/admin/temporary-parking/create" icon="add">Tambah Area</Button>}
          />
        ) : (
          <>
            <Table minWidth="min-w-[950px]">
              <thead>
                <tr>
                  <Th>Nama Area</Th>
                  <Th>Terkait Kegiatan</Th>
                  <Th align="right">Kapasitas</Th>
                  <Th>Periode Operasional</Th>
                  <Th>Petugas</Th>
                  <Th>Status</Th>
                  <Th align="right">Aksi</Th>
                </tr>
              </thead>
              <tbody>
                {result.items.map((area) => (
                  <tr key={area.id} className="transition-colors hover:bg-light-surface-container-low">
                    <Td>
                      <p className="font-label text-label-lg text-light-on-surface">{area.name}</p>
                      {area.description && (
                        <p className="line-clamp-1 max-w-sm font-body text-body-sm text-light-outline">
                          {area.description}
                        </p>
                      )}
                    </Td>
                    <Td>
                      <Badge tone="neutral" icon="event">{eventName(area.eventId)}</Badge>
                    </Td>
                    <Td align="right" className="font-mono text-mono-md tabular-nums">
                      <p>M: {formatNumber(area.motorcycleCapacity)}</p>
                      <p className="text-light-outline">C: {formatNumber(area.carCapacity)}</p>
                    </Td>
                    <Td className="whitespace-nowrap font-body text-body-sm">
                      <p>{formatDateTime(area.operationalStart)}</p>
                      <p className="text-light-outline">s/d {formatDateTime(area.operationalEnd)}</p>
                    </Td>
                    <Td>{officerName(area.assignedOfficerId)}</Td>
                    <Td>
                      <Badge
                        tone={
                          area.operationalStatus === 'aktif'
                            ? 'gold'
                            : area.operationalStatus === 'akan_datang'
                              ? 'info'
                              : 'neutral'
                        }
                      >
                        {area.operationalStatus === 'aktif'
                          ? 'Aktif'
                          : area.operationalStatus === 'akan_datang'
                            ? 'Akan Datang'
                            : 'Selesai'}
                      </Badge>
                    </Td>
                    <Td align="right">
                      <div className="flex items-center justify-end gap-1">
                        <Button to={`/admin/temporary-parking/${area.id}/edit`} variant="ghost" size="sm" icon="edit">
                          Edit
                        </Button>
                        <button
                          type="button"
                          onClick={() => setDeleteTarget(area)}
                          className="rounded p-1.5 text-light-on-surface-variant transition-colors hover:bg-light-error-container hover:text-light-error"
                          aria-label={`Hapus ${area.name}`}
                        >
                          <Icon name="delete" className="text-title-md" />
                        </button>
                      </div>
                    </Td>
                  </tr>
                ))}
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
        title="Hapus Parkir Sementara?"
        description={`Area "${deleteTarget?.name}" akan dihapus.`}
        confirmLabel="Hapus"
        loading={deleting}
      />
    </div>
  )
}
