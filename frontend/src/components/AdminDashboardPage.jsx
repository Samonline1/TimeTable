import React, { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { useQueryClient } from "@tanstack/react-query";
import {
  FaBuilding,
  FaCheckCircle,
  FaExclamationCircle,
  FaEye,
  FaLifeRing,
  FaLock,
  FaSignOutAlt,
  FaTrash,
  FaUnlock,
} from "react-icons/fa";
import { MdCancel } from "react-icons/md";
import {
  adminLogout,
  clearSessionTimetables,
  commitTimetableCsv,
  createAdminBuilding,
  createAdminContact,
  createAdminJob,
  createAdminNotification,
  createAdminSession,
  deleteAdminAssignment,
  deleteAdminBuilding,
  deleteAdminContact,
  deleteAdminItem,
  deleteAdminNotification,
  deleteAdminProject,
  deleteAdminSession,
  fetchAdminAssignments,
  fetchAdminBuilderLink,
  fetchAdminBuildings,
  fetchAdminDashboard,
  fetchAdminItems,
  fetchAdminNotifications,
  fetchAdminProjects,
  fetchAdminRoomLocatorSetting,
  fetchAdminRooms,
  fetchAdminSessions,
  fetchAdminTrustHire,
  fetchContacts,
  getAdminToken,
  importAllocationsCsv,
  setAdminToken,
  toggleAdminRoomLocatorSetting,
  updateAdminBuilding,
  updateAdminBuilderLink,
  updateAdminContact,
  updateAdminNotification,
  updateAdminSession,
  updateItemStatus,
  updateProjectStatus,
  validateTimetableCsv,
  verifyAdminSession,
} from "../api/admin.api";
import ConfirmDialog from "./ConfirmDialog";
import PageSkeleton from "./PageSkeleton";
import SafeImage from "./SafeImage";

const CSV_EXAMPLE = `sessionCode,programCode,programName,branchCode,branchName,semesterCode,subjectCode,subjectName,examDate,startTime,endTime,shift,examType,notes
2026-27-odd,btech,Bachelor of Technology,cs,Computer Science Engineering,5,BTCS501,Database Management System,2026-12-17,10:00 AM,01:00 PM,M,REGULAR,`;

const INPUT_CLS =
  "w-full bg-gray-950/80 border border-gray-800/70 rounded-lg px-3.5 py-2 text-sm text-white placeholder-gray-500 focus:outline-none focus:border-blue-500";

const AdminDashboardPage = () => {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [adminUser, setAdminUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [tab, setTab] = useState("sessions");
  const [dashboard, setDashboard] = useState(null);
  const [projects, setProjects] = useState([]);
  const [items, setItems] = useState([]);
  const [buildings, setBuildings] = useState([]);
  const [rooms, setRooms] = useState([]);
  const [contacts, setContacts] = useState([]);
  const [sessions, setSessions] = useState([]);
  const [notificationsList, setNotificationsList] = useState([]);
  const [trustHireJobs, setTrustHireJobs] = useState([]);
  const [previewTrustHire, setPreviewTrustHire] = useState(null);
  const [assignments, setAssignments] = useState([]);
  const [previewAssignment, setPreviewAssignment] = useState(null);
  const [roomLocatorEnabled, setRoomLocatorEnabled] = useState(false);
  const [togglingRoomLock, setTogglingRoomLock] = useState(false);
  const [builderLink, setBuilderLink] = useState("");
  const [savingBuilderLink, setSavingBuilderLink] = useState(false);
  const [feedback, setFeedback] = useState(null); // { type: "success" | "error", text: string }

  // Confirmation modal state
  const [confirmState, setConfirmState] = useState(null);
  // Lost & Found "Show" detail modal
  const [previewItem, setPreviewItem] = useState(null);
  // Project "Show" detail modal
  const [previewProject, setPreviewProject] = useState(null);

  // Simplified Session form (Even/Odd, Code, Title, Active)
  const [editingSessionId, setEditingSessionId] = useState("");
  const [sessSemType, setSessSemType] = useState("EVEN");
  const [sessCode, setSessCode] = useState("");
  const [sessTitle, setSessTitle] = useState("");
  const [sessActive, setSessActive] = useState(true);

  // CSV Import state
  const [csvFile, setCsvFile] = useState(null);
  const [csvText, setCsvText] = useState("");
  const [csvMode, setCsvMode] = useState("UPDATE");
  const [csvReport, setCsvReport] = useState(null);
  const [csvBusy, setCsvBusy] = useState(false);

  // Building & Seat CSV Upload state
  const [editingBuildingId, setEditingBuildingId] = useState("");
  const [bldCode, setBldCode] = useState("");
  const [bldName, setBldName] = useState("");
  const [bldLocation, setBldLocation] = useState("");
  const [bldImage, setBldImage] = useState("");

  // Building Seat CSV Upload state
  const [seatCsvBuildingId, setSeatCsvBuildingId] = useState("");
  const [seatCsvFile, setSeatCsvFile] = useState(null);
  const [seatCsvText, setSeatCsvText] = useState("");
  const [seatCsvBusy, setSeatCsvBusy] = useState(false);

  // Help & Contacts state
  const [editingContactId, setEditingContactId] = useState("");
  const [cRole, setCRole] = useState("");
  const [cDept, setCDept] = useState("");
  const [cEmail, setCEmail] = useState("");
  const [cPhone, setCPhone] = useState("");
  const [cAvail, setCAvail] = useState("");
  const [cNotes, setCNotes] = useState("");

  // Job & Notification forms
  const [jobTitle, setJobTitle] = useState("");
  const [jobCompany, setJobCompany] = useState("");
  const [jobRole, setJobRole] = useState("");
  const [jobLocation, setJobLocation] = useState("");
  const [jobApplyUrl, setJobApplyUrl] = useState("");
  const [jobDescription, setJobDescription] = useState("");

  const [editingNotifId, setEditingNotifId] = useState("");
  const [notifTitle, setNotifTitle] = useState("");
  const [notifMessage, setNotifMessage] = useState("");
  const [notifCategory, setNotifCategory] = useState("GENERAL");
  const [notifSource, setNotifSource] = useState("");
  const [notifImageUrl, setNotifImageUrl] = useState("");

  const showSuccess = (text) => setFeedback({ type: "success", text });
  const showError = (err, fallback = "Action failed. Please check your inputs.") => {
    const msg = err?.response?.data?.message || err?.message || fallback;
    setFeedback({ type: "error", text: msg });
  };

  const loadAll = async () => {
    try {
      const [me, dash, projList, itemList, bldList, roomList, contactList, sessList, notifList, thList, rlEnabled, assignList, bLink] =
        await Promise.all([
          verifyAdminSession(),
          fetchAdminDashboard(),
          fetchAdminProjects(),
          fetchAdminItems(),
          fetchAdminBuildings().catch(() => []),
          fetchAdminRooms().catch(() => []),
          fetchContacts().catch(() => []),
          fetchAdminSessions().catch(() => []),
          fetchAdminNotifications().catch(() => []),
          fetchAdminTrustHire().catch(() => []),
          fetchAdminRoomLocatorSetting().catch(() => false),
          fetchAdminAssignments().catch(() => []),
          fetchAdminBuilderLink().catch(() => ""),
        ]);
      setAdminUser(me);
      setDashboard(dash);
      setProjects(projList);
      setItems(itemList);
      setBuildings(bldList || []);
      setRooms(roomList || []);
      setContacts(contactList || []);
      setSessions(sessList || []);
      setNotificationsList(notifList || []);
      setTrustHireJobs(thList || []);
      setRoomLocatorEnabled(Boolean(rlEnabled));
      setAssignments(assignList || []);
      setBuilderLink(bLink || "");
      queryClient.invalidateQueries({ queryKey: ["sessions"] });
      queryClient.invalidateQueries({ queryKey: ["timetable"] });
      if (!seatCsvBuildingId && bldList?.[0]?.id) setSeatCsvBuildingId(bldList[0].id);
    } catch (err) {
      if (err.response?.status === 401 || err.response?.status === 403) {
        setAdminToken("");
        navigate("/admin/login");
      } else {
        showError(err, "Failed to load admin data.");
      }
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (!getAdminToken()) {
      navigate("/admin/login");
      return;
    }
    loadAll();
  }, []);

  const handleCreateSession = async (e) => {
    e.preventDefault();
    try {
      if (editingSessionId) {
        await updateAdminSession(editingSessionId, {
          title: sessTitle.trim(),
          semesterType: sessSemType,
          isCurrent: sessActive,
        });
        showSuccess("Academic session updated successfully.");
      } else {
        await createAdminSession({
          code: sessCode.trim(),
          title: sessTitle.trim(),
          semesterType: sessSemType,
          status: "PUBLISHED",
          isCurrent: sessActive,
        });
        showSuccess("Academic session created successfully.");
      }
      setEditingSessionId("");
      setSessCode("");
      setSessTitle("");
      loadAll();
    } catch (err) {
      showError(err, "Failed to save session.");
    }
  };

  const handleValidateCsv = async () => {
    const fileToSend =
      csvFile ||
      (csvText.trim()
        ? new File([csvText.trim()], "timetable.csv", { type: "text/csv" })
        : null);
    if (!fileToSend) {
      return showError(null, "Please choose a CSV file or paste CSV text first.");
    }
    setCsvBusy(true);
    try {
      const report = await validateTimetableCsv(fileToSend, csvMode);
      setCsvReport(report);
      if ((report.errorRows ?? 0) > 0) {
        showError(
          null,
          `Validation found ${report.errorRows} error(s) out of ${report.totalRows ?? 0} rows. Check the error list below.`
        );
      } else {
        showSuccess(
          `Validated ${report.totalRows ?? 0} rows (${report.validRows ?? 0} valid, 0 errors). Ready to Commit!`
        );
      }
    } catch (err) {
      showError(err, "CSV validation failed.");
    } finally {
      setCsvBusy(false);
    }
  };

  const handleCommitCsv = async () => {
    if (!csvReport?.importId) return;
    setCsvBusy(true);
    try {
      const res = await commitTimetableCsv(csvReport.importId);
      setCsvReport(null);
      setCsvFile(null);
      setCsvText("");
      queryClient.invalidateQueries({ queryKey: ["timetable"] });
      showSuccess(`Timetable committed (${res.insertedCount ?? 0} added, ${res.updatedCount ?? 0} updated).`);
    } catch (err) {
      showError(err, "CSV commit failed.");
    } finally {
      setCsvBusy(false);
    }
  };

  const handleCreateBuilding = async (e) => {
    e.preventDefault();
    try {
      if (editingBuildingId) {
        const updated = await updateAdminBuilding(editingBuildingId, {
          name: bldName.trim(),
          location: bldLocation.trim() || undefined,
          imageUrl: bldImage.trim() || undefined,
        });
        showSuccess(`Building "${updated.name}" updated.`);
      } else {
        const created = await createAdminBuilding({
          code: bldCode.trim().toUpperCase(),
          name: bldName.trim(),
          location: bldLocation.trim() || undefined,
          imageUrl: bldImage.trim() || undefined,
        });
        setSeatCsvBuildingId(created.id);
        showSuccess(`Building "${created.name}" created.`);
      }
      setEditingBuildingId("");
      setBldCode("");
      setBldName("");
      setBldLocation("");
      setBldImage("");
      loadAll();
    } catch (err) {
      showError(err, "Failed to save building.");
    }
  };

  const handleSeatCsvUpload = async (confirmUpdate = false) => {
    if (!seatCsvBuildingId) return showError(null, "Please select a building first.");
    const fileToSend =
      seatCsvFile ||
      (seatCsvText.trim()
        ? new File([seatCsvText.trim()], "seats.csv", { type: "text/csv" })
        : null);
    if (!fileToSend) {
      return showError(null, "Please choose a CSV file or paste CSV text first.");
    }
    setSeatCsvBusy(true);
    try {
      const res = await importAllocationsCsv(seatCsvBuildingId, fileToSend, confirmUpdate);
      if (res?.requiresConfirmation) {
        setConfirmState({
          title: "Building Already Has Assigned Data",
          message:
            res.message ||
            "This building already has assigned seat data. Do you want to update it with the new CSV?",
          variant: "default",
          confirmLabel: "Yes, Update Data",
          action: async () => {
            await handleSeatCsvUpload(true);
          },
        });
        return;
      }
      setSeatCsvFile(null);
      setSeatCsvText("");
      showSuccess(res?.message || "Building seat CSV uploaded successfully.");
      loadAll();
    } catch (err) {
      showError(err, "Failed to upload building seat CSV.");
    } finally {
      setSeatCsvBusy(false);
    }
  };

  const handleUpsertAllocation = async (e) => {
    e.preventDefault();
    try {
      await upsertRoomAllocation({
        roomId: allocRoomId,
        rollNumber: allocRoll.trim(),
        seatNumber: allocSeat.trim(),
        examNote: allocNote.trim() || undefined,
      });
      setAllocRoll("");
      setAllocSeat("");
      setAllocNote("");
      const updated = await fetchRoomAllocations(allocRoomId);
      setRoomAllocations(updated || []);
      showSuccess("Roll number & seat saved.");
    } catch (err) {
      showError(err, "Failed to save seat allocation.");
    }
  };

  const handleSaveContact = async (e) => {
    e.preventDefault();
    try {
      const payload = {
        role: cRole.trim(),
        department: cDept.trim(),
        email: cEmail.trim(),
        phone: cPhone.trim(),
        availability: cAvail.trim(),
        notes: cNotes.trim(),
      };
      if (editingContactId) {
        await updateAdminContact(editingContactId, payload);
        showSuccess("Contact updated.");
      } else {
        await createAdminContact(payload);
        showSuccess("Contact added.");
      }
      setEditingContactId("");
      setCRole("");
      setCDept("");
      setCEmail("");
      setCPhone("");
      setCAvail("");
      setCNotes("");
      loadAll();
    } catch (err) {
      showError(err, "Failed to save contact.");
    }
  };

  const handleCreateJob = async (e) => {
    e.preventDefault();
    try {
      await createAdminJob({
        title: jobTitle,
        company: jobCompany,
        role: jobRole,
        location: jobLocation || "Remote",
        applyUrl: jobApplyUrl || undefined,
        description: jobDescription,
      });
      setJobTitle("");
      setJobCompany("");
      setJobRole("");
      setJobLocation("");
      setJobApplyUrl("");
      setJobDescription("");
      showSuccess("Job update published.");
    } catch (err) {
      showError(err, "Failed to publish job.");
    }
  };

  const handleCreateNotification = async (e) => {
    e.preventDefault();
    try {
      const payload = {
        title: notifTitle,
        message: notifMessage,
        category: notifCategory,
        source: notifSource || undefined,
        imageUrl: notifImageUrl || undefined,
      };
      if (editingNotifId) {
        await updateAdminNotification(editingNotifId, payload);
        showSuccess("Notification updated.");
      } else {
        await createAdminNotification(payload);
        showSuccess("Notification published.");
      }
      setEditingNotifId("");
      setNotifTitle("");
      setNotifMessage("");
      setNotifSource("");
      setNotifImageUrl("");
      setNotifCategory("GENERAL");
      queryClient.invalidateQueries({ queryKey: ["notifications"] });
      loadAll();
    } catch (err) {
      showError(err, "Failed to save notification.");
    }
  };

  const handleLogout = async () => {
    await adminLogout();
    navigate("/admin/login");
  };

  return (
    <div className="min-h-screen w-full bg-gray-950 text-white px-4 py-6 sm:px-6 lg:px-10">
      <div className="max-w-6xl mx-auto space-y-6">
        {/* Top Bar */}
        <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-gray-800/50">
          <div>
            <h1 className="text-xl sm:text-2xl font-bold tracking-tight">Admin Console</h1>
            <p className="text-xs text-gray-400">
              {adminUser ? `Signed in as ${adminUser.email}` : "Verifying session..."}
            </p>
          </div>
          <button
            type="button"
            onClick={handleLogout}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-gray-900/80 hover:bg-gray-800 text-xs font-semibold text-gray-200 cursor-pointer transition"
          >
            <FaSignOutAlt /> Logout
          </button>
        </div>

        {/* Success / Error Toast Banner */}
        {feedback && (
          <div
            className={`px-4 py-3 rounded-lg text-xs sm:text-sm flex items-center justify-between gap-3 ${
              feedback.type === "error"
                ? "bg-red-950/60 text-red-200"
                : "bg-emerald-950/60 text-emerald-200"
            }`}
          >
            <span className="inline-flex items-center gap-2">
              {feedback.type === "error" ? (
                <FaExclamationCircle className="text-red-400 shrink-0" />
              ) : (
                <FaCheckCircle className="text-emerald-400 shrink-0" />
              )}
              {feedback.text}
            </span>
            <button
              type="button"
              onClick={() => setFeedback(null)}
              className="text-gray-400 hover:text-white cursor-pointer"
            >
              Dismiss
            </button>
          </div>
        )}

        {/* Calm Summary Strip */}
        {loading ? (
          <PageSkeleton variant="jobs" />
        ) : dashboard?.stats && (
          <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
            {[
              { label: "Total Projects", value: dashboard.stats.totalProjects ?? 0 },
              { label: "Active Projects", value: dashboard.stats.activeProjects ?? 0 },
              { label: "Lost Reports", value: dashboard.stats.totalLostReports ?? 0 },
              { label: "Found Reports", value: dashboard.stats.totalFoundReports ?? 0 },
              { label: "Resolved Items", value: dashboard.stats.resolvedItems ?? 0 },
            ].map((s) => (
              <div
                key={s.label}
                className="p-4 rounded-xl bg-[#0a0e17]"
              >
                <p className="text-[11px] uppercase tracking-wider text-gray-400">{s.label}</p>
                <p className="text-2xl font-bold text-white mt-1">{s.value}</p>
              </div>
            ))}
          </div>
        )}

        {/* Minimal Navigation Tabs */}
        <div className="flex flex-wrap gap-2 pb-2">
          {[
            { id: "sessions", label: "Sessions & Timetable" },
            { id: "items", label: `Lost & Found (${items.length})` },
            { id: "projects", label: `Projects (${projects.length})` },
            { id: "rooms", label: `Rooms & Seats (${rooms.length})` },
            { id: "contacts", label: `Help & Contacts (${contacts.length})` },
            { id: "trust-hire", label: `TrustHire (${trustHireJobs.length})` },
            { id: "assignments", label: `Assignments (${assignments.length})` },
            { id: "publish", label: "Notices & Jobs" },
          ].map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setTab(t.id)}
              className={`px-3.5 py-2 rounded-lg text-xs sm:text-sm font-semibold cursor-pointer transition ${
                tab === t.id
                  ? "bg-blue-600 text-white"
                  : "bg-gray-900/50 text-gray-300 hover:bg-gray-800/70"
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>

        {/* TAB 1: SESSIONS & TIMETABLE CSV */}
        {tab === "sessions" && (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <form
              onSubmit={handleCreateSession}
              className="p-5 rounded-xl bg-[#0a0e17] space-y-4"
            >
              <div>
                <h2 className="text-base font-bold">
                  {editingSessionId ? "1. Edit Exam Session" : "1. Create Exam Session"}
                </h2>
                <p className="text-xs text-gray-400 mt-0.5">
                  Just pick Even/Odd, enter a short code, and set the display title.
                </p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs text-gray-300 mb-1">Semester Type</label>
                  <select
                    value={sessSemType}
                    onChange={(e) => setSessSemType(e.target.value)}
                    className={INPUT_CLS}
                  >
                    <option value="EVEN">EVEN</option>
                    <option value="ODD">ODD</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs text-gray-300 mb-1">Session Code</label>
                  <input
                    required
                    disabled={Boolean(editingSessionId)}
                    value={sessCode}
                    onChange={(e) => setSessCode(e.target.value)}
                    placeholder="e.g. EVEN_2025_26"
                    className={INPUT_CLS}
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs text-gray-300 mb-1">Session Title</label>
                <input
                  required
                  value={sessTitle}
                  onChange={(e) => setSessTitle(e.target.value)}
                  placeholder="e.g. Even Semester Examination 2025-2026"
                  className={INPUT_CLS}
                />
              </div>

              <label className="flex items-center gap-2 text-xs text-gray-300 cursor-pointer">
                <input
                  type="checkbox"
                  checked={sessActive}
                  onChange={(e) => setSessActive(e.target.checked)}
                />
                Mark as Current Active Session
              </label>

              <div className="flex gap-2">
                <button
                  type="submit"
                  className="px-4 py-2 rounded-lg bg-blue-600 hover:bg-blue-500 text-xs font-semibold cursor-pointer"
                >
                  {editingSessionId ? "Update Session" : "Create Session"}
                </button>
                {editingSessionId && (
                  <button
                    type="button"
                    onClick={() => {
                      setEditingSessionId("");
                      setSessCode("");
                      setSessTitle("");
                      setSessSemType("EVEN");
                      setSessActive(true);
                    }}
                    className="px-4 py-2 rounded-lg bg-gray-800 text-xs font-semibold cursor-pointer"
                  >
                    Cancel Edit
                  </button>
                )}
              </div>

              {sessions.length > 0 && (
                <div className="pt-3 border-t border-gray-800/70 space-y-1.5">
                  <p className="text-[11px] uppercase tracking-wider text-gray-400 font-semibold">
                    Existing Sessions (use exact Code in CSV)
                  </p>
                  <div className="space-y-1.5 max-h-48 overflow-y-auto">
                    {sessions.map((s) => (
                      <div
                        key={s.id}
                        className="px-3 py-2 rounded-lg bg-gray-950/80 flex flex-wrap items-center justify-between text-xs gap-2"
                      >
                        <div className="flex items-center gap-2 min-w-0">
                          <span className="truncate">
                            <strong className="text-blue-400">{s.code}</strong> — {s.title}
                          </span>
                          {s.isCurrent && (
                            <span className="text-[10px] px-2 py-0.5 rounded bg-emerald-600/20 text-emerald-300 shrink-0">
                              ACTIVE
                            </span>
                          )}
                        </div>
                        <div className="flex items-center gap-1.5 shrink-0">
                          <button
                            type="button"
                            onClick={() => {
                              setEditingSessionId(s.id);
                              setSessCode(s.code);
                              setSessTitle(s.title);
                              setSessSemType(s.semesterType || "EVEN");
                              setSessActive(Boolean(s.isCurrent));
                            }}
                            className="px-2.5 py-1 rounded bg-gray-800 hover:bg-gray-700 text-[11px] font-semibold cursor-pointer"
                          >
                            Edit
                          </button>
                          <button
                            type="button"
                            onClick={() =>
                              setConfirmState({
                                title: "Clear Session Timetable?",
                                message: `Delete ALL timetable entries under "${s.code}" (${s.title})? The session itself will stay.`,
                                variant: "danger",
                                requireText: "DELETE",
                                confirmLabel: "Clear Timetable",
                                action: async () => {
                                  try {
                                    const res = await clearSessionTimetables(s.id);
                                    showSuccess(
                                      `Cleared ${res?.deletedCount ?? 0} timetable entries from "${s.code}".`
                                    );
                                    loadAll();
                                  } catch (err) {
                                    showError(err, "Failed to clear timetable.");
                                  }
                                },
                              })
                            }
                            className="px-2.5 py-1 rounded bg-amber-700/70 hover:bg-amber-600 text-[11px] font-semibold cursor-pointer"
                          >
                            Clear Timetable
                          </button>
                          <button
                            type="button"
                            onClick={() =>
                              setConfirmState({
                                title: "Delete Academic Session?",
                                message: `Permanently delete session "${s.code}" AND all of its timetable entries?`,
                                variant: "danger",
                                requireText: "DELETE",
                                confirmLabel: "Delete Session",
                                action: async () => {
                                  try {
                                    await deleteAdminSession(s.id);
                                    showSuccess(`Session "${s.code}" deleted.`);
                                    loadAll();
                                  } catch (err) {
                                    showError(err, "Failed to delete session.");
                                  }
                                },
                              })
                            }
                            className="px-2.5 py-1 rounded bg-red-700/80 hover:bg-red-600 text-[11px] font-semibold cursor-pointer"
                          >
                            Delete Session
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </form>

            <div className="p-5 rounded-xl bg-[#0a0e17] space-y-4">
              <div>
                <h2 className="text-base font-bold">2. Upload Timetable CSV</h2>
                <p className="text-xs text-gray-400 mt-0.5">
                  Upload one semester CSV covering all courses, branches &amp; semesters.
                </p>
              </div>

              <pre className="p-3 rounded-lg bg-gray-950/90 text-[11px] text-gray-300 overflow-x-auto">
                {CSV_EXAMPLE}
              </pre>

              <div className="flex flex-wrap items-center gap-3">
                <input
                  type="file"
                  accept=".csv,text/csv"
                  onChange={(e) => {
                    setCsvFile(e.target.files?.[0] || null);
                    setCsvReport(null);
                  }}
                  className="text-xs text-gray-300"
                />
                <select
                  value={csvMode}
                  onChange={(e) => setCsvMode(e.target.value)}
                  className="bg-gray-950/80 border border-gray-800/70 rounded-lg px-3 py-1.5 text-xs"
                >
                  <option value="CREATE">CREATE (Add new only)</option>
                  <option value="UPDATE">UPSERT (Add new &amp; update existing)</option>
                  <option value="REPLACE">REPLACE_SESSION (Wipe &amp; re-import)</option>
                </select>
              </div>

              <textarea
                rows={3}
                value={csvText}
                onChange={(e) => {
                  setCsvText(e.target.value);
                  setCsvReport(null);
                }}
                placeholder="Or paste Timetable CSV text here..."
                className={INPUT_CLS}
              />

              <p className="text-[11px] text-gray-400">
                <strong>CREATE:</strong> skips duplicates • <strong>UPSERT:</strong> adds new &amp; updates matching exams • <strong>REPLACE_SESSION:</strong> deletes old entries in that session and imports fresh.
              </p>

              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  disabled={csvBusy}
                  onClick={handleValidateCsv}
                  className="px-4 py-2 rounded-lg bg-gray-800 hover:bg-gray-700 text-xs font-semibold cursor-pointer disabled:opacity-50"
                >
                  {csvBusy ? "Working..." : "Validate CSV"}
                </button>
                {csvReport?.importId && (csvReport.validRows ?? 0) > 0 && (
                  <button
                    type="button"
                    disabled={csvBusy}
                    onClick={handleCommitCsv}
                    className="px-4 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-xs font-semibold cursor-pointer disabled:opacity-50"
                  >
                    Commit to Database
                  </button>
                )}
              </div>

              {csvReport?.errors?.length > 0 && (
                <div className="p-3 rounded-lg bg-red-950/40 text-xs text-red-300 space-y-1 max-h-36 overflow-y-auto">
                  {csvReport.errors.slice(0, 8).map((err, i) => (
                    <p key={i}>
                      Row {err.row}: {err.message}
                    </p>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}

        {/* TAB 2: LOST & FOUND (with Show Details + Confirm Dialog) */}
        {tab === "items" && (
          <div className="space-y-2">
            {items.length === 0 ? (
              <p className="text-sm text-gray-400">No lost &amp; found items yet.</p>
            ) : (
              items.map((item) => (
                <div
                  key={item.id}
                  className="p-4 rounded-xl bg-gray-900/45 flex flex-wrap items-center justify-between gap-3"
                >
                  <div>
                    <p className="font-semibold text-sm">
                      [{item.type}] {item.title}{" "}
                      <span className="text-xs text-gray-400">({item.status})</span>
                    </p>
                    <p className="text-xs text-gray-400">
                      {item.category} • {item.location} • {item.contactEmail}
                    </p>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    <button
                      type="button"
                      onClick={() => setPreviewItem(item)}
                      className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-gray-800 hover:bg-gray-700 text-xs font-semibold cursor-pointer"
                    >
                      <FaEye /> Show
                    </button>
                    {item.status !== "RESOLVED" ? (
                      <button
                        type="button"
                        onClick={() =>
                          setConfirmState({
                            title: "Resolve Lost & Found Item?",
                            message: `Mark "${item.title}" as RESOLVED?`,
                            variant: "default",
                            confirmLabel: "Yes, Resolve",
                            action: async () => {
                              try {
                                await updateItemStatus(item.id, "RESOLVED");
                                showSuccess("Item marked as resolved.");
                                loadAll();
                              } catch (err) {
                                showError(err, "Failed to resolve item.");
                              }
                            },
                          })
                        }
                        className="px-3 py-1.5 rounded-lg bg-emerald-700/80 hover:bg-emerald-600 text-xs font-semibold cursor-pointer"
                      >
                        Resolve
                      </button>
                    ) : (
                      <button
                        type="button"
                        onClick={() =>
                          setConfirmState({
                            title: "Reopen Lost & Found Item?",
                            message: `Reopen "${item.title}" back to OPEN?`,
                            variant: "default",
                            confirmLabel: "Yes, Reopen",
                            action: async () => {
                              try {
                                await updateItemStatus(item.id, "OPEN");
                                showSuccess("Item reopened.");
                                loadAll();
                              } catch (err) {
                                showError(err, "Failed to reopen item.");
                              }
                            },
                          })
                        }
                        className="px-3 py-1.5 rounded-lg bg-amber-700/80 hover:bg-amber-600 text-xs font-semibold cursor-pointer"
                      >
                        Reopen
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() =>
                        setConfirmState({
                          title: "Delete Lost & Found Item?",
                          message: `Permanently delete "${item.title}"? This cannot be undone.`,
                          variant: "danger",
                          confirmLabel: "Yes, Delete",
                          action: async () => {
                            try {
                              await deleteAdminItem(item.id);
                              showSuccess("Item deleted.");
                              loadAll();
                            } catch (err) {
                              showError(err, "Failed to delete item.");
                            }
                          },
                        })
                      }
                      className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-red-700/80 hover:bg-red-600 text-xs font-semibold cursor-pointer"
                    >
                      <FaTrash /> Delete
                    </button>
                  </div>
                </div>
              ))
            )}
          </div>
        )}

        {/* TAB 3: PROJECTS (with Confirm Dialog) */}
        {tab === "projects" && (
          <div className="space-y-2">
            {projects.length === 0 ? (
              <p className="text-sm text-gray-400">No project listings yet.</p>
            ) : (
              projects.map((p) => (
                <div
                  key={p.id}
                  className="p-4 rounded-xl bg-gray-900/45 flex flex-wrap items-center justify-between gap-3"
                >
                  <div>
                    <p className="font-semibold text-sm">
                      {p.title} <span className="text-xs text-gray-400">({p.status})</span>
                    </p>
                    <p className="text-xs text-gray-400">
                      {p.contactEmail} • Roles: {p.rolesRequired?.join(", ")}
                    </p>
                  </div>
                  <div className="flex gap-2">
                    <button
                      type="button"
                      onClick={() => setPreviewProject(p)}
                      className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-gray-800 hover:bg-gray-700 text-xs font-semibold cursor-pointer"
                    >
                      <FaEye /> Show
                    </button>
                    {p.status === "ACTIVE" && (
                      <button
                        type="button"
                        onClick={() =>
                          setConfirmState({
                            title: "Close Project Listing?",
                            message: `Close "${p.title}" so it no longer accepts teammates?`,
                            variant: "default",
                            confirmLabel: "Yes, Close",
                            action: async () => {
                              try {
                                await updateProjectStatus(p.id, "CLOSED");
                                showSuccess("Project closed.");
                                loadAll();
                              } catch (err) {
                                showError(err, "Failed to close project.");
                              }
                            },
                          })
                        }
                        className="px-3 py-1.5 rounded-lg bg-gray-800 hover:bg-gray-700 text-xs font-semibold cursor-pointer"
                      >
                        Close
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() =>
                        setConfirmState({
                          title: "Delete Project Listing?",
                          message: `Permanently delete "${p.title}"?`,
                          variant: "danger",
                          confirmLabel: "Yes, Delete",
                          action: async () => {
                            try {
                              await deleteAdminProject(p.id);
                              showSuccess("Project deleted.");
                              loadAll();
                            } catch (err) {
                              showError(err, "Failed to delete project.");
                            }
                          },
                        })
                      }
                      className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-red-700/80 hover:bg-red-600 text-xs font-semibold cursor-pointer"
                    >
                      <FaTrash /> Delete
                    </button>
                  </div>
                </div>
              ))
            )}
          </div>
        )}

        {/* TAB 4: BUILDINGS & SEAT CSV UPLOAD */}
        {tab === "rooms" && (
          <div className="space-y-6">
            <div className="p-4 sm:p-5 rounded-xl bg-[#0a0e17] border border-gray-800/80 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div className="space-y-1">
                <div className="flex items-center gap-2">
                  {roomLocatorEnabled ? (
                    <FaUnlock className="text-emerald-400 text-sm" />
                  ) : (
                    <FaLock className="text-amber-400 text-sm" />
                  )}
                  <h2 className="text-sm sm:text-base font-bold text-white">
                    Public Room Locator Access:{" "}
                    <span className={roomLocatorEnabled ? "text-emerald-400" : "text-amber-400"}>
                      {roomLocatorEnabled ? "Unlocked (Live)" : "Locked (Upcoming)"}
                    </span>
                  </h2>
                </div>
                <p className="text-xs text-gray-400">
                  {roomLocatorEnabled
                    ? "Students can open Room Locator and query buildings/rooms/roll numbers."
                    : "Room Locator is hidden as Upcoming and public GET/POST room APIs are blocked."}
                </p>
              </div>
              <button
                type="button"
                disabled={togglingRoomLock}
                onClick={async () => {
                  setTogglingRoomLock(true);
                  try {
                    const nextState = await toggleAdminRoomLocatorSetting(!roomLocatorEnabled);
                    setRoomLocatorEnabled(nextState);
                    queryClient.invalidateQueries({ queryKey: ["room-locator-status"] });
                    queryClient.invalidateQueries({ queryKey: ["buildings"] });
                    queryClient.invalidateQueries({ queryKey: ["rooms"] });
                    showSuccess(
                      nextState
                        ? "Room Locator unlocked for students."
                        : "Room Locator locked (marked as Upcoming)."
                    );
                  } catch (err) {
                    showError(err, "Failed to update Room Locator access.");
                  } finally {
                    setTogglingRoomLock(false);
                  }
                }}
                className={`px-4 py-2 rounded-lg text-xs font-semibold transition cursor-pointer shrink-0 disabled:opacity-50 ${
                  roomLocatorEnabled
                    ? "bg-red-600/90 hover:bg-red-500 text-white"
                    : "bg-emerald-600 hover:bg-emerald-500 text-white"
                }`}
              >
                {togglingRoomLock
                  ? "Updating..."
                  : roomLocatorEnabled
                  ? "Lock Room Locator"
                  : "Unlock Room Locator"}
              </button>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              <form
                onSubmit={handleCreateBuilding}
                className="p-5 rounded-xl bg-[#0a0e17] space-y-3"
              >
                <h2 className="text-base font-bold flex items-center gap-2">
                  <FaBuilding className="text-gray-400" />
                  {editingBuildingId ? "Edit Campus Building" : "Add Campus Building"}
                </h2>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <input
                    required
                    disabled={Boolean(editingBuildingId)}
                    value={bldCode}
                    onChange={(e) => setBldCode(e.target.value)}
                    placeholder="Code (e.g. AB)"
                    className={INPUT_CLS}
                  />
                  <input
                    required
                    value={bldName}
                    onChange={(e) => setBldName(e.target.value)}
                    placeholder="Building Name (e.g. Academic Block)"
                    className={INPUT_CLS}
                  />
                </div>
                <input
                  value={bldLocation}
                  onChange={(e) => setBldLocation(e.target.value)}
                  placeholder="Location / Landmark"
                  className={INPUT_CLS}
                />
                <input
                  type="url"
                  value={bldImage}
                  onChange={(e) => setBldImage(e.target.value)}
                  placeholder="Building Photo URL (https://...)"
                  className={INPUT_CLS}
                />
                <div className="flex gap-2">
                  <button
                    type="submit"
                    className="px-4 py-2 rounded-lg bg-blue-600 hover:bg-blue-500 text-xs font-semibold cursor-pointer"
                  >
                    {editingBuildingId ? "Update Building" : "Save Building"}
                  </button>
                  {editingBuildingId && (
                    <button
                      type="button"
                      onClick={() => {
                        setEditingBuildingId("");
                        setBldCode("");
                        setBldName("");
                        setBldLocation("");
                        setBldImage("");
                      }}
                      className="px-4 py-2 rounded-lg bg-gray-800 text-xs font-semibold cursor-pointer"
                    >
                      Cancel Edit
                    </button>
                  )}
                </div>
              </form>

              {/* Bulk CSV Upload for Building Roll Numbers & Seats */}
              <div className="p-5 rounded-xl bg-[#0a0e17] space-y-3">
                <div>
                  <h2 className="text-base font-bold">
                    Bulk Upload Roll Numbers &amp; Seats (CSV by Building)
                  </h2>
                  <p className="text-xs text-gray-400 mt-0.5">
                    Select a building and upload a CSV file or paste CSV text below.
                  </p>
                </div>
                <pre className="p-3 rounded-lg bg-gray-950 text-[11px] text-gray-300 overflow-x-auto">
{`roomNumber,rollNumber,seatNumber,examNote
101,230101001,A-01,Shift E
101,230101002,A-02,Shift E`}
                </pre>
                <div className="flex flex-wrap items-center gap-3">
                  <select
                    value={seatCsvBuildingId}
                    onChange={(e) => setSeatCsvBuildingId(e.target.value)}
                    className="bg-gray-950/80 border border-gray-800/70 rounded-lg px-3.5 py-2 text-xs text-white"
                  >
                    <option value="">Select Building...</option>
                    {buildings.map((b) => (
                      <option key={b.id} value={b.id}>
                        {b.name} ({b.code})
                      </option>
                    ))}
                  </select>
                  <input
                    type="file"
                    accept=".csv,text/csv"
                    onChange={(e) => setSeatCsvFile(e.target.files?.[0] || null)}
                    className="text-xs text-gray-300"
                  />
                </div>
                <textarea
                  rows={3}
                  value={seatCsvText}
                  onChange={(e) => setSeatCsvText(e.target.value)}
                  placeholder="Or paste Seat CSV text here..."
                  className={INPUT_CLS}
                />
                <button
                  type="button"
                  disabled={seatCsvBusy}
                  onClick={() => handleSeatCsvUpload(false)}
                  className="px-4 py-2 rounded-lg bg-blue-600 hover:bg-blue-500 text-xs font-semibold cursor-pointer disabled:opacity-50"
                >
                  {seatCsvBusy ? "Uploading..." : "Upload Seat CSV"}
                </button>
              </div>
            </div>

            {/* Existing Buildings List (Edit / Delete) */}
            {buildings.length > 0 && (
              <div className="space-y-2">
                <h3 className="text-sm font-bold text-gray-300">Manage Buildings</h3>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  {buildings.map((b) => (
                    <div
                      key={b.id}
                      className="p-4 rounded-xl bg-[#0a0e17] flex items-center justify-between gap-3"
                    >
                      <div className="min-w-0">
                        <p className="font-semibold text-sm truncate">
                          {b.name} <span className="text-xs text-gray-400">({b.code})</span>
                        </p>
                        <p className="text-xs text-gray-400 truncate">
                          {b.location || "No location set"}
                        </p>
                      </div>
                      <div className="flex gap-2 shrink-0">
                        <button
                          type="button"
                          onClick={() => {
                            setEditingBuildingId(b.id);
                            setBldCode(b.code);
                            setBldName(b.name);
                            setBldLocation(b.location || "");
                            setBldImage(b.imageUrl || "");
                          }}
                          className="px-3 py-1.5 rounded-lg bg-gray-800 hover:bg-gray-700 text-xs font-semibold cursor-pointer"
                        >
                          Edit
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            setConfirmState({
                              title: "Delete Building?",
                              message: `Permanently delete "${b.name}" and all its rooms & seat allocations?`,
                              variant: "danger",
                              confirmLabel: "Yes, Delete",
                              action: async () => {
                                try {
                                  await deleteAdminBuilding(b.id);
                                  showSuccess(`Building "${b.name}" deleted.`);
                                  loadAll();
                                } catch (err) {
                                  showError(err, "Failed to delete building.");
                                }
                              },
                            })
                          }
                          className="px-3 py-1.5 rounded-lg bg-red-700/80 hover:bg-red-600 text-xs font-semibold cursor-pointer"
                        >
                          Delete
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}

        {/* TAB 5: HELP & CONTACTS */}
        {tab === "contacts" && (
          <div className="space-y-6">
            <form
              onSubmit={async (e) => {
                e.preventDefault();
                setSavingBuilderLink(true);
                try {
                  const saved = await updateAdminBuilderLink(builderLink.trim());
                  setBuilderLink(saved);
                  queryClient.invalidateQueries({ queryKey: ["builder-link"] });
                  showSuccess(
                    saved
                      ? "Footer redirect link updated."
                      : "Footer redirect link cleared."
                  );
                } catch (err) {
                  showError(err, "Failed to update footer redirect link.");
                } finally {
                  setSavingBuilderLink(false);
                }
              }}
              className="p-5 rounded-xl bg-[#0a0e17] space-y-3"
            >
              <div>
                <h2 className="text-base font-bold text-white">
                  Footer Redirect Link (&ldquo;Who built this?&rdquo;)
                </h2>
                <p className="text-xs text-gray-400 mt-0.5">
                  Set an Instagram, portfolio, or contact URL. Clicking &ldquo;Who built this?&rdquo; at the bottom of the portal redirects here (no name is shown in the frontend).
                </p>
              </div>
              <div className="flex flex-col sm:flex-row gap-3">
                <input
                  type="url"
                  value={builderLink}
                  onChange={(e) => setBuilderLink(e.target.value)}
                  placeholder="https://www.instagram.com/..."
                  className={`${INPUT_CLS} flex-1`}
                />
                <div className="flex gap-2 shrink-0">
                  <button
                    type="submit"
                    disabled={savingBuilderLink}
                    className="px-4 py-2 rounded-lg bg-blue-600 hover:bg-blue-500 text-xs font-semibold cursor-pointer disabled:opacity-50"
                  >
                    {savingBuilderLink ? "Saving..." : "Save Link"}
                  </button>
                  {builderLink && (
                    <button
                      type="button"
                      disabled={savingBuilderLink}
                      onClick={async () => {
                        setSavingBuilderLink(true);
                        try {
                          await updateAdminBuilderLink("");
                          setBuilderLink("");
                          queryClient.invalidateQueries({ queryKey: ["builder-link"] });
                          showSuccess("Footer redirect link cleared.");
                        } catch (err) {
                          showError(err, "Failed to clear link.");
                        } finally {
                          setSavingBuilderLink(false);
                        }
                      }}
                      className="px-3 py-2 rounded-lg bg-gray-800 hover:bg-gray-700 text-xs font-semibold cursor-pointer"
                    >
                      Clear
                    </button>
                  )}
                </div>
              </div>
            </form>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <form
              onSubmit={handleSaveContact}
              className="p-5 rounded-xl bg-[#0a0e17] space-y-3"
            >
              <h2 className="text-base font-bold flex items-center gap-2">
                <FaLifeRing className="text-gray-400" />
                {editingContactId ? "Edit Help Contact" : "Add Help & Contact"}
              </h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <input
                  required
                  value={cRole}
                  onChange={(e) => setCRole(e.target.value)}
                  placeholder="Role (e.g. Exam Controller)"
                  className={INPUT_CLS}
                />
                <input
                  required
                  value={cDept}
                  onChange={(e) => setCDept(e.target.value)}
                  placeholder="Department (e.g. JSU Exam Cell)"
                  className={INPUT_CLS}
                />
                <input
                  type="email"
                  value={cEmail}
                  onChange={(e) => setCEmail(e.target.value)}
                  placeholder="Email (optional)"
                  className={INPUT_CLS}
                />
                <input
                  value={cPhone}
                  onChange={(e) => setCPhone(e.target.value)}
                  placeholder="Phone (optional)"
                  className={INPUT_CLS}
                />
              </div>
              <input
                value={cAvail}
                onChange={(e) => setCAvail(e.target.value)}
                placeholder="Availability (e.g. Mon-Sat, 9 AM - 5 PM)"
                className={INPUT_CLS}
              />
              <textarea
                rows={2}
                value={cNotes}
                onChange={(e) => setCNotes(e.target.value)}
                placeholder="Notes (e.g. Admit card & schedule queries)"
                className={INPUT_CLS}
              />
              <div className="flex gap-2">
                <button
                  type="submit"
                  className="px-4 py-2 rounded-lg bg-blue-600 hover:bg-blue-500 text-xs font-semibold cursor-pointer"
                >
                  {editingContactId ? "Update Contact" : "Add Contact"}
                </button>
                {editingContactId && (
                  <button
                    type="button"
                    onClick={() => {
                      setEditingContactId("");
                      setCRole("");
                      setCDept("");
                      setCEmail("");
                      setCPhone("");
                      setCAvail("");
                      setCNotes("");
                    }}
                    className="px-4 py-2 rounded-lg bg-gray-800 text-xs font-semibold cursor-pointer"
                  >
                    Cancel Edit
                  </button>
                )}
              </div>
            </form>

            <div className="space-y-2">
              {contacts.length === 0 ? (
                <p className="text-sm text-gray-400">No contacts added yet.</p>
              ) : (
                contacts.map((c) => (
                  <div
                    key={c.id}
                    className="p-4 rounded-xl bg-gray-900/45 flex items-center justify-between gap-3"
                  >
                    <div className="min-w-0">
                      <p className="font-semibold text-sm truncate">
                        {c.role} <span className="text-xs text-gray-400">• {c.department}</span>
                      </p>
                      <p className="text-xs text-gray-400 truncate">
                        {c.email || "No email"} {c.phone ? `• ${c.phone}` : ""}
                      </p>
                    </div>
                    <div className="flex gap-2 shrink-0">
                      <button
                        type="button"
                        onClick={() => {
                          setEditingContactId(c.id);
                          setCRole(c.role);
                          setCDept(c.department);
                          setCEmail(c.email || "");
                          setCPhone(c.phone || "");
                          setCAvail(c.availability || "");
                          setCNotes(c.notes || "");
                        }}
                        className="px-3 py-1.5 rounded-lg bg-gray-800 hover:bg-gray-700 text-xs font-semibold cursor-pointer"
                      >
                        Edit
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          setConfirmState({
                            title: "Delete Contact?",
                            message: `Remove "${c.role}" from Campus Help & Contacts?`,
                            variant: "danger",
                            confirmLabel: "Yes, Delete",
                            action: async () => {
                              try {
                                await deleteAdminContact(c.id);
                                showSuccess("Contact deleted.");
                                loadAll();
                              } catch (err) {
                                showError(err, "Failed to delete contact.");
                              }
                            },
                          })
                        }
                        className="px-3 py-1.5 rounded-lg bg-red-700/80 hover:bg-red-600 text-xs font-semibold cursor-pointer"
                      >
                        Delete
                      </button>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
          </div>
        )}

        {/* TAB: ASSIGNMENT FRONT PAGES */}
        {tab === "assignments" && (
          <div className="space-y-2">
            {assignments.length === 0 ? (
              <p className="text-sm text-gray-400">No assignment front pages generated yet.</p>
            ) : (
              assignments.map((a) => (
                <div
                  key={a.id}
                  className="p-4 rounded-xl bg-gray-900/45 flex flex-wrap items-center justify-between gap-3"
                >
                  <div className="min-w-0 flex-1">
                    <p className="font-bold text-sm text-white truncate">
                      {a.studentName}{" "}
                      <span className="text-xs font-normal text-blue-300">• {a.rollNumber}</span>
                    </p>
                    <p className="text-xs text-gray-400 mt-0.5 truncate">
                      {a.subject || a.title || "Assignment"}
                      {a.codeValue ? ` (${a.codeValue})` : ""} •{" "}
                      {a.submittedToName ? `To: ${a.submittedToName}` : a.mode} •{" "}
                      {new Date(a.createdAt).toLocaleString()}
                    </p>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={() => setPreviewAssignment(a)}
                      className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-gray-800 hover:bg-gray-700 text-xs font-semibold cursor-pointer"
                    >
                      <FaEye /> Show
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        setConfirmState({
                          title: "Delete Assignment Record",
                          message: `Delete assignment record for ${a.studentName} (${a.rollNumber})?`,
                          danger: true,
                          confirmLabel: "Delete",
                          onConfirm: async () => {
                            try {
                              await deleteAdminAssignment(a.id);
                              showSuccess("Assignment record deleted.");
                              loadAll();
                            } catch (err) {
                              showError(err, "Failed to delete assignment record.");
                            }
                          },
                        })
                      }
                      className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-red-600/80 hover:bg-red-600 text-xs font-semibold cursor-pointer"
                    >
                      <FaTrash /> Delete
                    </button>
                  </div>
                </div>
              ))
            )}
          </div>
        )}

        {/* TAB: TRUSTHIRE ANALYSES */}
        {tab === "trust-hire" && (
          <div className="space-y-2">
            {trustHireJobs.length === 0 ? (
              <p className="text-sm text-gray-400">No TrustHire job analyses yet.</p>
            ) : (
              trustHireJobs.map((job) => {
                const latest = job.analyses?.[0];
                const rec = latest?.recommendation;
                return (
                  <div
                    key={job.id}
                    className="p-4 rounded-xl bg-gray-900/45 flex flex-wrap items-center justify-between gap-3"
                  >
                    <div className="min-w-0 flex-1">
                      <p className="font-bold text-sm text-white truncate">
                        {job.company?.name || "Unspecified Company"}{" "}
                        <span className="text-xs font-normal text-gray-400">• {job.role}</span>
                      </p>
                      <p className="text-xs text-gray-400 mt-0.5">
                        <strong className="text-emerald-400">{job.searchCount ?? 1}</strong>{" "}
                        {(job.searchCount ?? 1) === 1 ? "person searched" : "people searched"} •{" "}
                        {job.inputType === "url" ? "JD Link" : "Paste JD"} •{" "}
                        {rec ? `${rec.decision} (${rec.score}/100)` : "Analyzed"}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => setPreviewTrustHire(job)}
                      className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-gray-800 hover:bg-gray-700 text-xs font-semibold cursor-pointer shrink-0"
                    >
                      <FaEye /> Show
                    </button>
                  </div>
                );
              })
            )}
          </div>
        )}

        {/* TAB 6: NOTIFICATIONS & JOBS */}
        {tab === "publish" && (
          <div className="space-y-6">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <form
              onSubmit={handleCreateNotification}
              className="p-5 rounded-xl bg-[#0a0e17] space-y-3"
            >
              <h2 className="text-base font-bold">
                {editingNotifId ? "Edit Notification" : "Publish Notification"}
              </h2>
              <input
                required
                value={notifTitle}
                onChange={(e) => setNotifTitle(e.target.value)}
                placeholder="Notification Title"
                className={INPUT_CLS}
              />
              <textarea
                required
                rows={3}
                value={notifMessage}
                onChange={(e) => setNotifMessage(e.target.value)}
                placeholder="Message body..."
                className={INPUT_CLS}
              />
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <select
                  value={notifCategory}
                  onChange={(e) => setNotifCategory(e.target.value)}
                  className={INPUT_CLS}
                >
                  <option value="GENERAL">GENERAL</option>
                  <option value="EXAM_DATE">EXAM_DATE</option>
                  <option value="TIMETABLE_CHANGE">TIMETABLE_CHANGE</option>
                  <option value="URGENT">URGENT</option>
                  <option value="JOB_ALERT">JOB_ALERT</option>
                </select>
                <input
                  value={notifSource}
                  onChange={(e) => setNotifSource(e.target.value)}
                  placeholder="Source (e.g. Exam Cell)"
                  className={INPUT_CLS}
                />
              </div>
              <input
                type="url"
                value={notifImageUrl}
                onChange={(e) => setNotifImageUrl(e.target.value)}
                placeholder="Circular Image URL (optional)"
                className={INPUT_CLS}
              />
              <div className="flex gap-2">
                <button
                  type="submit"
                  className="px-4 py-2 rounded-lg bg-blue-600 hover:bg-blue-500 text-xs font-semibold cursor-pointer"
                >
                  {editingNotifId ? "Update Notification" : "Publish Notification"}
                </button>
                {editingNotifId && (
                  <button
                    type="button"
                    onClick={() => {
                      setEditingNotifId("");
                      setNotifTitle("");
                      setNotifMessage("");
                      setNotifSource("");
                      setNotifImageUrl("");
                      setNotifCategory("GENERAL");
                    }}
                    className="px-4 py-2 rounded-lg bg-gray-800 text-xs font-semibold cursor-pointer"
                  >
                    Cancel Edit
                  </button>
                )}
              </div>
            </form>

            <form
              onSubmit={handleCreateJob}
              className="p-5 rounded-xl bg-[#0a0e17] space-y-3"
            >
              <h2 className="text-base font-bold">Publish Job Update</h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <input
                  required
                  value={jobTitle}
                  onChange={(e) => setJobTitle(e.target.value)}
                  placeholder="Job Title"
                  className={INPUT_CLS}
                />
                <input
                  required
                  value={jobCompany}
                  onChange={(e) => setJobCompany(e.target.value)}
                  placeholder="Company"
                  className={INPUT_CLS}
                />
                <input
                  required
                  value={jobRole}
                  onChange={(e) => setJobRole(e.target.value)}
                  placeholder="Role"
                  className={INPUT_CLS}
                />
                <input
                  value={jobLocation}
                  onChange={(e) => setJobLocation(e.target.value)}
                  placeholder="Location"
                  className={INPUT_CLS}
                />
              </div>
              <input
                type="url"
                value={jobApplyUrl}
                onChange={(e) => setJobApplyUrl(e.target.value)}
                placeholder="Apply URL (optional)"
                className={INPUT_CLS}
              />
              <textarea
                required
                rows={3}
                value={jobDescription}
                onChange={(e) => setJobDescription(e.target.value)}
                placeholder="Description..."
                className={INPUT_CLS}
              />
              <button
                type="submit"
                className="px-4 py-2 rounded-lg bg-blue-600 hover:bg-blue-500 text-xs font-semibold cursor-pointer"
              >
                Publish Job
              </button>
            </form>
          </div>

          {/* Manage Existing Notifications */}
          {notificationsList.length > 0 && (
            <div className="space-y-2">
              <h3 className="text-sm font-bold text-gray-300">
                Manage Notifications ({notificationsList.length})
              </h3>
              <div className="space-y-2">
                {notificationsList.map((n) => (
                  <div
                    key={n.id}
                    className="p-4 rounded-xl bg-[#0a0e17] flex flex-wrap items-center justify-between gap-3"
                  >
                    <div className="min-w-0 flex-1">
                      <p className="font-semibold text-sm truncate">
                        {n.title}{" "}
                        <span className="text-[11px] text-blue-400">({n.category})</span>
                      </p>
                      <p className="text-xs text-gray-400 truncate">{n.message}</p>
                    </div>
                    <div className="flex gap-2 shrink-0">
                      <button
                        type="button"
                        onClick={() => {
                          setEditingNotifId(n.id);
                          setNotifTitle(n.title);
                          setNotifMessage(n.message);
                          setNotifCategory(n.category || "GENERAL");
                          setNotifSource(n.source || "");
                          setNotifImageUrl(n.imageUrl || "");
                        }}
                        className="px-3 py-1.5 rounded-lg bg-gray-800 hover:bg-gray-700 text-xs font-semibold cursor-pointer"
                      >
                        Edit
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          setConfirmState({
                            title: "Delete Notification?",
                            message: `Permanently delete "${n.title}"?`,
                            variant: "danger",
                            confirmLabel: "Yes, Delete",
                            action: async () => {
                              try {
                                await deleteAdminNotification(n.id);
                                queryClient.invalidateQueries({ queryKey: ["notifications"] });
                                showSuccess("Notification deleted.");
                                loadAll();
                              } catch (err) {
                                showError(err, "Failed to delete notification.");
                              }
                            },
                          })
                        }
                        className="px-3 py-1.5 rounded-lg bg-red-700/80 hover:bg-red-600 text-xs font-semibold cursor-pointer"
                      >
                        Delete
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
          </div>
        )}
      </div>

      {/* Lost & Found "Show" Details Modal */}
      {previewItem && (
        <div
          onClick={() => setPreviewItem(null)}
          className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="relative w-full max-w-lg max-h-[85vh] overflow-y-auto rounded-2xl bg-gray-900 p-5 space-y-3 text-white shadow-2xl"
          >
            <button
              type="button"
              onClick={() => setPreviewItem(null)}
              className="absolute top-4 right-4 text-2xl text-gray-400 hover:text-red-400 cursor-pointer"
            >
              <MdCancel />
            </button>
            <span className="text-xs font-semibold uppercase text-blue-400">
              {previewItem.type} • {previewItem.category} • {previewItem.status}
            </span>
            <h3 className="text-lg font-bold pr-6">{previewItem.title}</h3>
            <SafeImage
              src={previewItem.imageUrl}
              alt={previewItem.title}
              className="w-full max-h-56 object-contain rounded-lg bg-gray-950"
              fallbackClassName="w-full h-40 rounded-lg bg-gray-950"
            />
            <p className="text-sm text-gray-300 whitespace-pre-line">{previewItem.description}</p>
            <div className="text-xs text-gray-400 space-y-1 pt-2 border-t border-gray-800">
              <p>
                <strong>Location:</strong> {previewItem.location}
              </p>
              <p>
                <strong>Contact:</strong> {previewItem.contactEmail}
                {previewItem.contactPhone ? ` • ${previewItem.contactPhone}` : ""}
              </p>
              {previewItem.claimInstructions && (
                <p>
                  <strong>Claim Proof:</strong> {previewItem.claimInstructions}
                </p>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Project "Show" Details Modal (Scrollable) */}
      {previewProject && (
        <div
          onClick={() => setPreviewProject(null)}
          className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="relative w-full max-w-lg max-h-[85vh] flex flex-col overflow-hidden rounded-2xl bg-gray-900 p-5 gap-3 text-white shadow-2xl"
          >
            <button
              type="button"
              onClick={() => setPreviewProject(null)}
              className="absolute top-4 right-4 text-2xl text-gray-400 hover:text-red-400 cursor-pointer"
            >
              <MdCancel />
            </button>
            <div className="pr-8 shrink-0">
              <span className="text-xs font-semibold uppercase text-blue-400">
                {previewProject.status} • Needs {previewProject.peopleRequired} teammate(s)
              </span>
              <h3 className="text-lg font-bold">{previewProject.title}</h3>
            </div>
            <div className="overflow-y-auto flex-1 pr-1 space-y-3">
              <p className="text-sm text-gray-300 whitespace-pre-line leading-relaxed">
                {previewProject.description}
              </p>
              <div className="flex flex-wrap gap-1.5">
                {(previewProject.rolesRequired || []).map((r, i) => (
                  <span key={i} className="text-xs px-2.5 py-1 rounded bg-gray-800 text-gray-200">
                    {r}
                  </span>
                ))}
              </div>
            </div>
            <div className="text-xs text-gray-400 pt-2 border-t border-gray-800 shrink-0">
              <strong>Contact:</strong> {previewProject.contactEmail}
              {previewProject.contactPhone ? ` • ${previewProject.contactPhone}` : ""}
            </div>
          </div>
        </div>
      )}

      {/* Assignment "Show" Details Modal */}
      {previewAssignment && (
        <div
          onClick={() => setPreviewAssignment(null)}
          className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="relative w-full max-w-lg max-h-[85vh] flex flex-col overflow-hidden rounded-2xl bg-gray-900 p-5 gap-3 text-white shadow-2xl"
          >
            <button
              type="button"
              onClick={() => setPreviewAssignment(null)}
              className="absolute top-4 right-4 text-2xl text-gray-400 hover:text-red-400 cursor-pointer"
            >
              <MdCancel />
            </button>

            <div className="pr-8 shrink-0 space-y-1">
              <span className="text-xs font-semibold uppercase text-blue-400">
                {previewAssignment.mode || "CUSTOM"} • Session {previewAssignment.session || "—"}
              </span>
              <h3 className="text-lg font-bold">{previewAssignment.studentName}</h3>
              <p className="text-xs text-gray-400">Roll Number: {previewAssignment.rollNumber}</p>
            </div>

            <div className="overflow-y-auto flex-1 pr-1 space-y-2 text-xs sm:text-sm text-gray-300">
              {previewAssignment.title && (
                <p>
                  <strong className="text-white">Title:</strong> {previewAssignment.title}
                </p>
              )}
              {previewAssignment.subject && (
                <p>
                  <strong className="text-white">Subject:</strong> {previewAssignment.subject}
                </p>
              )}
              {previewAssignment.codeValue && (
                <p>
                  <strong className="text-white">
                    {previewAssignment.codeType === "labCode" ? "Lab Code" : "Subject Code"}:
                  </strong>{" "}
                  {previewAssignment.codeValue}
                </p>
              )}
              {previewAssignment.course && (
                <p>
                  <strong className="text-white">Course:</strong> {previewAssignment.course}
                </p>
              )}
              {previewAssignment.submittedToName && (
                <p>
                  <strong className="text-white">Submitted To:</strong>{" "}
                  {previewAssignment.submittedToName}
                  {previewAssignment.submittedToDesignation
                    ? ` (${previewAssignment.submittedToDesignation})`
                    : ""}
                </p>
              )}
              <p className="text-xs text-gray-400 pt-2 border-t border-gray-800">
                Generated on {new Date(previewAssignment.createdAt).toLocaleString()}
              </p>
            </div>
          </div>
        </div>
      )}

      {/* TrustHire "Show" Details Modal */}
      {previewTrustHire && (
        <div
          onClick={() => setPreviewTrustHire(null)}
          className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="relative w-full max-w-2xl max-h-[85vh] flex flex-col overflow-hidden rounded-2xl bg-gray-900 p-5 gap-3 text-white shadow-2xl"
          >
            <button
              type="button"
              onClick={() => setPreviewTrustHire(null)}
              className="absolute top-4 right-4 text-2xl text-gray-400 hover:text-red-400 cursor-pointer"
            >
              <MdCancel />
            </button>

            <div className="pr-8 shrink-0 space-y-1">
              <span className="text-xs font-semibold uppercase text-emerald-400">
                {previewTrustHire.searchCount ?? 1}{" "}
                {(previewTrustHire.searchCount ?? 1) === 1 ? "search" : "searches"} •{" "}
                {previewTrustHire.inputType}
              </span>
              <h3 className="text-lg font-bold">
                {previewTrustHire.company?.name || "Unspecified Company"} — {previewTrustHire.role}
              </h3>
              <p className="text-xs text-gray-400">
                Stipend: {previewTrustHire.stipend || "Unspecified"} • Experience:{" "}
                {previewTrustHire.experience || "Unspecified"}
              </p>
            </div>

            <div className="overflow-y-auto flex-1 pr-1 space-y-4 text-xs sm:text-sm">
              {previewTrustHire.analyses?.[0]?.recommendation && (
                <div className="p-3 rounded-lg bg-gray-950/70 space-y-1">
                  <p className="font-semibold text-white">
                    Verdict: {previewTrustHire.analyses[0].recommendation.decision} (
                    {previewTrustHire.analyses[0].recommendation.score}/100)
                  </p>
                  <p className="text-gray-300">
                    {previewTrustHire.analyses[0].recommendation.summary}
                  </p>
                </div>
              )}

              {previewTrustHire.analyses?.[0]?.companyResearch?.description && (
                <div>
                  <p className="text-xs font-semibold uppercase text-gray-400 mb-1">
                    Company Research
                  </p>
                  <p className="text-gray-300">
                    {previewTrustHire.analyses[0].companyResearch.description}
                  </p>
                </div>
              )}

              {previewTrustHire.analyses?.[0]?.reviews?.overallSummary && (
                <div>
                  <p className="text-xs font-semibold uppercase text-gray-400 mb-1">
                    Public Feedback
                  </p>
                  <p className="text-gray-300">
                    {previewTrustHire.analyses[0].reviews.overallSummary}
                  </p>
                </div>
              )}

              {previewTrustHire.requiredSkills?.length > 0 && (
                <div>
                  <p className="text-xs font-semibold uppercase text-gray-400 mb-1">
                    Extracted Skills
                  </p>
                  <div className="flex flex-wrap gap-1.5">
                    {previewTrustHire.requiredSkills.map((s, i) => (
                      <span key={i} className="px-2 py-0.5 rounded bg-gray-800 text-xs text-gray-200">
                        {s}
                      </span>
                    ))}
                  </div>
                </div>
              )}

              {previewTrustHire.sourceUrl && (
                <p className="text-xs text-blue-400 break-all">
                  Source URL: {previewTrustHire.sourceUrl}
                </p>
              )}

              <div>
                <p className="text-xs font-semibold uppercase text-gray-400 mb-1">
                  Submitted JD Text
                </p>
                <p className="text-xs text-gray-400 whitespace-pre-line bg-gray-950/70 p-3 rounded-lg">
                  {previewTrustHire.description}
                </p>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Confirm Dialog for Delete / Resolve Actions */}
      <ConfirmDialog
        open={Boolean(confirmState)}
        variant={confirmState?.variant || "default"}
        title={confirmState?.title || "Are you sure?"}
        message={confirmState?.message || ""}
        requireText={confirmState?.requireText || ""}
        confirmLabel={confirmState?.confirmLabel || "Confirm"}
        onConfirm={async () => {
          const fn = confirmState?.action;
          setConfirmState(null);
          if (fn) await fn();
        }}
        onCancel={() => setConfirmState(null)}
      />
    </div>
  );
};

export default AdminDashboardPage;
