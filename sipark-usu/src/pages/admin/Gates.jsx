import { useMemo, useState } from 'react'
import { useAuth } from '../../context/AuthContext'
import { useToast } from '../../context/ToastContext'
import { useCollection } from '../../hooks/useData'
import { CAMPUS_CENTER } from '../../lib/constants'
import { createDoc, deleteDocById, logActivity, updateDocById } from '../../lib/store'
import { formatNumber, paginate } from '../../lib/utils'
import {
  Badge,
  Button,
  Card,
  ConfirmDialog,
  DataModeNotice,
  EmptyState,
  FormField,
  Icon,
  Input,
  LoadingState,
  Modal,
  PageHeader,
  Pagination,
  SearchInput,
  Select,
  StatCard,
  Table,
  Td,
  Textarea,
  Th,
} from '../../components/ui'

const ACCESS_TYPES = [
  'Semua kendaraan',
  'Motor & mobil',
  'Motor & pejalan kaki',
  'Mobil saja',
  'Hanya kendaraan darurat / resmi',
]

const EMPTY_GATE = {
  name: '',
  featureType: 'gerbang',
  description: '',
  accessType: 'Semua kendaraan',
  status: 'aktif',
  lat: CAMPUS_CENTER.lat,
  lng: CAMPUS_CENTER.lng,
}

