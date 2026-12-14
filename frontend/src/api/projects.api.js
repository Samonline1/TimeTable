import { apiClient } from "./client";

export async function fetchProjects({ q, role, page = 1, limit = 30 } = {}) {
  const { data } = await apiClient.get("/projects", {
    params: {
      ...(q ? { q } : {}),
      ...(role && role !== "All" ? { role } : {}),
      page,
      limit,
    },
  });
  return data.data;
}

export async function createProject(payload) {
  const { data } = await apiClient.post("/projects", payload);
  return data.data;
}
