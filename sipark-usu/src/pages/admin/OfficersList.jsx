import { useMemo, useState } from 'react'
import { useAuth } from '../../context/AuthContext'
import { useToast } from '../../context/ToastContext'
import { useCollection } from '../../hooks/useData'
import { createDoc, deleteDocById, logActivity, updateDocById } from '../../lib/store'
import { formatNumber, paginate } from '../../lib/utils'
import {
  Avatar,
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
  Th,
} from '../../components/ui'

const EMPTY_OFFICER = {
  fullName: '',
  email: '',
  campusIdentifier: '',
  phone: '',
  accountStatus: 'aktif',
  assignedLocationIds: [],
}

export default function OfficersList() {
  const { user: currentAdmin } = useAuth()
  const { toast } = useToast()
  const { data: users, loading, reload } = useCollection('users', {
    filter: (u) => u.role === 'officer',
  })
  const { data: locations, reload: reloadLocations } = useCollection('parking_locations')
  const { data: reports } = useCollection('reports')

  const [search, setSearch] = useState('')
  const [page, setPage] = useState(1)

  const [modalOpen, setModalOpen] = useState(false)
  const [editingOfficer, setEditingOfficer] = useState(null)
  const [form, setForm] = useState(EMPTY_OFFICER)
  const [errors, setErrors] = useState({})
  const [saving, setSaving] = useState(false)

  const [deleteTarget, setDeleteTarget] = useState(null)
  const [deleting, setDeleting] = useState(false)

  const filtered = useMemo(() => {
    const keyword = search.trim().toLowerCase()
    return users.filter((o) => {
      if (!keyword) return true
      return `${o.fullName} ${o.email} ${o.campusIdentifier || ''} ${o.phone || ''}`
        .toLowerCase()
        .includes(keyword)
    })
  }, [users, search])

  const result = paginate(filtered, page, 10)

  function openCreate() {
    setEditingOfficer(null)
    setForm(EMPTY_OFFICER)
    setErrors({})
    setModalOpen(true)
  }

  function openEdit(o) {
    setEditingOfficer(o)
    setForm({
      fullName: o.fullName || '',
      email: o.email || '',
      campusIdentifier: o.campusIdentifier || '',
      phone: o.phone || '',
      accountStatus: o.accountStatus || 'aktif',
      assignedLocationIds: o.assignedLocationIds || [],
    })
    setErrors({})
    setModalOpen(true)
  }

  function update(field, value) {
    setForm((current) => ({ ...current, [field]: value }))
    setErrors((current) => ({ ...current, [field]: '' }))
  }

  function toggleLocation(locId) {
    setForm((current) => {
      const active = current.assignedLocationIds.includes(locId)
      const next = active
        ? current.assignedLocationIds.filter((x) => x !== locId)
        : [...current.assignedLocationIds, locId]
      return { ...current, assignedLocationIds: next }
    })
  }

  function validate() {
    const next = {}
    if (!form.fullName.trim() || form.fullName.trim().length < 3) {
      next.fullName = 'Nama lengkap petugas minimal 3 karakter.'
    }
    if (!editingOfficer && (!form.email.trim() || !form.email.includes('@'))) {
      next.email = 'Email tidak valid.'
    }
    setErrors(next)
    return Object.keys(next).length === 0
  }

  async function handleSave(event) {
    event.preventDefault()
    if (!validate()) return

    setSaving(true)
    try {
      if (editingOfficer) {
        await updateDocById('users', editingOfficer.id, {
          fullName: form.fullName.trim(),
          campusIdentifier: form.campusIdentifier.trim(),
          phone: form.phone.trim(),
          accountStatus: form.accountStatus,
          assignedLocationIds: form.assignedLocationIds,
        })

        // Sinkronisasi assignedOfficerId di parking_locations
        await Promise.all(
          locations.map(async (loc) => {
            const isAssigned = form.assignedLocationIds.includes(loc.id)
            if (isAssigned && loc.assignedOfficerId !== editingOfficer.id) {
              await updateDocById('parking_locations', loc.id, { assignedOfficerId: editingOfficer.id })
            } else if (!isAssigned && loc.assignedOfficerId === editingOfficer.id) {
              await updateDocById('parking_locations', loc.id, { assignedOfficerId: null })
            }
          }),
        )

        await logActivity({
          actor: currentAdmin,
          action: `Memperbarui data petugas ${form.fullName}`,
          entityType: 'user',
          entityId: editingOfficer.id,
        })
        toast('Data petugas berhasil diperbarui.', 'success')
      } else {
        const created = await createDoc('users', {
          fullName: form.fullName.trim(),
          email: form.email.trim().toLowerCase(),
          campusIdentifier: form.campusIdentifier.trim(),
          phone: form.phone.trim(),
          role: 'officer',
          accountStatus: form.accountStatus,
          assignedLocationIds: form.assignedLocationIds,
          demoPassword: 'petugas123',
        })

        // Sinkronisasi lokasi terpilih
        await Promise.all(
          form.assignedLocationIds.map((locId) =>
            updateDocById('parking_locations', locId, { assignedOfficerId: created.id }),
          ),
        )

        await logActivity({
          actor: currentAdmin,
          action: `Mendaftarkan petugas baru ${form.fullName}`,
          entityType: 'user',
          entityId: created.id,
        })
        toast('Petugas baru berhasil ditambahkan.', 'success')
      }

      setModalOpen(false)
      await reload()
      await reloadLocations()
    } catch (err) {
      console.error(err)
      toast(err.message || 'Gagal menyimpan data.', 'error')
    } finally {
      setSaving(false)
    }
  }

  async function handleDelete() {
    if (!deleteTarget) return
    setDeleting(true)
    try {
      await deleteDocById('users', deleteTarget.id)
      await logActivity({
        actor: currentAdmin,
        action: `Menghapus akun petugas ${deleteTarget.fullName}`,
        entityType: 'user',
        entityId: deleteTarget.id,
      })
      toast('Petugas berhasil dihapus.', 'success')
      setDeleteTarget(null)
      await reload()
    } catch (err) {
      toast('Gagal menghapus petugas.', 'error')
    } finally {
      setDeleting(false)
    }
  }

  function getActiveTaskCount(officerId) {
    return reports.filter(
      (r) => r.assignedOfficerId === officerId && ['ditugaskan', 'dalam_penanganan'].includes(r.status),
    ).length
  }

  function getAssignedLocationNames(assignedIds = []) {
    if (!assignedIds.length) return 'Belum ada'
    return locations
      .filter((l) => assignedIds.includes(l.id))
      .map((l) => l.name)
      .join(', ')
  }

  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        eyebrow="Manajemen Petugas"
        title="Daftar Petugas Parkir Lapangan"
        description="Kelola petugas parkir, penugasan titik pos pengawasan parkir, dan pantau beban tugas penanganan aktif."
        breadcrumb={[{ label: 'Dashboard Admin', to: '/admin/dashboard' }, { label: 'Petugas' }]}
        actions={
          <Button icon="person_add" onClick={openCreate}>
            Tambah Petugas
          </Button>
        }
      />

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <StatCard label="Total Petugas" value={formatNumber(users.length)} icon="badge" />
        <StatCard
          label="Petugas Aktif"
          value={formatNumber(users.filter((u) => u.accountStatus === 'aktif').length)}
          icon="verified"
          tone="success"
        />
        <StatCard
          label="Lokasi Terawasi"
          value={formatNumber(locations.filter((l) => l.assignedOfficerId).length)}
          icon="local_parking"
          hint={`Dari total ${locations.length} lokasi`}
        />
      </div>

      <Card className="p-4">
        <SearchInput
          value={search}
          onChange={(val) => {
            setSearch(val)
            setPage(1)
          }}
          placeholder="Cari nama petugas, NIP, atau kontak…"
        />
      </Card>

      <Card>
        {loading ? (
          <LoadingState />
        ) : filtered.length === 0 ? (
          <EmptyState
            icon="badge"
            title="Tidak ada petugas"
            action={<Button icon="person_add" onClick={openCreate}>Tambah Petugas</Button>}
          />
        ) : (
          <>
            <Table minWidth="min-w-[900px]">
              <thead>
                <tr>
                  <Th>Petugas</Th>
                  <Th>ID / NIP Petugas</Th>
                  <Th>Kontak</Th>
                  <Th>Lokasi Penugasan</Th>
                  <Th align="center">Beban Tugas Aktif</Th>
                  <Th>Status</Th>
                  <Th align="right">Aksi</Th>
                </tr>
              </thead>
              <tbody>
                {result.items.map((officer) => {
                  const tasks = getActiveTaskCount(officer.id)
                  const locCount = (officer.assignedLocationIds || []).length
                  return (
                    <tr key={officer.id} className="transition-colors hover:bg-light-surface-container-low">
                      <Td>
                        <div className="flex items-center gap-3">
                          <Avatar name={officer.fullName} src={officer.avatarUrl} size="sm" />
                          <div>
                            <p className="font-label text-label-md text-light-on-surface">{officer.fullName}</p>
                            <p className="font-body text-body-sm text-light-outline">{officer.email}</p>
                          </div>
                        </div>
                      </Td>
                      <Td className="font-mono text-mono-md text-light-on-surface">
                        {officer.campusIdentifier || '—'}
                      </Td>
                      <Td className="font-body text-body-sm text-light-on-surface-variant">
                        {officer.phone || '—'}
                      </Td>
                      <Td className="max-w-[260px]">
                        <p className="line-clamp-1 font-body text-body-sm text-light-on-surface" title={getAssignedLocationNames(officer.assignedLocationIds)}>
                          {getAssignedLocationNames(officer.assignedLocationIds)}
                        </p>
                        <span className="font-body text-[11px] text-light-outline">
                          {locCount} titik lokasi
                        </span>
                      </Td>
                      <Td align="center">
                        <Badge tone={tasks > 0 ? 'warning' : 'neutral'}>
                          {tasks} tugas aktif
                        </Badge>
                      </Td>
                      <Td>
                        <Badge tone={officer.accountStatus === 'aktif' ? 'success' : 'neutral'}>
                          {officer.accountStatus === 'aktif' ? 'Aktif' : 'Nonaktif'}
                        </Badge>
                      </Td>
                      <Td align="right">
                        <div className="flex items-center justify-end gap-1">
                          <Button variant="ghost" size="sm" icon="edit" onClick={() => openEdit(officer)}>
                            Edit
                          </Button>
                          <button
                            type="button"
                            onClick={() => setDeleteTarget(officer)}
                            className="rounded p-1.5 text-light-on-surface-variant transition-colors hover:bg-light-error-container hover:text-light-error"
                            aria-label={`Hapus ${officer.fullName}`}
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

      {/* Modal Tambah / Edit Petugas */}
      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editingOfficer ? 'Edit Data Petugas' : 'Tambah Petugas Baru'}
        description="Kelola identitas petugas dan titik lokasi parkir yang diawasi."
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
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <FormField label="Nama Lengkap" htmlFor="off-name" required error={errors.fullName}>
              <Input
                id="off-name"
                value={form.fullName}
                onChange={(e) => update('fullName', e.target.value)}
                placeholder="Budi Santoso"
              />
            </FormField>

            <FormField label="Email Akun" htmlFor="off-email" required={!editingOfficer} error={errors.email}>
              <Input
                id="off-email"
                type="email"
                value={form.email}
                onChange={(e) => update('email', e.target.value)}
                disabled={Boolean(editingOfficer)}
                placeholder="petugas@sipark.usu.ac.id"
              />
            </FormField>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <FormField label="NIP / ID Petugas" htmlFor="off-id">
              <Input
                id="off-id"
                value={form.campusIdentifier}
                onChange={(e) => update('campusIdentifier', e.target.value)}
                placeholder="USU-PTR-001"
              />
            </FormField>

            <FormField label="Nomor Telepon / WA" htmlFor="off-phone">
              <Input
                id="off-phone"
                value={form.phone}
                onChange={(e) => update('phone', e.target.value)}
                placeholder="0812-xxxx-xxxx"
              />
            </FormField>

            <FormField label="Status Akun" htmlFor="off-status" required>
              <Select id="off-status" value={form.accountStatus} onChange={(e) => update('accountStatus', e.target.value)}>
                <option value="aktif">Aktif</option>
                <option value="nonaktif">Nonaktif</option>
              </Select>
            </FormField>
          </div>

          <div>
            <p className="font-label text-label-md text-light-on-surface">Pilih Titik Lokasi Pengawasan:</p>
            <p className="font-body text-body-sm text-light-outline">
              Petugas akan memiliki wewenang memperbarui kapasitas di lokasi ini.
            </p>
            <div className="mt-2.5 max-h-48 space-y-1.5 overflow-y-auto rounded border border-light-outline-variant p-2">
              {locations.map((loc) => (
                <label
                  key={loc.id}
                  className={`flex cursor-pointer items-center justify-between rounded p-2 transition-colors ${
                    form.assignedLocationIds.includes(loc.id)
                      ? 'bg-light-surface-container-low font-medium text-light-primary'
                      : 'hover:bg-light-surface-container-low'
                  }`}
                >
                  <div className="flex items-center gap-2">
                    <input
                      type="checkbox"
                      checked={form.assignedLocationIds.includes(loc.id)}
                      onChange={() => toggleLocation(loc.id)}
                      className="h-4 w-4 rounded border-light-outline text-light-primary focus:ring-light-primary"
                    />
                    <span className="font-body text-body-sm text-light-on-surface">{loc.name}</span>
                  </div>
                  <span className="font-body text-body-sm text-light-outline">{loc.areaName}</span>
                </label>
              ))}
            </div>
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleDelete}
        title="Hapus Petugas?"
        description={`Akun petugas "${deleteTarget?.fullName}" akan dihapus. Lokasi yang ditugaskan akan dilepas.`}
        confirmLabel="Hapus"
        loading={deleting}
      />
    </div>
  )
}
