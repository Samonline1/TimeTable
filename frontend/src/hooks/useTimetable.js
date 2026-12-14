import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { fetchCoursesTree, fetchTimetable, fetchTodayExamStats } from "../api/timetable.api";

const ONE_MONTH_MS = 30 * 24 * 60 * 60 * 1000;

export function useTodayExamStats() {
  return useQuery({
    queryKey: ["timetable", "stats", "today"],
    queryFn: () => fetchTodayExamStats(),
    staleTime: 12 * 60 * 60 * 1000,
    gcTime: ONE_MONTH_MS,
    refetchOnWindowFocus: false,
    retry: 1,
  });
}

export function useCoursesTree(session) {
  return useQuery({
    queryKey: ["coursesTree", session || "default"],
    queryFn: () => fetchCoursesTree(session),
    staleTime: ONE_MONTH_MS,
    gcTime: ONE_MONTH_MS,
    refetchOnMount: false,
    refetchOnWindowFocus: false,
    retry: 1,
  });
}

export function useTimetable(program, branch, semester, sessionId) {
  return useQuery({
    queryKey: ["timetable", program, branch, semester, sessionId || "default"],
    queryFn: () => fetchTimetable({ program, branch, semester, session: sessionId }),
    enabled: Boolean(program && branch && semester),
    placeholderData: keepPreviousData,
    staleTime: ONE_MONTH_MS,
    gcTime: ONE_MONTH_MS,
    refetchOnMount: false,
    refetchOnWindowFocus: false,
    retry: 1,
  });
}
