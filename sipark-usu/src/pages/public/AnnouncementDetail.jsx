import { useMemo } from 'react'
import { Link, useParams } from 'react-router-dom'
import { useCollection, useDocument } from '../../hooks/useData'
import { formatDate, formatDateTime } from '../../lib/utils'
import {
  Badge,
  Button,
  Card,
  EmptyState,
  Icon,
  LoadingState,
  PageHeader,
} from '../../components/ui'

export default function AnnouncementDetail() {
  const { id } = useParams()
  const { data: announcement, loading } = useDocument('announcements', id)
  const { data: announcements } = useCollection('announcements')

  const related = useMemo(
    () =>
      announcements.filter(
        (item) => item.id !== id && item.publicationStatus === 'published',
      ).slice(0, 3),
    [announcements, id],
  )

  if (loading) {
    return <div className="mx-auto max-w-4xl px-page-margin py-16"><LoadingState /></div>
  }

  if (!announcement || announcement.publicationStatus !== 'published') {
    return (
      <div className="mx-auto max-w-3xl px-page-margin py-20">
        <Card>
          <EmptyState
            icon="campaign"
            title="Pengumuman tidak ditemukan"
            description="Pengumuman mungkin telah diarsipkan atau tautan tidak valid."
            action={<Button to="/" icon="arrow_back">Kembali ke Beranda</Button>}
          />
        </Card>
      </div>
    )
  }

  return (
    <div className="bg-light-surface-container-low pb-section">
      <div className="border-b border-light-outline-variant bg-light-surface">
        <div className="mx-auto max-w-4xl px-page-margin py-10">
          <PageHeader
            eyebrow="Pengumuman"
            title={announcement.title}
            breadcrumb={[
              { label: 'Beranda', to: '/' },
              { label: 'Pengumuman' },
            ]}
            actions={<Badge tone="gold">{announcement.category}</Badge>}
          />
        </div>
      </div>

      <div className="mx-auto max-w-4xl px-page-margin py-8">
        <Card className="p-6 md:p-8">
          <div className="flex flex-wrap items-center gap-x-6 gap-y-2 border-b border-light-outline-variant pb-4 font-body text-body-sm text-light-on-surface-variant">
            <span className="inline-flex items-center gap-1.5">
              <Icon name="calendar_month" className="text-[1.1em] text-light-primary" />
              Mulai {formatDate(announcement.startAt)}
            </span>
            <span className="inline-flex items-center gap-1.5">
              <Icon name="event_busy" className="text-[1.1em] text-light-primary" />
              Berakhir {formatDate(announcement.endAt)}
            </span>
            <span className="inline-flex items-center gap-1.5">
              <Icon name="location_on" className="text-[1.1em] text-light-primary" />
              {announcement.affectedArea}
            </span>
          </div>

          <div className="mt-5 space-y-4">
            {(announcement.content || '').split('\n').filter(Boolean).map((paragraph, index) => (
              <p key={index} className="font-body text-body-lg leading-relaxed text-light-on-surface-variant">
                {paragraph}
              </p>
            ))}
          </div>

          <div className="mt-6 rounded-md bg-light-surface-container-low p-4">
            <p className="font-label text-label-sm text-light-on-surface">Area terdampak</p>
            <p className="mt-1 font-body text-body-md text-light-on-surface">{announcement.affectedArea}</p>
            <p className="mt-2 font-body text-body-sm text-light-on-surface-variant">
              Periode: {formatDateTime(announcement.startAt)} – {formatDateTime(announcement.endAt)}
            </p>
          </div>

          <div className="mt-6 flex flex-wrap items-center justify-between gap-3 border-t border-light-outline-variant pt-4">
            <p className="font-body text-body-sm text-light-on-surface-variant">
              Dipublikasikan {formatDate(announcement.createdAt)}
            </p>
            <Button to="/parking" variant="outline" icon="local_parking">
              Lihat Informasi Parkir
            </Button>
          </div>
        </Card>

        {related.length > 0 && (
          <section className="mt-8">
            <h2 className="font-headline text-headline-lg-mobile text-light-on-surface md:text-headline-lg">
              Pengumuman lainnya
            </h2>
            <div className="mt-4 flex flex-col gap-3">
              {related.map((item) => (
                <Link
                  key={item.id}
                  to={`/announcements/${item.id}`}
                  className="flex flex-wrap items-center justify-between gap-2 rounded-md border border-light-outline-variant bg-light-surface p-4 transition-colors hover:border-light-primary"
                >
                  <div>
                    <p className="font-title text-title-md text-light-on-surface">{item.title}</p>
                    <p className="font-body text-body-sm text-light-on-surface-variant">
                      {item.category} • {formatDate(item.startAt)}
                    </p>
                  </div>
                  <Icon name="arrow_forward" className="text-title-md text-light-primary" />
                </Link>
              ))}
            </div>
          </section>
        )}
      </div>
    </div>
  )
}
