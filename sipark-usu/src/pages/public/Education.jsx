import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { useCollection } from '../../hooks/useData'
import { ARTICLE_CATEGORIES } from '../../lib/constants'
import { formatDate } from '../../lib/utils'
import {
  Badge,
  Button,
  Card,
  EmptyState,
  Icon,
  LoadingState,
  PageHeader,
  SearchInput,
  SmartImage,
} from '../../components/ui'

export default function Education() {
  const { data: articles, loading } = useCollection('articles')
  const [search, setSearch] = useState('')
  const [category, setCategory] = useState('semua')

  const published = useMemo(
    () =>
      articles
        .filter((article) => article.publicationStatus === 'published')
        .sort((a, b) => new Date(b.publishedAt) - new Date(a.publishedAt)),
    [articles],
  )

  const featured = published[0]

  const filtered = useMemo(() => {
    const term = search.trim().toLowerCase()
    return published.filter((article) => {
      if (featured && article.id === featured.id && !term && category === 'semua') return false
      if (term && !`${article.title} ${article.summary} ${article.content}`.toLowerCase().includes(term)) return false
      if (category !== 'semua' && article.category !== category) return false
      return true
    })
  }, [published, featured, search, category])

  return (
    <div className="bg-light-surface-container-low pb-section">
      <div className="border-b border-light-outline-variant bg-light-surface">
        <div className="mx-auto max-w-7xl px-page-margin py-10">
          <PageHeader
            eyebrow="Edukasi & Tata Tertib"
            title="Panduan Parkir Kampus"
            description="Artikel edukasi, tata tertib, dan tips keselamatan untuk mendukung parkir yang tertib di lingkungan Universitas Sumatera Utara."
            breadcrumb={[{ label: 'Beranda', to: '/' }, { label: 'Edukasi' }]}
          />
        </div>
      </div>

      {/* Menampilkan artikel unggulan */}
      <div className="mx-auto max-w-7xl px-page-margin py-6">
        {loading ? (
          <LoadingState />
        ) : (
          <>
            {featured && (
              <Card className="mb-8 overflow-hidden">
                <div className="grid grid-cols-1 lg:grid-cols-2">
                  <div className="relative h-64 lg:h-auto">
                    <SmartImage
                      src={featured.coverImageUrl}
                      alt={featured.title}
                      className="h-full w-full object-cover"
                      icon="menu_book"
                    />
                  </div>
                  <div className="flex flex-col justify-center gap-3 p-6 lg:p-8">
                    <div className="flex flex-wrap items-center gap-2">
                      <Badge tone="gold">Artikel Unggulan</Badge>
                      <Badge tone="neutral">{featured.category}</Badge>
                    </div>
                    <h2 className="font-headline text-headline-lg-mobile text-light-on-surface text-balance md:text-headline-lg">
                      {featured.title}
                    </h2>
                    <p className="font-body text-body-md text-light-on-surface-variant">{featured.summary}</p>
                    <p className="font-body text-body-sm text-light-outline">
                      {featured.authorName} • {formatDate(featured.publishedAt)} • {featured.readMinutes} menit baca
                    </p>
                    <div>
                      <Button to={`/education/${featured.slug}`} iconRight="arrow_forward">
                        Baca Artikel
                      </Button>
                    </div>
                  </div>
                </div>
              </Card>
            )}

            {/* Fitur pencarian dan filter kategori */}
            <Card className="mb-6 p-4">
              <div className="flex flex-col gap-3">
                <SearchInput value={search} onChange={setSearch} placeholder="Cari artikel edukasi…" />
                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={() => setCategory('semua')}
                    className={`rounded-full px-3 py-1.5 font-label text-label-sm transition-colors ${
                      category === 'semua'
                        ? 'bg-light-primary text-light-on-primary'
                        : 'border border-light-outline-variant text-light-on-surface hover:bg-light-surface-container-low'
                    }`}
                  >
                    Semua
                  </button>
                  {ARTICLE_CATEGORIES.map((item) => (
                    <button
                      key={item}
                      type="button"
                      onClick={() => setCategory(item)}
                      className={`rounded-full px-3 py-1.5 font-label text-label-sm transition-colors ${
                        category === item
                          ? 'bg-light-primary text-light-on-primary'
                          : 'border border-light-outline-variant text-light-on-surface hover:bg-light-surface-container-low'
                      }`}
                    >
                      {item}
                    </button>
                  ))}
                </div>
              </div>
            </Card>

            {/* Menampilkan hasil pencarian dan daftar artikel */}
            {filtered.length === 0 ? (
              <Card>
                <EmptyState
                  icon="search_off"
                  title="Artikel tidak ditemukan"
                  description="Coba kata kunci atau kategori lain."
                  action={<Button variant="outline" onClick={() => { setSearch(''); setCategory('semua') }}>Reset filter</Button>}
                />
              </Card>
            ) : (
              <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
                {filtered.map((article) => (
                  <Card key={article.id} className="flex flex-col overflow-hidden" interactive>
                    <div className="relative h-44">
                      <SmartImage src={article.coverImageUrl} alt={article.title} className="h-full w-full object-cover" icon="menu_book" />
                    </div>
                    <div className="flex flex-1 flex-col gap-2 p-5">
                      <Badge tone="gold">{article.category}</Badge>
                      <Link to={`/education/${article.slug}`} className="font-title text-title-md text-light-on-surface hover:text-light-primary">
                        {article.title}
                      </Link>
                      <p className="line-clamp-3 font-body text-body-sm text-light-on-surface-variant">{article.summary}</p>
                      <div className="mt-auto flex items-center justify-between border-t border-light-outline-variant pt-3">
                        <span className="font-body text-body-sm text-light-outline">
                          {formatDate(article.publishedAt)}
                        </span>
                        <Link to={`/education/${article.slug}`} className="inline-flex items-center gap-1 font-label text-label-sm text-light-primary hover:underline">
                          Baca
                          <Icon name="arrow_forward" className="text-[1.1em]" />
                        </Link>
                      </div>
                    </div>
                  </Card>
                ))}
              </div>
            )}
          </>
        )}
      </div>
    </div>
  )
}
