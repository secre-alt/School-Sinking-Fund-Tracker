-- Administrator only. First find the ledger's hash using this read-only query
-- in the SQL Editor. Use updated_at to identify the correct ledger.
-- select encode(code_hash, 'hex') as ledger_hash, revision, updated_at
-- from fund_private.vaults order by updated_at desc;
--
-- Replace the placeholder below with that ledger_hash, then run this query.
-- The old code stops working immediately. Save and distribute the new code.
with secret as materialized (
  select encode(extensions.gen_random_bytes(32), 'hex') as code
), rotated as (
  update fund_private.vaults v
     set code_hash = extensions.digest(secret.code, 'sha256'), updated_at = now()
    from secret
   where v.code_hash = decode('REPLACE_WITH_64_HEX_HASH', 'hex')
  returning v.code_hash
)
select secret.code as new_private_access_code from secret cross join rotated;
