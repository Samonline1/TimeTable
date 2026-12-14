import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { createProject, fetchProjects } from "../api/projects.api";

export function useProjects({ q, role } = {}) {
  return useQuery({
    queryKey: ["projects", q || "", role || "All"],
    queryFn: () => fetchProjects({ q, role }),
    staleTime: 60 * 1000,
    retry: 1,
  });
}

export function useCreateProject() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: createProject,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["projects"] });
    },
  });
}
