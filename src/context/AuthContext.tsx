import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";
import type { User } from "@supabase/supabase-js";
import { supabase } from "@/integrations/supabase/client";
import type {
  CurrentStaffSession,
  CustomRole,
  RolePermissionKey,
  RolePermissions,
  StaffMember,
} from "@/types/classcharts";

const EMPTY_PERMISSIONS: RolePermissions = {
  view_all_classes: false,
  view_analytics: false,
  manage_policy: false,
  manage_staff: false,
  manage_rules: false,
  view_safeguarding: false,
};

function parsePermissions(value: unknown): RolePermissions {
  const source = value && typeof value === "object" ? (value as Partial<RolePermissions>) : {};
  return Object.fromEntries(
    Object.keys(EMPTY_PERMISSIONS).map((key) => [
      key,
      source[key as RolePermissionKey] === true,
    ]),
  ) as unknown as RolePermissions;
}

interface AuthContextValue {
  user: User | null;
  currentStaff: CurrentStaffSession | null;
  assignedClassIds: string[];
  authLoading: boolean;
  hasPermission: (permission: RolePermissionKey) => boolean;
  signIn: (email: string, password: string) => Promise<void>;
  signUp: (displayName: string, email: string, password: string) => Promise<"confirm_email" | "signed_in">;
  resetPassword: (email: string) => Promise<void>;
  signOut: () => Promise<void>;
  refreshStaff: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [currentStaff, setCurrentStaff] = useState<CurrentStaffSession | null>(null);
  const [assignedClassIds, setAssignedClassIds] = useState<string[]>([]);
  const [authLoading, setAuthLoading] = useState(true);
  const loadSequence = useRef(0);

  const loadStaff = useCallback(async (nextUser: User | null) => {
    const sequence = ++loadSequence.current;
    setUser(nextUser);
    if (!nextUser) {
      setCurrentStaff(null);
      setAssignedClassIds([]);
      setAuthLoading(false);
      return;
    }

    setAuthLoading(true);
    try {
      const { data: profile, error: profileError } = await supabase
        .from("profiles")
        .select("id, display_name, title, email, staff_id")
        .eq("id", nextUser.id)
        .maybeSingle();
      if (profileError) throw profileError;

      const { data: userRoleRows, error: userRoleError } = await supabase
        .from("user_roles")
        .select("role_id")
        .eq("user_id", nextUser.id)
        .limit(1);
      if (userRoleError) throw userRoleError;

      const roleId = userRoleRows[0]?.role_id;
      let role: CustomRole | null = null;
      if (roleId) {
        const { data: roleRow, error: roleError } = await supabase
          .from("custom_roles")
          .select("id, slug, name, permissions, is_system")
          .eq("id", roleId)
          .maybeSingle();
        if (roleError) throw roleError;
        if (roleRow) {
          role = {
            id: roleRow.id,
            slug: roleRow.slug,
            name: roleRow.name,
            permissions: parsePermissions(roleRow.permissions),
            isSystem: roleRow.is_system,
          };
        }
      }

      let staffId = profile?.staff_id ?? null;
      if (!staffId) {
        const { data: staffRow, error: staffError } = await supabase
          .from("staff")
          .select("id")
          .eq("user_id", nextUser.id)
          .maybeSingle();
        if (staffError) throw staffError;
        staffId = staffRow?.id ?? null;
      }

      let classIds: string[] = [];
      if (staffId) {
        const { data: assignments, error: assignmentError } = await supabase
          .from("class_assignments")
          .select("class_id")
          .eq("staff_id", staffId);
        if (assignmentError) throw assignmentError;
        classIds = assignments.map((item) => item.class_id);
      }

      if (sequence !== loadSequence.current) return;
      setCurrentStaff({
        userId: nextUser.id,
        email: profile?.email ?? nextUser.email ?? "",
        displayName: profile?.display_name ?? nextUser.email?.split("@")[0] ?? "Staff Member",
        title: profile?.title ?? "",
        staffId,
        role,
      });
      setAssignedClassIds(classIds);
    } catch (error) {
      if (sequence !== loadSequence.current) return;
      console.error("Unable to load staff account", error);
      setCurrentStaff(null);
      setAssignedClassIds([]);
    } finally {
      if (sequence === loadSequence.current) setAuthLoading(false);
    }
  }, []);

  useEffect(() => {
    void supabase.auth.getUser().then(({ data }) => loadStaff(data.user));
    const { data: listener } = supabase.auth.onAuthStateChange((event, session) => {
      if (event !== "SIGNED_IN" && event !== "SIGNED_OUT" && event !== "USER_UPDATED") return;
      // Supabase asks callers not to await other Supabase calls inside this callback.
      window.setTimeout(() => void loadStaff(session?.user ?? null), 0);
    });
    return () => listener.subscription.unsubscribe();
  }, [loadStaff]);

  const signIn = useCallback(async (email: string, password: string) => {
    const { error } = await supabase.auth.signInWithPassword({ email: email.trim(), password });
    if (error) throw error;
  }, []);

  const signUp = useCallback(
    async (displayName: string, email: string, password: string): Promise<"confirm_email" | "signed_in"> => {
      const { data, error } = await supabase.auth.signUp({
        email: email.trim(),
        password,
        options: {
          emailRedirectTo: window.location.origin,
          data: { display_name: displayName.trim() },
        },
      });
      if (error) throw error;
      return data.session ? "signed_in" : "confirm_email";
    },
    [],
  );

  const resetPassword = useCallback(async (email: string) => {
    const { error } = await supabase.auth.resetPasswordForEmail(email.trim(), {
      redirectTo: `${window.location.origin}/reset-password`,
    });
    if (error) throw error;
  }, []);

  const signOut = useCallback(async () => {
    const { error } = await supabase.auth.signOut();
    if (error) throw error;
  }, []);

  const refreshStaff = useCallback(async () => {
    const { data } = await supabase.auth.getUser();
    await loadStaff(data.user);
  }, [loadStaff]);

  const hasPermission = useCallback(
    (permission: RolePermissionKey) =>
      currentStaff?.role?.slug === "pastoral_lead" || currentStaff?.role?.permissions[permission] === true,
    [currentStaff],
  );

  const value = useMemo<AuthContextValue>(
    () => ({
      user,
      currentStaff,
      assignedClassIds,
      authLoading,
      hasPermission,
      signIn,
      signUp,
      resetPassword,
      signOut,
      refreshStaff,
    }),
    [
      user,
      currentStaff,
      assignedClassIds,
      authLoading,
      hasPermission,
      signIn,
      signUp,
      resetPassword,
      signOut,
      refreshStaff,
    ],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) throw new Error("useAuth must be used within AuthProvider");
  return context;
}

export type { StaffMember };
