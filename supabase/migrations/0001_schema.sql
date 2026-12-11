-- Bin Ehsan building management: tables, constraints and indexes.
-- Run the files in this folder in order (0001 -> 0004).

-- ---------------------------------------------------------------------------
-- Buildings
-- ---------------------------------------------------------------------------
create table public.buildings (
  id               uuid primary key default gen_random_uuid(),
  slug             text not null unique check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  name             text not null check (btrim(name) <> ''),
  address          text,
  established_year integer check (established_year between 1900 and 2100),
  mark_color       text not null default 'hsl(30, 8%, 22%)',
  sort_order       integer not null default 0,
  created_at       timestamptz not null default now(),
  updated_at       timestamptz not null default now()
);

-- ---------------------------------------------------------------------------
-- Lookups shared by every building
-- ---------------------------------------------------------------------------
create table public.payment_methods (
  id         uuid primary key default gen_random_uuid(),
  code       text not null unique check (code ~ '^[a-z0-9_]+$'),
  label      text not null check (btrim(label) <> ''),
  sort_order integer not null default 0,
  is_active  boolean not null default true,
  created_at timestamptz not null default now()
);

create table public.flat_types (
  id         uuid primary key default gen_random_uuid(),
  code       text not null unique check (code ~ '^[a-z0-9_]+$'),
  label      text not null check (btrim(label) <> ''),
  sort_order integer not null default 0,
  is_active  boolean not null default true,
  created_at timestamptz not null default now()
);

-- ---------------------------------------------------------------------------
-- Expense and income types
--   building_id is null -> shared by all buildings
--   building_id is set  -> custom type for that building only
-- Removing a type sets is_active = false so old records keep their label.
-- ---------------------------------------------------------------------------
create table public.expense_types (
  id          uuid primary key default gen_random_uuid(),
  building_id uuid references public.buildings (id) on delete restrict,
  label       text not null check (btrim(label) <> '' and char_length(label) <= 60),
  icon        text not null default '📋',
  color       text not null default 'hsl(30, 6%, 42%)',
  bg_color    text not null default 'hsl(36, 12%, 94%)',
  is_system   boolean not null default false,
  is_active   boolean not null default true,
  sort_order  integer not null default 0,
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now(),
  constraint expense_types_system_is_shared check (not is_system or building_id is null)
);

-- Label is unique within its scope (shared, or one building), ignoring case.
create unique index expense_types_scope_label_key
  on public.expense_types (
    coalesce(building_id, '00000000-0000-0000-0000-000000000000'::uuid),
    lower(label)
  );

create table public.income_types (
  id          uuid primary key default gen_random_uuid(),
  building_id uuid references public.buildings (id) on delete restrict,
  label       text not null check (btrim(label) <> '' and char_length(label) <= 60),
  icon        text not null default '•',
  color       text not null default 'hsl(30, 6%, 42%)',
  bg_color    text not null default 'hsl(36, 12%, 93%)',
  -- Stable key for types the backend depends on. 'rental' is the type that
  -- rent payments post their income to.
  system_key  text unique check (system_key ~ '^[a-z0-9_]+$'),
  is_system   boolean not null default false,
  is_active   boolean not null default true,
  sort_order  integer not null default 0,
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now(),
  constraint income_types_system_is_shared check (not is_system or building_id is null),
  constraint income_types_key_is_system check (system_key is null or is_system)
);

create unique index income_types_scope_label_key
  on public.income_types (
    coalesce(building_id, '00000000-0000-0000-0000-000000000000'::uuid),
    lower(label)
  );

-- ---------------------------------------------------------------------------
-- Expenses
-- ---------------------------------------------------------------------------
create table public.expenses (
  id                uuid primary key default gen_random_uuid(),
  building_id       uuid not null references public.buildings (id) on delete restrict,
  expense_type_id   uuid not null references public.expense_types (id) on delete restrict,
  amount            numeric(14, 2) not null check (amount > 0),
  expense_date      date not null,
  payment_method_id uuid not null references public.payment_methods (id) on delete restrict,
  notes             text check (notes is null or char_length(notes) <= 1000),
  created_by        uuid default auth.uid() references auth.users (id) on delete set null,
  created_at        timestamptz not null default now(),
  updated_at        timestamptz not null default now()
);

create index expenses_building_date_idx
  on public.expenses (building_id, expense_date desc, created_at desc);
create index expenses_type_idx on public.expenses (expense_type_id);

