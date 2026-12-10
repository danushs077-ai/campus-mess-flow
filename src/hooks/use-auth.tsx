import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import { useRouter } from "@tanstack/react-router";
import type { User } from "@supabase/supabase-js";
import { supabase } from "@/integrations/supabase/client";
import type { AppRole, Profile } from "@/lib/mess";

type AuthContextValue = {
  user: User | null;
  profile: Profile | null;
  role: AppRole | null;
  loading: boolean;
  refreshProfile: () => Promise<void>;
};

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const router = useRouter();
  const [user, setUser] = useState<User | null>(null);
  const [profile, setProfile] = useState<Profile | null>(null);
  const [role, setRole] = useState<AppRole | null>(null);
  const [loading, setLoading] = useState(true);

  const loadAccount = useCallback(async (nextUser: User | null) => {
    if (!nextUser) {
      setProfile(null);
      setRole(null);
      setLoading(false);
      return;
    }
    const [{ data: nextProfile }, { data: roles }] = await Promise.all([
      supabase.from("profiles").select("*").eq("id", nextUser.id).maybeSingle(),
      supabase.from("user_roles").select("role").eq("user_id", nextUser.id),
    ]);
    const roleList = roles?.map((item) => item.role) ?? [];
    const nextRole: AppRole | null = roleList.includes("admin")
      ? "admin"
      : roleList.includes("mess_staff")
        ? "mess_staff"
        : roleList.includes("student")
          ? "student"
          : null;
    setProfile(nextProfile);
    setRole(nextRole);
    setLoading(false);
  }, []);

  const refreshProfile = useCallback(async () => {
    if (user) await loadAccount(user);
  }, [loadAccount, user]);

  useEffect(() => {
    let active = true;
    void supabase.auth.getUser().then(({ data }) => {
      if (!active) return;
      setUser(data.user);
      void loadAccount(data.user);
    });
    const { data: subscription } = supabase.auth.onAuthStateChange((event, session) => {
      if (event !== "SIGNED_IN" && event !== "SIGNED_OUT" && event !== "USER_UPDATED") return;
      setTimeout(() => {
        if (!active) return;
        setUser(session?.user ?? null);
        setLoading(true);
        void loadAccount(session?.user ?? null);
        void router.invalidate();
      }, 0);
    });
    return () => {
      active = false;
      subscription.subscription.unsubscribe();
    };
  }, [loadAccount, router]);

  const value = useMemo(
    () => ({ user, profile, role, loading, refreshProfile }),
    [user, profile, role, loading, refreshProfile],
  );
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const value = useContext(AuthContext);
  if (!value) throw new Error("useAuth must be used inside AuthProvider");
  return value;
}
