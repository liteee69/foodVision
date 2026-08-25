import { CameraIcon } from "lucide-react"

import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert"
import { Badge } from "@/components/ui/badge"
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"

import { DateSelector } from "./date-selector"
import { HourlyChart } from "./hourly-chart"
import { MetricCards } from "./metric-cards"
import type { OverviewModel } from "./overview-model"
import { RecommendationList } from "./recommendation-list"
import { ReviewSummary } from "./review-summary"

export function Overview({ model }: { model: OverviewModel }) {
  return (
    <div className="space-y-6">
      <header className="flex flex-col gap-4 border-b pb-6 sm:flex-row sm:items-end sm:justify-between">
        <div className="space-y-2">
          <p className="text-sm text-muted-foreground">
            {model.restaurantName}
          </p>
          <h1 className="font-heading text-2xl font-semibold tracking-tight sm:text-3xl">
            Operacijų apžvalga
          </h1>
          <p className="max-w-2xl text-sm text-muted-foreground">
            Pamatuoti veiklos rodikliai, palyginimas su panašiomis dienomis ir
            konkretūs veiksmai.
          </p>
        </div>
        <div className="grid gap-2 sm:justify-items-end">
          <span className="text-xs font-medium text-muted-foreground">
            Data
          </span>
          <DateSelector
            selectedDate={model.selectedDate}
            options={model.dateOptions}
          />
        </div>
      </header>

      <Tabs defaultValue="history">
        <TabsList>
          <TabsTrigger value="history">Istoriniai duomenys</TabsTrigger>
          <TabsTrigger value="live">Tiesioginė pamaina</TabsTrigger>
        </TabsList>
        <TabsContent value="history" className="mt-6 space-y-6">
          <MetricCards metrics={model.metricCards} />

          <div className="grid gap-4 lg:grid-cols-[2fr_1fr]">
            <Card>
              <CardHeader>
                <CardTitle>Pajamos pagal valandą</CardTitle>
                <CardDescription>
                  Pasirinkta diena ir ankstesnių tos pačios savaitės dienų
                  vidurkis.
                </CardDescription>
              </CardHeader>
              <CardContent>
                <HourlyChart data={model.hourlyRevenue} />
              </CardContent>
            </Card>

            <div className="grid gap-4">
              <Card>
                <CardHeader>
                  <CardTitle>Virtuvė ir baras</CardTitle>
                  <CardDescription>
                    Vidutinis užsakymų paruošimo laikas
                  </CardDescription>
                </CardHeader>
                <CardContent className="grid gap-4">
                  <OperationalStatus label="Virtuvė" {...model.kitchen} />
                  <OperationalStatus label="Baras" {...model.bar} />
                </CardContent>
              </Card>
              <Card>
                <CardHeader>
                  <CardTitle>Neaptarnauta paklausa</CardTitle>
                  <CardDescription>
                    Vertinama pagal vizitą be susieto POS užsakymo.
                  </CardDescription>
                </CardHeader>
                <CardContent className="grid grid-cols-2 gap-4">
                  <div>
                    <p className="text-xs text-muted-foreground">
                      Galimi išėjimai
                    </p>
                    <p className="mt-1 text-2xl font-semibold tabular-nums">
                      {model.walkouts}
                    </p>
                  </div>
                  <div>
                    <p className="text-xs text-muted-foreground">
                      Galimai prarastos pajamos
                    </p>
                    <p className="mt-1 text-2xl font-semibold tabular-nums">
                      {model.lostRevenue}
                    </p>
                  </div>
                </CardContent>
              </Card>
            </div>
          </div>

          <div className="grid gap-4 lg:grid-cols-[2fr_1fr]">
            <Card>
              <CardHeader>
                <CardTitle>Rekomenduojami veiksmai</CardTitle>
                <CardDescription>
                  Prioritetas nustatomas pagal įrodymų patikimumą ir galimą
                  poveikį.
                </CardDescription>
              </CardHeader>
              <CardContent>
                <RecommendationList recommendations={model.recommendations} />
              </CardContent>
            </Card>
            <Card>
              <CardHeader>
                <CardTitle>Svečių atsiliepimai</CardTitle>
                <CardDescription>
                  Atsiliepimų temos siejamos su tos dienos veiklos matavimais.
                </CardDescription>
              </CardHeader>
              <CardContent>
                <ReviewSummary summary={model.reviewSummary} />
              </CardContent>
            </Card>
          </div>
        </TabsContent>
        <TabsContent value="live" className="mt-6">
          <Alert>
            <CameraIcon />
            <AlertTitle>Telefono kamera dar neprijungta</AlertTitle>
            <AlertDescription>
              Tiesioginės pamainos režimas bus aktyvuotas prijungus iPhone
              kameros puslapį ir įvykių aptikimą.
            </AlertDescription>
          </Alert>
        </TabsContent>
      </Tabs>
    </div>
  )
}

function OperationalStatus({
  label,
  value,
  status,
  isDelayed,
}: {
  label: string
  value: string
  status: string
  isDelayed: boolean
}) {
  return (
    <div className="flex items-center justify-between gap-4">
      <div>
        <p className="text-sm font-medium">{label}</p>
        <p className="text-sm text-muted-foreground">{value}</p>
      </div>
      <Badge variant={isDelayed ? "destructive" : "secondary"}>{status}</Badge>
    </div>
  )
}