-- ---------------------------------------------------------------------------
-- Flats. Removing a flat sets archived_at so its rent history is kept.
-- ---------------------------------------------------------------------------
create table public.flats (
  id           uuid primary key default gen_random_uuid(),
  building_id  uuid not null references public.buildings (id) on delete restrict,
  flat_number  text not null check (btrim(flat_number) <> '' and char_length(flat_number) <= 20),
  floor        integer not null check (floor between 0 and 200),
  flat_type_id uuid not null references public.flat_types (id) on delete restrict,
  monthly_rent numeric(14, 2) not null check (monthly_rent >= 0),
  tenant_name  text check (tenant_name is null or btrim(tenant_name) <> ''),
  tenant_phone text check (tenant_phone is null or btrim(tenant_phone) <> ''),
  is_occupied  boolean not null default false,
  archived_at  timestamptz,
  created_at   timestamptz not null default now(),
  updated_at   timestamptz not null default now()
);

-- A flat number is unique among the building's current (non-archived) flats.
create unique index flats_building_number_key
  on public.flats (building_id, lower(flat_number))
  where archived_at is null;
create index flats_building_idx on public.flats (building_id);

-- ---------------------------------------------------------------------------
-- Rent payments: one row per flat per month.
--   rent_due is the rent at the time the row was created, so changing a
--   flat's rent later does not rewrite what was owed for past months.
-- ---------------------------------------------------------------------------
create table public.rent_payments (
  id                uuid primary key default gen_random_uuid(),
  flat_id           uuid not null references public.flats (id) on delete restrict,
  month             date not null check (extract(day from month) = 1),
  rent_due          numeric(14, 2) not null check (rent_due >= 0),
  amount            numeric(14, 2) not null default 0 check (amount >= 0),
  status            text not null check (status in ('paid', 'pending', 'overdue', 'partial')),
  paid_date         date,
  payment_method_id uuid references public.payment_methods (id) on delete restrict,
  notes             text check (notes is null or char_length(notes) <= 1000),
  created_by        uuid default auth.uid() references auth.users (id) on delete set null,
  created_at        timestamptz not null default now(),
  updated_at        timestamptz not null default now(),
  constraint rent_payments_flat_month_key unique (flat_id, month),
  -- Pending / overdue: nothing received yet.
  constraint rent_payments_unpaid_is_empty check (
    status in ('paid', 'partial')
    or (amount = 0 and paid_date is null and payment_method_id is null)
  ),
  -- Paid / partial: money was received, so we need how much, when and how.
  constraint rent_payments_received_is_complete check (
    status in ('pending', 'overdue')
    or (amount > 0 and paid_date is not null and payment_method_id is not null)
  ),
  constraint rent_payments_partial_below_due check (status <> 'partial' or amount < rent_due)
);

create index rent_payments_month_idx on public.rent_payments (month);

-- ---------------------------------------------------------------------------
-- Incomes. rent_payment_id marks a row created automatically from a rent
-- payment; those rows are kept in sync by a trigger (see 0002).
-- ---------------------------------------------------------------------------
create table public.incomes (
  id                uuid primary key default gen_random_uuid(),
  building_id       uuid not null references public.buildings (id) on delete restrict,
  income_type_id    uuid not null references public.income_types (id) on delete restrict,
  amount            numeric(14, 2) not null check (amount > 0),
  income_date       date not null,
  payment_method_id uuid not null references public.payment_methods (id) on delete restrict,
  notes             text check (notes is null or char_length(notes) <= 1000),
  rent_payment_id   uuid unique references public.rent_payments (id) on delete cascade,
  created_by        uuid default auth.uid() references auth.users (id) on delete set null,
  created_at        timestamptz not null default now(),
  updated_at        timestamptz not null default now()
);

create index incomes_building_date_idx
  on public.incomes (building_id, income_date desc, created_at desc);
create index incomes_type_idx on public.incomes (income_type_id);

-- ---------------------------------------------------------------------------
-- Profit distribution
--   building_id is null -> default split
--   building_id is set  -> that building's own split (replaces the default)
-- ---------------------------------------------------------------------------
create table public.profit_distribution_rules (
  id          uuid primary key default gen_random_uuid(),
  building_id uuid references public.buildings (id) on delete restrict,
  label       text not null check (btrim(label) <> '' and char_length(label) <= 60),
  percent     numeric(5, 2) not null check (percent > 0 and percent <= 100),
  sort_order  integer not null default 0,
  created_at  timestamptz not null default now()
);

create unique index profit_distribution_scope_label_key
  on public.profit_distribution_rules (
    coalesce(building_id, '00000000-0000-0000-0000-000000000000'::uuid),
    lower(label)
  );
