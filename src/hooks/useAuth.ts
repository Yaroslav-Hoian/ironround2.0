import { useEffect, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import type { Session, User } from "@supabase/supabase-js";
import { supabase } from "@/integrations/supabase/client";
import { getProfile, getRole } from "@/services/api";

export function useSession() {
  const [session, setSession] = useState<Session | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, next) => {
      setSession(next);
      setLoading(false);
    });
    supabase.auth.getSession().then(({ data }) => {
      setSession(data.session);
      setLoading(false);
    });
    return () => subscription.unsubscribe();
  }, []);

  const user: User | null = session?.user ?? null;
  return { session, user, loading };
}

export function useCurrentUser() {
  const { user, loading } = useSession();

  const role = useQuery({
    queryKey: ["role", user?.id],
    queryFn: () => getRole(user!.id),
    enabled: !!user,
  });

  const profile = useQuery({
    queryKey: ["profile", user?.id],
    queryFn: () => getProfile(user!.id),
    enabled: !!user,
  });

  return {
    user,
    userId: user?.id ?? null,
    role: role.data ?? null,
    profile: profile.data ?? null,
    isTrainer: role.data === "trainer",
    loading: loading || role.isLoading || profile.isLoading,
  };
}
