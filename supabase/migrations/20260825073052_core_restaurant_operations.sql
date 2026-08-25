create table public.restaurants (
  id uuid primary key,
  name text not null,
  locale text not null check (locale = 'lt-LT'),
  currency text not null check (currency = 'EUR'),
  timezone text not null check (timezone = 'Europe/Vilnius'),
  created_at timestamptz not null default now()
);

create table public.cameras (
  id uuid primary key,
  restaurant_id uuid not null references public.restaurants (id) on delete cascade,
  name text not null,
  source text not null check (source in ('browser', 'rtsp', 'camera_metadata')),
  created_at timestamptz not null default now()
);

create table public.tables (
  id uuid primary key,
  restaurant_id uuid not null references public.restaurants (id) on delete cascade,
  number integer not null check (number > 0),
  capacity integer not null check (capacity > 0),
  created_at timestamptz not null default now(),
  unique (restaurant_id, number)
);

create table public.table_zones (
  id uuid primary key,
  restaurant_id uuid not null references public.restaurants (id) on delete cascade,
  camera_id uuid not null references public.cameras (id) on delete cascade,
  table_id uuid not null references public.tables (id) on delete cascade,
  kind text not null check (kind in ('table', 'interaction')),
  polygon jsonb not null check (jsonb_typeof(polygon) = 'array'),
  created_at timestamptz not null default now(),
  unique (camera_id, table_id, kind)
);

create table public.visits (
  id uuid primary key,
  restaurant_id uuid not null references public.restaurants (id) on delete cascade,
  table_id uuid not null references public.tables (id) on delete cascade,
  seated_at timestamptz not null,
  departed_at timestamptz,
  guest_count integer not null check (guest_count > 0),
  check (departed_at is null or departed_at > seated_at)
);

create table public.operational_events (
  id uuid primary key,
  dedupe_key text not null unique,
  restaurant_id uuid not null references public.restaurants (id) on delete cascade,
  camera_id uuid references public.cameras (id) on delete set null,
  table_id uuid not null references public.tables (id) on delete cascade,
  type text not null check (
    type in (
      'guest_seated',
      'guest_temporarily_absent',
      'guest_returned',
      'guest_left',
      'staff_first_contact',
      'staff_interaction',
      'food_or_drink_delivered',
      'table_needs_cleaning',
      'table_ready',
      'potential_walkout'
    )
  ),
  occurred_at timestamptz not null,
  ingested_at timestamptz not null,
  source text not null check (
    source in ('camera', 'camera_metadata', 'synthetic', 'manual_fixture')
  ),
  confidence numeric(4, 3) not null check (confidence between 0 and 1),
  payload jsonb not null check (jsonb_typeof(payload) = 'object')
);

create table public.orders (
  id uuid primary key,
  restaurant_id uuid not null references public.restaurants (id) on delete cascade,
  visit_id uuid not null references public.visits (id) on delete cascade,
  opened_at timestamptz not null,
  closed_at timestamptz,
  status text not null check (status in ('open', 'paid', 'cancelled', 'refunded')),
  subtotal_cents bigint not null check (subtotal_cents >= 0),
  discount_cents bigint not null check (discount_cents >= 0),
  tax_cents bigint not null check (tax_cents >= 0),
  total_cents bigint not null check (total_cents >= 0),
  refunded_cents bigint not null check (
    refunded_cents >= 0 and refunded_cents <= total_cents
  ),
  check (closed_at is null or closed_at > opened_at),
  check (subtotal_cents - discount_cents + tax_cents = total_cents)
);

create table public.staff_shifts (
  id uuid primary key,
  restaurant_id uuid not null references public.restaurants (id) on delete cascade,
  role text not null check (role in ('server', 'kitchen', 'bar', 'manager')),
  scheduled_start timestamptz not null,
  scheduled_end timestamptz not null,
  actual_start timestamptz,
  actual_end timestamptz,
  hourly_cost_cents bigint not null check (hourly_cost_cents >= 0),
  check (scheduled_end > scheduled_start),
  check (
    (actual_start is null and actual_end is null)
    or (actual_start is not null and actual_end > actual_start)
  )
);

create table public.kitchen_tickets (
  id uuid primary key,
  restaurant_id uuid not null references public.restaurants (id) on delete cascade,
  order_id uuid not null references public.orders (id) on delete cascade,
  sent_at timestamptz not null,
  ready_at timestamptz not null,
  check (ready_at > sent_at)
);

create table public.bar_tickets (
  id uuid primary key,
  restaurant_id uuid not null references public.restaurants (id) on delete cascade,
  order_id uuid not null references public.orders (id) on delete cascade,
  sent_at timestamptz not null,
  ready_at timestamptz not null,
  check (ready_at > sent_at)
);

