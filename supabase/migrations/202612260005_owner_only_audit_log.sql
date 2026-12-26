-- Névre szóló naplók csak OWNER fiókból tekinthetők meg (Ákos, 2026-12-26).
-- Moderator és sima felhasználó backendben sem olvashatja a naplót.
-- Éles futtatás csak Ákos külön engedélyével.

drop policy if exists privileged_audit_read on public.moderation_actions;
create policy privileged_audit_read on public.moderation_actions for select to authenticated
using (
  exists (select 1 from public.profiles p where p.id=auth.uid() and p.role='owner')
);
revoke insert, update, delete on public.moderation_actions from anon, authenticated;

create or replace function public.get_privileged_audit_log(p_from timestamptz default null,p_to timestamptz default null,p_actor uuid default null)
returns setof public.moderation_actions language plpgsql stable security definer set search_path=public as $$
begin
  perform public.require_privileged(array['owner']);
  return query select a.* from public.moderation_actions a
   where (p_from is null or a.created_at>=p_from)
     and (p_to is null or a.created_at<=p_to)
     and (p_actor is null or a.actor_id=p_actor)
   order by a.created_at desc limit 1000;
end $$;
revoke all on function public.get_privileged_audit_log(timestamptz,timestamptz,uuid) from public;
grant execute on function public.get_privileged_audit_log(timestamptz,timestamptz,uuid) to authenticated;
