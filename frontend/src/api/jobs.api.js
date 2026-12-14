import { apiClient } from "./client";

export async function fetchJobs({ q, jobType, page = 1, limit = 20 } = {}) {
  const { data } = await apiClient.get("/jobs", {
    params: {
      ...(q ? { q } : {}),
      ...(jobType ? { jobType } : {}),
      page,
      limit,
    },
  });
  return data;
}