create table public.reviews (
  id uuid primary key,
  restaurant_id uuid not null references public.restaurants (id) on delete cascade,
  occurred_at timestamptz not null,
  rating smallint not null check (rating between 1 and 5),
  text_lt text not null,
  sentiment text not null check (sentiment in ('negative', 'neutral', 'positive')),
  topics text[] not null default '{}'
);

create table public.metric_snapshots (
  id uuid primary key,
  restaurant_id uuid not null references public.restaurants (id) on delete cascade,
  period_start timestamptz not null,
  period_end timestamptz not null,
  metrics jsonb not null check (jsonb_typeof(metrics) = 'object'),
  check (period_end > period_start),
  unique (restaurant_id, period_start, period_end)
);

create table public.insights (
  id uuid primary key,
  restaurant_id uuid not null references public.restaurants (id) on delete cascade,
  title_key text not null,
  evidence_kind text not null check (
    evidence_kind in ('fact', 'correlation', 'likely_cause', 'estimate')
  ),
  confidence numeric(4, 3) not null check (confidence between 0 and 1),
  evidence jsonb not null check (jsonb_typeof(evidence) = 'array'),
  created_at timestamptz not null default now()
);

create table public.recommendations (
  id uuid primary key,
  restaurant_id uuid not null references public.restaurants (id) on delete cascade,
  insight_id uuid not null references public.insights (id) on delete cascade,
  rule_key text not null,
  evidence_kind text not null check (
    evidence_kind in ('fact', 'correlation', 'likely_cause', 'estimate')
  ),
  problem text not null,
  evidence jsonb not null check (jsonb_typeof(evidence) = 'array'),
  measurements jsonb not null check (jsonb_typeof(measurements) = 'object'),
  likely_cause text not null,
  action text not null,
  expected_impact text not null,
  estimated_revenue_impact_cents bigint,
  estimated_labor_cost_cents bigint,
  confidence numeric(4, 3) not null check (confidence between 0 and 1),
  status text not null check (status in ('not_applied', 'applied', 'measured')),
  actual_outcome text,
  created_at timestamptz not null default now()
);

create index cameras_restaurant_id_idx on public.cameras (restaurant_id);
create index table_zones_restaurant_id_idx on public.table_zones (restaurant_id);
create index table_zones_camera_id_idx on public.table_zones (camera_id);
create index table_zones_table_id_idx on public.table_zones (table_id);
create index visits_restaurant_seated_idx on public.visits (restaurant_id, seated_at);
create index visits_table_id_idx on public.visits (table_id);
create index operational_events_restaurant_occurred_idx
  on public.operational_events (restaurant_id, occurred_at);
create index operational_events_camera_id_idx on public.operational_events (camera_id);
create index operational_events_table_id_idx on public.operational_events (table_id);
create index orders_restaurant_opened_idx on public.orders (restaurant_id, opened_at);
create index orders_visit_id_idx on public.orders (visit_id);
create index staff_shifts_restaurant_scheduled_idx
  on public.staff_shifts (restaurant_id, scheduled_start);
create index kitchen_tickets_restaurant_sent_idx
  on public.kitchen_tickets (restaurant_id, sent_at);
create index kitchen_tickets_order_id_idx on public.kitchen_tickets (order_id);
create index bar_tickets_restaurant_sent_idx
  on public.bar_tickets (restaurant_id, sent_at);
create index bar_tickets_order_id_idx on public.bar_tickets (order_id);
create index reviews_restaurant_occurred_idx
  on public.reviews (restaurant_id, occurred_at);
create index metric_snapshots_restaurant_id_idx
  on public.metric_snapshots (restaurant_id);
create index insights_restaurant_id_idx on public.insights (restaurant_id);
create index recommendations_restaurant_id_idx
  on public.recommendations (restaurant_id);
create index recommendations_insight_id_idx on public.recommendations (insight_id);

alter table public.restaurants enable row level security;
alter table public.cameras enable row level security;
alter table public.tables enable row level security;
alter table public.table_zones enable row level security;
alter table public.visits enable row level security;
alter table public.operational_events enable row level security;
alter table public.orders enable row level security;
alter table public.staff_shifts enable row level security;
alter table public.kitchen_tickets enable row level security;
alter table public.bar_tickets enable row level security;
alter table public.reviews enable row level security;
alter table public.metric_snapshots enable row level security;
alter table public.insights enable row level security;
alter table public.recommendations enable row level security;

grant usage on schema public to anon, authenticated, service_role;

revoke all privileges on table
  public.restaurants,
  public.cameras,
  public.tables,
  public.table_zones,
  public.visits,
  public.operational_events,
  public.orders,
  public.staff_shifts,
  public.kitchen_tickets,
  public.bar_tickets,
  public.reviews,
  public.metric_snapshots,
  public.insights,
  public.recommendations
from anon, authenticated;

