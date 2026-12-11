-- Triggers, Row Level Security and grants.

-- ---------------------------------------------------------------------------
-- updated_at
-- ---------------------------------------------------------------------------
create or replace function public.set_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at := now();
  return new;
end;
$$;

create trigger buildings_set_updated_at     before update on public.buildings     for each row execute function public.set_updated_at();
create trigger expense_types_set_updated_at before update on public.expense_types for each row execute function public.set_updated_at();
create trigger income_types_set_updated_at  before update on public.income_types  for each row execute function public.set_updated_at();
create trigger expenses_set_updated_at      before update on public.expenses      for each row execute function public.set_updated_at();
create trigger flats_set_updated_at         before update on public.flats         for each row execute function public.set_updated_at();
create trigger rent_payments_set_updated_at before update on public.rent_payments for each row execute function public.set_updated_at();
create trigger incomes_set_updated_at       before update on public.incomes       for each row execute function public.set_updated_at();

-- ---------------------------------------------------------------------------
-- A building's custom type may not reuse the label of a shared type.
-- (Uniqueness inside one scope is handled by the unique indexes in 0001.)
-- ---------------------------------------------------------------------------
create or replace function public.prevent_shared_label_clash()
returns trigger
language plpgsql
set search_path = ''
as $$
declare
  v_clash boolean;
begin
  if new.building_id is null then
    return new;
  end if;

  execute format(
    'select exists (select 1 from public.%I where building_id is null and lower(label) = lower($1))',
    tg_table_name
  )
  into v_clash
  using new.label;

  if v_clash then
    raise exception 'A type named "%" already exists', new.label
      using errcode = 'unique_violation';
  end if;

  return new;
end;
$$;

create trigger expense_types_label_clash
  before insert or update of label, building_id on public.expense_types
  for each row execute function public.prevent_shared_label_clash();

create trigger income_types_label_clash
  before insert or update of label, building_id on public.income_types
  for each row execute function public.prevent_shared_label_clash();

-- ---------------------------------------------------------------------------
-- An expense / income may only use a shared type or a type that belongs to
-- its own building.
--   tg_argv[0] = type table, tg_argv[1] = type id column on the row
-- ---------------------------------------------------------------------------
create or replace function public.enforce_type_scope()
returns trigger
language plpgsql
set search_path = ''
as $$
declare
  v_type_id       uuid := (to_jsonb(new) ->> tg_argv[1])::uuid;
  v_type_building uuid;
begin
  execute format('select building_id from public.%I where id = $1', tg_argv[0])
  into v_type_building
  using v_type_id;

  if v_type_building is not null and v_type_building <> new.building_id then
    raise exception 'That type belongs to a different building'
      using errcode = 'P0001';
  end if;

  return new;
end;
$$;

create trigger expenses_type_scope
  before insert or update of building_id, expense_type_id on public.expenses
  for each row execute function public.enforce_type_scope('expense_types', 'expense_type_id');

create trigger incomes_type_scope
  before insert or update of building_id, income_type_id on public.incomes
  for each row execute function public.enforce_type_scope('income_types', 'income_type_id');

-- ---------------------------------------------------------------------------
-- Rent payment -> Rental income
--   amount > 0 : create or update the linked income row
--   amount = 0 : remove it
-- Deleting a rent payment removes its income through the foreign key.
-- ---------------------------------------------------------------------------
create or replace function public.sync_rent_income()
returns trigger
language plpgsql
set search_path = ''
as $$
declare
  v_building_id uuid;
  v_flat_number text;
  v_type_id     uuid;
  v_notes       text;
begin
  if new.amount > 0 then
    select f.building_id, f.flat_number
      into v_building_id, v_flat_number
      from public.flats f
     where f.id = new.flat_id;

    select t.id into v_type_id
      from public.income_types t
     where t.system_key = 'rental';

    if v_type_id is null then
      raise exception 'The Rental income type (system_key = rental) is missing'
        using errcode = 'P0001';
    end if;

    v_notes := format('Rent - Flat %s - %s', v_flat_number, to_char(new.month, 'Mon YYYY'));
    if new.notes is not null then
      v_notes := left(v_notes || ' - ' || new.notes, 1000);
    end if;

    insert into public.incomes
      (building_id, income_type_id, amount, income_date, payment_method_id, notes, rent_payment_id)
    values
      (v_building_id, v_type_id, new.amount, new.paid_date, new.payment_method_id, v_notes, new.id)
    on conflict (rent_payment_id) do update
      set amount            = excluded.amount,
          income_date       = excluded.income_date,
          payment_method_id = excluded.payment_method_id,
          notes             = excluded.notes;
  else
    delete from public.incomes i where i.rent_payment_id = new.id;
  end if;

  return new;
