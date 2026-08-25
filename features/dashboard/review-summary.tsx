import { MessageSquareTextIcon } from "lucide-react"

import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert"

import type { OverviewModel } from "./overview-model"

export function ReviewSummary({
  summary,
}: {
  summary: OverviewModel["reviewSummary"]
}) {
  return (
    <Alert>
      <MessageSquareTextIcon />
      <AlertTitle>
        {summary.total} atsiliepimai · {summary.negative} neigiami
      </AlertTitle>
      <AlertDescription>{summary.message}</AlertDescription>
    </Alert>
  )
}
