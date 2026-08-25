import Link from "next/link"

import { AppShell } from "@/components/app-shell"
import { Button } from "@/components/ui/button"

export default function NotFound() {
  return (
    <AppShell>
      <div className="mx-auto max-w-lg space-y-4 py-16 text-center">
        <p className="text-sm text-muted-foreground">404</p>
        <h1 className="font-heading text-2xl font-semibold">
          Puslapis nerastas
        </h1>
        <p className="text-sm text-muted-foreground">
          Šios rekomendacijos nėra arba pasirinkta data jai netinka.
        </p>
        <Button asChild>
          <Link href="/">Grįžti į operacijų apžvalgą</Link>
        </Button>
      </div>
    </AppShell>
  )
}
