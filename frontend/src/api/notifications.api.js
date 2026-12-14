import { apiClient } from "./client";

export async function fetchNotifications({ program, branch, semester, category, all } = {}) {
  const { data } = await apiClient.get("/notifications", {
    params: {
      ...(program ? { program } : {}),
      ...(branch ? { branch } : {}),
      ...(semester ? { semester } : {}),
      ...(category ? { category } : {}),
      ...(all ? { all: "true" } : {}),
      limit: 50,
    },
  });
  return data.data;
}
