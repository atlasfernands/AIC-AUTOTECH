-- Provision a login named autotech_runtime via an administrator, using a
-- unique credential stored only in Vercel. Do not use postgres as app login.
do $$
begin
  if not exists (select 1 from pg_roles where rolname='autotech_runtime') then
    create role autotech_runtime nologin noinherit nosuperuser nocreatedb nocreaterole noreplication nobypassrls;
  end if;
end
$$;
grant usage on schema autotech_private to autotech_runtime;
grant select,insert on autotech_private.cards to autotech_runtime;
grant select,insert on autotech_private.attachments to autotech_runtime;
grant select,insert,update on autotech_private.accounts to autotech_runtime;
grant select,insert,update,delete on autotech_private.invites to autotech_runtime;
grant select,insert,delete on autotech_private.sessions to autotech_runtime;
grant select,insert,update,delete on autotech_private.attempts to autotech_runtime;
create policy autotech_runtime_policy on autotech_private.cards to autotech_runtime using (true) with check (true);
create policy autotech_runtime_policy on autotech_private.attachments to autotech_runtime using (true) with check (true);
create policy autotech_runtime_policy on autotech_private.accounts to autotech_runtime using (true) with check (true);
create policy autotech_runtime_policy on autotech_private.invites to autotech_runtime using (true) with check (true);
create policy autotech_runtime_policy on autotech_private.sessions to autotech_runtime using (true) with check (true);
create policy autotech_runtime_policy on autotech_private.attempts to autotech_runtime using (true) with check (true);
