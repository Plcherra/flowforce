import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";

export type OrgAvailabilityChoice = "open" | "fixed" | null;

export function useOrgAvailabilityChoice(companyId: string | null | undefined) {
  return useQuery({
    queryKey: ["org-prefs-availability-choice", companyId ?? ""],
    enabled: Boolean(companyId),
    staleTime: 60_000,
    queryFn: async (): Promise<OrgAvailabilityChoice> => {
      const { data, error } = await supabase
        .from("org_prefs")
        .select("availability_choice")
        .eq("id", companyId!)
        .maybeSingle();
      if (error) throw error;
      const stored = data?.availability_choice;
      if (stored === "open" || stored === "fixed") return stored;
      return null;
    },
  });
}