import { apiClient } from "./client";

export async function fetchPracticeResources({ technology, difficulty } = {}) {
  const { data } = await apiClient.get("/resources", {
    params: {
      ...(technology && technology !== "All" ? { technology } : {}),
      ...(difficulty ? { difficulty } : {}),
      limit: 100,
    },
  });
  return data.data;
}
