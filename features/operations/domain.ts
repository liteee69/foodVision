export type IsoTimestamp = string
export type EntityId = string
export type MoneyCents = number

export type Restaurant = {
  id: EntityId
  name: string
  locale: "lt-LT"
  currency: "EUR"
  timezone: "Europe/Vilnius"
}

export type Camera = {
  id: EntityId
  restaurantId: EntityId
  name: string
  source: "browser" | "rtsp" | "camera_metadata"
}

export type RestaurantTable = {
  id: EntityId
  restaurantId: EntityId
  number: number
  capacity: number
}

export type NormalizedPoint = {
  x: number
  y: number
}

export type TableZone = {
  id: EntityId
  cameraId: EntityId
  tableId: EntityId
  kind: "table" | "interaction"
  polygon: readonly NormalizedPoint[]
}

export type Visit = {
  id: EntityId
  restaurantId: EntityId
  tableId: EntityId
  seatedAt: IsoTimestamp
  departedAt: IsoTimestamp | null
  guestCount: number
}

export type OrderStatus = "open" | "paid" | "cancelled" | "refunded"

export type Order = {
  id: EntityId
  restaurantId: EntityId
  visitId: EntityId
  openedAt: IsoTimestamp
  closedAt: IsoTimestamp | null
  status: OrderStatus
  subtotalCents: MoneyCents
  discountCents: MoneyCents
  taxCents: MoneyCents
  totalCents: MoneyCents
  refundedCents: MoneyCents
}

export type StaffRole = "server" | "kitchen" | "bar" | "manager"

export type StaffShift = {
  id: EntityId
  restaurantId: EntityId
  role: StaffRole
  scheduledStart: IsoTimestamp
  scheduledEnd: IsoTimestamp
  actualStart: IsoTimestamp | null
  actualEnd: IsoTimestamp | null
  hourlyCostCents: MoneyCents
}

export type Ticket = {
  id: EntityId
  orderId: EntityId
  station: "kitchen" | "bar"
  sentAt: IsoTimestamp
  readyAt: IsoTimestamp
}

export type ReviewTopic =
  | "service_speed"
  | "food_quality"
  | "drinks"
  | "cleanliness"
  | "value"

export type Review = {
  id: EntityId
  restaurantId: EntityId
  occurredAt: IsoTimestamp
  rating: 1 | 2 | 3 | 4 | 5
  textLt: string
  sentiment: "negative" | "neutral" | "positive"
  topics: readonly ReviewTopic[]
}

export type MetricSnapshot = {
  restaurantId: EntityId
  periodStart: IsoTimestamp
  periodEnd: IsoTimestamp
  revenueCents: MoneyCents
  guestCount: number
  occupancyRate: number
  averageCheckCents: MoneyCents
  tableTurnover: number
  averageFirstContactSeconds: number
  averageTableDurationSeconds: number
  kitchenPreparationSeconds: number
  barPreparationSeconds: number
  averageResetSeconds: number
  scheduledStaffCount: number
  activeStaffCount: number
  scheduledServerCount: number
  activeServerCount: number
  laborCostCents: MoneyCents
  potentialWalkoutCount: number
  estimatedLostRevenueCents: MoneyCents
  negativeReviewCount: number
  slowServiceReviewCount: number
}

export type EvidenceKind = "fact" | "correlation" | "likely_cause" | "estimate"

export type Insight = {
  id: EntityId
  restaurantId: EntityId
  titleKey: string
  evidenceKind: EvidenceKind
  confidence: number
  evidence: readonly string[]
}

export type RecommendationStatus = "not_applied" | "applied" | "measured"

export type Recommendation = {
  id: EntityId
  insightId: EntityId
  ruleKey: string
  evidenceKind: EvidenceKind
  problem: string
  evidence: readonly string[]
  measurements: Readonly<Record<string, number>>
  likelyCause: string
  action: string
  expectedImpact: string
  estimatedRevenueImpactCents: MoneyCents | null
  estimatedLaborCostCents: MoneyCents | null
  confidence: number
  status: RecommendationStatus
  actualOutcome: string | null
}
