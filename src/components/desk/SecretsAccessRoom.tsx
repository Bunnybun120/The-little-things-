/* eslint-disable @typescript-eslint/no-explicit-any */
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { SharedKeepsakes } from "@/components/keeps/SharedKeepsakes";
import { SharedSecrets } from "@/components/keeps/SharedSecrets";

export function SecretsAccessRoom({ userId }: { userId: string }) {
  const connection = useQuery({
    queryKey: ["studio-secrets-connection", userId],
    queryFn: async () => {
      const { data, error } = await (supabase as any)
        .from("little_things_connections")
        .select("id,inviter_id,invitee_id,status")
        .or(`inviter_id.eq.${userId},invitee_id.eq.${userId}`)
        .eq("status", "accepted")
        .limit(1)
        .maybeSingle();
      if (error) throw error;
      return data as { id: string; inviter_id: string; invitee_id: string | null } | null;
    },
  });

  if (connection.isLoading) return <p className="text-sm text-muted-foreground">Checking your shared connection…</p>;
  if (connection.error) return <p role="alert" className="text-sm text-destructive">Your connection could not be loaded: {connection.error.message}</p>;
  const row = connection.data;
  const partnerId = row ? (row.inviter_id === userId ? row.invitee_id : row.inviter_id) : null;
  if (!row || !partnerId) {
    return <div className="space-y-3"><p className="text-sm text-muted-foreground">Connect your person before creating private or scheduled secrets. Your connection and access controls are managed here.</p><SharedKeepsakes userId={userId} /></div>;
  }
  return <SharedSecrets userId={userId} partnerId={partnerId} connectionId={row.id} />;
}
