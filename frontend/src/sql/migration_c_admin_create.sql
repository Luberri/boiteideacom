-- Migration C : création d'une idée + de sa publication par un admin, en une transaction.
-- À exécuter dans le SQL Editor, après la migration B.

begin;

create or replace function public.create_idea_and_publication(
  p_community_id  integer,
  p_promotion_id  integer,
  p_theme         text,
  p_description   text,
  p_title         text,
  p_scheduled_at  timestamptz
) returns publications
language plpgsql
security definer
set search_path = public
as $$
declare
  v_uid     uuid := auth.uid();
  v_name    text;
  v_idea_id uuid;
  v_pub     publications;
begin
  if v_uid is null then
    raise exception 'FORBIDDEN';
  end if;

  select a.name into v_name
  from admins a
  join community_admins ca on ca.admin_id = a.id
  where a.id = v_uid and ca.community_id = p_community_id;

  if v_name is null then
    raise exception 'FORBIDDEN';
  end if;

  if char_length(btrim(coalesce(p_theme, '')))       not between 3 and 100  then raise exception 'INVALID_THEME'; end if;
  if char_length(btrim(coalesce(p_description, ''))) not between 10 and 2000 then raise exception 'INVALID_DESCRIPTION'; end if;
  if char_length(btrim(coalesce(p_title, ''))) = 0 or char_length(p_title) > 120 then raise exception 'INVALID_TITLE'; end if;

  if not exists (
    select 1 from promotions where id = p_promotion_id and community_id = p_community_id
  ) then
    raise exception 'INVALID_PROMOTION';
  end if;

  -- Idée créée directement « retenue » (2), signée du nom de l'admin.
  -- Pour une idée anonyme : remplacer `false, v_name` par `true, null`.
  insert into ideas (community_id, promotion_id, is_anonymous, author_name,
                     theme, description, reason, status_id)
  values (p_community_id, p_promotion_id, false, v_name,
          btrim(p_theme), btrim(p_description), 'Ajoutée par un administrateur', 2)
  returning id into v_idea_id;

  insert into idea_status_history (idea_id, from_status_id, to_status_id, changed_by)
  values (v_idea_id, null, 1, v_uid);
  insert into idea_status_history (idea_id, from_status_id, to_status_id, changed_by)
  values (v_idea_id, 1, 2, v_uid);

  insert into publications (community_id, idea_id, title, scheduled_at, created_by)
  values (p_community_id, v_idea_id, btrim(p_title), p_scheduled_at, v_uid)
  returning * into v_pub;

  return v_pub;
end $$;

revoke all on function public.create_idea_and_publication(integer, integer, text, text, text, timestamptz)
  from public, anon;
grant execute on function public.create_idea_and_publication(integer, integer, text, text, text, timestamptz)
  to authenticated;

commit;
