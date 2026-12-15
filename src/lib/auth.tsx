import { createContext, useContext, useEffect, useState, type ReactNode } from "react";
import type { Session } from "@supabase/supabase-js";
import { supabase } from "@/integrations/supabase/client";

type AuthState = {
  session: Session | null;
  userId: string | null;
  email: string | null;
  isOwner: boolean;
  ready: boolean;
  error: string | null;
};
const Ctx = createContext<AuthState>({
  session: null,
  userId: null,
  email: null,
  isOwner: false,
  ready: false,
  error: null,
});

export function AuthProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<Session | null>(null);
  const [ownerUserId, setOwnerUserId] = useState<string | null>(null);
  const [roleCheckedUserId, setRoleCheckedUserId] = useState<string | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    let unsubscribe: (() => void) | undefined;

    const initialize = async () => {
      try {
        const { data: listener } = supabase.auth.onAuthStateChange((_event, nextSession) => {
          if (!active) return;
          setSession(nextSession);
          setError(null);
        });
        unsubscribe = () => listener.subscription.unsubscribe();
        const { data, error: sessionError } = await supabase.auth.getSession();
        if (sessionError) throw sessionError;
        if (active) setSession(data.session);
      } catch (cause) {
        console.error("[Auth] Could not restore the Supabase session.", cause);
        if (active) {
          setSession(null);
          setError("Account services are unavailable. Check the Supabase configuration and try again.");
        }
      } finally {
        if (active) setAuthReady(true);
      }
    };

    void initialize();
    return () => {
      active = false;
      unsubscribe?.();
    };
  }, []);

  useEffect(() => {
    if (!authReady) return;
    const uid = session?.user.id;
    if (!uid) {
      setOwnerUserId(null);
      setRoleCheckedUserId(null);
      return;
    }
    let active = true;
    setRoleCheckedUserId(null);

    const verifyRole = async () => {
      try {
        const { data, error: roleError } = await supabase.rpc("has_role", {
          _user_id: uid,
          _role: "admin",
        });
        if (roleError) throw roleError;
        if (active) {
          setOwnerUserId(data === true ? uid : null);
          setRoleCheckedUserId(uid);
          setError(null);
        }
      } catch (cause) {
        console.error("[Auth] Could not verify the account role.", cause);
        if (active) {
          setOwnerUserId(null);
          setRoleCheckedUserId(uid);
          setError("We couldn't verify this account's access. Please try again.");
        }
      }
    };

    void verifyRole();
    return () => {
      active = false;
    };
  }, [authReady, session?.user.id]);

  return (
    <Ctx.Provider
      value={{
        session,
        userId: session?.user.id ?? null,
        email: session?.user.email ?? null,
        isOwner: session?.user.id != null && ownerUserId === session.user.id,
        ready: authReady && (!session?.user.id || roleCheckedUserId === session.user.id),
        error,
      }}
    >
      {children}
    </Ctx.Provider>
  );
}

export const useAuth = () => useContext(Ctx);