grant select on table
  public.restaurants,
  public.cameras,
  public.tables,
  public.table_zones,
  public.visits,
  public.operational_events,
  public.orders,
  public.staff_shifts,
  public.kitchen_tickets,
  public.bar_tickets,
  public.reviews,
  public.metric_snapshots,
  public.insights,
  public.recommendations
to anon, authenticated;

grant select, insert, update, delete on table
  public.restaurants,
  public.cameras,
  public.tables,
  public.table_zones,
  public.visits,
  public.operational_events,
  public.orders,
  public.staff_shifts,
  public.kitchen_tickets,
  public.bar_tickets,
  public.reviews,
  public.metric_snapshots,
  public.insights,
  public.recommendations
to service_role;

create policy "public can read demo restaurant"
on public.restaurants
for select
to anon, authenticated
using (id = '89037448-4389-5a5a-ba50-a08aa140124e'::uuid);

do $$
declare
  table_name text;
begin
  foreach table_name in array array[
    'cameras',
    'tables',
    'table_zones',
    'visits',
    'operational_events',
    'orders',
    'staff_shifts',
    'kitchen_tickets',
    'bar_tickets',
    'reviews',
    'metric_snapshots',
    'insights',
    'recommendations'
  ]
  loop
    execute format(
      'create policy "public can read demo %1$s" on public.%1$I for select to anon, authenticated using (restaurant_id = %2$L::uuid)',
      table_name,
      '89037448-4389-5a5a-ba50-a08aa140124e'
    );
  end loop;
end
$$;

