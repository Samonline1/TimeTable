import { apiClient } from "./client";

export async function fetchItems({ type, category, location, q, page = 1, limit = 30 } = {}) {
  const { data } = await apiClient.get("/items", {
    params: {
      ...(type ? { type } : {}),
      ...(category && category !== "All" ? { category } : {}),
      ...(location ? { location } : {}),
      ...(q ? { q } : {}),
      page,
      limit,
    },
  });
  return data.data;
}

export async function createItem(payload) {
  const { data } = await apiClient.post("/items", payload);
  return data.data;
}
