-- KiranaVoice tables (coexisting cleanly in linked Supabase project)
create table if not exists public.kiranavoice_customers (
  id text primary key,
  store_id text not null default 'default-kirana',
  name text not null,
  phone text not null default '0000000000',
  total_udhaar numeric not null default 0,
  last_txn_date text not null,
  updated_at timestamptz not null default now()
);

create table if not exists public.kiranavoice_suppliers (
  id text primary key,
  store_id text not null default 'default-kirana',
  name text not null,
  phone text not null,
  payable_due numeric not null default 0,
  updated_at timestamptz not null default now()
);

create table if not exists public.kiranavoice_inventory (
  sku_id text primary key,
  store_id text not null default 'default-kirana',
  canonical_name text not null,
  aliases jsonb not null default '[]'::jsonb,
  unit_type text not null default 'pcs',
  loose_conversion_ratio numeric,
  cost_price numeric not null default 0,
  mrp numeric not null default 0,
  selling_price numeric not null default 0,
  stock_qty numeric not null default 0,
  low_stock_threshold numeric not null default 5,
  expiry_date text,
  supplier_id text not null,
  last_sold_date text not null,
  updated_at timestamptz not null default now()
);

create table if not exists public.kiranavoice_transactions (
  id text primary key,
  store_id text not null default 'default-kirana',
  type text not null,
  customer_id text,
  customer_name text,
  supplier_id text,
  supplier_name text,
  items jsonb not null default '[]'::jsonb,
  total_amount numeric not null default 0,
  net_profit numeric not null default 0,
  note text,
  timestamp text not null,
  created_at timestamptz not null default now()
);

-- Enable Row Level Security on all exposed public tables
alter table public.kiranavoice_customers enable row level security;
alter table public.kiranavoice_suppliers enable row level security;
alter table public.kiranavoice_inventory enable row level security;
alter table public.kiranavoice_transactions enable row level security;
