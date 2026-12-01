import { Button, Card, Icon } from '../../components/ui'

export default function Forbidden() {
  return (
    <div className="flex min-h-[70vh] items-center justify-center p-4">
      <Card className="max-w-md p-8 text-center shadow-card">
        <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-light-error-container text-light-error">
          <Icon name="gpp_bad" className="text-[2.5rem]" />
        </div>
        <p className="mt-4 font-mono text-mono-md font-semibold text-light-error">403 FORBIDDEN</p>
        <h1 className="mt-1 font-headline text-headline-md text-light-on-surface">Akses Ditolak</h1>
        <p className="mt-2 font-body text-body-md text-light-on-surface-variant">
          Anda tidak memiliki izin atau hak akses untuk membuka halaman ini. Silakan periksa akun atau hubungi administrator.
        </p>
        <div className="mt-6 flex flex-col justify-center gap-2 sm:flex-row">
          <Button to="/" variant="outline" icon="home">
            Beranda
          </Button>
          <Button to="/login" icon="login">
            Ganti Akun
          </Button>
        </div>
      </Card>
    </div>
  )
}
