-- AeroDrift Store — Supabase schema
create extension if not exists pgcrypto;

create table if not exists public.products (
  id uuid primary key default gen_random_uuid(),
  sku text not null unique,
  name text not null,
  price numeric(10,2) not null check (price >= 0),
  currency text not null default 'USD',
  active boolean not null default true,
  created_at timestamptz not null default now()
);

create table if not exists public.inventory (
  id uuid primary key default gen_random_uuid(),
  product_id uuid not null references public.products(id) on delete cascade,
  variant text not null,
  size text not null,
  quantity integer not null default 0 check (quantity >= 0),
  unique (product_id, variant, size)
);

create table if not exists public.orders (
  id uuid primary key default gen_random_uuid(),
  order_number text not null unique default ('AD-' || upper(substr(replace(gen_random_uuid()::text, '-', ''), 1, 10))),
  customer_name text not null,
  phone text not null,
  address text not null,
  note text,
  status text not null default 'pending_confirmation'
    check (status in ('pending_confirmation','confirmed','paid','fulfilled','cancelled')),
  total numeric(10,2) not null check (total >= 0),
  currency text not null default 'USD',
  created_at timestamptz not null default now()
);

create table if not exists public.order_items (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references public.orders(id) on delete cascade,
  sku text not null,
  variant text not null,
  size text not null,
  quantity integer not null check (quantity between 1 and 10),
  unit_price numeric(10,2) not null,
  line_total numeric(10,2) not null
);

alter table public.products enable row level security;
alter table public.inventory enable row level security;
alter table public.orders enable row level security;
alter table public.order_items enable row level security;

drop policy if exists "Public can read active products" on public.products;
create policy "Public can read active products"
on public.products for select to anon, authenticated using (active = true);

-- Inventory and order data are only accessed by the trusted Edge Function (service role).
revoke all on public.inventory from anon, authenticated;
revoke all on public.orders from anon, authenticated;
revoke all on public.order_items from anon, authenticated;

insert into public.products (sku, name, price, currency, active)
values ('AERODRIFT-01', 'AeroDrift Performance Sneaker', 140.00, 'USD', true)
on conflict (sku) do update set name = excluded.name, price = excluded.price, currency = excluded.currency;

insert into public.inventory (product_id, variant, size, quantity)
select p.id, v.variant, s.size, 10
from public.products p
cross join (values
  ('Carbon / Lime'), ('Olive / Black'), ('Stone / Graphite'),
  ('Chalk / Ember'), ('Blush / Rose'), ('Lilac / Plum'), ('Sage / Moss')
) as v(variant)
cross join (values ('39'), ('40'), ('41'), ('42'), ('43'), ('44'), ('45'))
  as s(size)
where p.sku = 'AERODRIFT-01'
on conflict (product_id, variant, size) do nothing;

create or replace function public.create_aerodrift_order(
  p_customer_name text,
  p_phone text,
  p_address text,
  p_note text,
  p_variant text,
  p_size text,
  p_quantity integer
) returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_product products%rowtype;
  v_stock inventory%rowtype;
  v_order orders%rowtype;
begin
  if length(trim(coalesce(p_customer_name, ''))) < 2
     or length(trim(coalesce(p_phone, ''))) < 6
     or length(trim(coalesce(p_address, ''))) < 5
     or p_quantity < 1 or p_quantity > 10 then
    raise exception 'Please check the customer and order details.';
  end if;

  select * into v_product from products
  where sku = 'AERODRIFT-01' and active = true limit 1;
  if not found then raise exception 'Product is unavailable.'; end if;

  select * into v_stock from inventory
  where product_id = v_product.id and variant = p_variant and size = p_size
  for update;
  if not found then raise exception 'This colour or size is unavailable.'; end if;
  if v_stock.quantity < p_quantity then raise exception 'Not enough stock for this quantity.'; end if;

  insert into orders (customer_name, phone, address, note, total, currency)
  values (trim(p_customer_name), trim(p_phone), trim(p_address), nullif(trim(coalesce(p_note, '')), ''),
          v_product.price * p_quantity, v_product.currency)
  returning * into v_order;

  insert into order_items (order_id, sku, variant, size, quantity, unit_price, line_total)
  values (v_order.id, v_product.sku, p_variant, p_size, p_quantity,
          v_product.price, v_product.price * p_quantity);

  update inventory set quantity = quantity - p_quantity where id = v_stock.id;

  return jsonb_build_object(
    'order_number', v_order.order_number,
    'status', v_order.status,
    'total', v_order.total,
    'currency', v_order.currency
  );
end;
$$;

revoke all on function public.create_aerodrift_order(text,text,text,text,text,text,integer) from public, anon, authenticated;
grant execute on function public.create_aerodrift_order(text,text,text,text,text,text,integer) to service_role;
