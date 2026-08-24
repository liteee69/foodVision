const currencyFormatter = new Intl.NumberFormat("lt-LT", {
  style: "currency",
  currency: "EUR",
  minimumFractionDigits: 2,
})

const dateTimeFormatter = new Intl.DateTimeFormat("lt-LT", {
  dateStyle: "medium",
  timeStyle: "short",
  timeZone: "Europe/Vilnius",
})

export function formatCurrency(value: number) {
  return currencyFormatter.format(value)
}

export function formatDateTime(value: Date) {
  return dateTimeFormatter.format(value)
}
