-- Campus Life — autorização do canal privado do pátio principal.
-- Habilite Anonymous Sign-Ins e desabilite "Allow public access" no Realtime.

drop policy if exists "Campus Life: receive patio principal" on realtime.messages;
drop policy if exists "Campus Life: send patio principal" on realtime.messages;

create policy "Campus Life: receive patio principal"
on realtime.messages
for select
to authenticated
using (
  (select realtime.topic()) = 'campus:public:patio-principal'
  and realtime.messages.extension in ('broadcast', 'presence')
);

create policy "Campus Life: send patio principal"
on realtime.messages
for insert
to authenticated
with check (
  (select realtime.topic()) = 'campus:public:patio-principal'
  and realtime.messages.extension in ('broadcast', 'presence')
);
