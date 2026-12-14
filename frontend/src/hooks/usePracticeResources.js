import { useQuery } from "@tanstack/react-query";
import { fetchPracticeResources } from "../api/resources.api";

export function usePracticeResources(technology, difficulty) {
  return useQuery({
    queryKey: ["practice-resources", technology || "All", difficulty || "all"],
    queryFn: () => fetchPracticeResources({ technology, difficulty }),
    staleTime: 5 * 60 * 1000,
    retry: 1,
  });
}
