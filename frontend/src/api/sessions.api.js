import { apiClient } from "./client";

export async function fetchSessions() {
  const { data } = await apiClient.get("/sessions", {
    params: { status: "PUBLISHED", limit: 50 },
  });
  return data.data;
}
