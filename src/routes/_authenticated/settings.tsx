import { useMemo, useState, type FormEvent } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { BookOpenCheck, Plus, Save, Settings2, ShieldCheck, Trash2, UserPlus, UsersRound } from "lucide-react";
import { toast } from "sonner";
import { useClassCharts } from "@/context/ClassChartsContext";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import type {
  BehaviourPolarity,
  CustomRole,
  FollowUpActionType,
  FollowUpRule,
  RolePermissionKey,
  RolePermissions,
  StaffMember,
} from "@/types/classcharts";

export const Route = createFileRoute("/_authenticated/settings")({
  head: () => ({
    meta: [
      { title: "School Settings · Hargrave Secondary School" },
      { name: "description", content: "Manage Hargrave staff accounts, roles, class assignments, behaviour policy and automatic follow-up rules." },
      { property: "og:title", content: "School Settings · Hargrave Secondary School" },
      { property: "og:description", content: "Manage Hargrave staff accounts, roles, class assignments, behaviour policy and automatic follow-up rules." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: SettingsPage,
});

const PERMISSION_LABELS: Array<{ key: RolePermissionKey; label: string; description: string }> = [
  { key: "view_all_classes", label: "View all classes", description: "Open every form and subject class, not only assigned classes." },
  { key: "view_analytics", label: "View analytics", description: "Open whole-school behaviour analytics and exports." },
  { key: "manage_policy", label: "Manage behaviour policy", description: "Add and remove positive and negative behaviour types." },
  { key: "manage_staff", label: "Manage staff", description: "Edit roles, teachers, class assignments and school details." },
  { key: "manage_rules", label: "Manage rules", description: "Create follow-up rules and Intelligence Events." },
  { key: "view_safeguarding", label: "View safeguarding notes", description: "Read notes in the restricted Safeguarding category." },
];

function blankPermissions(): RolePermissions {
  return {
    view_all_classes: false,
    view_analytics: false,
    manage_policy: false,
    manage_staff: false,
    manage_rules: false,
    view_safeguarding: false,
  };
}

function SettingsPage() {
  const { can } = useClassCharts();
  const canManageStaff = can("manage_staff");
  const canManageRules = can("manage_rules");
  const canManagePolicy = can("manage_policy");
  const initialTab = canManageStaff ? "roles" : canManageRules ? "rules" : "policy";

  if (!canManageStaff && !canManageRules && !canManagePolicy) {
    return <main className="mx-auto max-w-2xl px-4 py-16 text-center"><h1 className="cc-heading text-3xl">Settings unavailable</h1><p className="mt-2 text-sm text-muted-foreground">Your role does not include school settings permissions.</p></main>;
  }

  return (
    <main className="mx-auto max-w-7xl px-4 py-6 font-sans">
      <div className="border-b border-border pb-4">
        <h1 className="cc-heading text-3xl font-bold">School Settings</h1>
        <p className="mt-1 text-sm text-muted-foreground">Manage staff access, behaviour policy and automatic follow-ups for Hargrave Secondary School.</p>
      </div>
      <Tabs defaultValue={initialTab} className="mt-5">
        <TabsList className="flex h-auto w-full flex-wrap justify-start gap-1 bg-cc-surface p-1">
          {canManageStaff && <TabsTrigger value="roles">Roles</TabsTrigger>}
          {canManageStaff && <TabsTrigger value="staff">Staff & classes</TabsTrigger>}
          {canManageRules && <TabsTrigger value="rules">Behaviour rules</TabsTrigger>}
          {canManagePolicy && <TabsTrigger value="policy">Behaviour policy</TabsTrigger>}
          {canManageStaff && <TabsTrigger value="school">School details</TabsTrigger>}
        </TabsList>
        {canManageStaff && <TabsContent value="roles"><RolesSettings /></TabsContent>}
        {canManageStaff && <TabsContent value="staff"><StaffSettings /></TabsContent>}
        {canManageRules && <TabsContent value="rules"><FollowUpRulesSettings /></TabsContent>}
        {canManagePolicy && <TabsContent value="policy"><BehaviourPolicySettings /></TabsContent>}
        {canManageStaff && <TabsContent value="school"><SchoolSettings /></TabsContent>}
      </Tabs>
    </main>
  );
}

function RolesSettings() {
  const { roles, saveRole, deleteRole } = useClassCharts();
  const [selectedId, setSelectedId] = useState<string | null>(roles.find((role) => role.slug === "pastoral_lead")?.id ?? roles[0]?.id ?? null);
  const [creating, setCreating] = useState(false);
  const selected = creating ? null : roles.find((role) => role.id === selectedId) ?? roles[0] ?? null;

  return (
    <div className="grid gap-5 lg:grid-cols-[320px_1fr]">
      <section className="overflow-hidden rounded-md border border-border bg-card">
        <div className="flex items-center justify-between border-b border-border bg-cc-surface px-4 py-3"><h2 className="text-sm font-semibold">Staff roles</h2><Button size="sm" className="cc-btn-green" onClick={() => setCreating(true)}><Plus className="h-4 w-4" /> New role</Button></div>
        <div className="divide-y divide-border">
          {roles.map((role) => (
            <button key={role.id} type="button" onClick={() => { setSelectedId(role.id); setCreating(false); }} className={`flex w-full items-center justify-between px-4 py-3 text-left text-sm ${selectedId === role.id && !creating ? "bg-cc-blue-soft font-semibold text-cc-blue" : "hover:bg-muted/50"}`}>
              <span>{role.name}</span>{role.isSystem && <ShieldCheck className="h-4 w-4 text-cc-blue" />}
            </button>
          ))}
        </div>
      </section>
      <RoleEditor key={creating ? "new" : selected?.id ?? "none"} role={selected} onSave={async (input) => { await saveRole(input); setCreating(false); }} onDelete={selected && !selected.isSystem ? async () => {
        if (!window.confirm(`Delete the ${selected.name} role? Staff using it must be moved to another role first.`)) return;
        await deleteRole(selected.id);
        setSelectedId(null);
      } : null} />
    </div>
  );
}

function RoleEditor({ role, onSave, onDelete }: { role: CustomRole | null; onSave: (input: { id?: string; name: string; permissions: RolePermissions }) => Promise<void>; onDelete: (() => Promise<void>) | null }) {
  const [name, setName] = useState(role?.name ?? "");
  const [permissions, setPermissions] = useState<RolePermissions>(role?.permissions ?? blankPermissions());
  const [busy, setBusy] = useState(false);
  const isPastoral = role?.slug === "pastoral_lead";

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    if (!name.trim()) { toast.error("Enter a role name."); return; }
    setBusy(true);
    try { await onSave({ ...(role ? { id: role.id } : {}), name, permissions }); } catch { /* Context shows the save error. */ } finally { setBusy(false); }
  };

  return (
    <form onSubmit={submit} className="rounded-md border border-border bg-card p-5">
      <div className="flex items-center gap-2"><Settings2 className="h-5 w-5 text-cc-blue" /><h2 className="text-lg font-semibold">{role ? `Edit ${role.name}` : "Create a custom role"}</h2></div>
      <p className="mt-1 text-xs text-muted-foreground">Examples: Head of Year, SENCo, Form Tutor or Senior Leadership Team.</p>
      <div className="mt-5 max-w-md space-y-1.5"><Label htmlFor="role-name">Role name</Label><Input id="role-name" value={name} onChange={(event) => setName(event.target.value)} placeholder="e.g. Head of Year" /></div>
      <fieldset className="mt-5"><legend className="text-sm font-semibold">Permissions</legend><div className="mt-2 grid gap-2 sm:grid-cols-2">
        {PERMISSION_LABELS.map((permission) => (
          <label key={permission.key} className="flex cursor-pointer items-start gap-3 rounded border border-border p-3 hover:bg-muted/40">
            <input type="checkbox" className="mt-1 h-4 w-4 accent-cc-blue" checked={isPastoral || permissions[permission.key]} disabled={isPastoral} onChange={(event) => setPermissions((previous) => ({ ...previous, [permission.key]: event.target.checked }))} />
            <span><span className="block text-sm font-medium">{permission.label}</span><span className="mt-0.5 block text-xs text-muted-foreground">{permission.description}</span></span>
          </label>
        ))}
      </div>{isPastoral && <p className="mt-2 text-xs text-muted-foreground">Pastoral Lead always has every permission.</p>}</fieldset>
      <div className="mt-6 flex flex-wrap justify-between gap-2 border-t border-border pt-4">
        {onDelete ? <Button type="button" variant="outline" className="text-cc-red" onClick={() => void onDelete()}><Trash2 className="h-4 w-4" /> Delete role</Button> : <span />}
        <Button type="submit" className="cc-btn-green" disabled={busy}><Save className="h-4 w-4" /> {busy ? "Saving…" : "Save role"}</Button>
      </div>
    </form>
  );
}

function StaffSettings() {
  const { staff, roles } = useClassCharts();
  const [selectedId, setSelectedId] = useState<string | null>(staff[0]?.id ?? null);
  const [creating, setCreating] = useState(false);
  const selected = creating ? null : staff.find((member) => member.id === selectedId) ?? staff[0] ?? null;

  return (
    <div className="grid gap-5 lg:grid-cols-[340px_1fr]">
      <section className="overflow-hidden rounded-md border border-border bg-card">
        <div className="flex items-center justify-between border-b border-border bg-cc-surface px-4 py-3"><h2 className="text-sm font-semibold">Staff directory ({staff.length})</h2><Button size="sm" className="cc-btn-green" onClick={() => setCreating(true)}><UserPlus className="h-4 w-4" /> Add teacher</Button></div>
        <div className="max-h-[650px] divide-y divide-border overflow-y-auto">
          {staff.map((member) => {
            const role = roles.find((item) => item.id === member.roleId);
            return <button key={member.id} type="button" onClick={() => { setSelectedId(member.id); setCreating(false); }} className={`w-full px-4 py-3 text-left ${selectedId === member.id && !creating ? "bg-cc-blue-soft" : "hover:bg-muted/50"}`}><span className="block text-sm font-medium">{member.title} {member.name}</span><span className="mt-0.5 block text-xs text-muted-foreground">{role?.name ?? "Unknown role"} · {member.email ?? "No login email"}</span></button>;
          })}
        </div>
      </section>
      <StaffEditor key={creating ? "new" : selected?.id ?? "none"} member={selected} onSaved={() => setCreating(false)} />
    </div>
  );
}

function StaffEditor({ member, onSaved }: { member: StaffMember | null; onSaved: () => void }) {
  const { roles, classes, classAssignments, saveStaff, deleteStaff, setStaffClasses } = useClassCharts();
  const [title, setTitle] = useState(member?.title ?? "");
  const [name, setName] = useState(member?.name ?? "");
  const [email, setEmail] = useState(member?.email ?? "");
  const [roleId, setRoleId] = useState(member?.roleId ?? roles.find((role) => role.slug === "teacher")?.id ?? roles[0]?.id ?? "");
  const [assignedIds, setAssignedIds] = useState<string[]>(member ? classAssignments.filter((item) => item.staffId === member.id).map((item) => item.classId) : []);
  const [classToAdd, setClassToAdd] = useState("");
  const [busy, setBusy] = useState(false);
  const assignedClasses = classes.filter((schoolClass) => assignedIds.includes(schoolClass.id));

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    if (!name.trim() || !roleId) { toast.error("Enter a staff name and choose a role."); return; }
    setBusy(true);
    try {
      await saveStaff({ ...(member ? { id: member.id } : {}), title, name, email: email || null, roleId });
      if (member) await setStaffClasses(member.id, assignedIds);
      onSaved();
    } catch { /* Context shows the save error. */ } finally { setBusy(false); }
  };

  const remove = async () => {
    if (!member || !window.confirm(`Remove ${member.title} ${member.name} from the staff directory?`)) return;
    try { await deleteStaff(member.id); } catch (error) { toast.error(error instanceof Error ? error.message : "Staff member could not be removed."); }
  };

  return (
    <form onSubmit={submit} className="rounded-md border border-border bg-card p-5">
      <div className="flex items-center gap-2"><UsersRound className="h-5 w-5 text-cc-blue" /><h2 className="text-lg font-semibold">{member ? `Edit ${member.name}` : "Add a teacher"}</h2></div>
      <p className="mt-1 text-xs text-muted-foreground">When someone signs up with this email, their account is linked to this role and these classes.</p>
      <div className="mt-5 grid gap-4 sm:grid-cols-[120px_1fr]">
        <div className="space-y-1.5"><Label htmlFor="staff-title">Title</Label><Input id="staff-title" value={title} onChange={(event) => setTitle(event.target.value)} placeholder="Mr / Ms / Dr" /></div>
        <div className="space-y-1.5"><Label htmlFor="staff-full-name">Name</Label><Input id="staff-full-name" value={name} onChange={(event) => setName(event.target.value)} placeholder="e.g. Jordan Taylor" /></div>
        <div className="space-y-1.5"><Label htmlFor="staff-record-email">Login email</Label><Input id="staff-record-email" type="email" value={email} onChange={(event) => setEmail(event.target.value)} placeholder="j.taylor@hargrave.school" /></div>
        <div className="space-y-1.5"><Label htmlFor="staff-record-role">Role</Label><select id="staff-record-role" value={roleId} onChange={(event) => setRoleId(event.target.value)} className="h-9 w-full rounded-md border border-input bg-background px-3 text-sm">{roles.map((role) => <option key={role.id} value={role.id}>{role.name}</option>)}</select></div>
      </div>

      {member && <section className="mt-6 border-t border-border pt-5"><h3 className="text-sm font-semibold">Assigned forms and classes ({assignedIds.length})</h3><p className="mt-1 text-xs text-muted-foreground">These appear under My classes when this teacher signs in.</p>
        <select aria-label="Add a class assignment" value={classToAdd} onChange={(event) => { if (event.target.value && !assignedIds.includes(event.target.value)) setAssignedIds((previous) => [...previous, event.target.value]); setClassToAdd(""); }} className="mt-3 h-9 w-full rounded-md border border-input bg-background px-3 text-sm"><option value="">Add a form or subject class…</option>{classes.filter((schoolClass) => !assignedIds.includes(schoolClass.id)).map((schoolClass) => <option key={schoolClass.id} value={schoolClass.id}>{schoolClass.code} · {schoolClass.isForm ? "Form" : schoolClass.subject} · {schoolClass.pupilIds.length} pupils</option>)}</select>
        <div className="mt-3 flex flex-wrap gap-2">{assignedClasses.length === 0 ? <p className="text-xs text-muted-foreground">No classes assigned.</p> : assignedClasses.map((schoolClass) => <button key={schoolClass.id} type="button" onClick={() => setAssignedIds((previous) => previous.filter((id) => id !== schoolClass.id))} className="rounded-full bg-cc-blue-soft px-3 py-1 text-xs font-medium text-cc-blue hover:bg-cc-blue hover:text-primary-foreground" title="Remove class">{schoolClass.code} ×</button>)}</div>
      </section>}
      <div className="mt-6 flex flex-wrap justify-between gap-2 border-t border-border pt-4">{member ? <Button type="button" variant="outline" className="text-cc-red" onClick={() => void remove()}><Trash2 className="h-4 w-4" /> Remove staff</Button> : <span />}<Button type="submit" className="cc-btn-green" disabled={busy}><Save className="h-4 w-4" /> {busy ? "Saving…" : "Save staff & classes"}</Button></div>
    </form>
  );
}

function FollowUpRulesSettings() {
  const { followUpRules, behaviourTypes, staff, deleteFollowUpRule, saveFollowUpRule } = useClassCharts();
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [creating, setCreating] = useState(false);
  const selected = creating ? null : followUpRules.find((rule) => rule.id === selectedId) ?? null;
  const behaviourById = useMemo(() => new Map(behaviourTypes.map((behaviour) => [behaviour.id, behaviour])), [behaviourTypes]);

  return (
    <div className="space-y-5">
      <section className="rounded-md border border-border bg-card">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border bg-cc-surface px-4 py-3"><div><h2 className="text-sm font-semibold">When one behaviour is given, automatically give another consequence</h2><p className="mt-0.5 text-xs text-muted-foreground">Automatic events never trigger further rules, so rules cannot loop.</p></div><Button className="cc-btn-green" onClick={() => setCreating(true)}><Plus className="h-4 w-4" /> New rule</Button></div>
        <div className="divide-y divide-border">
          {followUpRules.length === 0 ? <p className="p-6 text-center text-sm text-muted-foreground">No follow-up rules yet. Create one below to get started.</p> : followUpRules.map((rule) => {
            const trigger = behaviourById.get(rule.triggerBehaviourId)?.label ?? rule.triggerBehaviourId;
            const outcome = rule.actionType === "behaviour" ? behaviourById.get(rule.actionBehaviourId ?? "")?.label ?? "Behaviour" : rule.actionType === "detention" ? rule.actionLabel || "Detention" : rule.actionLabel || `${rule.actionPoints > 0 ? "+" : ""}${rule.actionPoints} points`;
            return <div key={rule.id} className="flex flex-wrap items-center gap-3 px-4 py-3 text-sm"><span className={`h-2.5 w-2.5 rounded-full ${rule.active ? "bg-cc-green" : "bg-muted-foreground"}`} /><div className="min-w-0 flex-1"><p className="font-medium">{rule.name}</p><p className="mt-0.5 text-xs text-muted-foreground">{trigger} → {outcome}{rule.thresholdCount > 1 ? ` after ${rule.thresholdCount} times within ${rule.withinDays} days` : " immediately"}</p></div><button type="button" className="text-xs font-medium text-cc-blue hover:underline" onClick={() => void saveFollowUpRule({ ...rule, active: !rule.active }).catch(() => undefined)}>{rule.active ? "Switch off" : "Switch on"}</button><button type="button" className="text-xs font-medium text-cc-blue hover:underline" onClick={() => { setSelectedId(rule.id); setCreating(false); }}>Edit</button><button type="button" aria-label={`Delete ${rule.name}`} className="text-muted-foreground hover:text-cc-red" onClick={() => { if (window.confirm(`Delete ${rule.name}?`)) void deleteFollowUpRule(rule.id); }}><Trash2 className="h-4 w-4" /></button></div>;
          })}
        </div>
      </section>
      {(creating || selected) && <FollowUpRuleEditor key={creating ? "new" : selected?.id} rule={selected} staff={staff} onSaved={() => { setCreating(false); setSelectedId(null); }} />}
    </div>
  );
}

function FollowUpRuleEditor({ rule, staff, onSaved }: { rule: FollowUpRule | null; staff: StaffMember[]; onSaved: () => void }) {
  const { behaviourTypes, saveFollowUpRule } = useClassCharts();
  const [name, setName] = useState(rule?.name ?? "");
  const [triggerBehaviourId, setTriggerBehaviourId] = useState(rule?.triggerBehaviourId ?? behaviourTypes[0]?.id ?? "");
  const [thresholdCount, setThresholdCount] = useState(rule?.thresholdCount ?? 1);
  const [withinDays, setWithinDays] = useState(rule?.withinDays ?? 1);
  const [actionType, setActionType] = useState<FollowUpActionType>(rule?.actionType ?? "behaviour");
  const [actionBehaviourId, setActionBehaviourId] = useState(rule?.actionBehaviourId ?? behaviourTypes.find((item) => item.id === "neg-detention")?.id ?? behaviourTypes[0]?.id ?? "");
  const [actionPoints, setActionPoints] = useState(rule?.actionPoints ?? -1);
  const [actionLabel, setActionLabel] = useState(rule?.actionLabel ?? "");
  const [notifyStaffId, setNotifyStaffId] = useState(rule?.notifyStaffId ?? "");
  const [active, setActive] = useState(rule?.active ?? true);
  const [busy, setBusy] = useState(false);

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    if (!name.trim() || !triggerBehaviourId) { toast.error("Name the rule and choose its trigger behaviour."); return; }
    setBusy(true);
    try {
      await saveFollowUpRule({
        ...(rule ? { id: rule.id } : {}), name, active, triggerBehaviourId,
        thresholdCount: Math.max(1, thresholdCount), withinDays: Math.max(1, withinDays), actionType,
        actionBehaviourId: actionType === "behaviour" ? actionBehaviourId : null,
        actionPoints: actionType === "behaviour" ? 0 : actionPoints,
        actionLabel: actionType === "behaviour" ? null : actionLabel || null,
        notifyStaffId: notifyStaffId || null,
      });
      onSaved();
    } catch { /* Context shows the save error. */ } finally { setBusy(false); }
  };

  return (
    <form onSubmit={submit} className="rounded-md border border-border bg-card p-5">
      <h2 className="text-lg font-semibold">{rule ? "Edit follow-up rule" : "Create follow-up rule"}</h2>
      <div className="mt-4 grid gap-4 md:grid-cols-2">
        <div className="space-y-1.5 md:col-span-2"><Label htmlFor="rule-name">Rule name</Label><Input id="rule-name" value={name} onChange={(event) => setName(event.target.value)} placeholder="e.g. Three talking warnings → detention" /></div>
        <div className="space-y-1.5"><Label htmlFor="rule-trigger">When this behaviour is given</Label><select id="rule-trigger" value={triggerBehaviourId} onChange={(event) => setTriggerBehaviourId(event.target.value)} className="h-9 w-full rounded-md border border-input bg-background px-2 text-sm">{behaviourTypes.map((behaviour) => <option key={behaviour.id} value={behaviour.id}>{behaviour.label} ({behaviour.points > 0 ? "+" : ""}{behaviour.points})</option>)}</select></div>
        <div className="grid grid-cols-2 gap-3"><div className="space-y-1.5"><Label htmlFor="rule-threshold">After N times</Label><Input id="rule-threshold" type="number" min={1} max={100} value={thresholdCount} onChange={(event) => setThresholdCount(Number(event.target.value))} /></div><div className="space-y-1.5"><Label htmlFor="rule-days">Within days</Label><Input id="rule-days" type="number" min={1} max={365} value={withinDays} onChange={(event) => setWithinDays(Number(event.target.value))} /></div></div>
        <div className="space-y-1.5"><Label htmlFor="rule-action">Also give</Label><select id="rule-action" value={actionType} onChange={(event) => setActionType(event.target.value as FollowUpActionType)} className="h-9 w-full rounded-md border border-input bg-background px-2 text-sm"><option value="behaviour">Another behaviour</option><option value="detention">A detention</option><option value="extra_points">Extra points</option></select></div>
        {actionType === "behaviour" ? <div className="space-y-1.5"><Label htmlFor="rule-action-behaviour">Behaviour to give</Label><select id="rule-action-behaviour" value={actionBehaviourId} onChange={(event) => setActionBehaviourId(event.target.value)} className="h-9 w-full rounded-md border border-input bg-background px-2 text-sm">{behaviourTypes.map((behaviour) => <option key={behaviour.id} value={behaviour.id}>{behaviour.label}</option>)}</select></div> : <div className="space-y-1.5"><Label htmlFor="rule-points">{actionType === "detention" ? "Negative points" : "Points (use + or -)"}</Label><Input id="rule-points" type="number" min={-100} max={100} value={actionPoints} onChange={(event) => setActionPoints(Number(event.target.value))} /></div>}
        {actionType !== "behaviour" && <div className="space-y-1.5"><Label htmlFor="rule-label">Display label</Label><Input id="rule-label" value={actionLabel} onChange={(event) => setActionLabel(event.target.value)} placeholder={actionType === "detention" ? "After-School Detention" : "Automatic Bonus Points"} /></div>}
        <div className="space-y-1.5"><Label htmlFor="rule-notify">Notify a staff member (optional)</Label><select id="rule-notify" value={notifyStaffId} onChange={(event) => setNotifyStaffId(event.target.value)} className="h-9 w-full rounded-md border border-input bg-background px-2 text-sm"><option value="">No notification</option>{staff.map((member) => <option key={member.id} value={member.id}>{member.title} {member.name}</option>)}</select></div>
        <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={active} onChange={(event) => setActive(event.target.checked)} className="h-4 w-4 accent-cc-blue" /> Rule is active</label>
      </div>
      <div className="mt-5 flex justify-end border-t border-border pt-4"><Button type="submit" className="cc-btn-green" disabled={busy}><Save className="h-4 w-4" /> {busy ? "Saving…" : "Save follow-up rule"}</Button></div>
    </form>
  );
}

function BehaviourPolicySettings() {
  const { behaviourTypes, addBehaviourType, deleteBehaviourType } = useClassCharts();
  const [label, setLabel] = useState("");
  const [polarity, setPolarity] = useState<BehaviourPolarity>("positive");
  const [points, setPoints] = useState(1);
  const [detention, setDetention] = useState(false);

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    if (!label.trim()) {
      toast.error("Enter a behaviour label.");
      return;
    }

    const calculatedPoints =
      polarity === "neutral" ? 0 : polarity === "positive" ? Math.abs(points) : -Math.abs(points);

    try {
      await addBehaviourType({
        label: label.trim(),
        polarity,
        points: calculatedPoints,
        icon: polarity === "neutral" ? "bullying" : polarity === "positive" ? "star" : "general",
        triggersDetention: polarity === "negative" && detention,
      });
      setLabel("");
      setPoints(polarity === "neutral" ? 0 : 1);
      setDetention(false);
    } catch {
      /* Context displays error */
    }
  };

  return (
    <div className="space-y-5">
      <form onSubmit={submit} className="rounded-md border border-border bg-card p-5">
        <div className="flex items-center gap-2">
          <BookOpenCheck className="h-5 w-5 text-cc-blue" />
          <h2 className="text-lg font-semibold">Add a behaviour type</h2>
        </div>
        <p className="mt-1 text-xs text-muted-foreground">
          Create positive awards, negative sanctions, or 0-point pastoral and safeguarding logs.
        </p>

        <div className="mt-4 grid gap-3 md:grid-cols-[1fr_200px_120px_auto]">
          <Input
            aria-label="Behaviour label"
            value={label}
            onChange={(event) => setLabel(event.target.value)}
            placeholder="e.g. Uniform breach or Safeguarding disclosure"
          />

          <select
            aria-label="Behaviour polarity"
            value={polarity}
            onChange={(event) => {
              const val = event.target.value as BehaviourPolarity;
              setPolarity(val);
              if (val === "neutral") {
                setPoints(0);
              } else if (points === 0) {
                setPoints(1);
              }
            }}
            className="h-9 rounded-md border border-input bg-background px-2 text-sm"
          >
            <option value="positive">Positive (+)</option>
            <option value="negative">Negative (-)</option>
            <option value="neutral">Neutral / Log (0 pts)</option>
          </select>

          <Input
            aria-label="Behaviour points"
            type="number"
            min={0}
            max={50}
            value={polarity === "neutral" ? 0 : points}
            disabled={polarity === "neutral"}
            onChange={(event) => setPoints(Number(event.target.value))}
          />

          <Button type="submit" className="cc-btn-green">
            <Plus className="h-4 w-4" /> Add
          </Button>
        </div>

        {polarity === "neutral" && (
          <p className="mt-2 text-xs text-teal-700 font-medium">
            Neutral items carry 0 points so student scores are not deducted. If titled "Safeguarding", it will also sync to MyConcern.
          </p>
        )}

        {polarity === "negative" && (
          <label className="mt-3 flex items-center gap-2 text-sm">
            <input
              type="checkbox"
              checked={detention}
              onChange={(event) => setDetention(event.target.checked)}
              className="h-4 w-4 accent-cc-blue"
            />
            This behaviour also records an automatic detention
          </label>
        )}
      </form>

      <section className="overflow-hidden rounded-md border border-border bg-card">
        <div className="border-b border-border bg-cc-surface px-4 py-3">
          <h2 className="text-sm font-semibold">Current behaviour policy ({behaviourTypes.length})</h2>
        </div>
        <div className="divide-y divide-border">
          {behaviourTypes.map((behaviour) => (
            <div key={behaviour.id} className="flex items-center gap-3 px-4 py-2.5 text-sm">
              <span
                className={`h-2.5 w-2.5 rounded-full ${
                  behaviour.polarity === "neutral"
                    ? "bg-[#008b99]"
                    : behaviour.polarity === "positive"
                    ? "bg-cc-green"
                    : "bg-cc-red"
                }`}
              />
              <span className="flex-1">
                {behaviour.label}
                {behaviour.triggersDetention ? (
                  <span className="ml-2 text-xs text-cc-red font-semibold">Detention</span>
                ) : null}
              </span>
              <span
                className={
                  behaviour.polarity === "neutral"
                    ? "font-semibold text-teal-700"
                    : behaviour.polarity === "positive"
                    ? "font-semibold text-cc-green-deep"
                    : "font-semibold text-cc-red"
                }
              >
                {behaviour.points === 0
                  ? "0 pts"
                  : behaviour.points > 0
                  ? `+${behaviour.points}`
                  : behaviour.points}
              </span>
              <button
                type="button"
                aria-label={`Delete ${behaviour.label}`}
                className="p-1 text-muted-foreground hover:text-cc-red"
                onClick={() => {
                  if (window.confirm(`Remove ${behaviour.label} from the behaviour policy?`)) {
                    void deleteBehaviourType(behaviour.id);
                  }
                }}
              >
                <Trash2 className="h-4 w-4" />
              </button>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}

function SchoolSettings() {
  const { schoolName, updateSchoolSettings } = useClassCharts();
  const [name, setName] = useState(schoolName);
  const [busy, setBusy] = useState(false);
  const submit = async (event: FormEvent) => {
    event.preventDefault();
    setBusy(true);
    try {
      await updateSchoolSettings(name);
    } catch {
      /* Context displays error */
    } finally {
      setBusy(false);
    }
  };

  return (
    <form onSubmit={submit} className="max-w-xl rounded-md border border-border bg-card p-5">
      <h2 className="text-lg font-semibold">School details</h2>
      <p className="mt-1 text-xs text-muted-foreground">This name appears throughout the staff portal.</p>
      <div className="mt-4 space-y-1.5">
        <Label htmlFor="settings-school-name">School name</Label>
        <Input id="settings-school-name" value={name} onChange={(event) => setName(event.target.value)} />
      </div>
      <Button type="submit" className="cc-btn-green mt-4" disabled={busy || !name.trim()}>
        <Save className="h-4 w-4" /> Save school details
      </Button>
    </form>
  );
}

