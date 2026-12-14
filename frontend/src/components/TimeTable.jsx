import React, { useEffect, useMemo, useState } from "react";
import { useNavigate, useParams, useSearchParams } from "react-router-dom";
import { useTimetable } from "../hooks/useTimetable";
import { useSessions } from "../hooks/useSessions";
import { useNotifications } from "../hooks/useNotifications";
import Calendar from "./Calender";
import PageSkeleton from "./PageSkeleton";
import NotificationDetailModal, { CATEGORY_STYLE } from "./NotificationDetailModal";
import { AnimatePresence, motion } from "framer-motion";
import { FaBell, FaCheck, FaChevronLeft, FaChevronRight, FaShareAlt } from "react-icons/fa";
import { MdCancel } from "react-icons/md";

const MONTH_NAMES = [
  "Jan",
  "Feb",
  "Mar",
  "Apr",
  "May",
  "Jun",
  "Jul",
  "Aug",
  "Sep",
  "Oct",
  "Nov",
  "Dec",
];

const formatCompactSessionTitle = (title) => {
  if (!title) return "Even Semester Exam 25-26";
  return title
    .replace(/\bExamination\b/gi, "Exam")
    .replace(/\b20(\d{2})-20(\d{2})\b/g, "$1-$2");
};

const TimeTable = () => {
  const navigate = useNavigate();
  const { courseId, branchId, semId } = useParams();
  const [searchParams, setSearchParams] = useSearchParams();
  const sessionCode = searchParams.get("session") || "";

  const { data: sessions = [] } = useSessions();
  const activeIndex = useMemo(() => {
    if (!sessions.length) return -1;
    if (!sessionCode) {
      const currentIdx = sessions.findIndex((s) => s.isCurrent);
      return currentIdx >= 0 ? currentIdx : 0;
    }
    const idx = sessions.findIndex((s) => s.code === sessionCode);
    return idx >= 0 ? idx : 0;
  }, [sessions, sessionCode]);

  const activeSessionObj = activeIndex >= 0 ? sessions[activeIndex] : null;
  const effectiveSessionCode = activeSessionObj?.code || sessionCode || undefined;

  const {
    data: apiSubjects,
    isLoading,
    isPlaceholderData,
    isFetching,
  } = useTimetable(courseId, branchId, semId, effectiveSessionCode);

  const branch = null;
  const subjects = apiSubjects || [];

  const [now, setNow] = useState(new Date());
  const [showInfo, setShowInfo] = useState(false);
  const [modalExams, setModalExams] = useState([]);
  const [modalIndex, setModalIndex] = useState(0);
  const [notifOpen, setNotifOpen] = useState(false);
  const [notifTab, setNotifTab] = useState("relevant");
  const [selectedNotif, setSelectedNotif] = useState(null);
  const [shareCopied, setShareCopied] = useState(false);

  const handleShareExam = async (subj) => {
    const shareText = `Hey! Check out the live exam timetable on your college JSU (${courseId?.toUpperCase()} ${branchId?.toUpperCase()} Sem ${semId} — ${subj.name} on ${subj.Date}): ${window.location.href}`;
    try {
      if (navigator.share) {
        await navigator.share({
          title: `JSU Live Exam Timetable - ${subj.name}`,
          text: shareText,
          url: window.location.href,
        });
        return;
      }
      await navigator.clipboard.writeText(shareText);
      setShareCopied(true);
      setTimeout(() => setShareCopied(false), 2500);
    } catch {
      // user cancelled native share
    }
  };

  const { data: relevantNotifs = [] } = useNotifications({
    program: courseId,
    branch: branchId,
    semester: semId,
  });
  const { data: allNotifs = [] } = useNotifications({ all: true });
  const visibleNotifs = notifTab === "all" ? allNotifs : relevantNotifs;

  useEffect(() => {
    const timer = setInterval(() => setNow(new Date()), 1000);
    return () => clearInterval(timer);
  }, []);

  const calendarMonths = useMemo(() => {
    const seen = new Set();
    const monthsWithExams = [];

    for (const s of subjects) {
      if (!s.Date) continue;
      const [yStr, mStr] = s.Date.trim().split("-");
      const year = Number(yStr);
      const month = Number(mStr);
      if (!year || !month) continue;
      const key = `${year}-${month}`;
      if (!seen.has(key)) {
        seen.add(key);
        monthsWithExams.push({ year, month });
      }
    }

    return monthsWithExams.sort((a, b) =>
      a.year !== b.year ? a.year - b.year : a.month - b.month
    );
  }, [subjects]);

  const handleSlideSession = (direction) => {
    if (sessions.length <= 1) return;
    const nextIdx = activeIndex + direction;
    if (nextIdx < 0 || nextIdx >= sessions.length) return;
    setSearchParams({ session: sessions[nextIdx].code });
  };

  const getRemainingTime = (subj) => {
    const startDateTime = new Date(`${subj.Date} ${subj.startTime}`);
    const endDateTime = new Date(`${subj.Date} ${subj.endTime}`);

    let diffMs;
    let phase;
    let color;

    if (now < startDateTime) {
      diffMs = startDateTime - now;
      phase = "Upcoming";
      color = "bg-gray-700";
    } else if (now >= startDateTime && now <= endDateTime) {
      diffMs = endDateTime - now;
      phase = "Ongoing";
      color = "bg-green-800";
    } else {
      diffMs = 0;
      phase = "Finished";
      color = "bg-red-700";
    }

    const days = Math.floor(diffMs / (1000 * 60 * 60 * 24));
    const hours = Math.floor((diffMs / (1000 * 60 * 60)) % 24);
    const minutes = Math.floor((diffMs / (1000 * 60)) % 60);
    const seconds = Math.floor((diffMs / 1000) % 60);

    return { days, hours, minutes, seconds, phase, color, startTs: startDateTime.getTime() };
  };

  const todayLocalStr = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}-${String(now.getDate()).padStart(2, "0")}`;

  const sortedByTime = [...subjects].sort((a, b) => {
    const ta = new Date(`${a.Date} ${a.startTime}`).getTime() || 0;
    const tb = new Date(`${b.Date} ${b.startTime}`).getTime() || 0;
    return ta - tb;
  });

  const activeSubjects = sortedByTime.filter((s) => getRemainingTime(s).phase !== "Finished");
  const finishedSubjects = sortedByTime.filter((s) => getRemainingTime(s).phase === "Finished");

  const todaysExam =
    sortedByTime.find((s) => s.Date === todayLocalStr && getRemainingTime(s).phase === "Ongoing") ||
    sortedByTime.find((s) => s.Date === todayLocalStr && getRemainingTime(s).phase === "Upcoming") ||
    sortedByTime.find((s) => s.Date === todayLocalStr);

  const showDetails = (code) => {
    const details = subjects.find((s) => s.code === code);
    if (!details) return;
    const sameDay = subjects.filter((s) => s.Date === details.Date);
    const startIdx = Math.max(0, sameDay.findIndex((s) => s.code === code && s.name === details.name));
    setModalExams(sameDay.length ? sameDay : [details]);
    setModalIndex(startIdx);
    setShowInfo(true);
  };

  const findSub = (date) => {
    const dayNum = Number(date);
    const matches = subjects.filter((s) => Number(s.Date?.split("-")[2]) === dayNum);
    if (!matches.length) return;
    setModalExams(matches);
    setModalIndex(0);
    setShowInfo(true);
  };

  const activeModalExam = modalExams[modalIndex] || null;
  const activeModalMeta = activeModalExam ? getRemainingTime(activeModalExam) : { phase: "", color: "" };

  const showSkeleton = isLoading || (isFetching && isPlaceholderData);

  const renderSubjectCard = (subj, index) => {
    const { days, hours, minutes, seconds, phase, color } = getRemainingTime(subj);
    return (
      <motion.div
        key={`${subj.code}-${index}`}
        onClick={() => showDetails(subj.code)}
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.2, delay: Math.min(index * 0.03, 0.2) }}
        className="p-3.5 bg-[#0a0e17] border border-gray-800/60 rounded-xl cursor-pointer hover:bg-[#111726] transition flex items-center gap-3"
      >
        <div className="flex flex-col items-center justify-center border-r border-gray-700 pr-3 min-w-[44px] shrink-0">
          <p className="text-base sm:text-lg font-bold leading-tight">
            {subj.Date?.split("-")[2]}
          </p>
          <p className="text-gray-400 text-[11px] uppercase">
            {MONTH_NAMES[Number(subj.Date?.split("-")[1]) - 1]}
          </p>
        </div>

        <div className="flex-1 min-w-0">
          <p className="font-semibold text-xs sm:text-sm truncate">{subj.name}</p>
          <div className="flex items-center gap-2 text-[11px] text-gray-400 mt-0.5">
            <span>{subj.code}</span>
            <span>•</span>
            <span>
              {days}D {hours}H {minutes}M {seconds}S
            </span>
          </div>
        </div>

        <div className="flex flex-col items-end justify-center shrink-0 gap-1">
          <span className={`text-[10px] px-2 py-0.5 rounded font-semibold ${color} shine-btn`}>
            {phase}
          </span>
          <span className="text-[11px] text-gray-400">Shift {subj.shift}</span>
        </div>
      </motion.div>
    );
  };

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      transition={{ duration: 0.25 }}
      className="min-h-screen w-full bg-gray-950 text-white px-3 pt-6 pb-4 sm:px-6 sm:pt-8 lg:px-10 lg:pt-10 flex flex-col items-center"
    >
      <div className="w-full max-w-7xl mx-auto flex flex-col gap-5">
        {/* Top Bar: LIVE Blink + Session Slider (above border) */}
        <div className="flex items-center justify-between gap-2 pb-4 border-b border-gray-800/70 w-full">
          <button
            type="button"
            onClick={() => navigate("/")}
            className="shrink-0 inline-flex items-center gap-1.5 sm:gap-2 px-2 sm:px-2.5 py-1 rounded-full bg-emerald-950/50 border border-emerald-500/30 text-emerald-300 text-[10px] sm:text-xs font-bold tracking-wider uppercase hover:bg-emerald-950/80 transition"
          >
            <span className="relative flex h-2 w-2">
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75" />
              <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-400" />
            </span>
            LIVE
          </button>

          <div className="flex-1 min-w-0 flex items-center justify-center gap-1 sm:gap-2 text-gray-200">
            <button
              type="button"
              aria-label="Previous exam session"
              disabled={sessions.length <= 1 || activeIndex <= 0}
              onClick={() => handleSlideSession(-1)}
              className="shrink-0 p-1 sm:p-1.5 rounded-lg text-gray-400 hover:text-white hover:bg-gray-800/70 disabled:opacity-25 disabled:cursor-not-allowed transition"
            >
              <FaChevronLeft className="text-[10px] sm:text-xs" />
            </button>

            <span className="text-[11px] sm:text-sm font-semibold uppercase tracking-wide text-gray-200 text-center truncate">
              <span className="sm:hidden">
                {formatCompactSessionTitle(activeSessionObj?.title)}
              </span>
              <span className="hidden sm:inline">
                {activeSessionObj?.title || "Even Semester Examination 2025-2026"}
              </span>
            </span>

            <button
              type="button"
              aria-label="Next exam session"
              disabled={sessions.length <= 1 || activeIndex >= sessions.length - 1}
              onClick={() => handleSlideSession(1)}
              className="shrink-0 p-1 sm:p-1.5 rounded-lg text-gray-400 hover:text-white hover:bg-gray-800/70 disabled:opacity-25 disabled:cursor-not-allowed transition"
            >
              <FaChevronRight className="text-[10px] sm:text-xs" />
            </button>
          </div>

          {/* Top-Right Notification Bell */}
          <div className="relative shrink-0">
            <button
              type="button"
              aria-label="Open notifications"
              onClick={() => setNotifOpen((prev) => !prev)}
              className="relative p-2 rounded-xl bg-[#0a0e17] border border-gray-800/60 hover:border-gray-700 text-gray-300 hover:text-white transition"
            >
              <FaBell className="text-sm" />
              {relevantNotifs.length > 0 && (
                <span className="absolute -top-1 -right-1 h-4 min-w-[16px] px-1 rounded-full bg-red-600 text-[10px] font-bold text-white flex items-center justify-center">
                  {relevantNotifs.length}
                </span>
              )}
            </button>

            <AnimatePresence>
              {notifOpen && (
                <motion.div
                  initial={{ opacity: 0, y: 8, scale: 0.96 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  exit={{ opacity: 0, y: 6, scale: 0.96 }}
                  transition={{ duration: 0.15 }}
                  className="absolute right-0 mt-2 w-80 max-w-[90vw] rounded-2xl bg-gray-900/95 backdrop-blur-xl border border-gray-700/80 shadow-2xl p-3 z-50 space-y-3"
                >
                  <div className="flex items-center justify-between gap-2 border-b border-gray-800 pb-2">
                    <div className="flex gap-1">
                      <button
                        type="button"
                        onClick={() => setNotifTab("relevant")}
                        className={`px-2.5 py-1 rounded-lg text-xs font-semibold transition ${
                          notifTab === "relevant"
                            ? "bg-blue-600 text-white"
                            : "text-gray-400 hover:text-white"
                        }`}
                      >
                        For You ({relevantNotifs.length})
                      </button>
                      <button
                        type="button"
                        onClick={() => setNotifTab("all")}
                        className={`px-2.5 py-1 rounded-lg text-xs font-semibold transition ${
                          notifTab === "all"
                            ? "bg-blue-600 text-white"
                            : "text-gray-400 hover:text-white"
                        }`}
                      >
                        All ({allNotifs.length})
                      </button>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        setNotifOpen(false);
                        navigate(`/notifications?program=${courseId}&branch=${branchId}&semester=${semId}`);
                      }}
                      className="text-[11px] text-blue-400 hover:underline font-semibold"
                    >
                      Open Page →
                    </button>
                  </div>

                  <div className="max-h-64 overflow-y-auto no-scrollbar space-y-1.5">
                    {visibleNotifs.length === 0 ? (
                      <p className="text-xs text-gray-500 text-center py-6">
                        No notifications right now.
                      </p>
                    ) : (
                      visibleNotifs.slice(0, 8).map((n) => {
                        const style = CATEGORY_STYLE[n.category] || CATEGORY_STYLE.GENERAL;
                        return (
                          <button
                            key={n.id}
                            type="button"
                            onClick={() => {
                              setNotifOpen(false);
                              setSelectedNotif(n);
                            }}
                            className="w-full p-2.5 rounded-xl bg-gray-950/70 hover:bg-gray-800 border border-gray-800/80 text-left flex items-start gap-2.5 transition"
                          >
                            <span className={`h-2 w-2 rounded-full mt-1.5 shrink-0 ${style.dot}`} />
                            <div className="min-w-0 flex-1">
                              <p className="text-xs font-semibold text-white truncate">{n.title}</p>
                              <p className="text-[11px] text-gray-400 mt-0.5">
                                {new Date(n.publishedAt || n.createdAt).toLocaleString([], {
                                  day: "2-digit",
                                  month: "short",
                                  hour: "2-digit",
                                  minute: "2-digit",
                                })}
                              </p>
                            </div>
                          </button>
                        );
                      })
                    )}
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        </div>

        {/* 3-Section Short Selector Bar below the border, right above calendar */}
        <div
          onClick={() => navigate("/timetable")}
          title="Change Course, Branch or Semester"
          className="w-full bg-[#0a0e17] hover:bg-[#111726] border border-gray-800/60 rounded-xl p-3 flex flex-wrap justify-center items-center gap-4 sm:gap-8 text-xs sm:text-sm cursor-pointer transition"
        >
          <span className="sm:border-r sm:pr-8 border-gray-700 uppercase">
            <span className="font-semibold text-gray-400">Course:</span>{" "}
            <span className="font-bold text-white">{courseId}</span>
          </span>
          <span className="sm:border-r sm:pr-8 border-gray-700 uppercase">
            <span className="font-semibold text-gray-400">Branch:</span>{" "}
            <span className="font-bold text-white">{branchId}</span>
          </span>
          <span>
            <span className="font-semibold text-gray-400">Semester:</span>{" "}
            <span className="font-bold text-white">{semId}</span>
          </span>
        </div>

        {/* Today's Exam Live Hero Countdown (shown above calendar on exam day) */}
        {todaysExam && (() => {
          const t = getRemainingTime(todaysExam);
          const pad = (n) => String(n).padStart(2, "0");
          return (
            <div
              onClick={() => showDetails(todaysExam.code, t.phase, t.color)}
              className="w-full bg-[#0a0e17] hover:bg-[#111726] border border-gray-700/80 rounded-2xl p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 cursor-pointer transition"
            >
              <div className="space-y-1">
                <div className="flex items-center gap-2">
                  <span className={`px-2.5 py-0.5 rounded-full text-[11px] font-bold ${t.color}`}>
                    {t.phase === "Ongoing"
                      ? "Exam Ongoing"
                      : t.phase === "Upcoming"
                      ? "Today's Exam — Starting Soon"
                      : "Finished Today"}
                  </span>
                  <span className="text-xs text-gray-400 font-semibold">{todaysExam.code}</span>
                </div>
                <h2 className="text-lg sm:text-xl font-bold text-white">{todaysExam.name}</h2>
                <p className="text-xs text-gray-400">
                  {todaysExam.startTime} – {todaysExam.endTime} • Shift {todaysExam.shift}
                </p>
              </div>

              <div className="text-left sm:text-right shrink-0">
                <p className="text-[11px] uppercase tracking-wider text-gray-400">
                  {t.phase === "Ongoing"
                    ? "Time Left"
                    : t.phase === "Upcoming"
                    ? "Starts In"
                    : "Status"}
                </p>
                <p className="text-2xl sm:text-3xl font-extrabold font-mono text-white tracking-tight">
                  {t.phase === "Finished"
                    ? "Completed"
                    : `${pad(t.hours)}:${pad(t.minutes)}:${pad(t.seconds)}`}
                </p>
              </div>
            </div>
          );
        })()}

        {/* Subject Detail Modal */}
        {showInfo && (
          <div className="fixed inset-0 bg-black/80 backdrop-blur-md flex justify-center items-center z-50 p-4">
            <div className="relative w-full max-w-sm bg-gray-900 border border-gray-800 rounded-xl p-5 shadow-lg">
              <button
                type="button"
                aria-label="Close details"
                onClick={() => setShowInfo(false)}
                className="absolute top-4 right-4 text-xl text-gray-400 hover:text-red-500"
              >
                <MdCancel />
              </button>

              {activeModalExam ? (
                <div className="space-y-4 mt-2 text-left">
                  {modalExams.length > 1 && (
                    <div className="flex items-center justify-between gap-2 pr-8 pb-2 border-b border-gray-800/80 text-xs">
                      <span className="text-blue-400 font-semibold">
                        Exam {modalIndex + 1} of {modalExams.length} on this day
                      </span>
                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          disabled={modalIndex <= 0}
                          onClick={() => setModalIndex((i) => Math.max(0, i - 1))}
                          className="px-2 py-1 rounded bg-gray-800 hover:bg-gray-700 disabled:opacity-40 cursor-pointer"
                        >
                          Prev
                        </button>
                        <button
                          type="button"
                          disabled={modalIndex >= modalExams.length - 1}
                          onClick={() => setModalIndex((i) => Math.min(modalExams.length - 1, i + 1))}
                          className="px-2 py-1 rounded bg-gray-800 hover:bg-gray-700 disabled:opacity-40 cursor-pointer"
                        >
                          Next
                        </button>
                      </div>
                    </div>
                  )}

                  <div className="flex items-center justify-between gap-2 pr-8">
                    <span className={`inline-block px-2.5 py-0.5 text-xs font-semibold rounded-full ${activeModalMeta.color}`}>
                      {activeModalMeta.phase}
                    </span>
                    <span className="text-xs font-semibold uppercase text-gray-400">
                      {courseId} • {branchId} • Sem {semId}
                    </span>
                  </div>

                  <div className="space-y-1">
                    <h2 className="text-xl font-bold text-white leading-snug">
                      {activeModalExam.name}
                    </h2>
                    <p className="text-xs font-semibold text-blue-400 uppercase tracking-wider">
                      {activeModalExam.code}
                    </p>
                  </div>

                  <div className="grid grid-cols-2 rounded-xl bg-gray-950/80 border border-gray-800/80 overflow-hidden text-xs">
                    <div className="p-3 border-r border-b border-gray-800/80">
                      <p className="text-gray-500">Exam Date</p>
                      <p className="font-semibold text-gray-100 mt-0.5">
                        {activeModalExam.Date?.split("-")[2]} {MONTH_NAMES[Number(activeModalExam.Date?.split("-")[1]) - 1]} {activeModalExam.Date?.split("-")[0]}
                      </p>
                    </div>
                    <div className="p-3 border-b border-gray-800/80">
                      <p className="text-gray-500">Timing</p>
                      <p className="font-semibold text-gray-100 mt-0.5">
                        {activeModalExam.startTime} – {activeModalExam.endTime}
                      </p>
                    </div>
                    <div className="p-3 border-r border-gray-800/80">
                      <p className="text-gray-500">Shift</p>
                      <p className="font-semibold text-gray-100 mt-0.5">
                        {activeModalExam.shift === "M" ? "Morning (M)" : "Evening (E)"}
                      </p>
                    </div>
                    <div className="p-3">
                      <p className="text-gray-500">Branch</p>
                      <p className="font-semibold text-gray-100 mt-0.5 truncate">
                        {branch?.name || branchId?.toUpperCase()}
                      </p>
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={() => handleShareExam(activeModalExam)}
                    className="w-full py-2.5 px-4 rounded-xl bg-blue-600 hover:bg-blue-500 text-white text-xs font-semibold inline-flex items-center justify-center gap-2 transition cursor-pointer"
                  >
                    {shareCopied ? (
                      <>
                        <FaCheck /> Link &amp; Message Copied!
                      </>
                    ) : (
                      <>
                        <FaShareAlt /> Share Timetable Link
                      </>
                    )}
                  </button>
                </div>
              ) : (
                <p className="text-center font-bold text-xl py-16">Not an Exam Day</p>
              )}
            </div>
          </div>
        )}

        {/* Responsive Timetable Content */}
        {showSkeleton ? (
          <PageSkeleton variant="timetable" />
        ) : (
          <>
            {/* Mobile Layout: Swipeable Monthly Calendar Carousel + Concise Stacked Exam Cards */}
            <div className="lg:hidden flex flex-col gap-4 w-full">
              {calendarMonths.length > 0 && (
                <>
                  <div className="flex items-center justify-between text-xs text-gray-400 px-1">
                    <span>
                      Total months of exams: {calendarMonths.length}
                    </span>
                    {calendarMonths.length > 1 && <span>Swipe →</span>}
                  </div>

                  <div className="flex overflow-x-auto snap-x snap-mandatory gap-3 pb-2 no-scrollbar w-full">
                    {calendarMonths.map((cm) => (
                      <div
                        key={`${cm.year}-${cm.month}`}
                        className={
                          calendarMonths.length === 1
                            ? "w-full"
                            : "snap-center shrink-0 w-[86vw] sm:w-[340px]"
                        }
                      >
                        <Calendar
                          year={cm.year}
                          month={cm.month}
                          examDate={subjects.map((d) => d.Date)}
                          CalDate={findSub}
                        />
                      </div>
                    ))}
                  </div>
                </>
              )}

              <div className="space-y-2 w-full">
                <p className="text-xs text-gray-400 px-1">
                  Total number of exams: {subjects.length}
                </p>
                {subjects.length === 0 ? (
                  <div className="p-6 rounded-xl bg-gray-900 border border-gray-800 text-center text-gray-400 text-sm">
                    No exam dates published for this semester in the selected session.
                  </div>
                ) : (
                  <>
                    {activeSubjects.map((subj, idx) => renderSubjectCard(subj, idx))}
                    {activeSubjects.length > 0 && finishedSubjects.length > 0 && (
                      <div className="border-t border-gray-800/80 my-3 pt-2">
                        <p className="text-[11px] text-gray-500 px-1 mb-2">Finished Exams</p>
                      </div>
                    )}
                    {finishedSubjects.map((subj, idx) => renderSubjectCard(subj, idx + activeSubjects.length))}
                  </>
                )}
              </div>
            </div>

            {/* Desktop Layout: Full-Width 12-Col Split (Calendars Left + 2-Col Concise Exam Grid Right) */}
            <div className="hidden lg:grid lg:grid-cols-12 gap-6 w-full items-start">
              <div className="lg:col-span-5 flex flex-col gap-3">
                <p className="text-xs text-gray-400">
                  Total months of exams: {calendarMonths.length}
                </p>
                <div className="space-y-4">
                {calendarMonths.map((cm) => (
                  <Calendar
                    key={`${cm.year}-${cm.month}`}
                    year={cm.year}
                    month={cm.month}
                    examDate={subjects.map((d) => d.Date)}
                    CalDate={findSub}
                  />
                ))}
                </div>
              </div>

              <div className="lg:col-span-7 flex flex-col gap-3">
                <p className="text-xs text-gray-400">
                  Total number of exams: {subjects.length}
                </p>
                {subjects.length === 0 ? (
                  <div className="p-8 rounded-xl bg-gray-900 border border-gray-800 text-center text-gray-400 text-sm">
                    No exam dates published for this semester in the selected session.
                  </div>
                ) : (
                  <>
                    {activeSubjects.length > 0 && (
                      <div className="grid grid-cols-1 xl:grid-cols-2 gap-3 content-start">
                        {activeSubjects.map((subj, idx) => renderSubjectCard(subj, idx))}
                      </div>
                    )}

                    {activeSubjects.length > 0 && finishedSubjects.length > 0 && (
                      <div className="border-t border-gray-800/80 pt-3">
                        <p className="text-xs text-gray-500 mb-2">Finished Exams</p>
                      </div>
                    )}

                    {finishedSubjects.length > 0 && (
                      <div className="grid grid-cols-1 xl:grid-cols-2 gap-3 content-start">
                        {finishedSubjects.map((subj, idx) =>
                          renderSubjectCard(subj, idx + activeSubjects.length)
                        )}
                      </div>
                    )}
                  </>
                )}
              </div>
            </div>
          </>
        )}
      </div>

      <NotificationDetailModal
        notification={selectedNotif}
        onClose={() => setSelectedNotif(null)}
      />

      {/* Floating Share Button above 3-dots (Timetable page only) */}
      <button
        type="button"
        aria-label="Share timetable"
        title="Share Timetable"
        onClick={() =>
          handleShareExam(
            subjects[0] || {
              name: `${courseId?.toUpperCase()} ${branchId?.toUpperCase()} Sem ${semId}`,
              Date: "",
            }
          )
        }
        className="fixed bottom-18 right-4 z-40 h-11 w-11 rounded-full bg-[#0a0e17] hover:bg-[#111726] border border-gray-700 hover:border-blue-500 text-gray-200 hover:text-white shadow-xl flex items-center justify-center transition print:hidden cursor-pointer"
      >
        {shareCopied ? <FaCheck className="text-sm text-emerald-400" /> : <FaShareAlt className="text-sm" />}
      </button>
    </motion.div>
  );
};

export default TimeTable;
