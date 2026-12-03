-- 1. Custom Roles
CREATE TABLE public.custom_roles (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  slug TEXT UNIQUE,
  name TEXT NOT NULL UNIQUE,
  permissions JSONB NOT NULL DEFAULT '{
    "view_all_classes": false,
    "view_analytics": false,
    "manage_policy": false,
    "manage_staff": false,
    "manage_rules": false,
    "view_safeguarding": false
  }'::jsonb,
  is_system BOOLEAN NOT NULL DEFAULT false,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.custom_roles TO authenticated;
GRANT ALL ON public.custom_roles TO service_role;
ALTER TABLE public.custom_roles ENABLE ROW LEVEL SECURITY;

-- 2. User Profiles (only profiles & user_roles reference auth.users)
CREATE TABLE public.profiles (
  id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  display_name TEXT NOT NULL,
  title TEXT NOT NULL DEFAULT '',
  email TEXT NOT NULL,
  staff_id UUID,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE ON public.profiles TO authenticated;
GRANT ALL ON public.profiles TO service_role;
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;

-- 3. User Roles (separate table from profiles to prevent privilege escalation)
CREATE TABLE public.user_roles (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  role_id UUID NOT NULL REFERENCES public.custom_roles(id) ON DELETE RESTRICT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (user_id, role_id)
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.user_roles TO authenticated;
GRANT ALL ON public.user_roles TO service_role;
ALTER TABLE public.user_roles ENABLE ROW LEVEL SECURITY;

-- 4. Security-definer authorization helpers
CREATE OR REPLACE FUNCTION public.is_school_staff(_user_id UUID)
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.user_roles
    WHERE user_id = _user_id
  );
$$;

CREATE OR REPLACE FUNCTION public.has_permission(_user_id UUID, _perm TEXT)
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.user_roles ur
    JOIN public.custom_roles cr ON cr.id = ur.role_id
    WHERE ur.user_id = _user_id
      AND (
        cr.slug = 'pastoral_lead'
        OR COALESCE((cr.permissions ->> _perm)::boolean, false) = true
      )
  );
$$;

REVOKE EXECUTE ON FUNCTION public.is_school_staff(UUID) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.is_school_staff(UUID) TO authenticated, service_role;

REVOKE EXECUTE ON FUNCTION public.has_permission(UUID, TEXT) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.has_permission(UUID, TEXT) TO authenticated, service_role;

-- Policies for custom_roles
CREATE POLICY "Staff can view roles"
  ON public.custom_roles FOR SELECT TO authenticated
  USING (public.is_school_staff(auth.uid()));

CREATE POLICY "Staff managers can insert roles"
  ON public.custom_roles FOR INSERT TO authenticated
  WITH CHECK (public.has_permission(auth.uid(), 'manage_staff'));

CREATE POLICY "Staff managers can update roles"
  ON public.custom_roles FOR UPDATE TO authenticated
  USING (public.has_permission(auth.uid(), 'manage_staff'))
  WITH CHECK (public.has_permission(auth.uid(), 'manage_staff'));

CREATE POLICY "Staff managers can delete non-system roles"
  ON public.custom_roles FOR DELETE TO authenticated
  USING (public.has_permission(auth.uid(), 'manage_staff') AND NOT is_system);

-- Policies for profiles
CREATE POLICY "Users can view own profile or staff managers can view all"
  ON public.profiles FOR SELECT TO authenticated
  USING (id = auth.uid() OR public.has_permission(auth.uid(), 'manage_staff'));

CREATE POLICY "Users can update own profile"
  ON public.profiles FOR UPDATE TO authenticated
  USING (id = auth.uid())
  WITH CHECK (id = auth.uid());

-- Policies for user_roles
CREATE POLICY "Users can view own role or staff managers can view all"
  ON public.user_roles FOR SELECT TO authenticated
  USING (user_id = auth.uid() OR public.has_permission(auth.uid(), 'manage_staff'));

CREATE POLICY "Staff managers can insert user roles"
  ON public.user_roles FOR INSERT TO authenticated
  WITH CHECK (public.has_permission(auth.uid(), 'manage_staff'));

CREATE POLICY "Staff managers can update user roles"
  ON public.user_roles FOR UPDATE TO authenticated
  USING (public.has_permission(auth.uid(), 'manage_staff'))
  WITH CHECK (public.has_permission(auth.uid(), 'manage_staff'));

CREATE POLICY "Staff managers can delete user roles"
  ON public.user_roles FOR DELETE TO authenticated
  USING (public.has_permission(auth.uid(), 'manage_staff'));

