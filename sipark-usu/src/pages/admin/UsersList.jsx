import { useMemo, useState } from 'react'
import { useAuth } from '../../context/AuthContext'
import { useToast } from '../../context/ToastContext'
import { useCollection } from '../../hooks/useData'
import { ROLE_LABEL } from '../../lib/constants'
import { logActivity, updateDocById } from '../../lib/store'
import { formatDateTime, paginate } from '../../lib/utils'
import {
  Avatar,
  Badge,
  Button,
  Card,
  DataModeNotice,
  EmptyState,
  FormField,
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

export default function UsersList() {
  const { user: currentAdmin } = useAuth()
  const { toast } = useToast()
  const { data: users, loading, reload } = useCollection('users')

  const [search, setSearch] = useState('')
  const [roleFilter, setRoleFilter] = useState('semua')
  const [statusFilter, setStatusFilter] = useState('semua')
  const [page, setPage] = useState(1)

  const [editTarget, setEditTarget] = useState(null)
  const [formRole, setFormRole] = useState('user')
  const [formStatus, setFormStatus] = useState('aktif')
  const [saving, setSaving] = useState(false)

  const filtered = useMemo(() => {
    const keyword = search.trim().toLowerCase()
    return users.filter((u) => {
      if (roleFilter !== 'semua' && u.role !== roleFilter) return false
      if (statusFilter !== 'semua' && u.accountStatus !== statusFilter) return false
      if (!keyword) return true
      return `${u.fullName} ${u.email} ${u.campusIdentifier || ''}`.toLowerCase().includes(keyword)
    })
  }, [users, search, roleFilter, statusFilter])

  const result = paginate(filtered, page, 10)

  const totalUsers = users.length
  const officersCount = users.filter((u) => u.role === 'officer').length
  const activeCount = users.filter((u) => u.accountStatus === 'aktif').length

  function openEdit(u) {
    setEditTarget(u)
    setFormRole(u.role || 'user')
    setFormStatus(u.accountStatus || 'aktif')
  }

  async function handleSaveUser() {
    if (!editTarget) return
    setSaving(true)
    try {
      await updateDocById('users', editTarget.id, {
        role: formRole,
        accountStatus: formStatus,
      })
      await logActivity({
        actor: currentAdmin,
        action: `Mengubah data akun ${editTarget.fullName}`,
        entityType: 'user',
        entityId: editTarget.id,
        metadata: { role: formRole, status: formStatus },
      })
      toast('Akun pengguna berhasil diperbarui.', 'success')
      setEditTarget(null)
      await reload()
    } catch (err) {
      toast('Gagal memperbarui akun.', 'error')
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        eyebrow="Manajemen Pengguna"
        title="Daftar Akun Pengguna & Sivitas"
        description="Kelola akun pengguna, hak akses peran (Role-Based Access Control), dan status aktifasi akun."
        breadcrumb={[{ label: 'Dashboard Admin', to: '/admin/dashboard' }, { label: 'Pengguna' }]}
      />

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <StatCard label="Total Pengguna" value={totalUsers} icon="group" />
        <StatCard label="Petugas Lapangan" value={officersCount} icon="badge" tone="warning" />
        <StatCard label="Akun Aktif" value={activeCount} icon="verified" tone="success" />
      </div>

      <Card className="p-4">
        <div className="grid grid-cols-1 gap-3 md:grid-cols-3">
          <SearchInput
            value={search}
            onChange={(val) => {
              setSearch(val)
              setPage(1)
            }}
            placeholder="Cari nama, email, atau NIM/NIP…"
          />
          <Select
            value={roleFilter}
            onChange={(e) => {
              setRoleFilter(e.target.value)
              setPage(1)
            }}
            aria-label="Filter peran"
          >
            <option value="semua">Semua peran</option>
            <option value="user">Pengguna Umum</option>
            <option value="officer">Petugas Parkir</option>
            <option value="admin">Administrator</option>
          </Select>
          <Select
            value={statusFilter}
            onChange={(e) => {
              setStatusFilter(e.target.value)
              setPage(1)
            }}
            aria-label="Filter status"
          >
            <option value="semua">Semua status</option>
            <option value="aktif">Aktif</option>
            <option value="nonaktif">Nonaktif</option>
          </Select>
        </div>
      </Card>

      <Card>
        {loading ? (
          <LoadingState />
        ) : filtered.length === 0 ? (
          <EmptyState icon="group_off" title="Tidak ada pengguna yang cocok" />
        ) : (
          <>
            <Table minWidth="min-w-[850px]">
              <thead>
                <tr>
                  <Th>Nama & Email</Th>
                  <Th>Identitas Kampus</Th>
                  <Th>Peran (Role)</Th>
                  <Th>Status Akun</Th>
                  <Th>Terdaftar</Th>
                  <Th align="right">Aksi</Th>
                </tr>
              </thead>
              <tbody>
                {result.items.map((u) => (
                  <tr key={u.id} className="transition-colors hover:bg-light-surface-container-low">
                    <Td>
                      <div className="flex items-center gap-3">
                        <Avatar name={u.fullName} src={u.avatarUrl} size="sm" />
                        <div>
                          <p className="font-label text-label-md text-light-on-surface">{u.fullName}</p>
                          <p className="font-body text-body-sm text-light-outline">{u.email}</p>
                        </div>
                      </div>
                    </Td>
                    <Td className="font-mono text-mono-md text-light-on-surface">
                      {u.campusIdentifier || '—'}
                    </Td>
                    <Td>
                      <Badge
                        tone={
                          u.role === 'admin'
                            ? 'error'
                            : u.role === 'officer'
                              ? 'warning'
                              : 'neutral'
                        }
                      >
                        {ROLE_LABEL[u.role] || u.role}
                      </Badge>
                    </Td>
                    <Td>
                      <Badge tone={u.accountStatus === 'aktif' ? 'success' : 'neutral'}>
                        {u.accountStatus === 'aktif' ? 'Aktif' : 'Nonaktif'}
                      </Badge>
                    </Td>
                    <Td className="whitespace-nowrap font-body text-body-sm text-light-outline">
                      {formatDateTime(u.createdAt)}
                    </Td>
                    <Td align="right">
                      <Button variant="ghost" size="sm" icon="tune" onClick={() => openEdit(u)}>
                        Ubah Akses
                      </Button>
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

      {/* Modal Edit Role & Status */}
      <Modal
        open={Boolean(editTarget)}
        onClose={() => setEditTarget(null)}
        title="Ubah Hak Akses & Status Akun"
        description={`Kelola wewenang akun untuk ${editTarget?.fullName} (${editTarget?.email}).`}
        size="md"
        footer={
          <>
            <Button variant="outline" onClick={() => setEditTarget(null)} disabled={saving}>
              Batal
            </Button>
            <Button icon="save" onClick={handleSaveUser} loading={saving}>
              Simpan Perubahan
            </Button>
          </>
        }
      >
        <div className="flex flex-col gap-4">
          <FormField label="Peran (Role)" htmlFor="user-role" required>
            <Select id="user-role" value={formRole} onChange={(e) => setFormRole(e.target.value)}>
              <option value="user">Pengguna (Mahasiswa / Dosen / Tamu)</option>
              <option value="officer">Petugas Parkir (Input Kapasitas & Tugas)</option>
              <option value="admin">Administrator (Akses Penuh)</option>
            </Select>
          </FormField>

          <FormField label="Status Akun" htmlFor="user-status" required>
            <Select id="user-status" value={formStatus} onChange={(e) => setFormStatus(e.target.value)}>
              <option value="aktif">Aktif (Dapat Login)</option>
              <option value="nonaktif">Nonaktif (Akses Diblokir)</option>
            </Select>
          </FormField>
        </div>
      </Modal>
    </div>
  )
}
