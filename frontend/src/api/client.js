import axios from "axios";

export const API_BASE_URL =
  import.meta.env.VITE_API_BASE_URL || "http://localhost:5000/api/v1";

export const apiClient = axios.create({
  baseURL: API_BASE_URL,
  timeout: 200000,
  headers: {
    Accept: "application/json",
    "Content-Type": "application/json",
  },
});

export { fetchCoursesTree, fetchTimetable } from "./timetable.api";
export { fetchSessions } from "./sessions.api";
export { fetchJobs } from "./jobs.api";