-- 5. Staff Directory
CREATE TABLE public.staff (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  title TEXT NOT NULL DEFAULT '',
  name TEXT NOT NULL,
  email TEXT UNIQUE,
  role_id UUID NOT NULL REFERENCES public.custom_roles(id) ON DELETE RESTRICT,
  user_id UUID UNIQUE REFERENCES public.profiles(id) ON DELETE SET NULL,
  is_generated BOOLEAN NOT NULL DEFAULT false,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.staff TO authenticated;
GRANT ALL ON public.staff TO service_role;
ALTER TABLE public.staff ENABLE ROW LEVEL SECURITY;

ALTER TABLE public.profiles
  ADD CONSTRAINT profiles_staff_id_fkey
  FOREIGN KEY (staff_id) REFERENCES public.staff(id) ON DELETE SET NULL;

CREATE POLICY "School staff can view staff directory"
  ON public.staff FOR SELECT TO authenticated
  USING (public.is_school_staff(auth.uid()));

CREATE POLICY "Staff managers can insert staff"
  ON public.staff FOR INSERT TO authenticated
  WITH CHECK (public.has_permission(auth.uid(), 'manage_staff'));

CREATE POLICY "Staff managers can update staff"
  ON public.staff FOR UPDATE TO authenticated
  USING (public.has_permission(auth.uid(), 'manage_staff'))
  WITH CHECK (public.has_permission(auth.uid(), 'manage_staff'));

CREATE POLICY "Staff managers can delete staff"
  ON public.staff FOR DELETE TO authenticated
  USING (public.has_permission(auth.uid(), 'manage_staff'));

-- Keep user_roles in sync whenever a linked staff record's role changes
CREATE OR REPLACE FUNCTION public.sync_staff_role_to_user_roles()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF NEW.user_id IS NOT NULL AND (TG_OP = 'INSERT' OR NEW.role_id IS DISTINCT FROM OLD.role_id) THEN
    DELETE FROM public.user_roles WHERE user_id = NEW.user_id;
    INSERT INTO public.user_roles (user_id, role_id)
    VALUES (NEW.user_id, NEW.role_id)
    ON CONFLICT (user_id, role_id) DO NOTHING;
  END IF;
  RETURN NEW;
END;
$$;

CREATE TRIGGER trg_sync_staff_role
  AFTER INSERT OR UPDATE OF role_id, user_id ON public.staff
  FOR EACH ROW
  EXECUTE FUNCTION public.sync_staff_role_to_user_roles();

-- 6. Class Assignments
CREATE TABLE public.class_assignments (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  staff_id UUID NOT NULL REFERENCES public.staff(id) ON DELETE CASCADE,
  class_id TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (staff_id, class_id)
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.class_assignments TO authenticated;
GRANT ALL ON public.class_assignments TO service_role;
ALTER TABLE public.class_assignments ENABLE ROW LEVEL SECURITY;

CREATE POLICY "School staff can view class assignments"
  ON public.class_assignments FOR SELECT TO authenticated
  USING (public.is_school_staff(auth.uid()));

CREATE POLICY "Staff managers can insert class assignments"
  ON public.class_assignments FOR INSERT TO authenticated
  WITH CHECK (public.has_permission(auth.uid(), 'manage_staff'));

CREATE POLICY "Staff managers can update class assignments"
  ON public.class_assignments FOR UPDATE TO authenticated
  USING (public.has_permission(auth.uid(), 'manage_staff'))
  WITH CHECK (public.has_permission(auth.uid(), 'manage_staff'));

CREATE POLICY "Staff managers can delete class assignments"
  ON public.class_assignments FOR DELETE TO authenticated
  USING (public.has_permission(auth.uid(), 'manage_staff'));

-- 7. School Settings
CREATE TABLE public.school_settings (
  id INT PRIMARY KEY DEFAULT 1 CHECK (id = 1),
  school_name TEXT NOT NULL DEFAULT 'Hargrave Secondary School',
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
GRANT SELECT, UPDATE ON public.school_settings TO authenticated;
GRANT ALL ON public.school_settings TO service_role;
ALTER TABLE public.school_settings ENABLE ROW LEVEL SECURITY;

CREATE POLICY "School staff can view school settings"
  ON public.school_settings FOR SELECT TO authenticated
  USING (public.is_school_staff(auth.uid()));

CREATE POLICY "Staff managers can update school settings"
  ON public.school_settings FOR UPDATE TO authenticated
  USING (public.has_permission(auth.uid(), 'manage_staff'))
  WITH CHECK (public.has_permission(auth.uid(), 'manage_staff'));

-- 8. Behaviour Policy Types
CREATE TABLE public.behaviour_types (
  id TEXT PRIMARY KEY,
  label TEXT NOT NULL,
  polarity TEXT NOT NULL CHECK (polarity IN ('positive', 'negative')),
  points INT NOT NULL,
  icon TEXT NOT NULL DEFAULT 'star',
  triggers_detention BOOLEAN NOT NULL DEFAULT false,
  sort_order INT NOT NULL DEFAULT 100,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.behaviour_types TO authenticated;
GRANT ALL ON public.behaviour_types TO service_role;
ALTER TABLE public.behaviour_types ENABLE ROW LEVEL SECURITY;

CREATE POLICY "School staff can view behaviour types"
  ON public.behaviour_types FOR SELECT TO authenticated
  USING (public.is_school_staff(auth.uid()));

CREATE POLICY "Policy managers can insert behaviour types"
  ON public.behaviour_types FOR INSERT TO authenticated
  WITH CHECK (public.has_permission(auth.uid(), 'manage_policy'));

CREATE POLICY "Policy managers can update behaviour types"
  ON public.behaviour_types FOR UPDATE TO authenticated
  USING (public.has_permission(auth.uid(), 'manage_policy'))
  WITH CHECK (public.has_permission(auth.uid(), 'manage_policy'));

CREATE POLICY "Policy managers can delete behaviour types"
  ON public.behaviour_types FOR DELETE TO authenticated
  USING (public.has_permission(auth.uid(), 'manage_policy'));

-- 9. Shared Behaviour Events (with award notes & auto-rule tracking)
CREATE TABLE public.behaviour_events (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  pupil_id TEXT NOT NULL,
  class_id TEXT NOT NULL,
  class_code TEXT NOT NULL,
  room TEXT NOT NULL,
  teacher_name TEXT NOT NULL,
  teacher_user_id UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  behaviour_id TEXT NOT NULL,
  behaviour_label TEXT NOT NULL,
  polarity TEXT NOT NULL CHECK (polarity IN ('positive', 'negative')),
  points INT NOT NULL,
  is_detention BOOLEAN NOT NULL DEFAULT false,
  note TEXT,
  auto_rule_name TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX idx_behaviour_events_created_at ON public.behaviour_events (created_at DESC);
CREATE INDEX idx_behaviour_events_pupil_id ON public.behaviour_events (pupil_id);
GRANT SELECT, INSERT, DELETE ON public.behaviour_events TO authenticated;
GRANT ALL ON public.behaviour_events TO service_role;
ALTER TABLE public.behaviour_events ENABLE ROW LEVEL SECURITY;

CREATE POLICY "School staff can view behaviour events"
  ON public.behaviour_events FOR SELECT TO authenticated
  USING (public.is_school_staff(auth.uid()));

CREATE POLICY "School staff can insert behaviour events"
  ON public.behaviour_events FOR INSERT TO authenticated
  WITH CHECK (public.is_school_staff(auth.uid()));

CREATE POLICY "Policy managers can delete behaviour events"
  ON public.behaviour_events FOR DELETE TO authenticated
  USING (public.has_permission(auth.uid(), 'manage_policy'));

-- 10. Pupil Notes (Safeguarding gated by view_safeguarding permission)
CREATE TABLE public.pupil_notes (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  pupil_id TEXT NOT NULL,
  author_name TEXT NOT NULL,
  author_user_id UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  category TEXT NOT NULL CHECK (category IN ('Pastoral', 'Safeguarding', 'SEN', 'Academic', 'Parent Contact')),
  text TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX idx_pupil_notes_pupil_id ON public.pupil_notes (pupil_id);
GRANT SELECT, INSERT, DELETE ON public.pupil_notes TO authenticated;
GRANT ALL ON public.pupil_notes TO service_role;
ALTER TABLE public.pupil_notes ENABLE ROW LEVEL SECURITY;

CREATE POLICY "School staff can view permitted pupil notes"
  ON public.pupil_notes FOR SELECT TO authenticated
  USING (
    public.is_school_staff(auth.uid())
    AND (category <> 'Safeguarding' OR public.has_permission(auth.uid(), 'view_safeguarding'))
  );

CREATE POLICY "School staff can insert pupil notes"
  ON public.pupil_notes FOR INSERT TO authenticated
  WITH CHECK (public.is_school_staff(auth.uid()));

CREATE POLICY "Authors or staff managers can delete pupil notes"
  ON public.pupil_notes FOR DELETE TO authenticated
  USING (author_user_id = auth.uid() OR public.has_permission(auth.uid(), 'manage_staff'));

-- 11. Follow-up Rules ("if X is given, also give Y")
CREATE TABLE public.follow_up_rules (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL,
  active BOOLEAN NOT NULL DEFAULT true,
  trigger_behaviour_id TEXT NOT NULL,
  threshold_count INT NOT NULL DEFAULT 1 CHECK (threshold_count >= 1),
  within_days INT NOT NULL DEFAULT 1 CHECK (within_days >= 1),
  action_type TEXT NOT NULL CHECK (action_type IN ('behaviour', 'detention', 'extra_points')),
  action_behaviour_id TEXT,
  action_points INT NOT NULL DEFAULT 0,
  action_label TEXT,
  notify_staff_id UUID REFERENCES public.staff(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.follow_up_rules TO authenticated;
GRANT ALL ON public.follow_up_rules TO service_role;
ALTER TABLE public.follow_up_rules ENABLE ROW LEVEL SECURITY;

CREATE POLICY "School staff can view follow-up rules"
  ON public.follow_up_rules FOR SELECT TO authenticated
  USING (public.is_school_staff(auth.uid()));

CREATE POLICY "Rule managers can insert follow-up rules"
  ON public.follow_up_rules FOR INSERT TO authenticated
  WITH CHECK (public.has_permission(auth.uid(), 'manage_rules'));

CREATE POLICY "Rule managers can update follow-up rules"
  ON public.follow_up_rules FOR UPDATE TO authenticated
  USING (public.has_permission(auth.uid(), 'manage_rules'))
  WITH CHECK (public.has_permission(auth.uid(), 'manage_rules'));

CREATE POLICY "Rule managers can delete follow-up rules"
  ON public.follow_up_rules FOR DELETE TO authenticated
  USING (public.has_permission(auth.uid(), 'manage_rules'));

-- 12. Intelligence Rules
CREATE TABLE public.intelligence_rules (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  active BOOLEAN NOT NULL DEFAULT true,
  threshold_count INT NOT NULL DEFAULT 1,
  polarity TEXT NOT NULL CHECK (polarity IN ('positive', 'negative')),
  within_value INT NOT NULL DEFAULT 1,
  within_unit TEXT NOT NULL CHECK (within_unit IN ('days', 'weeks')),
  condition_type TEXT NOT NULL CHECK (condition_type IN ('all', 'behaviour', 'year', 'monitoring')),
  condition_value TEXT NOT NULL DEFAULT '',
  actions JSONB NOT NULL DEFAULT '{}'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.intelligence_rules TO authenticated;
GRANT ALL ON public.intelligence_rules TO service_role;
ALTER TABLE public.intelligence_rules ENABLE ROW LEVEL SECURITY;

CREATE POLICY "School staff can view intelligence rules"
  ON public.intelligence_rules FOR SELECT TO authenticated
  USING (public.is_school_staff(auth.uid()));

CREATE POLICY "Rule managers can insert intelligence rules"
  ON public.intelligence_rules FOR INSERT TO authenticated
  WITH CHECK (public.has_permission(auth.uid(), 'manage_rules'));

CREATE POLICY "Rule managers can update intelligence rules"
  ON public.intelligence_rules FOR UPDATE TO authenticated
  USING (public.has_permission(auth.uid(), 'manage_rules'))
  WITH CHECK (public.has_permission(auth.uid(), 'manage_rules'));

CREATE POLICY "Rule managers can delete intelligence rules"
  ON public.intelligence_rules FOR DELETE TO authenticated
  USING (public.has_permission(auth.uid(), 'manage_rules'));

-- 13. Intelligence Alerts
CREATE TABLE public.intelligence_alerts (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  rule_id TEXT NOT NULL,
  rule_name TEXT NOT NULL,
  pupil_id TEXT NOT NULL,
  summary TEXT NOT NULL,
  informed_staff TEXT NOT NULL,
  read BOOLEAN NOT NULL DEFAULT false,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX idx_intelligence_alerts_created_at ON public.intelligence_alerts (created_at DESC);
GRANT SELECT, INSERT, UPDATE ON public.intelligence_alerts TO authenticated;
GRANT ALL ON public.intelligence_alerts TO service_role;
ALTER TABLE public.intelligence_alerts ENABLE ROW LEVEL SECURITY;

CREATE POLICY "School staff can view intelligence alerts"
  ON public.intelligence_alerts FOR SELECT TO authenticated
  USING (public.is_school_staff(auth.uid()));

CREATE POLICY "School staff can insert intelligence alerts"
  ON public.intelligence_alerts FOR INSERT TO authenticated
  WITH CHECK (public.is_school_staff(auth.uid()));

CREATE POLICY "School staff can update intelligence alerts"
  ON public.intelligence_alerts FOR UPDATE TO authenticated
  USING (public.is_school_staff(auth.uid()))
  WITH CHECK (public.is_school_staff(auth.uid()));

-- 14. Seed Built-In Roles, School Settings, Behaviour Types, Intelligence Rules, and 20 Generated Staff
INSERT INTO public.custom_roles (slug, name, permissions, is_system) VALUES
(
  'pastoral_lead',
  'Pastoral Lead',
  '{
    "view_all_classes": true,
    "view_analytics": true,
    "manage_policy": true,
    "manage_staff": true,
    "manage_rules": true,
    "view_safeguarding": true
  }'::jsonb,
  true
),
(
  'teacher',
  'Teacher',
  '{
    "view_all_classes": false,
    "view_analytics": false,
    "manage_policy": false,
    "manage_staff": false,
    "manage_rules": false,
    "view_safeguarding": false
  }'::jsonb,
  true
);

INSERT INTO public.school_settings (id, school_name)
VALUES (1, 'Hargrave Secondary School');

INSERT INTO public.behaviour_types (id, label, polarity, points, icon, triggers_detention, sort_order) VALUES
('pos-teamwork', 'Teamwork', 'positive', 1, 'teamwork', false, 1),
('pos-progress', 'Good progress', 'positive', 1, 'progress', false, 2),
('pos-thinking', 'Quick Thinking', 'positive', 1, 'thinking', false, 3),
('pos-creativity', 'Creativity', 'positive', 1, 'creativity', false, 4),
('pos-motivation', 'Self Motivation', 'positive', 1, 'motivation', false, 5),
('pos-ontask', 'On Task', 'positive', 1, 'ontask', false, 6),
('pos-helping', 'Helping Others', 'positive', 1, 'helping', false, 7),
('pos-caring', 'Caring', 'positive', 1, 'caring', false, 8),
('pos-retaining', 'Retaining', 'positive', 1, 'retaining', false, 9),
('pos-strength', 'Strength', 'positive', 2, 'strength', false, 10),
('pos-good', 'Good', 'positive', 1, 'good', false, 11),
('pos-star', 'Star Student', 'positive', 3, 'star', false, 12),
('neg-general', 'General', 'negative', -1, 'general', false, 21),
('neg-refusing', 'Refusing', 'negative', -1, 'refusing', false, 22),
('neg-shouting', 'Shouting Out', 'negative', -1, 'shouting', false, 23),
('neg-rowdy', 'Rowdy', 'negative', -2, 'rowdy', false, 24),
('neg-outofseat', 'Out Of Seat', 'negative', -1, 'outofseat', false, 25),
('neg-talking', 'Talking', 'negative', -1, 'talking', false, 26),
('neg-disruption', 'Disruption', 'negative', -2, 'disruption', false, 27),
('neg-defiance', 'Defiance', 'negative', -2, 'defiance', false, 28),
('neg-bullying', 'Bullying', 'negative', -5, 'bullying', true, 29),
('neg-detention', 'Detention', 'negative', -1, 'detention', true, 30);

INSERT INTO public.intelligence_rules (id, name, active, threshold_count, polarity, within_value, within_unit, condition_type, condition_value, actions) VALUES
('rule-bullying', 'Bullying', true, 1, 'negative', 1, 'days', 'behaviour', 'Bullying', '{"displayInFeed":true,"informStaff":"Mr M. White (Pastoral Lead), Mrs K. Asher","giveDetention":true,"extraPoints":-20}'::jsonb),
('rule-monitoring', 'Pupils on behaviour monitoring', true, 2, 'negative', 1, 'days', 'monitoring', 'Pastoral Monitoring Cohort', '{"displayInFeed":true,"informStaff":"Mr M. White (Pastoral Lead), Mrs D. Asher","giveDetention":false,"extraPoints":0}'::jsonb),
('rule-year9', 'Year 9 Escalation', true, 5, 'negative', 1, 'days', 'year', '9', '{"displayInFeed":true,"informStaff":"Mr M. White (Pastoral Lead), Head of Year 9","giveDetention":true,"extraPoints":0}'::jsonb),
('rule-certificate', 'Certificate Milestone', true, 50, 'positive', 1, 'weeks', 'all', 'All pupils', '{"displayInFeed":true,"informStaff":"Form Tutor, Mr M. White (Pastoral Lead)","giveDetention":false,"extraPoints":5}'::jsonb);

-- Seed 20 generated Hargrave teachers & their 120 class/form assignments
DO $$
DECLARE
  v_pastoral_role UUID;
  v_teacher_role UUID;
  v_staff_id UUID;
BEGIN
  SELECT id INTO v_pastoral_role FROM public.custom_roles WHERE slug = 'pastoral_lead';
  SELECT id INTO v_teacher_role FROM public.custom_roles WHERE slug = 'teacher';

  INSERT INTO public.staff (title, name, email, role_id, is_generated) VALUES ('Mrs', 'K Asher', 'k.asher@hargrave.school', v_teacher_role, true) RETURNING id INTO v_staff_id;
  INSERT INTO public.class_assignments (staff_id, class_id) SELECT v_staff_id, unnest(ARRAY['form-7A','cls-7-en-2','cls-8-re-1','cls-9-fr-2','cls-10-ge-1','cls-11-en-2']);

  INSERT INTO public.staff (title, name, email, role_id, is_generated) VALUES ('Ms', 'L Thornton', 'l.thornton@hargrave.school', v_teacher_role, true) RETURNING id INTO v_staff_id;
  INSERT INTO public.class_assignments (staff_id, class_id) SELECT v_staff_id, unnest(ARRAY['form-7B','cls-7-sc-1','cls-8-re-2','cls-10-ge-2','cls-11-sc-1']);

  INSERT INTO public.staff (title, name, email, role_id, is_generated) VALUES ('Mr', 'A Patel', 'a.patel@hargrave.school', v_teacher_role, true) RETURNING id INTO v_staff_id;
  INSERT INTO public.class_assignments (staff_id, class_id) SELECT v_staff_id, unnest(ARRAY['form-7C','cls-7-sc-2','cls-8-ma-1','cls-10-co-1','cls-11-sc-2']);

  INSERT INTO public.staff (title, name, email, role_id, is_generated) VALUES ('Miss', 'S Bennett', 's.bennett@hargrave.school', v_teacher_role, true) RETURNING id INTO v_staff_id;
  INSERT INTO public.class_assignments (staff_id, class_id) SELECT v_staff_id, unnest(ARRAY['form-7D','form-8A','cls-7-hi-1','cls-8-ma-2','cls-10-co-2','cls-11-hi-1']);

  INSERT INTO public.staff (title, name, email, role_id, is_generated) VALUES ('Mr', 'R Gallagher', 'r.gallagher@hargrave.school', v_teacher_role, true) RETURNING id INTO v_staff_id;
  INSERT INTO public.class_assignments (staff_id, class_id) SELECT v_staff_id, unnest(ARRAY['form-7E','form-8B','cls-7-hi-2','cls-8-en-1','cls-10-fr-1','cls-11-hi-2']);

  INSERT INTO public.staff (title, name, email, role_id, is_generated) VALUES ('Mrs', 'H Davies', 'h.davies@hargrave.school', v_teacher_role, true) RETURNING id INTO v_staff_id;
  INSERT INTO public.class_assignments (staff_id, class_id) SELECT v_staff_id, unnest(ARRAY['form-7F','form-8C','cls-7-ge-1','cls-8-en-2','cls-10-fr-2','cls-11-ge-1']);

  INSERT INTO public.staff (title, name, email, role_id, is_generated) VALUES ('Mr', 'J Okafor', 'j.okafor@hargrave.school', v_teacher_role, true) RETURNING id INTO v_staff_id;
  INSERT INTO public.class_assignments (staff_id, class_id) SELECT v_staff_id, unnest(ARRAY['form-7G','form-8D','form-9A','cls-7-ge-2','cls-8-sc-1','cls-9-re-2','cls-11-ge-2']);

  INSERT INTO public.staff (title, name, email, role_id, is_generated) VALUES ('Ms', 'C Murray', 'c.murray@hargrave.school', v_teacher_role, true) RETURNING id INTO v_staff_id;
  INSERT INTO public.class_assignments (staff_id, class_id) SELECT v_staff_id, unnest(ARRAY['form-7H','form-8E','form-9B','cls-7-co-1','cls-8-sc-2','cls-9-ma-1','cls-11-co-1']);

  INSERT INTO public.staff (title, name, email, role_id, is_generated) VALUES ('Dr', 'P Reynolds', 'p.reynolds@hargrave.school', v_teacher_role, true) RETURNING id INTO v_staff_id;
  INSERT INTO public.class_assignments (staff_id, class_id) SELECT v_staff_id, unnest(ARRAY['form-8F','form-9C','cls-7-co-2','cls-8-hi-1','cls-9-ma-2','cls-11-co-2']);

  INSERT INTO public.staff (title, name, email, role_id, is_generated) VALUES ('Mr', 'T Henderson', 't.henderson@hargrave.school', v_teacher_role, true) RETURNING id INTO v_staff_id;
  INSERT INTO public.class_assignments (staff_id, class_id) SELECT v_staff_id, unnest(ARRAY['form-8G','form-9D','form-10A','cls-7-fr-1','cls-8-hi-2','cls-9-en-1','cls-11-fr-1']);

  INSERT INTO public.staff (title, name, email, role_id, is_generated) VALUES ('Mrs', 'E Brooks', 'e.brooks@hargrave.school', v_teacher_role, true) RETURNING id INTO v_staff_id;
  INSERT INTO public.class_assignments (staff_id, class_id) SELECT v_staff_id, unnest(ARRAY['form-8H','form-9E','form-10B','cls-7-fr-2','cls-8-ge-1','cls-9-en-2','cls-10-re-1','cls-11-fr-2']);

  INSERT INTO public.staff (title, name, email, role_id, is_generated) VALUES ('Miss', 'F Hussain', 'f.hussain@hargrave.school', v_teacher_role, true) RETURNING id INTO v_staff_id;
  INSERT INTO public.class_assignments (staff_id, class_id) SELECT v_staff_id, unnest(ARRAY['form-9F','form-10C','cls-8-ge-2','cls-10-re-2']);

  INSERT INTO public.staff (title, name, email, role_id, is_generated) VALUES ('Mr', 'G McAllister', 'g.mcallister@hargrave.school', v_teacher_role, true) RETURNING id INTO v_staff_id;
  INSERT INTO public.class_assignments (staff_id, class_id) SELECT v_staff_id, unnest(ARRAY['form-9G','form-10D','form-11A','cls-8-co-1','cls-9-sc-2','cls-10-ma-1']);

  INSERT INTO public.staff (title, name, email, role_id, is_generated) VALUES ('Mrs', 'N Clarke', 'n.clarke@hargrave.school', v_teacher_role, true) RETURNING id INTO v_staff_id;
  INSERT INTO public.class_assignments (staff_id, class_id) SELECT v_staff_id, unnest(ARRAY['form-9H','form-10E','form-11B','cls-8-co-2','cls-9-hi-1','cls-10-ma-2']);

  INSERT INTO public.staff (title, name, email, role_id, is_generated) VALUES ('Mr', 'B Shaw', 'b.shaw@hargrave.school', v_teacher_role, true) RETURNING id INTO v_staff_id;
  INSERT INTO public.class_assignments (staff_id, class_id) SELECT v_staff_id, unnest(ARRAY['form-10F','form-11C','cls-8-fr-1','cls-9-hi-2','cls-10-en-1']);

  INSERT INTO public.staff (title, name, email, role_id, is_generated) VALUES ('Ms', 'R Price', 'r.price@hargrave.school', v_teacher_role, true) RETURNING id INTO v_staff_id;
  INSERT INTO public.class_assignments (staff_id, class_id) SELECT v_staff_id, unnest(ARRAY['form-10G','form-11D','cls-7-re-1','cls-8-fr-2','cls-9-ge-1','cls-10-en-2','cls-11-re-1']);

  INSERT INTO public.staff (title, name, email, role_id, is_generated) VALUES ('Mr', 'L Fletcher', 'l.fletcher@hargrave.school', v_teacher_role, true) RETURNING id INTO v_staff_id;
  INSERT INTO public.class_assignments (staff_id, class_id) SELECT v_staff_id, unnest(ARRAY['form-10H','form-11E','cls-7-re-2','cls-9-ge-2','cls-10-sc-1','cls-11-re-2']);

  INSERT INTO public.staff (title, name, email, role_id, is_generated) VALUES ('Mrs', 'J Armstrong', 'j.armstrong@hargrave.school', v_teacher_role, true) RETURNING id INTO v_staff_id;
  INSERT INTO public.class_assignments (staff_id, class_id) SELECT v_staff_id, unnest(ARRAY['form-11F','cls-7-ma-1','cls-9-co-1','cls-10-sc-2','cls-11-ma-1']);

  INSERT INTO public.staff (title, name, email, role_id, is_generated) VALUES ('Mr', 'M White', 'm.white@hargrave.school', v_pastoral_role, true) RETURNING id INTO v_staff_id;
  INSERT INTO public.class_assignments (staff_id, class_id) SELECT v_staff_id, unnest(ARRAY['form-11G','cls-7-ma-2','cls-9-co-2','cls-10-hi-1','cls-11-ma-2']);

  INSERT INTO public.staff (title, name, email, role_id, is_generated) VALUES ('Mr', 'D Wilson', 'd.wilson@hargrave.school', v_teacher_role, true) RETURNING id INTO v_staff_id;
  INSERT INTO public.class_assignments (staff_id, class_id) SELECT v_staff_id, unnest(ARRAY['form-11H','cls-7-en-1','cls-9-re-1','cls-9-sc-1','cls-9-fr-1','cls-10-hi-2','cls-11-en-1']);
END $$;

-- 15. Signup trigger: create profile, link matching staff record by email (or create staff + assign first account Pastoral Lead)
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_email TEXT := lower(COALESCE(NEW.email, ''));
  v_title TEXT := COALESCE(NEW.raw_user_meta_data ->> 'title', '');
  v_display_name TEXT := NULLIF(trim(COALESCE(NEW.raw_user_meta_data ->> 'display_name', '')), '');
  v_matched_staff RECORD;
  v_pastoral_role UUID;
  v_teacher_role UUID;
  v_has_pastoral BOOLEAN;
  v_assigned_role UUID;
  v_new_staff_id UUID;
BEGIN
  IF v_display_name IS NULL THEN
    v_display_name := COALESCE(NULLIF(split_part(v_email, '@', 1), ''), 'Staff Member');
  END IF;

  INSERT INTO public.profiles (id, display_name, title, email)
  VALUES (NEW.id, v_display_name, v_title, v_email)
  ON CONFLICT (id) DO NOTHING;

  -- Serialize first-admin bootstrap & staff email matching
  PERFORM pg_advisory_xact_lock(918273645);

  SELECT id INTO v_pastoral_role FROM public.custom_roles WHERE slug = 'pastoral_lead';
  SELECT id INTO v_teacher_role FROM public.custom_roles WHERE slug = 'teacher';

  SELECT id, role_id INTO v_matched_staff
  FROM public.staff
  WHERE lower(email) = v_email AND user_id IS NULL
  LIMIT 1;

  IF v_matched_staff.id IS NOT NULL THEN
    UPDATE public.staff
    SET user_id = NEW.id
    WHERE id = v_matched_staff.id;

    UPDATE public.profiles
    SET staff_id = v_matched_staff.id
    WHERE id = NEW.id;

    INSERT INTO public.user_roles (user_id, role_id)
    VALUES (NEW.id, v_matched_staff.role_id)
    ON CONFLICT (user_id, role_id) DO NOTHING;
  ELSE
    SELECT EXISTS (
      SELECT 1 FROM public.user_roles WHERE role_id = v_pastoral_role
    ) INTO v_has_pastoral;

    IF NOT v_has_pastoral THEN
      v_assigned_role := v_pastoral_role;
    ELSE
      v_assigned_role := v_teacher_role;
    END IF;

    INSERT INTO public.staff (title, name, email, role_id, user_id, is_generated)
    VALUES (v_title, v_display_name, v_email, v_assigned_role, NEW.id, false)
    RETURNING id INTO v_new_staff_id;

    UPDATE public.profiles
    SET staff_id = v_new_staff_id
    WHERE id = NEW.id;

    -- Give the first Pastoral Lead starter classes so "My classes" is immediately populated
    IF NOT v_has_pastoral THEN
      INSERT INTO public.class_assignments (staff_id, class_id)
      VALUES
        (v_new_staff_id, 'cls-9-re-1'),
        (v_new_staff_id, 'form-9C'),
        (v_new_staff_id, 'cls-9-co-2'),
        (v_new_staff_id, 'cls-10-hi-1'),
        (v_new_staff_id, 'cls-7-ma-2')
      ON CONFLICT DO NOTHING;
    END IF;

    INSERT INTO public.user_roles (user_id, role_id)
    VALUES (NEW.id, v_assigned_role)
    ON CONFLICT (user_id, role_id) DO NOTHING;
  END IF;

  RETURN NEW;
END;
$$;

CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW
  EXECUTE FUNCTION public.handle_new_user();
