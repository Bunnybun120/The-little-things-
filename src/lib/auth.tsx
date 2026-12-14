import { createContext, useContext, useEffect, useState, type ReactNode } from "react";
import type { Session } from "@supabase/supabase-js";
import { supabase } from "@/integrations/supabase/client";

type AuthState = { session: Session | null; userId: string | null; email: string | null; isOwner: boolean; ready: boolean };
const Ctx = createContext<AuthState>({ session: null, userId: null, email: null, isOwner: false, ready: false });

export function AuthProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<Session | null>(null);
  const [isOwner, setIsOwner] = useState(false);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    const { data } = supabase.auth.onAuthStateChange((_e, s) => setSession(s));
    supabase.auth.getSession().then(({ data: d }) => {
      setSession(d.session);
    });
    return () => data.subscription.unsubscribe();
  }, []);

  useEffect(() => {
    const uid = session?.user.id;
    if (!uid) {
      setIsOwner(false);
      setReady(true);
      return;
    }
    setReady(false);
    supabase.rpc("has_role", { _user_id: uid, _role: "admin" }).then(({ data }) => {
      setIsOwner(data === true);
      setReady(true);
    }).catch(() => {
      setIsOwner(false);
      setReady(true);
    });
  }, [session?.user.id]);

  return (
    <Ctx.Provider value={{ session, userId: session?.user.id ?? null, email: session?.user.email ?? null, isOwner, ready }}>
      {children}
    </Ctx.Provider>
  );
}

export const useAuth = () => useContext(Ctx);
