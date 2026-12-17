-- Run once in the SQL Editor after access-code.sql. The result is the private
-- access code. Save it in a password manager; anyone with it can edit the ledger.
-- Each execution creates a separate, empty ledger.
with secret as materialized (
  select encode(extensions.gen_random_bytes(32), 'hex') as code
), created as (
  insert into fund_private.vaults (code_hash, payload)
  select extensions.digest(code, 'sha256'),
    '{"app":"school-sinking-fund-tracker","version":1,"contributions":[],"categories":["Building Maintenance","Equipment","School Events"],"students":[],"targets":{},"expenses":[]}'::jsonb
  from secret
  returning code_hash
)
select secret.code as private_access_code from secret cross join created;
