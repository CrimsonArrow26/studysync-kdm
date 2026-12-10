import { createContext, useContext, useEffect, useState, ReactNode } from "react";
import { Session, User } from "@supabase/supabase-js";
import { supabase } from "@/integrations/supabase/client";

type UserRole = "admin" | "user" | null;

interface AuthContextType {
  session: Session | null;
  user: User | null;
  role: UserRole;
  loading: boolean;
  isBlocked: boolean;
  signOut: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType>({
  session: null,
  user: null,
  role: null,
  loading: true,
  isBlocked: false,
  signOut: async () => {},
});

export const useAuth = () => useContext(AuthContext);

export const AuthProvider = ({ children }: { children: ReactNode }) => {
  const [session, setSession] = useState<Session | null>(null);
  const [user, setUser] = useState<User | null>(null);
  const [role, setRole] = useState<UserRole>(null);
  const [loading, setLoading] = useState(true);
  const [isBlocked, setIsBlocked] = useState(false);

  const deviceId = (() => {
    const key = "studysync-device-id";
    const existing = localStorage.getItem(key);
    if (existing) return existing;
    const created = crypto.randomUUID();
    localStorage.setItem(key, created);
    return created;
  })();

  const activateSingleDeviceSession = async (nextSession: Session) => {
    const sessionIdKey = "studysync-session-id";
    if (localStorage.getItem(sessionIdKey)) return;
    const sessionId = crypto.randomUUID();
    localStorage.setItem(sessionIdKey, sessionId);
    await (supabase as any).from("active_sessions").upsert({
      user_id: nextSession.user.id,
      session_id: sessionId,
      device_id: deviceId,
      last_seen_at: new Date().toISOString(),
    });
  };

  const fetchRole = async (userId: string) => {
    const { data, error } = await supabase
      .from("user_roles")
      .select("role")
      .eq("user_id", userId);

    if (error) {
      console.warn("StudySync could not load user roles; defaulting to user", error.message);
      setRole("user");
      return;
    }

    if (data && data.length > 0) {
      const isAdmin = data.some((r: any) => r.role === "admin");
      setRole(isAdmin ? "admin" : "user");
    } else {
      setRole("user");
    }
  };

  const fetchBlocked = async (userId: string) => {
    const { data, error } = await supabase
      .from("profiles")
      .select("is_blocked")
      .eq("id", userId)
      .single();

    if (error) {
      console.warn("StudySync could not load profile status", error.message);
      setIsBlocked(false);
      return;
    }
    setIsBlocked(data?.is_blocked ?? false);
  };

  useEffect(() => {
    const { data: { subscription } } = supabase.auth.onAuthStateChange(
      (_event, session) => {
        setSession(session);
        setUser(session?.user ?? null);

        if (session?.user) {
          // Defer all database work so it cannot contend with Supabase's auth lock.
          setTimeout(async () => {
            await activateSingleDeviceSession(session);
            await fetchRole(session.user.id);
            await fetchBlocked(session.user.id);
            setLoading(false);
          }, 0);
        } else {
          setRole(null);
          setIsBlocked(false);
          setLoading(false);
        }
      }
    );

    supabase.auth.getSession().then(({ data: { session } }) => {
      setSession(session);
      setUser(session?.user ?? null);
      if (session?.user) {
        setTimeout(async () => {
          await activateSingleDeviceSession(session);
          await fetchRole(session.user.id);
          await fetchBlocked(session.user.id);
          setLoading(false);
        }, 0);
      } else {
        setLoading(false);
      }
    });

    return () => subscription.unsubscribe();
  }, []);

  useEffect(() => {
    if (!user) return;
    const interval = window.setInterval(async () => {
      const localSessionId = localStorage.getItem("studysync-session-id");
      const { data } = await (supabase as any)
        .from("active_sessions")
        .select("session_id")
        .eq("user_id", user.id)
        .maybeSingle();
      if (data?.session_id && localSessionId && data.session_id !== localSessionId) {
        await supabase.auth.signOut();
        setSession(null);
        setUser(null);
        setRole(null);
        setIsBlocked(false);
      } else if (localSessionId) {
        await (supabase as any).from("active_sessions").update({ last_seen_at: new Date().toISOString() }).eq("user_id", user.id);
      }
    }, 10000);
    return () => window.clearInterval(interval);
  }, [user]);

  const signOut = async () => {
    if (user) await (supabase as any).from("active_sessions").delete().eq("user_id", user.id);
    await supabase.auth.signOut();
    setSession(null);
    setUser(null);
    setRole(null);
    setIsBlocked(false);
  };

  return (
    <AuthContext.Provider value={{ session, user, role, loading, isBlocked, signOut }}>
      {children}
    </AuthContext.Provider>
  );
};
