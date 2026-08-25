"use client"

import { useRouter } from "next/navigation"

import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"

type DateSelectorProps = {
  selectedDate: string
  options: readonly { value: string; label: string }[]
}

export function DateSelector({ selectedDate, options }: DateSelectorProps) {
  const router = useRouter()

  return (
    <Select
      value={selectedDate}
      onValueChange={(value) => router.push(`/?date=${value}`)}
    >
      <SelectTrigger aria-label="Data" className="w-full sm:w-56">
        <SelectValue />
      </SelectTrigger>
      <SelectContent>
        {options.map((option) => (
          <SelectItem key={option.value} value={option.value}>
            {option.label}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  )
}