create function public.persist_demo_dataset(dataset jsonb)
returns void
language plpgsql
security invoker
set search_path = ''
as $$
begin
  insert into public.restaurants (id, name, locale, currency, timezone)
  values (
    (dataset #>> '{restaurant,id}')::uuid,
    dataset #>> '{restaurant,name}',
    dataset #>> '{restaurant,locale}',
    dataset #>> '{restaurant,currency}',
    dataset #>> '{restaurant,timezone}'
  )
  on conflict (id) do update set
    name = excluded.name,
    locale = excluded.locale,
    currency = excluded.currency,
    timezone = excluded.timezone;

  insert into public.cameras (id, restaurant_id, name, source)
  select id, "restaurantId", name, source
  from jsonb_to_recordset(dataset -> 'cameras') as item(
    id uuid,
    "restaurantId" uuid,
    name text,
    source text
  )
  on conflict (id) do update set
    restaurant_id = excluded.restaurant_id,
    name = excluded.name,
    source = excluded.source;

  insert into public.tables (id, restaurant_id, number, capacity)
  select id, "restaurantId", number, capacity
  from jsonb_to_recordset(dataset -> 'tables') as item(
    id uuid,
    "restaurantId" uuid,
    number integer,
    capacity integer
  )
  on conflict (id) do update set
    restaurant_id = excluded.restaurant_id,
    number = excluded.number,
    capacity = excluded.capacity;

  insert into public.visits (
    id,
    restaurant_id,
    table_id,
    seated_at,
    departed_at,
    guest_count
  )
  select id, "restaurantId", "tableId", "seatedAt", "departedAt", "guestCount"
  from jsonb_to_recordset(dataset -> 'visits') as item(
    id uuid,
    "restaurantId" uuid,
    "tableId" uuid,
    "seatedAt" timestamptz,
    "departedAt" timestamptz,
    "guestCount" integer
  )
  on conflict (id) do update set
    restaurant_id = excluded.restaurant_id,
    table_id = excluded.table_id,
    seated_at = excluded.seated_at,
    departed_at = excluded.departed_at,
    guest_count = excluded.guest_count;

  insert into public.orders (
    id,
    restaurant_id,
    visit_id,
    opened_at,
    closed_at,
    status,
    subtotal_cents,
    discount_cents,
    tax_cents,
    total_cents,
    refunded_cents
  )
  select
    id,
    "restaurantId",
    "visitId",
    "openedAt",
    "closedAt",
    status,
    "subtotalCents",
    "discountCents",
    "taxCents",
    "totalCents",
    "refundedCents"
  from jsonb_to_recordset(dataset -> 'orders') as item(
    id uuid,
    "restaurantId" uuid,
    "visitId" uuid,
    "openedAt" timestamptz,
    "closedAt" timestamptz,
    status text,
    "subtotalCents" bigint,
    "discountCents" bigint,
    "taxCents" bigint,
    "totalCents" bigint,
    "refundedCents" bigint
  )
  on conflict (id) do update set
    restaurant_id = excluded.restaurant_id,
    visit_id = excluded.visit_id,
    opened_at = excluded.opened_at,
    closed_at = excluded.closed_at,
    status = excluded.status,
    subtotal_cents = excluded.subtotal_cents,
    discount_cents = excluded.discount_cents,
    tax_cents = excluded.tax_cents,
    total_cents = excluded.total_cents,
    refunded_cents = excluded.refunded_cents;

  insert into public.staff_shifts (
    id,
    restaurant_id,
    role,
    scheduled_start,
    scheduled_end,
    actual_start,
    actual_end,
    hourly_cost_cents
  )
  select
    id,
    "restaurantId",
    role,
    "scheduledStart",
    "scheduledEnd",
    "actualStart",
    "actualEnd",
    "hourlyCostCents"
  from jsonb_to_recordset(dataset -> 'staffShifts') as item(
    id uuid,
    "restaurantId" uuid,
    role text,
    "scheduledStart" timestamptz,
    "scheduledEnd" timestamptz,
    "actualStart" timestamptz,
    "actualEnd" timestamptz,
    "hourlyCostCents" bigint
  )
  on conflict (id) do update set
    restaurant_id = excluded.restaurant_id,
    role = excluded.role,
    scheduled_start = excluded.scheduled_start,
    scheduled_end = excluded.scheduled_end,
    actual_start = excluded.actual_start,
    actual_end = excluded.actual_end,
    hourly_cost_cents = excluded.hourly_cost_cents;

  insert into public.kitchen_tickets (
    id,
    restaurant_id,
    order_id,
    sent_at,
    ready_at
  )
  select id, restaurant_id, "orderId", "sentAt", "readyAt"
  from jsonb_to_recordset(dataset -> 'tickets') as item(
    id uuid,
    "orderId" uuid,
    station text,
    "sentAt" timestamptz,
    "readyAt" timestamptz
  )
  cross join lateral (
    select (dataset #>> '{restaurant,id}')::uuid as restaurant_id
  ) as parent
  where station = 'kitchen'
  on conflict (id) do update set
    restaurant_id = excluded.restaurant_id,
    order_id = excluded.order_id,
    sent_at = excluded.sent_at,
    ready_at = excluded.ready_at;

  insert into public.bar_tickets (
    id,
    restaurant_id,
    order_id,
    sent_at,
    ready_at
  )
  select id, restaurant_id, "orderId", "sentAt", "readyAt"
  from jsonb_to_recordset(dataset -> 'tickets') as item(
    id uuid,
    "orderId" uuid,
    station text,
    "sentAt" timestamptz,
    "readyAt" timestamptz
  )
  cross join lateral (
    select (dataset #>> '{restaurant,id}')::uuid as restaurant_id
  ) as parent
  where station = 'bar'
  on conflict (id) do update set
    restaurant_id = excluded.restaurant_id,
    order_id = excluded.order_id,
    sent_at = excluded.sent_at,
    ready_at = excluded.ready_at;

  insert into public.reviews (
    id,
    restaurant_id,
    occurred_at,
    rating,
    text_lt,
    sentiment,
    topics
  )
  select
    id,
    "restaurantId",
    "occurredAt",
    rating,
    "textLt",
    sentiment,
    array(select jsonb_array_elements_text(topics))
  from jsonb_to_recordset(dataset -> 'reviews') as item(
    id uuid,
    "restaurantId" uuid,
    "occurredAt" timestamptz,
    rating smallint,
    "textLt" text,
    sentiment text,
    topics jsonb
  )
  on conflict (id) do update set
    restaurant_id = excluded.restaurant_id,
    occurred_at = excluded.occurred_at,
    rating = excluded.rating,
    text_lt = excluded.text_lt,
    sentiment = excluded.sentiment,
    topics = excluded.topics;

  insert into public.operational_events (
    id,
    dedupe_key,
    restaurant_id,
    camera_id,
    table_id,
    type,
    occurred_at,
    ingested_at,
    source,
    confidence,
    payload
  )
  select
    id,
    "dedupeKey",
    "restaurantId",
    "cameraId",
    "tableId",
    type,
    "occurredAt",
    "ingestedAt",
    source,
    confidence,
    payload
  from jsonb_to_recordset(dataset -> 'events') as item(
    id uuid,
    "dedupeKey" text,
    "restaurantId" uuid,
    "cameraId" uuid,
    "tableId" uuid,
    type text,
    "occurredAt" timestamptz,
    "ingestedAt" timestamptz,
    source text,
    confidence numeric,
    payload jsonb
  )
  on conflict (id) do update set
    dedupe_key = excluded.dedupe_key,
    restaurant_id = excluded.restaurant_id,
    camera_id = excluded.camera_id,
    table_id = excluded.table_id,
    type = excluded.type,
    occurred_at = excluded.occurred_at,
    ingested_at = excluded.ingested_at,
    source = excluded.source,
    confidence = excluded.confidence,
    payload = excluded.payload;
end;
$$;

revoke execute on function public.persist_demo_dataset(jsonb)
from public, anon, authenticated;

grant execute on function public.persist_demo_dataset(jsonb)
to service_role;
