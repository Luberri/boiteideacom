begin;

-- ---------------------------------------------------------------------
-- 0. RÔLE APPLICATIF (le backend se connecte avec ce rôle, jamais en superuser)
--    À activer ensuite :  alter role app_backend login password '…';
-- ---------------------------------------------------------------------
do $$
begin
  if not exists (select 1 from pg_roles where rolname = 'app_backend') then
    create role app_backend nologin;
  end if;
end $$;

-- ---------------------------------------------------------------------
-- 1. UTILITAIRE TECHNIQUE
-- ---------------------------------------------------------------------
create function set_updated_at() returns trigger
language plpgsql as $$
begin
  new.updated_at := now();
  return new;
end $$;

-- ---------------------------------------------------------------------
-- 2. RÉFÉRENTIELS
-- ---------------------------------------------------------------------
create table communities (
  id          integer generated always as identity primary key,
  slug        varchar(60)  not null unique
              check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  name        varchar(150) not null check (btrim(name) <> ''),
  created_at  timestamptz  not null default now()
);

create table promotions (
  id            integer generated always as identity primary key,
  community_id  integer      not null references communities(id) on delete cascade,
  code          varchar(20)  not null check (btrim(code) <> ''),
  label         varchar(150),
  is_active     boolean      not null default true,
  created_at    timestamptz  not null default now(),
  unique (community_id, code),
  unique (id, community_id)            -- cible de la FK composite de `ideas`
);

