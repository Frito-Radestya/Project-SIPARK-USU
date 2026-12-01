import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { useAuth } from '../../context/AuthContext'
import { useToast } from '../../context/ToastContext'
import { useCollection } from '../../hooks/useData'
import { PARKING_STATUS } from '../../lib/constants'
import { deleteDocById, logActivity } from '../../lib/store'
import {
  downloadCSV,
  formatNumber,
  getParkingStatus,
  isStale,
  occupancyPercent,
  paginate,
  timeAgo,
  vehicleTypeLabel,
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
  ParkingStatusBadge,
  SearchInput,
  Select,
  StatCard,
  Table,
  Td,
  Th,
} from '../../components/ui'

export default function ParkingList() {
  const { user } = useAuth()
  const { toast } = useToast()
  const { data: locations, loading, reload } = useCollection('parking_locations')
  const { data: users } = useCollection('users')

  const [search, setSearch] = useState('')
  const [status, setStatus] = useState('semua')
  const [officer, setOfficer] = useState('semua')
  const [page, setPage] = useState(1)
  const [deleteTarget, setDeleteTarget] = useState(null)
  const [deleting, setDeleting] = useState(false)

  const officers = users.filter((item) => item.role === 'officer')

  const filtered = useMemo(() => {
    const keyword = search.trim().toLowerCase()
    return locations.filter((location) => {
      if (status !== 'semua') {
        const current = getParkingStatus(location).label.toLowerCase()
        if (current !== PARKING_STATUS[status].label.toLowerCase()) return false
      }
      if (officer !== 'semua' && location.assignedOfficerId !== officer) return false
      if (!keyword) return true
      return `${location.name} ${location.areaName} ${location.description}`.toLowerCase().includes(keyword)
    })
  }, [locations, search, status, officer])

  const result = paginate(filtered, page, 10)

  const totalCapacity = locations.reduce((total, item) => total + Number(item.capacity || 0), 0)
  const staleCount = locations.filter((location) => isStale(location.lastUpdatedAt, 6)).length
  const fullCount = locations.filter((location) => getParkingStatus(location).label === PARKING_STATUS.penuh.label).length

  function officerName(id) {
    return officers.find((item) => item.id === id)?.fullName || 'Belum ditugaskan'
  }

  async function handleDelete() {
    if (!deleteTarget) return
    setDeleting(true)
    try {
      await deleteDocById('parking_locations', deleteTarget.id)
      await logActivity({
        actor: user,
        action: `Menghapus lokasi parkir ${deleteTarget.name}`,
        entityType: 'parking_location',
        entityId: deleteTarget.id,
        metadata: { area: deleteTarget.areaName },
      })
      toast('Lokasi parkir berhasil dihapus.', 'success')
      setDeleteTarget(null)
      await reload()
    } catch (error) {
      console.error(error)
      toast('Lokasi parkir gagal dihapus.', 'error')
    } finally {
      setDeleting(false)
    }
  }

  function exportCSV() {
    const rows = filtered.map((location) => ({
      Nama: location.name,
      Area: location.areaName,
      'Jenis Kendaraan': vehicleTypeLabel(location.vehicleTypes),
      Kapasitas: location.capacity,
      Terisi: location.occupiedCount,
      'Okupansi (%)': occupancyPercent(location),
      Status: getParkingStatus(location).label,
      Petugas: officerName(location.assignedOfficerId),
      'Pembaruan Terakhir': location.lastUpdatedAt,
    }))
    downloadCSV('lokasi-parkir.csv', rows)
  }

  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        eyebrow="Manajemen Parkir"
        title="Manajemen Lokasi Parkir"
        description="Kelola lokasi parkir, kapasitas, status operasional, dan penugasan petugas."
        breadcrumb={[{ label: 'Dashboard Admin', to: '/admin/dashboard' }, { label: 'Manajemen Parkir' }]}
        actions={
          <>
            <Button variant="outline" icon="download" onClick={exportCSV} disabled={!filtered.length}>
              Ekspor CSV
            </Button>
            <Button to="/admin/parking/create" icon="add_location_alt">
              Tambah Lokasi
            </Button>
          </>
        }
      />

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard label="Total Lokasi" value={formatNumber(locations.length)} icon="local_parking" />
        <StatCard label="Total Kapasitas" value={formatNumber(totalCapacity)} icon="grid_view" />
        <StatCard label="Lokasi Penuh" value={formatNumber(fullCount)} icon="block" tone={fullCount ? 'error' : 'neutral'} />
        <StatCard label="Data Kedaluwarsa" value={formatNumber(staleCount)} icon="schedule" tone={staleCount ? 'warning' : 'neutral'} hint="> 6 jam tanpa pembaruan" />
      </div>

      <Card className="p-4">
        <div className="grid grid-cols-1 gap-3 md:grid-cols-3">
          <SearchInput
            value={search}
            onChange={(value) => {
              setSearch(value)
              setPage(1)
            }}
            placeholder="Cari lokasi atau area…"
          />
          <Select
            value={status}
            onChange={(event) => {
              setStatus(event.target.value)
              setPage(1)
            }}
            aria-label="Filter status"
          >
            <option value="semua">Semua status</option>
            {Object.entries(PARKING_STATUS).map(([value, meta]) => (
              <option key={value} value={value}>{meta.label}</option>
            ))}
          </Select>
          <Select
            value={officer}
            onChange={(event) => {
              setOfficer(event.target.value)
              setPage(1)
            }}
            aria-label="Filter petugas"
          >
            <option value="semua">Semua petugas</option>
            {officers.map((item) => (
              <option key={item.id} value={item.id}>{item.fullName}</option>
            ))}
          </Select>
        </div>
      </Card>

      <Card>
        {loading ? (
          <LoadingState />
        ) : filtered.length === 0 ? (
          <EmptyState
            icon="local_parking"
            title="Tidak ada lokasi parkir"
            description="Ubah filter pencarian atau tambahkan lokasi parkir baru."
            action={<Button to="/admin/parking/create" icon="add_location_alt">Tambah Lokasi</Button>}
          />
        ) : (
          <>
            <Table minWidth="min-w-[1000px]">
              <thead>
                <tr>
                  <Th>Lokasi</Th>
                  <Th>Kendaraan</Th>
                  <Th align="right">Kapasitas</Th>
                  <Th>Okupansi</Th>
                  <Th>Status</Th>
                  <Th>Petugas</Th>
                  <Th>Pembaruan</Th>
                  <Th align="right">Aksi</Th>
                </tr>
              </thead>
              <tbody>
                {result.items.map((location) => (
                  <tr key={location.id} className="transition-colors hover:bg-light-surface-container-low">
                    <Td>
                      <Link to={`/parking/${location.id}`} className="font-label text-label-lg text-light-primary hover:underline">
                        {location.name}
                      </Link>
                      <p className="font-body text-body-sm text-light-on-surface-variant">{location.areaName}</p>
                    </Td>
                    <Td className="whitespace-nowrap">{vehicleTypeLabel(location.vehicleTypes)}</Td>
                    <Td align="right" className="font-mono tabular-nums">{formatNumber(location.capacity)}</Td>
                    <Td>
                      <div className="flex items-center gap-2">
                        <span className="font-mono text-mono-md tabular-nums">{occupancyPercent(location)}%</span>
                        <span className="font-body text-body-sm text-light-outline">
                          ({formatNumber(location.occupiedCount)})
                        </span>
                      </div>
                    </Td>
                    <Td>
                      <div className="flex flex-col items-start gap-1">
                        <ParkingStatusBadge location={location} />
                        {isStale(location.lastUpdatedAt, 6) && <Badge tone="warning" icon="update">Kedaluwarsa</Badge>}
                      </div>
                    </Td>
                    <Td>{officerName(location.assignedOfficerId)}</Td>
                    <Td className="whitespace-nowrap font-body text-body-sm text-light-on-surface-variant">
                      {timeAgo(location.lastUpdatedAt)}
                    </Td>
                    <Td align="right">
                      <div className="flex items-center justify-end gap-1">
                        <Button to={`/admin/parking/${location.id}/edit`} variant="ghost" size="sm" icon="edit">
                          Edit
                        </Button>
                        <button
                          type="button"
                          onClick={() => setDeleteTarget(location)}
                          className="rounded p-1.5 text-light-on-surface-variant transition-colors hover:bg-light-error-container hover:text-light-error"
                          aria-label={`Hapus ${location.name}`}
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
        title="Hapus lokasi parkir?"
        description={`Lokasi “${deleteTarget?.name || ''}” akan dihapus permanen. Riwayat pembaruan kapasitas tidak ikut terhapus.`}
        confirmLabel="Hapus lokasi"
        loading={deleting}
      />
    </div>
  )
}
