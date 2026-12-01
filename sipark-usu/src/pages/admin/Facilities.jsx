import { useMemo, useState } from 'react'
import { useAuth } from '../../context/AuthContext'
import { useToast } from '../../context/ToastContext'
import { useCollection } from '../../hooks/useData'
import { CAMPUS_CENTER } from '../../lib/constants'
import { createDoc, deleteDocById, logActivity, updateDocById } from '../../lib/store'
import { paginate } from '../../lib/utils'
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
  SmartImage,
  StatCard,
  Table,
  Td,
  Textarea,
  Th,
} from '../../components/ui'

const FACILITY_TYPES = [
  { value: 'gedung', label: 'Gedung' },
  { value: 'fasilitas', label: 'Fasilitas Umum' },
]

const CATEGORIES = [
  'Fakultas',
  'Administrasi',
  'Layanan Mahasiswa',
  'Kesehatan',
  'Ibadah',
  'Olahraga',
  'Lainnya',
]

const EMPTY_FORM = {
  name: '',
  featureType: 'gedung',
  category: 'Fakultas',
  description: '',
  status: 'aktif',
  lat: CAMPUS_CENTER.lat,
  lng: CAMPUS_CENTER.lng,
  imageUrl: '',
}

export default function Facilities() {
  const { user } = useAuth()
  const { toast } = useToast()
  const { data: features, loading, reload } = useCollection('campus_features', {
    filter: (item) => item.featureType !== 'gerbang',
  })

  const [search, setSearch] = useState('')
  const [typeFilter, setTypeFilter] = useState('semua')
  const [categoryFilter, setCategoryFilter] = useState('semua')
  const [page, setPage] = useState(1)

  const [modalOpen, setModalOpen] = useState(false)
  const [editingItem, setEditingItem] = useState(null)
  const [form, setForm] = useState(EMPTY_FORM)
  const [errors, setErrors] = useState({})
  const [saving, setSaving] = useState(false)

  const [deleteTarget, setDeleteTarget] = useState(null)
  const [deleting, setDeleting] = useState(false)

  const filtered = useMemo(() => {
    const keyword = search.trim().toLowerCase()
    return features.filter((item) => {
      if (typeFilter !== 'semua' && item.featureType !== typeFilter) return false
      if (categoryFilter !== 'semua' && item.category !== categoryFilter) return false
      if (!keyword) return true
      return `${item.name} ${item.category || ''} ${item.description || ''}`
        .toLowerCase()
        .includes(keyword)
    })
  }, [features, search, typeFilter, categoryFilter])

  const result = paginate(filtered, page, 10)

  function openCreate() {
    setEditingItem(null)
    setForm(EMPTY_FORM)
    setErrors({})
    setModalOpen(true)
  }

  function openEdit(item) {
    setEditingItem(item)
    setForm({
      name: item.name || '',
      featureType: item.featureType || 'gedung',
      category: item.category || 'Fakultas',
      description: item.description || '',
      status: item.status || 'aktif',
      lat: item.geometry?.lat ?? CAMPUS_CENTER.lat,
      lng: item.geometry?.lng ?? CAMPUS_CENTER.lng,
      imageUrl: item.imageUrl || '',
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
    if (!form.name.trim() || form.name.trim().length < 3) next.name = 'Nama gedung/fasilitas minimal 3 karakter.'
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
        featureType: form.featureType,
        category: form.category,
        description: form.description.trim(),
        status: form.status,
        geometry: { lat: Number(form.lat), lng: Number(form.lng) },
        imageUrl: form.imageUrl.trim(),
      }

      if (editingItem) {
        await updateDocById('campus_features', editingItem.id, payload)
        await logActivity({
          actor: user,
          action: `Memperbarui fasilitas ${payload.name}`,
          entityType: 'campus_feature',
          entityId: editingItem.id,
          metadata: { tipe: payload.featureType },
        })
        toast('Gedung/fasilitas berhasil diperbarui.', 'success')
      } else {
        const created = await createDoc('campus_features', payload)
        await logActivity({
          actor: user,
          action: `Menambahkan fasilitas ${payload.name}`,
          entityType: 'campus_feature',
          entityId: created.id,
          metadata: { tipe: payload.featureType },
        })
        toast('Gedung/fasilitas berhasil ditambahkan.', 'success')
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
        action: `Menghapus fasilitas ${deleteTarget.name}`,
        entityType: 'campus_feature',
        entityId: deleteTarget.id,
        metadata: {},
      })
      toast('Gedung/fasilitas berhasil dihapus.', 'success')
      setDeleteTarget(null)
      await reload()
    } catch (error) {
      console.error(error)
      toast('Gagal menghapus data.', 'error')
    } finally {
      setDeleting(false)
    }
  }

  const gedungCount = features.filter((item) => item.featureType === 'gedung').length
  const fasilitasCount = features.filter((item) => item.featureType === 'fasilitas').length

  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        eyebrow="Gedung & Fasilitas"
        title="Manajemen Gedung dan Fasilitas Kampus"
        description="Daftar gedung fakultas, biro, perpustakaan, dan fasilitas umum yang menjadi acuan pencarian parkir pengguna."
        breadcrumb={[{ label: 'Dashboard Admin', to: '/admin/dashboard' }, { label: 'Gedung & Fasilitas' }]}
        actions={
          <Button icon="add" onClick={openCreate}>
            Tambah Fasilitas
          </Button>
        }
      />

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <StatCard label="Total Gedung & Fasilitas" value={features.length} icon="apartment" />
        <StatCard label="Gedung" value={gedungCount} icon="domain" />
        <StatCard label="Fasilitas Umum" value={fasilitasCount} icon="local_convenience_store" />
      </div>

      <Card className="p-4">
        <div className="grid grid-cols-1 gap-3 md:grid-cols-3">
          <SearchInput
            value={search}
            onChange={(value) => {
              setSearch(value)
              setPage(1)
            }}
            placeholder="Cari nama gedung atau kategori…"
          />
          <Select
            value={typeFilter}
            onChange={(event) => {
              setTypeFilter(event.target.value)
              setPage(1)
            }}
            aria-label="Filter tipe"
          >
            <option value="semua">Semua tipe</option>
            {FACILITY_TYPES.map((t) => (
              <option key={t.value} value={t.value}>{t.label}</option>
            ))}
          </Select>
          <Select
            value={categoryFilter}
            onChange={(event) => {
              setCategoryFilter(event.target.value)
              setPage(1)
            }}
            aria-label="Filter kategori"
          >
            <option value="semua">Semua kategori</option>
            {CATEGORIES.map((c) => (
              <option key={c} value={c}>{c}</option>
            ))}
          </Select>
        </div>
      </Card>

      <Card>
        {loading ? (
          <LoadingState />
        ) : filtered.length === 0 ? (
          <EmptyState
            icon="apartment"
            title="Tidak ada gedung/fasilitas"
            description="Tambahkan gedung atau ubah kata kunci pencarian Anda."
            action={<Button icon="add" onClick={openCreate}>Tambah Gedung</Button>}
          />
        ) : (
          <>
            <Table minWidth="min-w-[850px]">
              <thead>
                <tr>
                  <Th>Nama Gedung / Fasilitas</Th>
                  <Th>Tipe</Th>
                  <Th>Kategori</Th>
                  <Th>Koordinat</Th>
                  <Th>Status</Th>
                  <Th align="right">Aksi</Th>
                </tr>
              </thead>
              <tbody>
                {result.items.map((item) => (
                  <tr key={item.id} className="transition-colors hover:bg-light-surface-container-low">
                    <Td>
                      <div className="flex items-center gap-2.5">
                        {item.imageUrl ? (
                          <SmartImage
                            src={item.imageUrl}
                            alt={item.name}
                            className="h-10 w-10 shrink-0 rounded object-cover"
                          />
                        ) : (
                          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded bg-light-surface-container-low text-light-primary">
                            <Icon name={item.featureType === 'gedung' ? 'apartment' : 'local_convenience_store'} />
                          </span>
                        )}
                        <div>
                          <p className="font-label text-label-lg text-light-on-surface">{item.name}</p>
                          {item.description && (
                            <p className="line-clamp-1 max-w-sm font-body text-body-sm text-light-outline">
                              {item.description}
                            </p>
                          )}
                        </div>
                      </div>
                    </Td>
                    <Td className="capitalize">{item.featureType}</Td>
                    <Td><Badge tone="neutral">{item.category || 'Umum'}</Badge></Td>
                    <Td className="font-mono text-mono-md text-light-outline">
                      {item.geometry ? `${item.geometry.lat.toFixed(4)}, ${item.geometry.lng.toFixed(4)}` : '—'}
                    </Td>
                    <Td>
                      <Badge tone={item.status === 'aktif' ? 'success' : 'neutral'}>
                        {item.status === 'aktif' ? 'Aktif' : 'Nonaktif'}
                      </Badge>
                    </Td>
                    <Td align="right">
                      <div className="flex items-center justify-end gap-1">
                        <Button variant="ghost" size="sm" icon="edit" onClick={() => openEdit(item)}>
                          Edit
                        </Button>
                        <button
                          type="button"
                          onClick={() => setDeleteTarget(item)}
                          className="rounded p-1.5 text-light-on-surface-variant transition-colors hover:bg-light-error-container hover:text-light-error"
                          aria-label={`Hapus ${item.name}`}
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

      {/* Modal Form Tambah / Edit */}
      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editingItem ? 'Edit Gedung / Fasilitas' : 'Tambah Gedung / Fasilitas'}
        description="Kelola informasi gedung atau titik fasilitas umum di kampus USU."
        size="lg"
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
          <FormField label="Nama Gedung / Fasilitas" htmlFor="modal-name" required error={errors.name}>
            <Input
              id="modal-name"
              value={form.name}
              onChange={(e) => update('name', e.target.value)}
              placeholder="Contoh: Gedung Fasilkom-TI"
            />
          </FormField>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <FormField label="Tipe Objek" htmlFor="modal-type" required>
              <Select id="modal-type" value={form.featureType} onChange={(e) => update('featureType', e.target.value)}>
                {FACILITY_TYPES.map((t) => (
                  <option key={t.value} value={t.value}>{t.label}</option>
                ))}
              </Select>
            </FormField>

            <FormField label="Kategori" htmlFor="modal-cat" required>
              <Select id="modal-cat" value={form.category} onChange={(e) => update('category', e.target.value)}>
                {CATEGORIES.map((c) => (
                  <option key={c} value={c}>{c}</option>
                ))}
              </Select>
            </FormField>

            <FormField label="Status" htmlFor="modal-status" required>
              <Select id="modal-status" value={form.status} onChange={(e) => update('status', e.target.value)}>
                <option value="aktif">Aktif</option>
                <option value="nonaktif">Nonaktif</option>
              </Select>
            </FormField>
          </div>

          <FormField label="Deskripsi" htmlFor="modal-desc">
            <Textarea
              id="modal-desc"
              rows={3}
              value={form.description}
              onChange={(e) => update('description', e.target.value)}
              placeholder="Keterangan singkat gedung/fasilitas…"
            />
          </FormField>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <FormField label="Latitude" htmlFor="modal-lat" required error={errors.lat}>
              <Input
                id="modal-lat"
                type="number"
                step="0.000001"
                value={form.lat}
                onChange={(e) => update('lat', e.target.value)}
              />
            </FormField>
            <FormField label="Longitude" htmlFor="modal-lng" required error={errors.lng}>
              <Input
                id="modal-lng"
                type="number"
                step="0.000001"
                value={form.lng}
                onChange={(e) => update('lng', e.target.value)}
              />
            </FormField>
          </div>

          <FormField label="URL Foto (opsional)" htmlFor="modal-img">
            <Input
              id="modal-img"
              value={form.imageUrl}
              onChange={(e) => update('imageUrl', e.target.value)}
              placeholder="https://…"
            />
          </FormField>
        </form>
      </Modal>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleDelete}
        title="Hapus Fasilitas?"
        description={`Fasilitas "${deleteTarget?.name}" akan dihapus permanen dari peta dan daftar.`}
        confirmLabel="Hapus"
        loading={deleting}
      />
    </div>
  )
}
