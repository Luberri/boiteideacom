
-- ==========================================
-- 1. TABLE COMMUNAUTÉ
-- ==========================================

CREATE TABLE community (
    id SMALLINT PRIMARY KEY,
    name VARCHAR(150) NOT NULL
);

-- ==========================================
-- 2. TABLE PROMOTIONS
-- ==========================================

CREATE TABLE promotions (
    code VARCHAR(20) PRIMARY KEY,
    community_id SMALLINT NOT NULL REFERENCES community(id)
        ON DELETE CASCADE
);

-- ==========================================
-- 3. TABLE ADMINISTRATEURS
-- ==========================================

CREATE TABLE admins (
    id VARCHAR(50) PRIMARY KEY,
    name VARCHAR(100) NOT NULL,
    community_id SMALLINT NOT NULL REFERENCES community(id)
        ON DELETE CASCADE
);

-- ==========================================
-- 4. TABLE IDÉES
-- ==========================================

CREATE TABLE ideas (
    id VARCHAR(50) PRIMARY KEY,
    created_at TIMESTAMP NOT NULL,
    author VARCHAR(150),
    anonymous BOOLEAN NOT NULL DEFAULT FALSE,
    promotion_code VARCHAR(20) REFERENCES promotions(code),
    theme VARCHAR(255) NOT NULL,
    description TEXT NOT NULL,
    reason TEXT NOT NULL,
    status VARCHAR(30) NOT NULL DEFAULT 'nouvelle'
);

-- ==========================================
-- 5. TABLE PLANNING
-- ==========================================

CREATE TABLE community_schedule (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    title VARCHAR(255) NOT NULL,
    description TEXT,
    starts_at TIMESTAMP,
    ends_at TIMESTAMP,
    location VARCHAR(255),
    promotion_code VARCHAR(20) REFERENCES promotions(code)
);

-- ==========================================
-- 6. INSERTION COMMUNAUTÉ
-- ==========================================

INSERT INTO community (id, name)
VALUES (1, 'Com''Univ');

-- ==========================================
-- 7. INSERTION PROMOTIONS
-- ==========================================

INSERT INTO promotions (code, community_id)
VALUES
    ('P17', 1),
    ('P16', 1),
    ('DS4', 1);

-- ==========================================
-- 8. INSERTION ADMINISTRATEURS
-- ==========================================

INSERT INTO admins (id, name, community_id)
VALUES
    ('alice', 'Alice', 1),
    ('marc', 'Marc', 1);

-- ==========================================
-- 9. INSERTION DES IDÉES
-- ==========================================

INSERT INTO ideas (
    id, created_at, author, anonymous,
    promotion_code, theme, description, reason, status
)
VALUES
(
    'i1',
    '2026-10-29 09:00:00',
    '',
    FALSE,
    'P17',
    'Infiltration club',
    'Créer une série de vlogs courts, fun et immersifs de 60 à 90 secondes au sein des différents clubs de l''université. Toutes les 1 à 2 semaines, un membre de Com''Univ infiltre un club et participe directement à ses activités : dessin avec le Club Art, initiation à la danse, découverte de l''ambiance du Club Gaming, réunions et autres activités associatives. Les vidéos seront diffusées sur les réseaux sociaux, notamment Facebook, avec la possibilité de commencer sur Instagram.',
    'Augmenter les vues, les likes et les partages en profitant du réseau des autres clubs. Aider les étudiants de L1 à découvrir les clubs et à s''intégrer en montrant que les nouveaux sont les bienvenus, même sans expérience. Mettre en valeur la vie étudiante, les moments de convivialité et les activités du campus afin de dépasser l''image d''une université uniquement centrée sur les cours et les écrans.',
    'nouvelle'
),
(
    'i2',
    '2026-10-29 09:15:00',
    '',
    FALSE,
    'P17',
    'Chronique spéciale rentrée : Vrai ou Faux',
    'Créer une chronique vidéo spéciale rentrée dans laquelle les étudiants de L1 partagent leurs préjugés, leurs craintes et leurs idées reçues sur la vie universitaire. Des étudiants de L2 et L3 réagissent ensuite et racontent leurs expériences pour démystifier la vie à l''université.',
    'Rassurer les nouveaux étudiants, répondre à leurs interrogations et faciliter leur intégration. Le format favorise les échanges entre promotions et permet de produire des contenus accessibles, spontanés et engageants sur les réseaux sociaux.',
    'nouvelle'
),
(
    'i3',
    '2026-10-29 09:30:00',
    '',
    FALSE,
    'P16',
    'Chronique informative : Ils l''ont fait, ils vous racontent',
    'Produire ponctuellement des vidéos accessibles aux lycéens et aux parents. Dans le format « Ils l''ont fait, ils vous racontent », un ancien étudiant présente son métier de manière simple, explique son quotidien et partage son parcours, sans nécessiter de connaissances techniques préalables.',
    'Aider les lycéens et leurs parents à mieux comprendre les débouchés professionnels et les métiers accessibles après les études. Valoriser le parcours des anciens étudiants et rendre les formations de l''université plus concrètes pour les futurs candidats.',
    'nouvelle'
),
(
    'i4',
    '2026-10-29 09:45:00',
    '',
    FALSE,
    'P16',
    'Chronique informative : Mise en avant des clubs universitaires',
    'Créer ponctuellement des publications et des vidéos en collaboration avec les différents clubs de l''université. Présenter leurs activités, leurs membres, leurs événements et les possibilités de participation afin de mettre en valeur la diversité de la vie étudiante.',
    'Toucher des publics aux centres d''intérêt variés, augmenter la visibilité des clubs grâce aux publications collaboratives et montrer aux étudiants ainsi qu''aux futurs inscrits que l''université propose des activités au-delà des cours.',
    'nouvelle'
);

-- ==========================================
-- 10. SÉCURITÉ : ACCÈS PUBLIC SANS AUTH
-- ==========================================

ALTER TABLE community ENABLE ROW LEVEL SECURITY;
ALTER TABLE promotions ENABLE ROW LEVEL SECURITY;
ALTER TABLE admins ENABLE ROW LEVEL SECURITY;
ALTER TABLE ideas ENABLE ROW LEVEL SECURITY;
ALTER TABLE community_schedule ENABLE ROW LEVEL SECURITY;

-- Lecture publique
CREATE POLICY "Public read community"
ON community FOR SELECT TO anon USING (true);

CREATE POLICY "Public read promotions"
ON promotions FOR SELECT TO anon USING (true);

CREATE POLICY "Public read admins"
ON admins FOR SELECT TO anon USING (true);

CREATE POLICY "Public read ideas"
ON ideas FOR SELECT TO anon USING (true);

CREATE POLICY "Public read schedule"
ON community_schedule FOR SELECT TO anon USING (true);

-- Soumission publique des idées
CREATE POLICY "Public insert ideas"
ON ideas FOR INSERT TO anon WITH CHECK (true);

GRANT SELECT ON community, promotions, admins, ideas,
community_schedule TO anon;

GRANT INSERT ON ideas TO anon;