end;
$$;

create trigger rent_payments_sync_income
  after insert or update on public.rent_payments
  for each row execute function public.sync_rent_income();

-- ---------------------------------------------------------------------------
-- Income rows that come from a rent payment can only be changed by the sync
-- trigger above (or the foreign-key cascade), never directly. Direct
-- statements run this trigger at depth 1; the sync trigger and the cascade
-- run it nested, at depth 2 or more.
-- ---------------------------------------------------------------------------
create or replace function public.protect_rent_income()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if pg_trigger_depth() > 1 then
    return coalesce(new, old);
  end if;

  if tg_op = 'INSERT' then
    if new.rent_payment_id is not null then
      raise exception 'Rental income is created from the Rental page, by recording a rent payment'
        using errcode = 'P0001';
    end if;
    return new;
  end if;

  if old.rent_payment_id is not null
     or (tg_op = 'UPDATE' and new.rent_payment_id is not null) then
    raise exception 'This income comes from a rent payment. Change it on the Rental page'
      using errcode = 'P0001';
  end if;

  return coalesce(new, old);
end;
$$;

create trigger incomes_protect_rent_income
  before insert or update or delete on public.incomes
  for each row execute function public.protect_rent_income();

-- ---------------------------------------------------------------------------
-- Row Level Security: signed-in users only. Anonymous visitors get nothing.
-- ---------------------------------------------------------------------------
alter table public.buildings                 enable row level security;
alter table public.payment_methods           enable row level security;
alter table public.flat_types                enable row level security;
alter table public.expense_types             enable row level security;
alter table public.income_types              enable row level security;
alter table public.expenses                  enable row level security;
alter table public.flats                     enable row level security;
alter table public.rent_payments             enable row level security;
alter table public.incomes                   enable row level security;
alter table public.profit_distribution_rules enable row level security;

-- Buildings and lookups are managed from the Supabase dashboard: read only.
create policy buildings_read       on public.buildings       for select to authenticated using (true);
create policy payment_methods_read on public.payment_methods for select to authenticated using (true);
create policy flat_types_read      on public.flat_types      for select to authenticated using (true);

-- Types: everyone signed in can read. Only a building's custom types can be
-- added or changed; system types are fixed.
create policy expense_types_read on public.expense_types
  for select to authenticated using (true);
create policy expense_types_insert on public.expense_types
  for insert to authenticated
  with check (building_id is not null and not is_system);
create policy expense_types_update on public.expense_types
  for update to authenticated
  using (building_id is not null and not is_system)
  with check (building_id is not null and not is_system);

create policy income_types_read on public.income_types
  for select to authenticated using (true);
create policy income_types_insert on public.income_types
  for insert to authenticated
  with check (building_id is not null and not is_system and system_key is null);
create policy income_types_update on public.income_types
  for update to authenticated
  using (building_id is not null and not is_system)
  with check (building_id is not null and not is_system and system_key is null);

-- Transactions, flats and rent.
create policy expenses_all      on public.expenses      for all to authenticated using (true) with check (true);
create policy incomes_all       on public.incomes       for all to authenticated using (true) with check (true);
create policy flats_read        on public.flats         for select to authenticated using (true);
create policy flats_insert      on public.flats         for insert to authenticated with check (true);
create policy flats_update      on public.flats         for update to authenticated using (true) with check (true);
create policy rent_payments_read   on public.rent_payments for select to authenticated using (true);
create policy rent_payments_insert on public.rent_payments for insert to authenticated with check (true);
create policy rent_payments_update on public.rent_payments for update to authenticated using (true) with check (true);

-- Profit split: read only here. Changes go through set_profit_distribution()
-- (see 0003), which checks that the percentages total 100.
create policy profit_distribution_read on public.profit_distribution_rules
  for select to authenticated using (true);

-- ---------------------------------------------------------------------------
-- Grants. RLS decides which rows; these decide which operations exist at all.
-- ---------------------------------------------------------------------------
revoke all on
  public.buildings, public.payment_methods, public.flat_types,
  public.expense_types, public.income_types, public.expenses, public.flats,
  public.rent_payments, public.incomes, public.profit_distribution_rules
from anon, authenticated;

grant select on
  public.buildings, public.payment_methods, public.flat_types,
  public.profit_distribution_rules
to authenticated;

grant select, insert, update on
  public.expense_types, public.income_types, public.flats, public.rent_payments
to authenticated;

grant select, insert, update, delete on
  public.expenses, public.incomes
to authenticated;
