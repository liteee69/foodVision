export type DemoScenarioKey =
  | "understaffed_tuesday"
  | "overstaffed_shift"
  | "kitchen_bottleneck"
  | "bar_bottleneck"
  | "slow_table_reset"
  | "review_service_correlation"

export type DemoScenario = {
  key: DemoScenarioKey
  date: string
  startHour: number
  endHour: number
}

export const DEMO_SCENARIOS: readonly DemoScenario[] = [
  {
    key: "overstaffed_shift",
    date: "2026-08-17",
    startHour: 12,
    endHour: 17,
  },
  {
    key: "understaffed_tuesday",
    date: "2026-08-18",
    startHour: 19,
    endHour: 21,
  },
  {
    key: "review_service_correlation",
    date: "2026-08-18",
    startHour: 19,
    endHour: 21,
  },
  {
    key: "kitchen_bottleneck",
    date: "2026-08-15",
    startHour: 19,
    endHour: 22,
  },
  {
    key: "bar_bottleneck",
    date: "2026-08-14",
    startHour: 19,
    endHour: 22,
  },
  {
    key: "slow_table_reset",
    date: "2026-08-16",
    startHour: 19,
    endHour: 22,
  },
]
