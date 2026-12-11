-- Starting data: buildings, lookups, system types and the default profit split.
-- No expenses, incomes, flats or tenants are created here; add the real flats
-- from Settings in the app. Safe to run more than once.

insert into public.buildings (slug, name, address, established_year, mark_color, sort_order) values
  ('bin-ehsan-1', 'Bin Ehsan 1', 'Block A, Gulshan-e-Iqbal', 2018, 'hsl(30, 8%, 22%)',  1),
  ('bin-ehsan-2', 'Bin Ehsan 2', 'Block B, Gulshan-e-Iqbal', 2020, 'hsl(80, 14%, 30%)', 2),
  ('bin-ehsan-3', 'Bin Ehsan 3', 'Block C, Gulshan-e-Iqbal', 2023, 'hsl(28, 28%, 36%)', 3)
on conflict do nothing;

insert into public.payment_methods (code, label, sort_order) values
  ('cash',   'Cash',           1),
  ('bank',   'Bank Transfer',  2),
  ('online', 'Online Payment', 3)
on conflict do nothing;

insert into public.flat_types (code, label, sort_order) values
  ('studio',    'Studio',    1),
  ('1bed',      '1 Bedroom', 2),
  ('2bed',      '2 Bedroom', 3),
  ('3bed',      '3 Bedroom', 4),
  ('penthouse', 'Penthouse', 5)
on conflict do nothing;

insert into public.expense_types (label, icon, color, bg_color, is_system, sort_order) values
  ('Electricity',     '⚡',  'hsl(32, 36%, 38%)',  'hsl(36, 32%, 94%)',  true, 1),
  ('Water',           '💧', 'hsl(200, 12%, 38%)', 'hsl(200, 14%, 94%)', true, 2),
  ('Maintenance',     '🔧', 'hsl(80, 14%, 32%)',  'hsl(80, 16%, 94%)',  true, 3),
  ('Cleaning',        '🧹', 'hsl(152, 14%, 32%)', 'hsl(150, 14%, 94%)', true, 4),
  ('Security',        '🛡️', 'hsl(30, 8%, 28%)',   'hsl(36, 12%, 93%)',  true, 5),
  ('Repairs',         '🛠️', 'hsl(12, 32%, 38%)',  'hsl(12, 28%, 95%)',  true, 6),
  ('Lift / Elevator', '🛗', 'hsl(28, 24%, 36%)',  'hsl(32, 22%, 94%)',  true, 7),
  ('Other',           '📦', 'hsl(30, 6%, 42%)',   'hsl(36, 12%, 94%)',  true, 8)
on conflict do nothing;

-- system_key 'rental' is the type that rent payments post their income to.
insert into public.income_types (label, icon, color, bg_color, system_key, is_system, sort_order) values
  ('Rental income',           '⌂', 'hsl(152, 16%, 28%)', 'hsl(150, 14%, 94%)', 'rental', true, 1),
  ('Furnished rental income', '▣', 'hsl(28, 28%, 36%)',  'hsl(32, 28%, 94%)',  null,     true, 2),
  ('Maintenance',             '▤', 'hsl(80, 14%, 32%)',  'hsl(80, 16%, 94%)',  null,     true, 3),
  ('Commissions',             '◈', 'hsl(12, 32%, 38%)',  'hsl(12, 28%, 95%)',  null,     true, 4),
  ('Electricity profit',      '⌁', 'hsl(32, 36%, 38%)',  'hsl(36, 40%, 94%)',  null,     true, 5),
  ('Solar profit',            '☼', 'hsl(42, 32%, 36%)',  'hsl(42, 36%, 94%)',  null,     true, 6)
on conflict do nothing;

-- Default profit split (building_id is null). Must total 100.
insert into public.profit_distribution_rules (label, percent, sort_order) values
  ('Haziq',                50, 1),
  ('Mosque',               15, 2),
  ('Maintenance building', 25, 3),
  ('Saving account',       10, 4)
on conflict do nothing;
