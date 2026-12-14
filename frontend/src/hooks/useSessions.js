import { useQuery } from "@tanstack/react-query";
import { fetchSessions } from "../api/sessions.api";

const ONE_MONTH_MS = 30 * 24 * 60 * 60 * 1000;

export function useSessions() {
  return useQuery({
    queryKey: ["sessions"],
    queryFn: fetchSessions,
    staleTime: ONE_MONTH_MS,
    gcTime: ONE_MONTH_MS,
    refetchOnMount: false,
    refetchOnWindowFocus: false,
    retry: 1,
  });
}