-- Données de référence (libellés d'affichage). Les RÈGLES de transition
-- entre statuts vivent dans le backend, pas ici.
create table idea_statuses (
  id            smallint    primary key,
  code          varchar(20) not null unique,
  label         varchar(40) not null,
  label_plural  varchar(40) not null,
  sort_order    smallint    not null unique
);

-- ---------------------------------------------------------------------
-- 3. ACTEURS
-- ---------------------------------------------------------------------
create table admins (
  id          uuid primary key references auth.users(id) on delete cascade,
  name        varchar(100) not null check (btrim(name) <> ''),
  created_at  timestamptz  not null default now()
);

create table community_admins (
  community_id  integer     not null references communities(id) on delete cascade,
  admin_id      uuid        not null references admins(id) on delete cascade,
  created_at    timestamptz not null default now(),
  primary key (community_id, admin_id)
);
create index community_admins_admin_idx on community_admins (admin_id);

-- ---------------------------------------------------------------------
-- 4. IDÉES
-- ---------------------------------------------------------------------
create table ideas (
  id            uuid        primary key default gen_random_uuid(),
  community_id  integer     not null,                       -- dénormalisation contrôlée
  promotion_id  integer     not null,
  author_name   varchar(60),
  is_anonymous  boolean     not null default false,
  theme         varchar(100) not null,
  description   text        not null,
  reason        text        not null,
  status_id     smallint    not null default 1              -- statut courant (cache de l'historique)
                references idea_statuses(id),
  version       integer     not null default 0,             -- verrou optimiste (@Version)
  created_at    timestamptz not null default now(),
  updated_at    timestamptz not null default now(),

  foreign key (promotion_id, community_id)
    references promotions (id, community_id),
  foreign key (community_id) references communities(id) on delete cascade,

  check (
    (is_anonymous and author_name is null)
    or (not is_anonymous and coalesce(char_length(btrim(author_name)), 0) > 0)
  ),
  check (char_length(btrim(theme))       between 3  and 100),
  check (char_length(btrim(description)) between 10 and 2000),
  check (char_length(btrim(reason))      between 5  and 1000),

  unique (id, community_id)
);
create index ideas_community_status_created_idx on ideas (community_id, status_id, created_at desc);
create index ideas_promotion_idx on ideas (promotion_id, community_id);

create trigger ideas_set_updated_at before update on ideas
  for each row execute function set_updated_at();

-- Historique des changements de statut : journal append-only écrit par le backend
create table idea_status_history (
  id              bigint generated always as identity primary key,
  idea_id         uuid     not null references ideas(id) on delete cascade,
  from_status_id  smallint references idea_statuses(id),   -- null = création
  to_status_id    smallint not null references idea_statuses(id),
  reason          text check (reason is null or char_length(reason) <= 300),
  changed_by      uuid references admins(id) on delete set null,
  changed_at      timestamptz not null default now()
);
create index idea_status_history_idea_idx on idea_status_history (idea_id, changed_at desc);
create index idea_status_history_changed_by_idx on idea_status_history (changed_by);

-- ---------------------------------------------------------------------
-- 5. TABLEAU ÉDITORIAL
-- ---------------------------------------------------------------------
create table publications (
  id            uuid        primary key default gen_random_uuid(),
  community_id  integer     not null references communities(id) on delete cascade,
  idea_id       uuid        unique,                          -- 1 idée -> 0..1 publication
  title         varchar(120) not null check (btrim(title) <> ''),
  scheduled_at  timestamptz not null,
  published_at  timestamptz,                                 -- null = pas encore publiée
  created_by    uuid references admins(id) on delete set null,
  version       integer     not null default 0,
  created_at    timestamptz not null default now(),
  updated_at    timestamptz not null default now(),

  foreign key (idea_id, community_id)
    references ideas (id, community_id) on delete set null (idea_id)
);
create index publications_community_scheduled_idx on publications (community_id, scheduled_at);
create index publications_created_by_idx on publications (created_by);

create trigger publications_set_updated_at before update on publications
  for each row execute function set_updated_at();

-- ---------------------------------------------------------------------
-- 6. VUES DE LECTURE (statistiques, agrégations, jointures « à plat »)
-- ---------------------------------------------------------------------
create view v_ideas with (security_invoker = true) as
select
  i.id, i.community_id, i.created_at, i.updated_at, i.version,
  i.promotion_id,
  p.code                                         as promotion_code,
  i.theme, i.description, i.reason,
  case when i.is_anonymous then 'Anonyme' else i.author_name end as author_label,
  s.code  as status_code,
  s.label as status_label,
  pub.id           as publication_id,
  pub.scheduled_at,
  pub.published_at,
  rej.reason       as reject_reason
from ideas i
join promotions p    on p.id = i.promotion_id
join idea_statuses s on s.id = i.status_id
left join publications pub on pub.idea_id = i.id
left join lateral (
  select h.reason
  from idea_status_history h
  where h.idea_id = i.id
    and h.to_status_id = (select id from idea_statuses where code = 'rejetee')
  order by h.changed_at desc, h.id desc
  limit 1
) rej on s.code = 'rejetee';

create view v_publications with (security_invoker = true) as
select
  pub.id, pub.community_id, pub.idea_id, pub.title, pub.version,
  pub.scheduled_at, pub.published_at,
  case when pub.published_at is not null then 'publiee' else 'retenue' end as status_code,
  i.theme           as idea_theme,
  p.code            as promotion_code,
  a.name            as created_by_name
from publications pub
left join ideas i      on i.id = pub.idea_id
left join promotions p on p.id = i.promotion_id
left join admins a     on a.id = pub.created_by;

create view v_idea_status_counts with (security_invoker = true) as
select
  c.id as community_id, s.code as status_code, s.label, s.label_plural, s.sort_order,
  count(i.id)::integer as total
from communities c
cross join idea_statuses s
left join ideas i on i.community_id = c.id and i.status_id = s.id
group by c.id, s.code, s.label, s.label_plural, s.sort_order;

-- Contrôle d'intégrité de la dénormalisation : doit toujours renvoyer 0 ligne.
-- (ideas.status_id doit égaler le dernier événement de l'historique)
create view v_idea_status_audit with (security_invoker = true) as
select i.id as idea_id, i.status_id as current_status_id, h.to_status_id as last_history_status_id
from ideas i
left join lateral (
  select to_status_id from idea_status_history
  where idea_id = i.id order by changed_at desc, id desc limit 1
) h on true
where h.to_status_id is distinct from i.status_id;

-- ---------------------------------------------------------------------
-- 7. DONNÉES DE RÉFÉRENCE & SEED
-- ---------------------------------------------------------------------
insert into idea_statuses (id, code, label, label_plural, sort_order) values
  (1, 'nouvelle', 'Nouvelle', 'Nouvelles', 1),
  (2, 'retenue',  'Retenue',  'Retenues',  2),
  (3, 'rejetee',  'Rejetée',  'Rejetées',  3),
  (4, 'publiee',  'Publiée',  'Publiées',  4);

insert into communities (slug, name) values ('com-univ', 'Com''Univ');

insert into promotions (community_id, code)
select c.id, v.code
from communities c, (values ('P17'), ('P16'), ('DS4')) as v(code)
where c.slug = 'com-univ';

insert into ideas (community_id, promotion_id, is_anonymous, theme, description, reason, created_at)
select c.id, p.id, true, v.theme, v.description, v.reason, v.created_at::timestamptz
from (values
  ('P17', 'Infiltration club',
   'Créer une série de vlogs courts, fun et immersifs de 60 à 90 secondes au sein des différents clubs de l''université. Toutes les 1 à 2 semaines, un membre de Com''Univ infiltre un club et participe directement à ses activités : dessin avec le Club Art, initiation à la danse, découverte de l''ambiance du Club Gaming, réunions et autres activités associatives. Les vidéos seront diffusées sur les réseaux sociaux, notamment Facebook, avec la possibilité de commencer sur Instagram.',
   'Augmenter les vues, les likes et les partages en profitant du réseau des autres clubs. Aider les étudiants de L1 à découvrir les clubs et à s''intégrer en montrant que les nouveaux sont les bienvenus, même sans expérience. Mettre en valeur la vie étudiante, les moments de convivialité et les activités du campus afin de dépasser l''image d''une université uniquement centrée sur les cours et les écrans.',
   '2026-10-29 09:00:00+03'),
  ('P17', 'Chronique spéciale rentrée : Vrai ou Faux',
   'Créer une chronique vidéo spéciale rentrée dans laquelle les étudiants de L1 partagent leurs préjugés, leurs craintes et leurs idées reçues sur la vie universitaire. Des étudiants de L2 et L3 réagissent ensuite et racontent leurs expériences pour démystifier la vie à l''université.',
   'Rassurer les nouveaux étudiants, répondre à leurs interrogations et faciliter leur intégration. Le format favorise les échanges entre promotions et permet de produire des contenus accessibles, spontanés et engageants sur les réseaux sociaux.',
   '2026-10-29 09:15:00+03'),
  ('P16', 'Chronique informative : Ils l''ont fait, ils vous racontent',
   'Produire ponctuellement des vidéos accessibles aux lycéens et aux parents. Dans le format « Ils l''ont fait, ils vous racontent », un ancien étudiant présente son métier de manière simple, explique son quotidien et partage son parcours, sans nécessiter de connaissances techniques préalables.',
   'Aider les lycéens et leurs parents à mieux comprendre les débouchés professionnels et les métiers accessibles après les études. Valoriser le parcours des anciens étudiants et rendre les formations de l''université plus concrètes pour les futurs candidats.',
   '2026-10-29 09:30:00+03'),
  ('P16', 'Chronique informative : Mise en avant des clubs universitaires',
   'Créer ponctuellement des publications et des vidéos en collaboration avec les différents clubs de l''université. Présenter leurs activités, leurs membres, leurs événements et les possibilités de participation afin de mettre en valeur la diversité de la vie étudiante.',
   'Toucher des publics aux centres d''intérêt variés, augmenter la visibilité des clubs grâce aux publications collaboratives et montrer aux étudiants ainsi qu''aux futurs inscrits que l''université propose des activités au-delà des cours.',
   '2026-10-29 09:45:00+03')
) as v(promo, theme, description, reason, created_at)
join communities c on c.slug = 'com-univ'
join promotions p on p.community_id = c.id and p.code = v.promo;

-- Historique initial des idées de seed (en production, c'est le backend qui l'écrit)
insert into idea_status_history (idea_id, from_status_id, to_status_id, changed_at)
select id, null, status_id, created_at from ideas;

-- Admins : créer Alice et Marc dans Authentication > Users, puis :
--   insert into admins (id, name)
--   select id, 'Alice' from auth.users where email = 'alice@votre-domaine.com';
--   insert into admins (id, name)
--   select id, 'Marc'  from auth.users where email = 'marc@votre-domaine.com';
--   insert into community_admins (community_id, admin_id)
--   select c.id, a.id from communities c, admins a where c.slug = 'com-univ';

-- ---------------------------------------------------------------------
-- 8. SÉCURITÉ : moindre privilège + RLS « deny-all » (défense en profondeur)
--    • anon / authenticated (API Data de Supabase) : AUCUN accès.
--    • Seul le rôle app_backend accède aux données, avec des droits minimaux.
--    • Le contrôle d'accès fin (qui peut gérer quelle communauté) est fait
--      par le backend à partir de community_admins.
-- ---------------------------------------------------------------------
revoke all on all tables    in schema public from anon, authenticated, public;
revoke all on all functions in schema public from anon, authenticated, public;

grant usage on schema public to app_backend;

-- lecture seule : référentiels et comptes (provisionnés par scripts)
grant select on communities, promotions, idea_statuses, admins, community_admins to app_backend;
-- idées : jamais supprimées
grant select, insert, update on ideas to app_backend;
-- historique : journal append-only (ni update ni delete)
grant select, insert on idea_status_history to app_backend;
-- publications : cycle de vie complet
grant select, insert, update, delete on publications to app_backend;
grant select on v_ideas, v_publications, v_idea_status_counts, v_idea_status_audit to app_backend;

do $$
declare t text;
begin
  foreach t in array array[
    'communities', 'promotions', 'idea_statuses', 'admins', 'community_admins',
    'ideas', 'idea_status_history', 'publications'
  ] loop
    execute format('alter table %I enable row level security', t);
    execute format('create policy backend_all on %I for all to app_backend using (true) with check (true)', t);
  end loop;
end $$;

commit;




-- 1. Ajouter l'utilisateur dans la table admins
insert into admins (id, name)
select id, 'Fandresimahery'
from auth.users
where email = 'fandresimahery1@gmail.com';

-- 2. Lui donner accès à la communauté Com'Univ
insert into community_admins (community_id, admin_id)
select c.id, a.id
from communities c
join admins a on a.name = 'Fandresimahery'
where c.slug = 'com-univ';