export default function Gates() {
  const { user } = useAuth()
  const { toast } = useToast()
  const { data: gates, loading, reload } = useCollection('campus_features', {
    filter: (item) => item.featureType === 'gerbang',
  })

  const [search, setSearch] = useState('')
  const [accessFilter, setAccessFilter] = useState('semua')
  const [page, setPage] = useState(1)

  const [modalOpen, setModalOpen] = useState(false)
  const [editingItem, setEditingItem] = useState(null)
  const [form, setForm] = useState(EMPTY_GATE)
  const [errors, setErrors] = useState({})
  const [saving, setSaving] = useState(false)

  const [deleteTarget, setDeleteTarget] = useState(null)
  const [deleting, setDeleting] = useState(false)

  const filtered = useMemo(() => {
    const keyword = search.trim().toLowerCase()
    return gates.filter((item) => {
      if (accessFilter !== 'semua' && item.accessType !== accessFilter) return false
      if (!keyword) return true
      return `${item.name} ${item.description || ''} ${item.accessType || ''}`
        .toLowerCase()
        .includes(keyword)
    })
  }, [gates, search, accessFilter])

  const result = paginate(filtered, page, 10)

  function openCreate() {
    setEditingItem(null)
    setForm(EMPTY_GATE)
    setErrors({})
    setModalOpen(true)
  }

  function openEdit(item) {
    setEditingItem(item)
    setForm({
      name: item.name || '',
      featureType: 'gerbang',
      description: item.description || '',
      accessType: item.accessType || 'Semua kendaraan',
      status: item.status || 'aktif',
      lat: item.geometry?.lat ?? CAMPUS_CENTER.lat,
      lng: item.geometry?.lng ?? CAMPUS_CENTER.lng,
    })
    setErrors({})
    setModalOpen(true)
  }

  function update(field, value) {
    setForm((current) => ({ ...current, [field]: value }))
    setErrors((current) => ({ ...current, [field]: '' }))
  }

  function validate() {
    const next = {}
    if (!form.name.trim() || form.name.trim().length < 3) next.name = 'Nama gerbang minimal 3 karakter.'
    if (Number.isNaN(Number(form.lat)) || Number(form.lat) < -90 || Number(form.lat) > 90) {
      next.lat = 'Latitude tidak valid.'
    }
    if (Number.isNaN(Number(form.lng)) || Number(form.lng) < -180 || Number(form.lng) > 180) {
      next.lng = 'Longitude tidak valid.'
    }
    setErrors(next)
    return Object.keys(next).length === 0
  }

  async function handleSave(event) {
    event.preventDefault()
    if (!validate()) return

    setSaving(true)
    try {
      const payload = {
        name: form.name.trim(),
        featureType: 'gerbang',
        description: form.description.trim(),
        accessType: form.accessType,
        status: form.status,
        geometry: { lat: Number(form.lat), lng: Number(form.lng) },
      }

      if (editingItem) {
        await updateDocById('campus_features', editingItem.id, payload)
        await logActivity({
          actor: user,
          action: `Memperbarui gerbang ${payload.name}`,
          entityType: 'campus_feature',
          entityId: editingItem.id,
          metadata: { akses: payload.accessType },
        })
        toast('Data gerbang berhasil diperbarui.', 'success')
      } else {
        const created = await createDoc('campus_features', payload)
        await logActivity({
          actor: user,
          action: `Menambahkan gerbang ${payload.name}`,
          entityType: 'campus_feature',
          entityId: created.id,
          metadata: { akses: payload.accessType },
        })
        toast('Gerbang baru berhasil ditambahkan.', 'success')
      }

      setModalOpen(false)
      await reload()
    } catch (error) {
      console.error(error)
      toast(error.message || 'Gagal menyimpan data.', 'error')
    } finally {
      setSaving(false)
    }
  }

  async function handleDelete() {
    if (!deleteTarget) return
    setDeleting(true)
    try {
      await deleteDocById('campus_features', deleteTarget.id)
      await logActivity({
        actor: user,
        action: `Menghapus gerbang ${deleteTarget.name}`,
        entityType: 'campus_feature',
        entityId: deleteTarget.id,
        metadata: {},
      })
      toast('Gerbang berhasil dihapus.', 'success')
      setDeleteTarget(null)
      await reload()
    } catch (error) {
      console.error(error)
      toast('Gagal menghapus gerbang.', 'error')
    } finally {
      setDeleting(false)
    }
  }

  const activeCount = gates.filter((item) => item.status === 'aktif').length

  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        eyebrow="Gerbang Kampus"
        title="Manajemen Gerbang & Akses Masuk"
        description="Daftar pintu masuk dan keluar kawasan Universitas Sumatera Utara beserta tipe akses dan koordinatnya."
        breadcrumb={[{ label: 'Dashboard Admin', to: '/admin/dashboard' }, { label: 'Gerbang' }]}
        actions={
          <Button icon="add" onClick={openCreate}>
            Tambah Gerbang
          </Button>
        }
      />

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <StatCard label="Total Gerbang" value={formatNumber(gates.length)} icon="door_front" />
        <StatCard label="Gerbang Aktif" value={formatNumber(activeCount)} icon="check_circle" tone="success" />
        <StatCard
          label="Gerbang Terbatas / Nonaktif"
          value={formatNumber(gates.length - activeCount)}
          icon="block"
          tone={gates.length - activeCount ? 'warning' : 'neutral'}
        />
      </div>

      <Card className="p-4">
        <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
          <SearchInput
            value={search}
            onChange={(value) => {
              setSearch(value)
              setPage(1)
            }}
            placeholder="Cari nama gerbang atau jalan akses…"
          />
          <Select
            value={accessFilter}
            onChange={(event) => {
              setAccessFilter(event.target.value)
              setPage(1)
            }}
            aria-label="Filter tipe akses"
          >
            <option value="semua">Semua tipe akses</option>
            {ACCESS_TYPES.map((a) => (
              <option key={a} value={a}>{a}</option>
            ))}
          </Select>
        </div>
      </Card>

      <Card>
        {loading ? (
          <LoadingState />
        ) : filtered.length === 0 ? (
          <EmptyState
            icon="door_front"
            title="Tidak ada data gerbang"
            description="Tambahkan gerbang atau sesuaikan kata kunci pencarian Anda."
            action={<Button icon="add" onClick={openCreate}>Tambah Gerbang</Button>}
          />
        ) : (
          <>
            <Table minWidth="min-w-[800px]">
              <thead>
                <tr>
                  <Th>Nama Gerbang</Th>
                  <Th>Tipe Akses</Th>
                  <Th>Koordinat</Th>
                  <Th>Status</Th>
                  <Th align="right">Aksi</Th>
                </tr>
              </thead>
              <tbody>
                {result.items.map((gate) => (
                  <tr key={gate.id} className="transition-colors hover:bg-light-surface-container-low">
                    <Td>
                      <div className="flex items-center gap-2.5">
                        <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded bg-light-surface-container-low text-light-primary">
                          <Icon name="door_front" />
                        </span>
                        <div>
                          <p className="font-label text-label-lg text-light-on-surface">{gate.name}</p>
                          {gate.description && (
                            <p className="line-clamp-1 max-w-sm font-body text-body-sm text-light-outline">
                              {gate.description}
                            </p>
                          )}
                        </div>
                      </div>
                    </Td>
                    <Td>
                      <Badge tone="neutral" icon="traffic">{gate.accessType || 'Semua kendaraan'}</Badge>
                    </Td>
                    <Td className="font-mono text-mono-md text-light-outline">
                      {gate.geometry ? `${gate.geometry.lat.toFixed(4)}, ${gate.geometry.lng.toFixed(4)}` : '—'}
                    </Td>
                    <Td>
                      <Badge tone={gate.status === 'aktif' ? 'success' : 'neutral'}>
                        {gate.status === 'aktif' ? 'Beroperasi' : 'Ditutup'}
                      </Badge>
                    </Td>
                    <Td align="right">
                      <div className="flex items-center justify-end gap-1">
                        <Button variant="ghost" size="sm" icon="edit" onClick={() => openEdit(gate)}>
                          Edit
                        </Button>
                        <button
                          type="button"
                          onClick={() => setDeleteTarget(gate)}
                          className="rounded p-1.5 text-light-on-surface-variant transition-colors hover:bg-light-error-container hover:text-light-error"
                          aria-label={`Hapus ${gate.name}`}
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

      {/* Modal Tambah / Edit Gerbang */}
      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editingItem ? 'Edit Gerbang' : 'Tambah Gerbang'}
        description="Kelola nama gerbang, jalur masuk, dan koordinat peta."
        size="md"
        footer={
          <>
            <Button variant="outline" onClick={() => setModalOpen(false)} disabled={saving}>
              Batal
            </Button>
            <Button icon="save" onClick={handleSave} loading={saving}>
              Simpan
            </Button>
          </>
        }
      >
        <form onSubmit={handleSave} className="flex flex-col gap-4" noValidate>
          <FormField label="Nama Gerbang" htmlFor="gate-name" required error={errors.name}>
            <Input
              id="gate-name"
              value={form.name}
              onChange={(e) => update('name', e.target.value)}
              placeholder="Contoh: Pintu 1 — Gerbang Utama"
            />
          </FormField>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <FormField label="Tipe Akses" htmlFor="gate-access" required>
              <Select id="gate-access" value={form.accessType} onChange={(e) => update('accessType', e.target.value)}>
                {ACCESS_TYPES.map((a) => (
                  <option key={a} value={a}>{a}</option>
                ))}
              </Select>
            </FormField>

            <FormField label="Status" htmlFor="gate-status" required>
              <Select id="gate-status" value={form.status} onChange={(e) => update('status', e.target.value)}>
                <option value="aktif">Aktif / Beroperasi</option>
                <option value="tutup">Ditutup Sementara</option>
              </Select>
            </FormField>
          </div>

          <FormField label="Keterangan / Rute Jalan" htmlFor="gate-desc">
            <Textarea
              id="gate-desc"
              rows={3}
              value={form.description}
              onChange={(e) => update('description', e.target.value)}
              placeholder="Contoh: Akses dari Jl. Dr. Mansur menuju Rektorat…"
            />
          </FormField>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <FormField label="Latitude" htmlFor="gate-lat" required error={errors.lat}>
              <Input
                id="gate-lat"
                type="number"
                step="0.000001"
                value={form.lat}
                onChange={(e) => update('lat', e.target.value)}
              />
            </FormField>
            <FormField label="Longitude" htmlFor="gate-lng" required error={errors.lng}>
              <Input
                id="gate-lng"
                type="number"
                step="0.000001"
                value={form.lng}
                onChange={(e) => update('lng', e.target.value)}
              />
            </FormField>
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleDelete}
        title="Hapus Gerbang?"
        description={`Gerbang "${deleteTarget?.name}" akan dihapus permanen.`}
        confirmLabel="Hapus"
        loading={deleting}
      />
    </div>
  )
}
