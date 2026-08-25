import Link from "next/link"
import { ArrowRightIcon } from "lucide-react"

import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Separator } from "@/components/ui/separator"

import type { RecommendationListItemModel } from "./overview-model"

export function RecommendationList({
  recommendations,
}: {
  recommendations: readonly RecommendationListItemModel[]
}) {
  if (recommendations.length === 0) {
    return (
      <p className="text-sm text-muted-foreground">
        Šiai dienai patikimų rekomendacijų nėra.
      </p>
    )
  }

  return (
    <div>
      {recommendations.map((recommendation, index) => (
        <div key={recommendation.id}>
          {index > 0 ? <Separator /> : null}
          <div className="grid gap-3 py-4 first:pt-0 last:pb-0 sm:grid-cols-[1fr_auto] sm:items-center">
            <div className="space-y-2">
              <div className="flex flex-wrap items-center gap-2">
                <h3 className="font-medium">{recommendation.title}</h3>
                <Badge variant="secondary">
                  Pasitikėjimas {recommendation.confidence}
                </Badge>
              </div>
              <p className="text-sm leading-6 text-muted-foreground">
                {recommendation.summary}
              </p>
              {recommendation.impact ? (
                <p className="text-sm">
                  Galimas pajamų poveikis: {recommendation.impact}
                </p>
              ) : null}
            </div>
            <Button asChild variant="outline" size="sm">
              <Link href={recommendation.href}>
                Atidaryti rekomendaciją
                <ArrowRightIcon data-icon="inline-end" />
              </Link>
            </Button>
          </div>
        </div>
      ))}
    </div>
  )
}
