import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { analyzeJob, fetchTrustHireStats } from "../api/trustHire.api";

export function useTrustHireStats() {
  return useQuery({
    queryKey: ["trust-hire", "stats"],
    queryFn: fetchTrustHireStats,
    staleTime: 1000 * 60,
  });
}

export function useTrustHireAnalysis() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: analyzeJob,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["trust-hire", "stats"] });
    },
  });
}
