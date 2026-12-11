-- Functions called by the API through supabase.rpc().
-- All of them run as the calling user (security invoker), so Row Level
-- Security still applies, except set_profit_distribution() which is the only
-- way to change the profit split and checks the caller itself.
-- JSON keys are camelCase because the results are returned to the frontend
-- as they are.

-- ---------------------------------------------------------------------------
-- "Today" for the business. Months start and end on Pakistan time.
-- ---------------------------------------------------------------------------
create or replace function public.app_today()
returns date
language sql
stable
set search_path = ''
as $$
  select (now() at time zone 'Asia/Karachi')::date;
$$;

-- ---------------------------------------------------------------------------
-- Buildings with their current number of flats.
-- ---------------------------------------------------------------------------
create or replace function public.list_buildings()
returns jsonb
language sql
stable
set search_path = ''
as $$
  select coalesce(
    jsonb_agg(
      jsonb_build_object(
        'id', b.id,
        'slug', b.slug,
        'name', b.name,
        'address', b.address,
        'establishedYear', b.established_year,
        'markColor', b.mark_color,
        'units', (
          select count(*)
            from public.flats f
           where f.building_id = b.id and f.archived_at is null
        )
      )
      order by b.sort_order, b.name
    ),
    '[]'::jsonb
  )
  from public.buildings b;
$$;

-- ---------------------------------------------------------------------------
-- Expense summary: this month's cards, 6-month average, 30-day trend and
-- this month's breakdown by type.
-- ---------------------------------------------------------------------------
create or replace function public.expense_summary(p_building_id uuid)
returns jsonb
language sql
stable
set search_path = ''
as $$
  with bounds as (
    select public.app_today() as today,
           date_trunc('month', public.app_today())::date as month_start
  ),
  current_month as (
    select e.expense_type_id, e.amount
      from public.expenses e
     cross join bounds b
     where e.building_id = p_building_id
       and e.expense_date >= b.month_start
       and e.expense_date < (b.month_start + interval '1 month')::date
  ),
  by_type as (
    select t.id, t.label, t.icon, t.color, t.bg_color, sum(c.amount) as amount
      from current_month c
      join public.expense_types t on t.id = c.expense_type_id
     group by t.id, t.label, t.icon, t.color, t.bg_color
  ),
  monthly as (
    select date_trunc('month', e.expense_date) as month, sum(e.amount) as total
      from public.expenses e
     cross join bounds b
     where e.building_id = p_building_id
       and e.expense_date >= (b.month_start - interval '5 months')::date
       and e.expense_date < (b.month_start + interval '1 month')::date
     group by 1
  ),
  days as (
    select b.today - g.n as day
      from bounds b
     cross join generate_series(0, 30) as g(n)
  ),
  trend as (
    select d.day, coalesce(sum(e.amount), 0) as amount
      from days d
      left join public.expenses e
        on e.building_id = p_building_id and e.expense_date = d.day
     group by d.day
  )
  select jsonb_build_object(
    'month', to_char((select month_start from bounds), 'YYYY-MM'),
    'totalCurrentMonth', coalesce((select sum(amount) from current_month), 0),
    'totalTransactions', (select count(*) from current_month),
    'highestType', (
      select jsonb_build_object(
               'typeId', id, 'label', label, 'icon', icon,
               'color', color, 'bgColor', bg_color, 'amount', amount)
        from by_type
       order by amount desc, label
       limit 1
    ),
    'averageMonthly', coalesce((select round(avg(total), 2) from monthly), 0),
    'trend', (
      select coalesce(
        jsonb_agg(
          jsonb_build_object('date', to_char(day, 'YYYY-MM-DD'), 'amount', amount)
          order by day
        ),
        '[]'::jsonb)
        from trend
    ),
    'breakdown', (
      select coalesce(
        jsonb_agg(
          jsonb_build_object(
            'typeId', id, 'label', label, 'icon', icon,
            'color', color, 'bgColor', bg_color, 'amount', amount)
          order by amount desc, label
        ),
        '[]'::jsonb)
        from by_type
    )
  );
$$;

