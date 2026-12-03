# Staff logins, award notes, custom roles/teachers and follow-up rules

## 1. Note after every award
- Clicking a positive or negative tile no longer closes the window straight away. A "Add a note" step opens with the chosen behaviour, a note box, and "Save" or "Skip".
- The note is stored on the behaviour event and appears in the Activity feed and the Pupil Report, as it does in ClassCharts.
- Awarding several pupils at once works the same way: one note shared by all of them.

## 2. Login window and "My classes"
- A ClassCharts-style sign-in page (logo, email, password, "Forgotten password?") appears before anything else. Signed-out visitors cannot see any page.
- Sign-up asks for name, email and password. The first account becomes the Pastoral Lead (admin). Later accounts start as Teacher.
- After sign-in, the home page opens on **My classes**, which shows the classes assigned to that staff member, with an "All classes" tab for staff whose role allows whole-school access.
- The top bar shows the signed-in name and role and has a Sign out button.
- There is a password reset page.

## 3. Custom roles
- Settings → Roles: create, rename and delete roles (for example Head of Year, SENCo or Form Tutor), each with permissions you can switch on or off: view all classes, view analytics, manage behaviour policy, manage staff, manage rules, and view safeguarding notes.
- Built-in roles: Pastoral Lead (all permissions, cannot be deleted) and Teacher.

## 4. Custom teachers
- Settings → Staff: add teachers (name, title, email, role), edit them, remove them, and assign them to classes and forms.
- Generated teachers become editable staff records. When a teacher signs up with a matching email, they are linked to that record and see their classes.

## 5. Follow-up rules ("if X is given, also give Y")
- Settings → Behaviour rules: "When **[behaviour]** is given → also give **[behaviour / detention / extra points]**", with an optional "only after N times within X days" condition, on/off switch, and an optional staff member to notify.
- Each rule runs straight away when its behaviour is awarded, and the extra event shows in the feed as "Automatic (rule name)". Rules cannot trigger other rules, which prevents loops.
- The existing Intelligence Events rules stay. This adds direct behaviour-to-behaviour links.

## 6. Settings area
- A new Settings page in the top bar holds the Roles, Staff, Behaviour rules and Behaviour policy tabs. Only staff whose role allows each tab can see it.

## Technical details
- Enable Lovable Cloud. Email/password sign-in, with sign-in to a protected layout route (`_authenticated`) and `/login` plus `/reset-password` as public routes.
- Tables (each with GRANTs and RLS):
  - `profiles` (id → auth.users, display_name, title, staff_id)
  - `custom_roles` (id, name, permissions jsonb, is_system)
  - `staff_role_assignments` (user_id, role_id); roles are kept separate from profiles
  - `staff` (id, name, title, email, role_id, user_id nullable)
  - `class_assignments` (staff_id, class_id)
  - `behaviour_events` (shared across staff, with a note column)
  - `follow_up_rules` (trigger_behaviour_id, action type/value, threshold, window, active, notify_staff_id)
- A security-definer `has_permission(uid, perm)` function is used in the policies. A trigger creates the profile and gives the first user the Pastoral Lead role.
- The 1,200 generated pupils and classes stay generated in code, so the roster stays deterministic. Shared, changeable data (events, notes, staff, roles, rules and assignments) moves to the database so all staff see the same data. Seating tweaks stay in the browser for now.
- Follow-up rule logic sits in a pure function in `src/lib`, with unit tests (trigger fires, threshold respected, no chaining).

## Optional ideas
- Move seating plans and pupil notes to the database too, so they are shared.
- Add a "Staff" filter to the Activity feed.
