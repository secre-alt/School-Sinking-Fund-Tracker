-- Run once in the Supabase SQL Editor. Existing fund_data is left untouched.
create extension if not exists pgcrypto with schema extensions;
create schema if not exists fund_private;
revoke all on schema fund_private from public, anon, authenticated;

create table if not exists fund_private.vaults (
  code_hash bytea primary key,
  payload jsonb not null check (jsonb_typeof(payload) = 'object'),
  revision bigint not null default 1 check (revision > 0),
  updated_at timestamptz not null default now()
);
alter table fund_private.vaults enable row level security;
revoke all on table fund_private.vaults from public, anon, authenticated;

-- Only a holder of a valid random code can read or update its ledger.
create or replace function public.fund_vault_read(p_code text)
returns jsonb
language plpgsql security definer set search_path = ''
as $$
declare result jsonb;
begin
  if p_code is null or p_code !~ '^[0-9a-f]{64}$' then return null; end if;
  select jsonb_build_object('payload', v.payload, 'revision', v.revision)
    into result
    from fund_private.vaults v
    where v.code_hash = extensions.digest(p_code, 'sha256');
  return result;
end;
$$;

create or replace function public.fund_vault_write(p_code text, p_revision bigint, p_payload jsonb)
returns bigint
language plpgsql security definer set search_path = ''
as $$
declare next_revision bigint;
begin
  if p_code is null or p_code !~ '^[0-9a-f]{64}$' then return null; end if;
  if p_payload is null or jsonb_typeof(p_payload) <> 'object'
     or octet_length(p_payload::text) > 5242880 then
    raise exception 'Invalid ledger payload';
  end if;
  update fund_private.vaults v
     set payload = p_payload, revision = v.revision + 1, updated_at = now()
   where v.code_hash = extensions.digest(p_code, 'sha256')
     and v.revision = p_revision
  returning v.revision into next_revision;
  return next_revision;
end;
$$;

revoke all on function public.fund_vault_read(text) from public;
revoke all on function public.fund_vault_write(text, bigint, jsonb) from public;
grant execute on function public.fund_vault_read(text) to anon, authenticated;
grant execute on function public.fund_vault_write(text, bigint, jsonb) to anon, authenticated;
