import { MessageSquareTextIcon } from "lucide-react"

import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert"

import type { OverviewModel } from "./overview-model"

function reviewCount(value: string) {
  const count = Number(value.replace(/\D/g, ""))
  if (count === 1) return `${value} atsiliepimas`
  if (count > 1 && count < 10) return `${value} atsiliepimai`
  return `${value} atsiliepimų`
}

function negativeCount(value: string) {
  const count = Number(value.replace(/\D/g, ""))
  if (count === 1) return `${value} neigiamas`
  if (count > 1 && count < 10) return `${value} neigiami`
  return `${value} neigiamų`
}

export function ReviewSummary({
  summary,
}: {
  summary: OverviewModel["reviewSummary"]
}) {
  return (
    <Alert>
      <MessageSquareTextIcon />
      <AlertTitle>
        {reviewCount(summary.total)} · {negativeCount(summary.negative)}
      </AlertTitle>
      <AlertDescription>{summary.message}</AlertDescription>
    </Alert>
  )
}