-- ---------------------------------------------------------------------------
-- Income summary: same shape as expense_summary.
-- ---------------------------------------------------------------------------
create or replace function public.income_summary(p_building_id uuid)
returns jsonb
language sql
stable
set search_path = ''
as $$
  with bounds as (
    select public.app_today() as today,
           date_trunc('month', public.app_today())::date as month_start
  ),
  current_month as (
    select i.income_type_id, i.amount
      from public.incomes i
     cross join bounds b
     where i.building_id = p_building_id
       and i.income_date >= b.month_start
       and i.income_date < (b.month_start + interval '1 month')::date
  ),
  by_type as (
    select t.id, t.label, t.icon, t.color, t.bg_color, sum(c.amount) as amount
      from current_month c
      join public.income_types t on t.id = c.income_type_id
     group by t.id, t.label, t.icon, t.color, t.bg_color
  ),
  monthly as (
    select date_trunc('month', i.income_date) as month, sum(i.amount) as total
      from public.incomes i
     cross join bounds b
     where i.building_id = p_building_id
       and i.income_date >= (b.month_start - interval '5 months')::date
       and i.income_date < (b.month_start + interval '1 month')::date
     group by 1
  ),
  days as (
    select b.today - g.n as day
      from bounds b
     cross join generate_series(0, 30) as g(n)
  ),
  trend as (
    select d.day, coalesce(sum(i.amount), 0) as amount
      from days d
      left join public.incomes i
        on i.building_id = p_building_id and i.income_date = d.day
     group by d.day
  )
  select jsonb_build_object(
    'month', to_char((select month_start from bounds), 'YYYY-MM'),
    'totalCurrentMonth', coalesce((select sum(amount) from current_month), 0),
    'totalTransactions', (select count(*) from current_month),
    'highestType', (
      select jsonb_build_object(
               'typeId', id, 'label', label, 'icon', icon,
               'color', color, 'bgColor', bg_color, 'amount', amount)
        from by_type
       order by amount desc, label
       limit 1
    ),
    'averageMonthly', coalesce((select round(avg(total), 2) from monthly), 0),
    'trend', (
      select coalesce(
        jsonb_agg(
          jsonb_build_object('date', to_char(day, 'YYYY-MM-DD'), 'amount', amount)
          order by day
        ),
        '[]'::jsonb)
        from trend
    ),
    'breakdown', (
      select coalesce(
        jsonb_agg(
          jsonb_build_object(
            'typeId', id, 'label', label, 'icon', icon,
            'color', color, 'bgColor', bg_color, 'amount', amount)
          order by amount desc, label
        ),
        '[]'::jsonb)
        from by_type
    )
  );
$$;

-- ---------------------------------------------------------------------------
-- One row per current flat with its rent position.
--   current_status : this month's recorded status; 'pending' when an occupied
--                    flat has no record yet; null for a vacant flat with none
--   expected_rent  : what this month should bring in
--   collected_rent : what was actually received for this month
--   total_due      : unpaid balance of every recorded month, plus this
--                    month's rent when an occupied flat has no record yet.
--                    Vacant flats show 0.
-- ---------------------------------------------------------------------------
create or replace function public.flat_rent_rows(p_building_id uuid)
returns table (
  flat_id           uuid,
  flat_number       text,
  floor             integer,
  flat_type_id      uuid,
  flat_type_code    text,
  flat_type_label   text,
  monthly_rent      numeric,
  tenant_name       text,
  tenant_phone      text,
  is_occupied       boolean,
  current_status    text,
  expected_rent     numeric,
  collected_rent    numeric,
  last_payment_date date,
  total_due         numeric
)
language sql
stable
set search_path = ''
as $$
  with bounds as (
    select date_trunc('month', public.app_today())::date as month_start
  )
  select
    f.id,
    f.flat_number,
    f.floor,
    ft.id,
    ft.code,
    ft.label,
    f.monthly_rent,
    f.tenant_name,
    f.tenant_phone,
    f.is_occupied,
    coalesce(cur.status, case when f.is_occupied then 'pending' end),
    case
      when f.is_occupied or cur.id is not null then coalesce(cur.rent_due, f.monthly_rent)
      else 0
    end,
    coalesce(cur.amount, 0),
    hist.last_payment_date,
    case
      when f.is_occupied then
        coalesce(hist.unpaid, 0) + case when cur.id is null then f.monthly_rent else 0 end
      else 0
    end
  from public.flats f
  join public.flat_types ft on ft.id = f.flat_type_id
  cross join bounds b
  left join public.rent_payments cur
    on cur.flat_id = f.id and cur.month = b.month_start
  left join lateral (
    select max(rp.paid_date) as last_payment_date,
           sum(greatest(rp.rent_due - rp.amount, 0)) filter (where rp.status <> 'paid') as unpaid
      from public.rent_payments rp
     where rp.flat_id = f.id
  ) hist on true
  where f.building_id = p_building_id
    and f.archived_at is null;
$$;

