import { Card, Icon } from '../../components/ui'

export default function Maintenance() {
  return (
    <div className="flex min-h-[70vh] items-center justify-center p-4">
      <Card className="max-w-md p-8 text-center shadow-card">
        <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-warning-container text-warning">
          <Icon name="construction" className="text-[2.5rem]" />
        </div>
        <p className="mt-4 font-mono text-mono-md font-semibold text-warning">MAINTENANCE MODE</p>
        <h1 className="mt-1 font-headline text-headline-md text-light-on-surface">Sistem Dalam Pemeliharaan</h1>
        <p className="mt-2 font-body text-body-md text-light-on-surface-variant">
          SIPARK USU sedang menjalani pembaruan rutin dan optimasi data server. Layanan akan segera kembali beroperasi normal.
        </p>
        <p className="mt-4 font-body text-body-sm text-light-outline">
          Untuk keadaan darurat di kampus, hubungi pos keamanan terdekat.
        </p>
      </Card>
    </div>
  )
}
