-- ==========================================================
-- MIGRATION : support complet de l'ancien app.js
-- À exécuter dans l'éditeur SQL de Supabase APRÈS le schéma initial
-- ==========================================================

-- 1. Colonnes manquantes ------------------------------------------------
ALTER TABLE ideas
    ADD COLUMN IF NOT EXISTS reject_reason TEXT;

ALTER TABLE community_schedule
    ADD COLUMN IF NOT EXISTS idea_id VARCHAR(50) REFERENCES ideas(id) ON DELETE SET NULL,
    ADD COLUMN IF NOT EXISTS created_by VARCHAR(100);

-- Un admin = un utilisateur Supabase Auth (plus de mot de passe en clair)
ALTER TABLE admins
    ADD COLUMN IF NOT EXISTS email VARCHAR(255) UNIQUE;

-- Contrainte sur les statuts
ALTER TABLE ideas
    DROP CONSTRAINT IF EXISTS ideas_status_check;
ALTER TABLE ideas
    ADD CONSTRAINT ideas_status_check
    CHECK (status IN ('nouvelle', 'retenue', 'rejetee', 'publiee'));

-- Un seul créneau exact par publication liée à une idée
CREATE UNIQUE INDEX IF NOT EXISTS community_schedule_idea_uidx
    ON community_schedule (idea_id) WHERE idea_id IS NOT NULL;

-- 2. Lier les admins à leurs comptes Auth --------------------------------
-- Créez d'abord les utilisateurs dans Authentication > Users, puis :
-- UPDATE admins SET email = 'alice@votre-domaine.com' WHERE id = 'alice';
-- UPDATE admins SET email = 'marc@votre-domaine.com'  WHERE id = 'marc';

-- 3. Sécurité : le public ne peut soumettre qu'une idée « nouvelle » -------
DROP POLICY IF EXISTS "Public insert ideas" ON ideas;
CREATE POLICY "Public insert ideas"
ON ideas FOR INSERT TO anon
WITH CHECK (status = 'nouvelle' AND reject_reason IS NULL);

-- 4. Sécurité : droits des admins connectés (rôle authenticated) -----------
CREATE OR REPLACE FUNCTION is_admin() RETURNS BOOLEAN
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
    SELECT EXISTS (
        SELECT 1 FROM admins WHERE email = (auth.jwt() ->> 'email')
    );
$$;

GRANT SELECT ON community, promotions, admins, ideas, community_schedule TO authenticated;
GRANT UPDATE ON ideas TO authenticated;
GRANT INSERT, UPDATE, DELETE ON community_schedule TO authenticated;

CREATE POLICY "Admin read all ideas"      ON ideas FOR SELECT TO authenticated USING (is_admin());
CREATE POLICY "Admin update ideas"        ON ideas FOR UPDATE TO authenticated USING (is_admin()) WITH CHECK (is_admin());
CREATE POLICY "Admin read schedule"       ON community_schedule FOR SELECT TO authenticated USING (is_admin());
CREATE POLICY "Admin insert schedule"     ON community_schedule FOR INSERT TO authenticated WITH CHECK (is_admin());
CREATE POLICY "Admin update schedule"     ON community_schedule FOR UPDATE TO authenticated USING (is_admin()) WITH CHECK (is_admin());
CREATE POLICY "Admin delete schedule"     ON community_schedule FOR DELETE TO authenticated USING (is_admin());
CREATE POLICY "Authenticated read refs"   ON community FOR SELECT TO authenticated USING (true);
CREATE POLICY "Authenticated read promos" ON promotions FOR SELECT TO authenticated USING (true);
CREATE POLICY "Authenticated read admins" ON admins FOR SELECT TO authenticated USING (true);