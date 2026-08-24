import { AppShell } from "@/components/app-shell"

export default function Page() {
  return (
    <AppShell>
      <div className="space-y-2">
        <p className="text-sm text-muted-foreground">FoodVision</p>
        <h1 className="font-heading text-2xl font-semibold tracking-tight">
          Operacijų apžvalga
        </h1>
        <p className="max-w-2xl text-sm text-muted-foreground">
          Restorano veiklos rodikliai, problemų paaiškinimai ir konkretūs
          veiksmai vienoje vietoje.
        </p>
      </div>
    </AppShell>
  )
}
