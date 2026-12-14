import { useQuery } from "@tanstack/react-query";
import { fetchJobs } from "../api/jobs.api";

export function useJobs({ q, jobType, page = 1, limit = 30 } = {}) {
  return useQuery({
    queryKey: ["jobs", q || "", jobType || "all", page, limit],
    queryFn: () => fetchJobs({ q, jobType, page, limit }),
    staleTime: 0,
    gcTime: 0,
    refetchOnMount: "always",
    retry: 1,
  });
}
