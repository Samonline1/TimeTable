import { useQuery } from "@tanstack/react-query";
import { fetchNotifications } from "../api/notifications.api";

export function useNotifications({ program, branch, semester, category, all } = {}) {
  return useQuery({
    queryKey: [
      "notifications",
      all ? "all" : `${program || ""}:${branch || ""}:${semester || ""}`,
      category || "all",
    ],
    queryFn: () => fetchNotifications({ program, branch, semester, category, all }),
    staleTime: 0,
    refetchOnMount: "always",
    refetchOnWindowFocus: true,
    retry: 1,
  });
}
