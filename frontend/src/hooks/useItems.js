import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { createItem, fetchItems } from "../api/items.api";

export function useItems({ type, category, location, q } = {}) {
  return useQuery({
    queryKey: ["lost-found-items", type || "ALL", category || "All", location || "", q || ""],
    queryFn: () => fetchItems({ type, category, location, q }),
    staleTime: 60 * 1000,
    retry: 1,
  });
}

export function useCreateItem() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: createItem,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["lost-found-items"] });
    },
  });
}