create or replace function public.flats_with_rent(p_building_id uuid)
returns jsonb
language sql
stable
set search_path = ''
as $$
  select coalesce(
    jsonb_agg(
      jsonb_build_object(
        'id', r.flat_id,
        'buildingId', p_building_id,
        'flatNumber', r.flat_number,
        'floor', r.floor,
        'flatType', jsonb_build_object(
          'id', r.flat_type_id, 'code', r.flat_type_code, 'label', r.flat_type_label),
        'monthlyRent', r.monthly_rent,
        'tenantName', r.tenant_name,
        'tenantPhone', r.tenant_phone,
        'isOccupied', r.is_occupied,
        'currentMonthStatus', r.current_status,
        'lastPaymentDate', to_char(r.last_payment_date, 'YYYY-MM-DD'),
        'totalDue', r.total_due
      )
      order by r.floor, r.flat_number
    ),
    '[]'::jsonb
  )
  from public.flat_rent_rows(p_building_id) r;
$$;

create or replace function public.rental_summary(p_building_id uuid)
returns jsonb
language sql
stable
set search_path = ''
as $$
  select jsonb_build_object(
    'month', to_char(date_trunc('month', public.app_today()), 'YYYY-MM'),
    'totalFlats', count(*),
    'occupiedFlats', count(*) filter (where r.is_occupied),
    'vacantFlats', count(*) filter (where not r.is_occupied),
    'paidCount', count(*) filter (where r.current_status = 'paid'),
    'pendingCount', count(*) filter (where r.current_status = 'pending'),
    'overdueCount', count(*) filter (where r.current_status = 'overdue'),
    'partialCount', count(*) filter (where r.current_status = 'partial'),
    'expectedRent', coalesce(sum(r.expected_rent), 0),
    'collectedRent', coalesce(sum(r.collected_rent), 0),
    'totalDue', coalesce(sum(r.total_due), 0),
    'collectionRate',
      case
        when coalesce(sum(r.expected_rent), 0) > 0
          then round(sum(r.collected_rent) / sum(r.expected_rent) * 100)
        else 0
      end
  )
  from public.flat_rent_rows(p_building_id) r;
$$;

-- ---------------------------------------------------------------------------
-- Profit: this month and all time, plus this month's profit split.
-- A building's own split is used when it has one, otherwise the default.
-- ---------------------------------------------------------------------------
create or replace function public.profit_overview(p_building_id uuid)
returns jsonb
language sql
stable
set search_path = ''
as $$
  with bounds as (
    select date_trunc('month', public.app_today())::date as month_start
  ),
  totals as (
    select
      (select coalesce(sum(i.amount), 0)
         from public.incomes i
        where i.building_id = p_building_id
          and i.income_date >= b.month_start
          and i.income_date < (b.month_start + interval '1 month')::date) as monthly_income,
      (select coalesce(sum(e.amount), 0)
         from public.expenses e
        where e.building_id = p_building_id
          and e.expense_date >= b.month_start
          and e.expense_date < (b.month_start + interval '1 month')::date) as monthly_expense,
      (select coalesce(sum(i.amount), 0)
         from public.incomes i
        where i.building_id = p_building_id) as total_income,
      (select coalesce(sum(e.amount), 0)
         from public.expenses e
        where e.building_id = p_building_id) as total_expense
    from bounds b
  ),
  rules as (
    select r.id, r.label, r.percent, r.sort_order
      from public.profit_distribution_rules r
     where r.building_id = p_building_id
    union all
    select r.id, r.label, r.percent, r.sort_order
      from public.profit_distribution_rules r
     where r.building_id is null
       and not exists (
         select 1 from public.profit_distribution_rules own
          where own.building_id = p_building_id)
  )
  select jsonb_build_object(
    'month', to_char((select month_start from bounds), 'YYYY-MM'),
    'monthlyIncome', t.monthly_income,
    'monthlyExpense', t.monthly_expense,
    'monthlyProfit', t.monthly_income - t.monthly_expense,
    'totalIncome', t.total_income,
    'totalExpense', t.total_expense,
    'totalProfit', t.total_income - t.total_expense,
    'distribution', (
      select coalesce(
        jsonb_agg(
          jsonb_build_object(
            'id', r.id,
            'label', r.label,
            'percent', r.percent,
            'amount', round(greatest(t.monthly_income - t.monthly_expense, 0) * r.percent / 100, 2)
          )
          order by r.sort_order, r.label
        ),
        '[]'::jsonb)
        from rules r
    )
  )
  from totals t;
$$;

