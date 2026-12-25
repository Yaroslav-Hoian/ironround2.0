import { createFileRoute, Outlet, redirect } from "@tanstack/react-router";
import { supabase } from "@/integrations/supabase/client";

export const Route = createFileRoute("/_authenticated/trainer")({
  ssr: false,
  beforeLoad: async () => {
    const { data, error } = await supabase.auth.getUser();
    if (error || !data.user) throw redirect({ to: "/auth" });
    const { data: isTrainer } = await supabase.rpc("has_role", {
      _user_id: data.user.id,
      _role: "trainer",
    });
    if (!isTrainer) throw redirect({ to: "/dashboard" });
  },
  component: () => <Outlet />,
});
