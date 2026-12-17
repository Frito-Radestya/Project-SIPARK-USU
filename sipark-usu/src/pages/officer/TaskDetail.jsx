import { useMemo, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { useAuth } from '../../context/AuthContext'
import { useToast } from '../../context/ToastContext'
import { useCollection, useDocument } from '../../hooks/useData'
import { PRIORITIES, REPORT_CATEGORY_LABEL, REPORT_STATUS } from '../../lib/constants'
import { changeReportStatus } from '../../lib/reportWorkflow'
import { formatDateTime, formatNumber, getParkingStatus, timeAgo } from '../../lib/utils'
import MapView from '../../components/map/MapView'
import {
  Alert,
  Badge,
  Button,
  Card,
  CardHeader,
  DataModeNotice,
  EmptyState,
  Icon,
  InfoRow,
  LoadingState,
  PageHeader,
  ReportStatusBadge,
  SmartImage,
} from '../../components/ui'

const STATUS_HELP = {
  baru: 'Laporan menunggu verifikasi administrator.',
  diverifikasi: 'Laporan terverifikasi dan menunggu penugasan.',
  ditugaskan: 'Tugas baru. Buka lokasi dan mulai penanganan bila sudah siap.',
  dalam_penanganan: 'Penanganan sedang berlangsung. Perbarui status setelah selesai.',
  selesai: 'Tugas telah diselesaikan. Terima kasih.',
  ditolak: 'Laporan ditolak administrator.',
}

export default function TaskDetail() {
  const { id } = useParams()
  const { user } = useAuth()
  const { toast } = useToast()
  const { data: report, loading, reload } = useDocument('reports', id)
  const { data: histories } = useCollection('report_histories', {
    filter: (item) => item.reportId === id,
    orderBy: 'createdAt',
    direction: 'asc',
  })
  const { data: locations } = useCollection('parking_locations')
  const [starting, setStarting] = useState(false)

  const parkingLocation = useMemo(
    () => locations.find((item) => item.id === report?.parkingLocationId) || null,
    [locations, report],
  )

  const priorityMeta = PRIORITIES[report?.priority] || PRIORITIES.sedang
  const canStart = report?.status === 'ditugaskan'
  const canUpdate = ['ditugaskan', 'dalam_penanganan'].includes(report?.status)

  async function startHandling() {
    setStarting(true)
    try {
      await changeReportStatus({
        report,
        actor: user,
        newStatus: 'dalam_penanganan',
        note: 'Petugas mulai menangani laporan di lokasi.',
      })
      toast('Status laporan diperbarui menjadi Dalam Penanganan.', 'success')
      await reload()
    } catch (error) {
      console.error(error)
      toast(error.message || 'Status gagal diperbarui.', 'error')
    } finally {
      setStarting(false)
    }
  }

  if (loading) {
    return <Card><LoadingState label="Memuat detail tugas…" /></Card>
  }

  if (!report) {
    return (
      <Card>
        <EmptyState
          icon="search_off"
          title="Tugas tidak ditemukan"
          description="Tugas mungkin telah dihapus atau tautan tidak valid."
          action={<Button to="/officer/tasks" icon="arrow_back">Kembali ke Daftar Tugas</Button>}
        />
      </Card>
    )
  }

  if (report.assignedOfficerId && report.assignedOfficerId !== user?.id) {
    return (
      <Card>
        <EmptyState
          icon="lock"
          title="Tugas ini bukan untuk Anda"
          description="Tugas hanya dapat dibuka oleh petugas yang ditugaskan."
          action={<Button to="/officer/tasks" icon="arrow_back">Kembali ke Daftar Tugas</Button>}
        />
      </Card>
    )
  }

  return (
    <div className="mx-auto flex max-w-5xl flex-col gap-6">
      <PageHeader
        eyebrow="Detail Tugas"
        title={report.ticketNumber}
        description={`${REPORT_CATEGORY_LABEL[report.category] || report.category} • ${report.locationDescription}`}
        breadcrumb={[
          { label: 'Dashboard Petugas', to: '/officer/dashboard' },
          { label: 'Daftar Tugas', to: '/officer/tasks' },
          { label: report.ticketNumber },
        ]}
        actions={
          <>
            <Button to="/officer/tasks" variant="outline" icon="arrow_back">
              Kembali
            </Button>
            {canUpdate && (
              <Button to={`/officer/tasks/${report.id}/update`} icon="edit_note">
                Update Penanganan
              </Button>
            )}
          </>
        }
      />

      {['tinggi', 'darurat'].includes(report.priority) && !['selesai', 'ditolak'].includes(report.status) && (
        <Alert tone={report.priority === 'darurat' ? 'error' : 'warning'} title={`Prioritas ${priorityMeta.label}`}>
          Tangani laporan ini segera. Untuk kondisi darurat, koordinasikan dengan pos keamanan
          kampus dan administrator parkir.
        </Alert>
      )}

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <div className="flex flex-col gap-6 lg:col-span-8">
          <Card className="p-5">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <p className="font-body text-body-sm text-light-on-surface-variant">Status tugas</p>
                <div className="mt-1 flex flex-wrap items-center gap-2">
                  <ReportStatusBadge status={report.status} />
                  <Badge tone={priorityMeta.tone} icon="flag">Prioritas {priorityMeta.label}</Badge>
                </div>
                <p className="mt-1 font-body text-body-sm text-light-on-surface-variant">
                  {STATUS_HELP[report.status]}
                </p>
              </div>
              <div className="text-right">
                <p className="font-body text-body-sm text-light-on-surface-variant">Ditugaskan</p>
                <p className="font-body text-body-md text-light-on-surface">{formatDateTime(report.updatedAt)}</p>
              </div>
            </div>

            {canStart && (
              <div className="mt-4 flex flex-wrap items-center justify-between gap-2 rounded border border-light-outline-variant bg-light-surface-container-low p-3">
                <p className="font-body text-body-sm text-light-on-surface-variant">
                  Mulai penanganan agar pelapor mengetahui laporan sedang ditindaklanjuti.
                </p>
                <Button size="sm" icon="play_arrow" onClick={startHandling} loading={starting}>
                  Mulai Penanganan
                </Button>
              </div>
            )}

            <dl className="mt-5 grid grid-cols-1 gap-4 border-t border-light-outline-variant pt-4 sm:grid-cols-2">
              <InfoRow label="Kategori" icon="category" value={REPORT_CATEGORY_LABEL[report.category] || report.category} />
              <InfoRow label="Waktu kejadian" icon="schedule" value={formatDateTime(report.incidentAt)} />
              <InfoRow label="Lokasi kejadian" icon="location_on" value={report.locationDescription} />
              <InfoRow
                label="Lokasi parkir terkait"
                icon="local_parking"
                value={parkingLocation ? parkingLocation.name : 'Tidak terkait lokasi tertentu'}
              />
              <InfoRow
                label="Kondisi parkir saat ini"
                icon="traffic"
                value={
                  parkingLocation
                    ? `${getParkingStatus(parkingLocation).label} — ${formatNumber(parkingLocation.occupiedCount)}/${formatNumber(parkingLocation.capacity)} slot`
                    : 'Tidak tersedia'
                }
              />
              <InfoRow label="Pelapor" icon="person" value={`${report.reporterName} (identitas tidak dipublikasikan)`} />
              <InfoRow label="Dilaporkan" icon="history" value={`${formatDateTime(report.createdAt)} • ${timeAgo(report.createdAt)}`} />
            </dl>

            <div className="mt-5 border-t border-light-outline-variant pt-4">
              <h3 className="font-headline text-headline-sm text-light-on-surface">Deskripsi laporan</h3>
              <p className="mt-2 whitespace-pre-line font-body text-body-md text-light-on-surface-variant">
                {report.description}
              </p>
            </div>

            {report.internalNotes && (
              <div className="mt-4 rounded border border-light-outline-variant bg-light-surface-container-low p-3">
                <p className="flex items-center gap-1.5 font-label text-label-lg text-light-on-surface">
                  <Icon name="sticky_note_2" className="text-title-md text-light-primary" />
                  Catatan administrator
                </p>
                <p className="mt-1 font-body text-body-sm text-light-on-surface-variant">{report.internalNotes}</p>
              </div>
            )}
          </Card>

          <Card className="p-5">
            <CardHeader title="Foto bukti pelapor" description="Gunakan sebagai acuan pemeriksaan di lapangan." />
            {report.attachments?.length ? (
              <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-2">
                {report.attachments.map((attachment) => (
                  <a
                    key={attachment.id}
                    href={attachment.fileUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="group overflow-hidden rounded border border-light-outline-variant"
                  >
                    <SmartImage
                      src={attachment.fileUrl}
                      alt={attachment.fileName || 'Foto bukti'}
                      className="h-44 w-full object-cover transition-transform group-hover:scale-[1.02]"
                    />
                    <div className="flex items-center justify-between gap-2 p-2">
                      <span className="line-clamp-2 break-all font-body text-body-sm text-light-on-surface">
                        {attachment.fileName || 'Foto bukti'}
                      </span>
                      <Icon name="open_in_new" className="text-body-md text-light-primary" />
                    </div>
                  </a>
                ))}
              </div>
            ) : (
              <p className="mt-3 font-body text-body-sm text-light-on-surface-variant">
                Pelapor tidak melampirkan foto bukti.
              </p>
            )}
          </Card>

          <Card className="p-5">
            <CardHeader title="Timeline penanganan" description="Riwayat status laporan." />
            {histories.length === 0 ? (
              <p className="mt-3 font-body text-body-sm text-light-on-surface-variant">Belum ada riwayat.</p>
            ) : (
              <ol className="mt-4 space-y-0">
                {histories.map((entry, index) => {
                  const meta = REPORT_STATUS[entry.newStatus] || REPORT_STATUS.baru
                  const last = index === histories.length - 1
                  return (
                    <li key={entry.id} className="relative flex gap-3 pb-5 last:pb-0">
                      {!last && (
                        <span className="absolute left-[15px] top-8 h-full w-px bg-light-outline-variant" aria-hidden="true" />
                      )}
                      <span className="z-10 flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-light-surface-container-low text-light-primary">
                        <Icon name={meta.icon} className="text-title-md" />
                      </span>
                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <p className="font-label text-label-lg text-light-on-surface">{meta.label}</p>
                          {entry.visibility === 'internal' && <Badge tone="neutral">Internal</Badge>}
                          <span className="font-body text-body-sm text-light-outline">{formatDateTime(entry.createdAt)}</span>
                        </div>
                        <p className="mt-0.5 font-body text-body-sm text-light-on-surface-variant">{entry.note}</p>
                        <p className="font-body text-body-sm text-light-outline">oleh {entry.actorName}</p>
                      </div>
                    </li>
                  )
                })}
              </ol>
            )}
          </Card>
        </div>

        <aside className="flex flex-col gap-4 lg:col-span-4">
          {parkingLocation?.geometry ? (
            <Card className="overflow-hidden">
              <div className="p-4">
                <h2 className="font-headline text-headline-sm text-light-on-surface">Peta lokasi</h2>
                <p className="mt-1 font-body text-body-sm text-light-on-surface-variant">
                  {parkingLocation.name}
                </p>
              </div>
              <MapView
                locations={[parkingLocation]}
                selectedId={parkingLocation.id}
                height={240}
                zoom={17}
                showLegend={false}
                rounded={false}
                className="border-x-0 border-b-0"
              />
            </Card>
          ) : (
            <Card className="p-5">
              <h2 className="font-headline text-headline-sm text-light-on-surface">Peta lokasi</h2>
              <p className="mt-1 font-body text-body-sm text-light-on-surface-variant">
                Laporan ini tidak memiliki koordinat lokasi parkir terdaftar. Gunakan deskripsi
                lokasi pada detail laporan.
              </p>
            </Card>
          )}

          <Card className="p-5">
            <CardHeader title="Panduan penanganan" />
            <ol className="mt-3 space-y-2 font-body text-body-sm text-light-on-surface-variant">
              <li className="flex gap-2">
                <Icon name="looks_one" className="mt-0.5 text-body-md text-light-primary" />
                Tinjau lokasi yang dilaporkan pada peta dan foto bukti.
              </li>
              <li className="flex gap-2">
                <Icon name="looks_two" className="mt-0.5 text-body-md text-light-primary" />
                Datangi lokasi, periksa kondisi lapangan parkir (sudah penuh atau belum), lalu perbarui kondisi &amp; jumlah kendaraan terisi.
              </li>
              <li className="flex gap-2">
                <Icon name="looks_3" className="mt-0.5 text-body-md text-light-primary" />
                Lakukan tindakan penertiban atau koordinasi dengan pihak terkait.
              </li>
              <li className="flex gap-2">
                <Icon name="looks_4" className="mt-0.5 text-body-md text-light-primary" />
                Unggah bukti hasil penanganan, lalu tandai selesai agar pelapor menerima notifikasi.
              </li>
            </ol>
            <Button to={`/officer/tasks/${report.id}/update`} className="mt-3 w-full" size="sm" icon="edit_note" disabled={!canUpdate}>
              Update Penanganan &amp; Kondisi Parkir
            </Button>
            {parkingLocation && (
              <Button
                to={`/officer/parking/${parkingLocation.id}/update`}
                className="mt-2 w-full"
                size="sm"
                variant="outline"
                icon="tune"
              >
                Update Kapasitas Lokasi Parkir
              </Button>
            )}
            <Link to={`/officer/parking/${parkingLocation?.id || ''}`} className="mt-2 block text-center font-label text-label-sm text-light-primary hover:underline">
              Lihat lokasi parkir terkait
            </Link>
          </Card>

          <DataModeNotice />
        </aside>
      </div>
    </div>
  )
}