-- ---------------------------------------------------------------------------
-- Create or update the rent payment of one flat for one month.
-- The linked Rental income is handled by the trigger in 0002.
--   - rent_due is fixed when the row is first created
--   - paid_date defaults to today; an existing date is kept when the amount
--     did not change (for example when only the notes are edited)
-- Returns the rent payment id.
-- ---------------------------------------------------------------------------
create or replace function public.record_rent_payment(
  p_flat_id           uuid,
  p_month             date,
  p_status            text,
  p_amount            numeric,
  p_payment_method_id uuid default null,
  p_paid_date         date default null,
  p_notes             text default null
)
returns uuid
language plpgsql
set search_path = ''
as $$
declare
  v_month        date := date_trunc('month', p_month)::date;
  v_monthly_rent numeric;
  v_old_amount   numeric;
  v_old_paid     date;
  v_received     boolean := p_status in ('paid', 'partial');
  v_paid_date    date;
  v_id           uuid;
begin
  select f.monthly_rent into v_monthly_rent
    from public.flats f
   where f.id = p_flat_id and f.archived_at is null;

  if not found then
    raise exception 'Flat not found' using errcode = 'P0002';
  end if;

  select rp.amount, rp.paid_date into v_old_amount, v_old_paid
    from public.rent_payments rp
   where rp.flat_id = p_flat_id and rp.month = v_month
     for update;

  if v_received then
    v_paid_date := coalesce(
      p_paid_date,
      case when v_old_amount = p_amount then v_old_paid end,
      public.app_today()
    );
  end if;

  insert into public.rent_payments
    (flat_id, month, rent_due, amount, status, paid_date, payment_method_id, notes)
  values
    (p_flat_id, v_month, v_monthly_rent, p_amount, p_status, v_paid_date,
     case when v_received then p_payment_method_id end,
     nullif(btrim(p_notes), ''))
  on conflict on constraint rent_payments_flat_month_key do update
    set amount            = excluded.amount,
        status            = excluded.status,
        paid_date         = excluded.paid_date,
        payment_method_id = excluded.payment_method_id,
        notes             = excluded.notes
  returning id into v_id;

  return v_id;
end;
$$;

-- ---------------------------------------------------------------------------
-- Replace a building's profit split.
--   p_rules = [{"label": "...", "percent": 50}, ...] and must total 100.
--   An empty array removes the building's own split, so the default applies.
-- Security definer: clients cannot write the table directly, so the
-- "totals 100" rule cannot be bypassed.
-- ---------------------------------------------------------------------------
create or replace function public.set_profit_distribution(p_building_id uuid, p_rules jsonb)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_total numeric;
begin
  if auth.uid() is null then
    raise exception 'Not signed in' using errcode = '42501';
  end if;

  if not exists (select 1 from public.buildings b where b.id = p_building_id) then
    raise exception 'Building not found' using errcode = 'P0002';
  end if;

  if p_rules is null or jsonb_typeof(p_rules) <> 'array' then
    raise exception 'Rules must be a list' using errcode = 'P0001';
  end if;

  if jsonb_array_length(p_rules) > 0 then
    select sum(round((r.value ->> 'percent')::numeric, 2)) into v_total
      from jsonb_array_elements(p_rules) as r(value);

    if v_total is distinct from 100 then
      raise exception 'Percentages must total 100, but they total %', coalesce(v_total, 0)
        using errcode = 'P0001';
    end if;
  end if;

  delete from public.profit_distribution_rules d where d.building_id = p_building_id;

  insert into public.profit_distribution_rules (building_id, label, percent, sort_order)
  select p_building_id,
         btrim(r.value ->> 'label'),
         round((r.value ->> 'percent')::numeric, 2),
         r.ordinality::integer
    from jsonb_array_elements(p_rules) with ordinality as r(value, ordinality);
end;
$$;

-- ---------------------------------------------------------------------------
-- Only signed-in users may call these.
-- ---------------------------------------------------------------------------
revoke execute on function
  public.app_today(),
  public.list_buildings(),
  public.expense_summary(uuid),
  public.income_summary(uuid),
  public.flat_rent_rows(uuid),
  public.flats_with_rent(uuid),
  public.rental_summary(uuid),
  public.profit_overview(uuid),
  public.record_rent_payment(uuid, date, text, numeric, uuid, date, text),
  public.set_profit_distribution(uuid, jsonb)
from public, anon;

grant execute on function
  public.app_today(),
  public.list_buildings(),
  public.expense_summary(uuid),
  public.income_summary(uuid),
  public.flat_rent_rows(uuid),
  public.flats_with_rent(uuid),
  public.rental_summary(uuid),
  public.profit_overview(uuid),
  public.record_rent_payment(uuid, date, text, numeric, uuid, date, text),
  public.set_profit_distribution(uuid, jsonb)
to authenticated;
