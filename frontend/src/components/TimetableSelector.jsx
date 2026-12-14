import React, { useEffect, useRef, useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import ApiErrorFallback from "./ApiErrorFallback";
import PageSkeleton from "./PageSkeleton";
import { AnimatePresence, motion } from "framer-motion";
import {
  FaArrowRight,
  FaBalanceScale,
  FaBell,
  FaBook,
  FaBookmark,
  FaCalendarAlt,
  FaChalkboardTeacher,
  FaChartLine,
  FaCogs,
  FaGraduationCap,
  FaLaptopCode,
  FaMicrochip,
  FaRedo,
  FaSeedling,
  FaSpa,
  FaTools,
} from "react-icons/fa";
import { MdCancel } from "react-icons/md";
import { useCoursesTree, useTodayExamStats } from "../hooks/useTimetable";
import { useSessions } from "../hooks/useSessions";

const NEUTRAL_COURSE_STYLE =
  "from-gray-800/40 border-gray-800 hover:border-gray-600";

const COURSE_VISUALS = {
  btech: { icon: FaMicrochip, accent: "text-gray-300", glow: NEUTRAL_COURSE_STYLE },
  mtech: { icon: FaCogs, accent: "text-gray-300", glow: NEUTRAL_COURSE_STYLE },
  diploma: { icon: FaTools, accent: "text-gray-300", glow: NEUTRAL_COURSE_STYLE },
  bsc_ag: { icon: FaSeedling, accent: "text-gray-300", glow: NEUTRAL_COURSE_STYLE },
  msc_ag: { icon: FaSeedling, accent: "text-gray-300", glow: NEUTRAL_COURSE_STYLE },
  mba: { icon: FaChartLine, accent: "text-gray-300", glow: NEUTRAL_COURSE_STYLE },
  bba: { icon: FaChartLine, accent: "text-gray-300", glow: NEUTRAL_COURSE_STYLE },
  bca: { icon: FaLaptopCode, accent: "text-gray-300", glow: NEUTRAL_COURSE_STYLE },
  mca: { icon: FaLaptopCode, accent: "text-gray-300", glow: NEUTRAL_COURSE_STYLE },
  pgdca: { icon: FaLaptopCode, accent: "text-gray-300", glow: NEUTRAL_COURSE_STYLE },
  ba_bed: { icon: FaChalkboardTeacher, accent: "text-gray-300", glow: NEUTRAL_COURSE_STYLE },
  bsc_bed: { icon: FaChalkboardTeacher, accent: "text-gray-300", glow: NEUTRAL_COURSE_STYLE },
  med: { icon: FaChalkboardTeacher, accent: "text-gray-300", glow: NEUTRAL_COURSE_STYLE },
  ba_llb: { icon: FaBalanceScale, accent: "text-gray-300", glow: NEUTRAL_COURSE_STYLE },
  llb: { icon: FaBalanceScale, accent: "text-gray-300", glow: NEUTRAL_COURSE_STYLE },
  llm: { icon: FaBalanceScale, accent: "text-gray-300", glow: NEUTRAL_COURSE_STYLE },
  pg_diploma_yoga: { icon: FaSpa, accent: "text-gray-300", glow: NEUTRAL_COURSE_STYLE },
  b_lib: { icon: FaBook, accent: "text-gray-300", glow: NEUTRAL_COURSE_STYLE },
};

const PREF_KEY = "myTimetablePreference";

const TimetableSelector = () => {
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const selectedSessionCode = searchParams.get("session") || "";

  const { data: sessions = [] } = useSessions();
  const activeSession = sessions.find((s) => s.isCurrent) || sessions[0];
  const effectiveSessionCode = selectedSessionCode || activeSession?.code || "";
  const {
    data: coursesData,
    isLoading: loadingCourses,
    error: coursesError,
    refetch: refetchCourses,
  } = useCoursesTree(effectiveSessionCode || undefined);
  const { data: todayStats, isSuccess: hasTodayStats } = useTodayExamStats();

  const examData = { courses: coursesData?.courses || [] };

  const [course, setCourse] = useState("");
  const [branch, setBranch] = useState("");
  const [sem, setSem] = useState("");

  const [savedPref, setSavedPref] = useState(() => {
    try {
      const raw = localStorage.getItem(PREF_KEY);
      return raw ? JSON.parse(raw) : null;
    } catch {
      return null;
    }
  });

  const selectedCourse = examData.courses.find((c) => c.id === course);
  const selectedBranch = selectedCourse?.branches.find((b) => b.id === branch);

  const handleSessionChange = (code) => {
    if (code) {
      setSearchParams({ session: code });
    } else {
      setSearchParams({});
    }
  };

  const handleSemSelect = (semId) => {
    setSem(semId);
    const newEntry = { course, branch, sem: semId, time: Date.now() };

    let existing = [];
    try {
      const stored = JSON.parse(localStorage.getItem("studentData"));
      if (Array.isArray(stored)) existing = stored;
    } catch {
      // ignore corrupted storage
    }

    localStorage.setItem("studentData", JSON.stringify([...existing, newEntry]));
    localStorage.setItem(
      PREF_KEY,
      JSON.stringify({ course, branch, sem: semId })
    );
    setSavedPref({ course, branch, sem: semId });

    const qs = effectiveSessionCode
      ? `?session=${encodeURIComponent(effectiveSessionCode)}`
      : "";
    navigate(`/${course}/${branch}/${semId}${qs}`);
  };

  const closePopup = () => {
    setCourse("");
    setBranch("");
    setSem("");
  };

  const hasCourses = examData.courses.length > 0;
  const courseSectionRef = useRef(null);

  useEffect(() => {
    if (hasCourses && courseSectionRef.current) {
      const timer = setTimeout(() => {
        courseSectionRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
      }, 80);
      return () => clearTimeout(timer);
    }
  }, [hasCourses]);

  return (
    <div className="min-h-screen w-full bg-gray-950 text-white px-4 py-6 sm:px-6 lg:px-10 flex flex-col gap-6">
      <div className="w-full max-w-6xl mx-auto flex flex-col gap-6">
        {loadingCourses ? (
          <PageSkeleton variant="jobs" />
        ) : coursesError ? (
          <ApiErrorFallback
            title="Couldn't load exam timetable"
            message="We're having trouble reaching the server right now. Try again after a moment."
            onRetry={refetchCourses}
          />
        ) : !hasCourses ? (
          <motion.div
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.25 }}
            className="w-full min-h-[65vh] flex flex-col items-center justify-center text-center px-4 gap-5"
          >
            <div className="relative flex items-center justify-center">
              <span className="absolute h-24 w-24 rounded-full bg-blue-500/10 animate-ping" />
              <span className="absolute h-20 w-20 rounded-full bg-blue-500/15 animate-pulse" />
              <div className="relative h-16 w-16 sm:h-20 sm:w-20 rounded-full bg-blue-500/15 flex items-center justify-center text-blue-400">
                <FaCalendarAlt className="text-3xl sm:text-4xl" />
              </div>
            </div>

            <div className="space-y-2 max-w-md">
              <h1 className="text-xl sm:text-3xl font-extrabold text-white tracking-tight">
                No Exam Schedule Published Yet
              </h1>
              <p className="text-xs sm:text-sm text-gray-400 leading-relaxed">
                Exam timetables for the upcoming session haven&apos;t been uploaded yet. Check
                back soon or view official campus notices for updates.
              </p>
            </div>

            <div className="flex flex-wrap items-center justify-center gap-3 pt-1">
              <button
                type="button"
                onClick={() => navigate("/notifications")}
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-500 text-xs sm:text-sm font-semibold text-white transition cursor-pointer"
              >
                <FaBell className="text-xs" />
                Check Notifications
              </button>
              <button
                type="button"
                onClick={() => refetchCourses()}
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-gray-900 hover:bg-gray-800 text-xs sm:text-sm font-semibold text-gray-200 transition cursor-pointer"
              >
                <FaRedo className="text-xs" />
                Refresh
              </button>
            </div>
          </motion.div>
        ) : (
          <>
        {/* Header + Today's Exam Count + Session Selector */}
        <div className="flex flex-col justify-center items-center gap-2.5 w-full border-b border-gray-900 pb-5 text-center">
          <h1 className="text-2xl sm:text-3xl font-bold">Live Exam Time Table</h1>

          {hasTodayStats && todayStats && (
            <div className="inline-flex items-center gap-2 px-3.5 py-1 rounded-full bg-gray-900 border border-gray-800 text-xs sm:text-sm font-medium text-gray-200">
              {todayStats.totalExams > 0 ? (
                <span>
                  <strong className="text-white">{todayStats.totalExams}</strong> Exams Today across campus{" "}
                  <span className="text-gray-400">
                    (Morning: {todayStats.morningExams} • Evening: {todayStats.eveningExams})
                  </span>
                </span>
              ) : (
                <span className="text-gray-400">0 Exams Scheduled Today</span>
              )}
            </div>
          )}

          <div className="flex flex-wrap items-center justify-center gap-2 mt-1">
            {sessions.length > 0 && (
              <select
                aria-label="Select academic session"
                value={effectiveSessionCode}
                onChange={(e) => handleSessionChange(e.target.value)}
                className="bg-gray-900 border border-gray-800 rounded-xl px-3 py-1.5 text-xs font-semibold text-gray-200 focus:outline-none focus:border-blue-500"
              >
                {sessions.map((s) => (
                  <option key={s.id} value={s.code}>
                    {s.title} {s.isCurrent ? "• Active" : ""}
                  </option>
                ))}
              </select>
            )}

            {savedPref?.course && savedPref?.branch && savedPref?.sem && (
              <button
                type="button"
                onClick={() =>
                  navigate(
                    `/${savedPref.course}/${savedPref.branch}/${savedPref.sem}${
                      selectedSessionCode
                        ? `?session=${encodeURIComponent(selectedSessionCode)}`
                        : ""
                    }`
                  )
                }
                className="px-3 py-1.5 rounded-xl bg-blue-600/20 border border-blue-500/40 text-blue-300 hover:bg-blue-600/30 text-xs font-semibold inline-flex items-center gap-1.5 transition cursor-pointer"
              >
                <FaBookmark className="text-[10px]" />
                <span>
                  My Timetable ({savedPref.course.toUpperCase()}/{savedPref.branch.toUpperCase()}/Sem {savedPref.sem})
                </span>
                <FaArrowRight className="text-[10px]" />
              </button>
            )}
          </div>
        </div>

        {/* Centered Full-Width Course Grid */}
        <div ref={courseSectionRef} className="flex flex-col gap-4 w-full items-center scroll-mt-4">
          <h2 className="text-xl sm:text-2xl font-bold">Select Your Course</h2>

          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3.5 w-full">
            {examData.courses.map((c, index) => {
              const visual = COURSE_VISUALS[c.id] || {
                icon: FaGraduationCap,
                accent: "text-gray-300",
                glow: NEUTRAL_COURSE_STYLE,
              };
              const CourseIcon = visual.icon;

              return (
                <motion.button
                  key={c.id}
                  onClick={() => {
                    setCourse(c.id);
                    setBranch("");
                    setSem("");
                  }}
                  initial={{ opacity: 0, y: 14 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.25, delay: Math.min(index * 0.03, 0.25) }}
                  className={`relative overflow-hidden h-24 sm:h-28 p-4 rounded-2xl bg-gradient-to-br ${visual.glow} to-transparent bg-gray-900/90 border transition-all duration-300 cursor-pointer group hover:-translate-y-0.5 flex flex-col items-end justify-center text-right ${
                    course === c.id ? "ring-2 ring-blue-500" : ""
                  }`}
                >
                  <CourseIcon
                    aria-hidden="true"
                    className={`absolute -left-2 -bottom-2 text-6xl ${visual.accent} opacity-20 group-hover:opacity-35 group-hover:scale-110 group-hover:-rotate-6 transition-all duration-300 pointer-events-none`}
                  />
                  <span className="relative z-10 text-base sm:text-lg font-bold uppercase text-white truncate max-w-full pl-10">
                    {c.id}
                  </span>
                  <span className="relative z-10 text-[11px] text-gray-400 font-normal truncate max-w-full pl-10">
                    {c.name}
                  </span>
                </motion.button>
              );
            })}
          </div>
        </div>
          </>
        )}
      </div>

      {/* Centered Overlay Popup (z-50) above page for Branch -> Semester on both Mobile & Desktop */}
      <AnimatePresence>
        {selectedCourse && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.16 }}
            onClick={closePopup}
            className="fixed inset-0 z-50 bg-black/75 backdrop-blur-md flex items-center justify-center p-4"
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.95, y: 12 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 12 }}
              transition={{ duration: 0.18 }}
              onClick={(e) => e.stopPropagation()}
              className="relative w-full max-w-xl max-h-[85vh] overflow-y-auto no-scrollbar rounded-2xl bg-gray-900 border border-gray-700/80 shadow-2xl p-6 space-y-6"
            >
              <button
                type="button"
                aria-label="Close branch selection"
                onClick={closePopup}
                className="absolute top-4 right-4 text-2xl text-gray-400 hover:text-red-400 transition cursor-pointer"
              >
                <MdCancel />
              </button>

              <div className="pr-8">
                <span className="text-xs uppercase tracking-wider text-blue-400 font-semibold">
                  {selectedCourse.id}
                </span>
                <h2 className="text-xl font-bold text-white">{selectedCourse.name}</h2>
              </div>

              {/* Branch Selection */}
              <div>
                <h3 className="text-sm font-semibold text-gray-300 mb-3">
                  Select Branch
                </h3>
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
                  {selectedCourse.branches.map((b) => (
                    <button
                      key={b.id}
                      onClick={() => {
                        setBranch(b.id);
                        setSem("");
                      }}
                      className={`p-3 rounded-xl text-sm font-semibold transition cursor-pointer text-center ${
                        branch === b.id
                          ? "bg-blue-600 text-white"
                          : "bg-gray-950 border border-gray-800 hover:bg-gray-800 text-gray-200"
                      }`}
                    >
                      <span className="block uppercase">{b.id}</span>
                      <span className="block text-[11px] font-normal text-gray-400 truncate">
                        {b.name}
                      </span>
                    </button>
                  ))}
                </div>
              </div>

              {/* Semester Selection */}
              {selectedBranch && (
                <div className="pt-4 border-t border-gray-800">
                  <h3 className="text-sm font-semibold text-gray-300 mb-3">
                    Select Semester
                  </h3>
                  <div className="grid grid-cols-4 sm:grid-cols-6 gap-2">
                    {selectedBranch.semesters.map((s) => (
                      <button
                        key={s.id}
                        onClick={() => handleSemSelect(s.id)}
                        className={`p-3 rounded-xl text-base font-bold flex justify-center items-center transition cursor-pointer ${
                          sem === s.id
                            ? "bg-blue-600 text-white"
                            : "bg-gray-950 border border-gray-800 hover:bg-blue-600 hover:text-white text-gray-200"
                        }`}
                      >
                        {s.id}
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};

export default TimetableSelector;
