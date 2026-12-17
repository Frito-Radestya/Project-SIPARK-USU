import { useMemo } from 'react'
import { Link, useParams } from 'react-router-dom'
import { useAuth } from '../../context/AuthContext'
import { useCollection, useDocument } from '../../hooks/useData'
import { PRIORITIES, REPORT_CATEGORY_LABEL, REPORT_STATUS } from '../../lib/constants'
import { formatDateTime, timeAgo } from '../../lib/utils'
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
  baru: 'Laporan menunggu verifikasi kelengkapan oleh administrator parkir.',
  diverifikasi: 'Laporan telah diverifikasi dan menunggu penugasan petugas.',
  ditugaskan: 'Laporan telah ditugaskan kepada petugas parkir untuk ditindaklanjuti.',
  dalam_penanganan: 'Petugas sedang menangani kendala di lokasi.',
  selesai: 'Kendala telah ditangani. Terima kasih telah melaporkan.',
  ditolak: 'Laporan tidak dapat diproses. Lihat alasan penolakan di atas.',
}

export default function ReportDetail() {
  const { id } = useParams()
  const { user } = useAuth()
  const { data: report, loading, error } = useDocument('reports', id)
  const { data: histories } = useCollection('report_histories', {
    filter: (item) => item.reportId === id,
    orderBy: 'createdAt',
    direction: 'asc',
  })
  const { data: locations } = useCollection('parking_locations')
  const { data: officers } = useCollection('users', {
    filter: (item) => item.role === 'officer',
  })

  const parkingLocation = useMemo(
    () => locations.find((item) => item.id === report?.parkingLocationId) || null,
    [locations, report],
  )

  const officer = useMemo(
    () => officers.find((item) => item.id === report?.assignedOfficerId) || null,
    [officers, report],
  )

  const publicHistories = histories.filter((item) => item.visibility !== 'internal')
  const priorityMeta = PRIORITIES[report?.priority] || PRIORITIES.sedang

  if (loading) {
    return (
      <div className="mx-auto max-w-5xl">
        <Card><LoadingState label="Memuat detail laporan…" /></Card>
      </div>
    )
  }

  if (error || !report) {
    return (
      <div className="mx-auto max-w-3xl">
        <Card>
          <EmptyState
            icon="search_off"
            title="Laporan tidak ditemukan"
            description="Laporan mungkin telah dihapus atau tautan yang Anda buka tidak valid."
            action={<Button to="/dashboard/reports" icon="arrow_back">Kembali ke Riwayat Laporan</Button>}
          />
        </Card>
      </div>
    )
  }

  if (report.reporterId !== user?.id) {
    return (
      <div className="mx-auto max-w-3xl">
        <Card>
          <EmptyState
            icon="lock"
            title="Anda tidak berhak membuka laporan ini"
            description="Detail laporan hanya dapat diakses oleh pelapor, petugas yang ditugaskan, dan administrator."
            action={<Button to="/dashboard/reports" icon="arrow_back">Kembali ke Riwayat Laporan</Button>}
          />
        </Card>
      </div>
    )
  }

  return (
    <div className="mx-auto flex max-w-5xl flex-col gap-6">
      <PageHeader
        eyebrow="Detail Laporan"
        title={report.ticketNumber}
        description={`Dikirim ${formatDateTime(report.createdAt)} • ${timeAgo(report.createdAt)}`}
        breadcrumb={[
          { label: 'Dashboard', to: '/dashboard' },
          { label: 'Riwayat Laporan', to: '/dashboard/reports' },
          { label: report.ticketNumber },
        ]}
        actions={
          <>
            <Button to="/dashboard/reports" variant="outline" icon="arrow_back">
              Kembali
            </Button>
            <Button to={`/dashboard/reports/create?parking=${report.parkingLocationId || ''}`} icon="add_alert">
              Laporan Baru
            </Button>
          </>
        }
      />

      {report.status === 'ditolak' && (
        <Alert tone="error" title="Laporan ditolak">
          {report.rejectionReason || 'Laporan tidak dapat diproses. Hubungi administrator parkir untuk informasi lebih lanjut.'}
        </Alert>
      )}

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <div className="flex flex-col gap-6 lg:col-span-8">
          <Card className="p-5">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <p className="font-body text-body-sm text-light-on-surface-variant">Status saat ini</p>
                <div className="mt-1 flex flex-wrap items-center gap-2">
                  <ReportStatusBadge status={report.status} />
                  <Badge tone={priorityMeta.tone} icon="flag">Prioritas {priorityMeta.label}</Badge>
                </div>
              </div>
              <div className="text-right">
                <p className="font-body text-body-sm text-light-on-surface-variant">Pembaruan terakhir</p>
                <p className="font-body text-body-md text-light-on-surface">{formatDateTime(report.updatedAt)}</p>
              </div>
            </div>

            <p className="mt-4 font-body text-body-sm text-light-on-surface-variant">{STATUS_HELP[report.status]}</p>

            <dl className="mt-5 grid grid-cols-1 gap-4 border-t border-light-outline-variant pt-4 sm:grid-cols-2">
              <InfoRow label="Kategori" icon="category" value={REPORT_CATEGORY_LABEL[report.category] || report.category} />
              <InfoRow label="Waktu kejadian" icon="schedule" value={formatDateTime(report.incidentAt)} />
              <InfoRow label="Lokasi kejadian" icon="location_on" value={report.locationDescription} />
              <InfoRow
                label="Lokasi parkir terkait"
                icon="local_parking"
                value={
                  parkingLocation ? (
                    <Link to={`/parking/${parkingLocation.id}`} className="text-light-primary hover:underline">
                      {parkingLocation.name}
                    </Link>
                  ) : (
                    'Tidak terkait lokasi tertentu'
                  )
                }
              />
              <InfoRow
                label="Petugas penanganan"
                icon="badge"
                value={officer ? officer.fullName : report.assignedOfficerId ? 'Petugas ditugaskan' : 'Belum ditugaskan'}
              />
              <InfoRow
                label="Selesai pada"
                icon="task_alt"
                value={report.resolvedAt ? formatDateTime(report.resolvedAt) : 'Belum selesai'}
              />
            </dl>

            <div className="mt-5 border-t border-light-outline-variant pt-4">
              <h3 className="font-headline text-headline-sm text-light-on-surface">Deskripsi laporan</h3>
              <p className="mt-2 whitespace-pre-line font-body text-body-md text-light-on-surface-variant">
                {report.description}
              </p>
            </div>
          </Card>

          <Card className="p-5">
            <CardHeader
              title="Foto bukti"
              description="Foto hanya dapat diakses pelapor dan pihak berwenang."
            />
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
                      alt={attachment.fileName || 'Foto bukti laporan'}
                      className="h-48 w-full object-cover transition-transform group-hover:scale-[1.02]"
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
                Pelapor tidak melampirkan foto bukti pada laporan ini.
              </p>
            )}
          </Card>

          <Card className="p-5">
            <CardHeader
              title="Riwayat penanganan"
              description="Catatan publik proses verifikasi hingga penyelesaian laporan."
            />
            {publicHistories.length === 0 ? (
              <p className="mt-3 font-body text-body-sm text-light-on-surface-variant">
                Belum ada riwayat penanganan. Laporan sedang menunggu verifikasi admin.
              </p>
            ) : (
              <ol className="mt-4 space-y-0">
                {publicHistories.map((entry, index) => {
                  const meta = REPORT_STATUS[entry.newStatus] || REPORT_STATUS.baru
                  const last = index === publicHistories.length - 1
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
                          <span className="font-body text-body-sm text-light-outline">{formatDateTime(entry.createdAt)}</span>
                        </div>
                        <p className="mt-0.5 font-body text-body-sm text-light-on-surface-variant">{entry.note}</p>
                        <p className="mt-0.5 font-body text-body-sm text-light-outline">
                          oleh {entry.actorName} • {entry.actorRole === 'admin' ? 'Administrator' : entry.actorRole === 'officer' ? 'Petugas' : 'Pelapor'}
                        </p>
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
                <h2 className="font-headline text-headline-sm text-light-on-surface">Lokasi terkait</h2>
                <p className="mt-1 font-body text-body-sm text-light-on-surface-variant">{parkingLocation.areaName}</p>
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
              <div className="p-4">
                <Button to={`/parking/${parkingLocation.id}`} variant="outline" size="sm" className="w-full" icon="map">
                  Lihat Detail Lokasi
                </Button>
              </div>
            </Card>
          ) : (
            <Card className="p-5">
              <h2 className="font-headline text-headline-sm text-light-on-surface">Lokasi terkait</h2>
              <p className="mt-1 font-body text-body-sm text-light-on-surface-variant">
                Laporan ini tidak terkait langsung dengan lokasi parkir terdaftar.
              </p>
              {report.geometry && (
                <p className="mt-2 font-mono text-mono-md text-light-on-surface">
                  {report.geometry.lat.toFixed(5)}, {report.geometry.lng.toFixed(5)}
                </p>
              )}
            </Card>
          )}

          <Card className="p-5">
            <CardHeader title="Ketentuan tindak lanjut" />
            <ul className="mt-3 space-y-2 font-body text-body-sm text-light-on-surface-variant">
              <li className="flex gap-2">
                <Icon name="verified" className="mt-0.5 text-body-md text-light-primary" />
                Admin memverifikasi kelengkapan laporan sebelum penugasan.
              </li>
              <li className="flex gap-2">
                <Icon name="engineering" className="mt-0.5 text-body-md text-light-primary" />
                Petugas memperbarui status saat penanganan dimulai dan selesai.
              </li>
              <li className="flex gap-2">
                <Icon name="notifications" className="mt-0.5 text-body-md text-light-primary" />
                Anda menerima notifikasi setiap kali status laporan berubah.
              </li>
              <li className="flex gap-2">
                <Icon name="shield" className="mt-0.5 text-body-md text-light-primary" />
                Identitas pelapor tidak ditampilkan pada halaman publik.
              </li>
            </ul>
          </Card>

          <DataModeNotice />
        </aside>
      </div>
    </div>
  )
}
