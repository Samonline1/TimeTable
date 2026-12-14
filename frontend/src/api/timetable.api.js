import { apiClient } from "./client";

export async function fetchCoursesTree(session) {
  const { data } = await apiClient.get("/timetables/courses", {
    params: session ? { session } : undefined,
  });
  return data.data;
}

export async function fetchTimetable({ program, branch, semester, session }) {
  const { data } = await apiClient.get("/timetables", {
    params: {
      ...(program ? { program } : {}),
      ...(branch ? { branch } : {}),
      ...(semester ? { semester } : {}),
      ...(session ? { session } : {}),
      limit: 200,
    },
  });
  return data.data;
}

export async function fetchTodayExamStats(date) {
  const { data } = await apiClient.get("/timetables/stats/today", {
    params: date ? { date } : undefined,
  });
  return data.data;
}
