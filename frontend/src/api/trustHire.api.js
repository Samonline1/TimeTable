import { apiClient } from "./client";

export async function fetchTrustHireStats() {
  const { data } = await apiClient.get("/analyze/stats");
  return data.data;
}

export async function analyzeJob(payload) {
  const { data } = await apiClient.post("/analyze", payload, {
    timeout: 60000,
  });
  return data;
}
