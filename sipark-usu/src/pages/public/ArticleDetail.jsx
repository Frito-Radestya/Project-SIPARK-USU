import { useMemo } from 'react'
import { Link, useParams } from 'react-router-dom'
import { useCollection } from '../../hooks/useData'
import { formatDate } from '../../lib/utils'
import {
  Badge,
  Button,
  Card,
  EmptyState,
  Icon,
  LoadingState,
  SmartImage,
} from '../../components/ui'

export default function ArticleDetail() {
  const { slug } = useParams()
  const { data: articles, loading } = useCollection('articles')

  const article = useMemo(
    () => articles.find((item) => item.slug === slug && item.publicationStatus === 'published'),
    [articles, slug],
  )

  const related = useMemo(
    () =>
      articles
        .filter(
          (item) =>
            item.publicationStatus === 'published' &&
            item.id !== article?.id &&
            (item.category === article?.category || item.authorId === article?.authorId),
        )
        .slice(0, 3),
    [articles, article],
  )

  if (loading) {
    return <div className="mx-auto max-w-3xl px-page-margin py-16"><LoadingState /></div>
  }

  if (!article) {
    return (
      <div className="mx-auto max-w-3xl px-page-margin py-20">
        <Card>
          <EmptyState
            icon="article"
            title="Artikel tidak ditemukan"
            description="Artikel mungkin belum dipublikasikan atau tautan tidak valid."
            action={<Button to="/education" icon="arrow_back">Kembali ke Edukasi</Button>}
          />
        </Card>
      </div>
    )
  }

  const paragraphs = (article.content || '').split('\n').filter((line) => line.trim().length > 0)

  return (
    <div className="bg-light-surface pb-section">
      <div className="mx-auto max-w-4xl px-page-margin pt-8">
        <nav className="flex flex-wrap items-center gap-1.5 font-body text-body-sm text-light-on-surface-variant">
          <Link to="/" className="hover:text-light-primary">Beranda</Link>
          <Icon name="chevron_right" className="text-[1em]" />
          <Link to="/education" className="hover:text-light-primary">Edukasi</Link>
          <Icon name="chevron_right" className="text-[1em]" />
          <span className="line-clamp-1 text-light-on-surface">{article.title}</span>
        </nav>

        <header className="mt-6">
          <div className="flex flex-wrap items-center gap-2">
            <Badge tone="gold">{article.category}</Badge>
            <span className="font-body text-body-sm text-light-on-surface-variant">
              {article.readMinutes} menit baca
            </span>
          </div>
          <h1 className="mt-3 font-headline text-headline-lg-mobile text-light-on-surface text-balance md:text-headline-lg">
            {article.title}
          </h1>
          <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1 font-body text-body-sm text-light-on-surface-variant">
            <span className="inline-flex items-center gap-1.5">
              <Icon name="person" className="text-[1.1em]" />
              {article.authorName}
            </span>
            <span className="inline-flex items-center gap-1.5">
              <Icon name="calendar_month" className="text-[1.1em]" />
              {formatDate(article.publishedAt)}
            </span>
            <span className="inline-flex items-center gap-1.5">
              <Icon name="update" className="text-[1.1em]" />
              Diperbarui {formatDate(article.updatedAt)}
            </span>
          </div>
        </header>
      </div>

      <div className="mx-auto mt-6 max-w-4xl px-page-margin">
        <div className="overflow-hidden rounded-lg border border-light-outline-variant">
          <SmartImage
            src={article.coverImageUrl}
            alt={article.title}
            className="h-64 w-full object-cover md:h-96"
            icon="menu_book"
          />
        </div>
      </div>

      <article className="mx-auto mt-8 max-w-3xl px-page-margin">
        <p className="font-body text-body-lg font-medium text-light-on-surface text-pretty">{article.summary}</p>
        <div className="mt-5 space-y-4 border-t border-light-outline-variant pt-5">
          {paragraphs.map((paragraph, index) => (
            <p key={index} className="font-body text-body-lg leading-relaxed text-light-on-surface-variant">
              {paragraph}
            </p>
          ))}
        </div>

        <div className="mt-8 flex flex-wrap items-center justify-between gap-3 rounded-md border border-light-outline-variant bg-light-surface-container-low p-4">
          <div className="flex items-start gap-2">
            <Icon name="info" className="mt-0.5 text-title-md text-light-primary" />
            <p className="font-body text-body-sm text-light-on-surface-variant">
              Artikel ini merupakan bagian dari edukasi prototipe SIPARK USU. Ikuti selalu arahan
              petugas di lapangan.
            </p>
          </div>
          <Button to="/report" variant="outline" icon="report_problem">
            Laporkan Kendala
          </Button>
        </div>
      </article>

      {related.length > 0 && (
        <section className="mx-auto mt-12 max-w-7xl px-page-margin">
          <h2 className="font-headline text-headline-lg-mobile text-light-on-surface md:text-headline-lg">
            Artikel terkait
          </h2>
          <div className="mt-5 grid grid-cols-1 gap-5 md:grid-cols-3">
            {related.map((item) => (
              <Link
                key={item.id}
                to={`/education/${item.slug}`}
                className="flex flex-col overflow-hidden rounded-md border border-light-outline-variant bg-light-surface-container-lowest transition-all hover:-translate-y-0.5 hover:shadow-card"
              >
                <SmartImage src={item.coverImageUrl} alt={item.title} className="h-36 w-full object-cover" icon="menu_book" />
                <div className="p-4">
                  <Badge tone="neutral">{item.category}</Badge>
                  <p className="mt-2 font-title text-title-md text-light-on-surface">{item.title}</p>
                </div>
              </Link>
            ))}
          </div>
        </section>
      )}
    </div>
  )
}
