import Link from "next/link"
import { ArrowLeftIcon } from "lucide-react"

import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"

import { HourlyChart } from "./hourly-chart"
import type { InsightDetailModel } from "./insight-model"

export function InsightDetail({ model }: { model: InsightDetailModel }) {
  return (
    <div className="space-y-6">
      <Button asChild variant="ghost" size="sm">
        <Link href={`/?date=${model.date}`}>
          <ArrowLeftIcon data-icon="inline-start" />
          Grįžti į apžvalgą
        </Link>
      </Button>

      <header className="space-y-3 border-b pb-6">
        <h1 className="text-sm font-medium text-muted-foreground">
          Rekomendacijos analizė
        </h1>
        <h2 className="font-heading text-2xl font-semibold tracking-tight sm:text-3xl">
          {model.title}
        </h2>
        <div className="flex flex-wrap gap-2">
          <Badge variant="secondary">Pasitikėjimas {model.confidence}</Badge>
          <Badge variant="outline">{model.evidenceKind}</Badge>
          <Badge variant="outline">{model.status}</Badge>
        </div>
      </header>

      <div className="grid gap-4 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>Problema</CardTitle>
          </CardHeader>
          <CardContent className="text-sm leading-6 text-muted-foreground">
            {model.problem}
          </CardContent>
        </Card>
        <Card>
          <CardHeader>
            <CardTitle>Tikėtina priežastis</CardTitle>
          </CardHeader>
          <CardContent className="text-sm leading-6 text-muted-foreground">
            {model.likelyCause}
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Įrodymai</CardTitle>
          <CardDescription>{model.baseline}</CardDescription>
        </CardHeader>
        <CardContent>
          <ul className="list-disc space-y-2 pl-5 text-sm text-muted-foreground">
            {model.evidence.map((item) => (
              <li key={item}>{item}</li>
            ))}
          </ul>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Palyginimo bazė</CardTitle>
          <CardDescription>
            Pajamų pokytis per analizuojamą pamainą
          </CardDescription>
        </CardHeader>
        <CardContent>
          <HourlyChart data={model.hourlyRevenue} />
        </CardContent>
      </Card>

      <div className="grid gap-4 lg:grid-cols-3">
        <Card>
          <CardHeader>
            <CardTitle>Siūlomas veiksmas</CardTitle>
          </CardHeader>
          <CardContent className="text-sm leading-6 text-muted-foreground">
            {model.action}
          </CardContent>
        </Card>
        <Card>
          <CardHeader>
            <CardTitle>Numatoma sąnauda</CardTitle>
          </CardHeader>
          <CardContent className="text-sm leading-6 text-muted-foreground">
            {model.cost}
          </CardContent>
        </Card>
        <Card>
          <CardHeader>
            <CardTitle>Tikėtinas finansinis poveikis</CardTitle>
          </CardHeader>
          <CardContent className="space-y-2 text-sm leading-6 text-muted-foreground">
            <p>{model.financialImpact}</p>
            <p>{model.expectedImpact}</p>
          </CardContent>
        </Card>
      </div>
    </div>
  )
}
