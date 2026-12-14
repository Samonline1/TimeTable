import { apiClient } from "./client";

const TOKEN_KEY = "stu01_admin_token";

export function getAdminToken() {
  return sessionStorage.getItem(TOKEN_KEY) || "";
}

export function setAdminToken(token) {
  if (token) {
    sessionStorage.setItem(TOKEN_KEY, token);
  } else {
    sessionStorage.removeItem(TOKEN_KEY);
  }
}

function authHeaders() {
  const token = getAdminToken();
  return token ? { Authorization: `Bearer ${token}` } : {};
}

export async function adminLogin(credentials) {
  const { data } = await apiClient.post("/auth/login", credentials);
  return data.data;
}

export async function verifyAdminSession() {
  const { data } = await apiClient.get("/auth/me", { headers: authHeaders() });
  return data.data;
}

export async function fetchAdminSessions() {
  const { data } = await apiClient.get("/sessions", { params: { limit: 50 } });
  return data.data;
}

export async function createAdminSession(payload) {
  const { data } = await apiClient.post("/sessions", payload, { headers: authHeaders() });
  return data.data;
}

export async function updateAdminSession(sessionId, payload) {
  const { data } = await apiClient.patch(`/sessions/${encodeURIComponent(sessionId)}`, payload, {
    headers: authHeaders(),
  });
  return data.data;
}

export async function clearSessionTimetables(sessionId) {
  const { data } = await apiClient.delete(`/sessions/${encodeURIComponent(sessionId)}/timetables`, {
    headers: authHeaders(),
  });
  return data.data;
}

export async function deleteAdminSession(sessionId) {
  await apiClient.delete(`/sessions/${encodeURIComponent(sessionId)}`, {
    headers: authHeaders(),
  });
}

export async function validateTimetableCsv(file, mode = "CREATE") {
  const formData = new FormData();
  formData.append("file", file);
  formData.append("mode", mode);
  const { data } = await apiClient.post("/imports/timetable/validate", formData, {
    headers: { ...authHeaders(), "Content-Type": "multipart/form-data" },
  });
  return data.data;
}

export async function commitTimetableCsv(importId) {
  const { data } = await apiClient.post(
    "/imports/timetable/commit",
    { importId },
    { headers: authHeaders() }
  );
  return data.data;
}

export async function adminLogout() {
  try {
    await apiClient.post("/auth/logout", {}, { headers: authHeaders() });
  } finally {
    setAdminToken("");
  }
}

export async function fetchAdminDashboard() {
  const { data } = await apiClient.get("/admin/dashboard", { headers: authHeaders() });
  return data.data;
}

export async function fetchAdminProjects() {
  const { data } = await apiClient.get("/admin/projects", { headers: authHeaders() });
  return data.data;
}

export async function updateProjectStatus(id, status) {
  const { data } = await apiClient.patch(
    `/projects/${id}/status`,
    { status },
    { headers: authHeaders() }
  );
  return data.data;
}

export async function deleteAdminProject(id) {
  await apiClient.delete(`/admin/projects/${id}`, { headers: authHeaders() });
}

export async function fetchAdminItems() {
  const { data } = await apiClient.get("/admin/items", { headers: authHeaders() });
  return data.data;
}

export async function fetchAdminTrustHire() {
  const { data } = await apiClient.get("/admin/trust-hire", { headers: authHeaders() });
  return data.data;
}

export async function updateItemStatus(id, status) {
  const { data } = await apiClient.patch(
    `/items/${id}/status`,
    { status },
    { headers: authHeaders() }
  );
  return data.data;
}

export async function deleteAdminItem(id) {
  await apiClient.delete(`/admin/items/${id}`, { headers: authHeaders() });
}

export async function createAdminJob(payload) {
  const { data } = await apiClient.post("/jobs", payload, { headers: authHeaders() });
  return data.data;
}

export async function fetchAdminNotifications() {
  const { data } = await apiClient.get("/notifications", {
    params: { limit: 100, all: true },
    headers: authHeaders(),
  });
  return data.data;
}

export async function createAdminNotification(payload) {
  const { data } = await apiClient.post("/notifications", payload, { headers: authHeaders() });
  return data.data;
}

export async function updateAdminNotification(id, payload) {
  const { data } = await apiClient.patch(`/notifications/${id}`, payload, {
    headers: authHeaders(),
  });
  return data.data;
}

export async function deleteAdminNotification(id) {
  await apiClient.delete(`/notifications/${id}`, { headers: authHeaders() });
}

export async function fetchContacts() {
  const { data } = await apiClient.get("/contacts");
  return data.data;
}

export async function createAdminContact(payload) {
  const { data } = await apiClient.post("/contacts", payload, { headers: authHeaders() });
  return data.data;
}

export async function updateAdminContact(id, payload) {
  const { data } = await apiClient.patch(`/contacts/${id}`, payload, { headers: authHeaders() });
  return data.data;
}

export async function deleteAdminContact(id) {
  await apiClient.delete(`/contacts/${id}`, { headers: authHeaders() });
}

export async function createAdminBuilding(payload) {
  const { data } = await apiClient.post("/buildings", payload, { headers: authHeaders() });
  return data.data;
}

export async function updateAdminBuilding(id, payload) {
  const { data } = await apiClient.patch(`/buildings/${id}`, payload, { headers: authHeaders() });
  return data.data;
}

export async function deleteAdminBuilding(id) {
  await apiClient.delete(`/buildings/${id}`, { headers: authHeaders() });
}

export async function createAdminRoom(payload) {
  const { data } = await apiClient.post("/rooms", payload, { headers: authHeaders() });
  return data.data;
}

export async function updateAdminRoom(id, payload) {
  const { data } = await apiClient.patch(`/rooms/${id}`, payload, { headers: authHeaders() });
  return data.data;
}

export async function upsertRoomAllocation(payload) {
  const { data } = await apiClient.post("/rooms/allocations", payload, { headers: authHeaders() });
  return data.data;
}

export async function deleteRoomAllocation(allocationId) {
  await apiClient.delete(`/rooms/allocations/${allocationId}`, { headers: authHeaders() });
}

export async function importAllocationsCsv(buildingId, file, confirmUpdate = false) {
  const formData = new FormData();
  formData.append("buildingId", buildingId);
  formData.append("file", file);
  formData.append("confirmUpdate", String(confirmUpdate));
  const { data } = await apiClient.post("/rooms/allocations/csv", formData, {
    headers: { ...authHeaders(), "Content-Type": "multipart/form-data" },
  });
  return data.data;
}

export async function fetchAdminBuildings() {
  const { data } = await apiClient.get("/admin/buildings", { headers: authHeaders() });
  return data.data;
}

export async function fetchAdminRooms() {
  const { data } = await apiClient.get("/admin/rooms", { headers: authHeaders() });
  return data.data;
}

export async function fetchAdminRoomLocatorSetting() {
  const { data } = await apiClient.get("/admin/settings/room-locator", { headers: authHeaders() });
  return Boolean(data?.data?.enabled);
}

export async function toggleAdminRoomLocatorSetting(enabled) {
  const { data } = await apiClient.patch(
    "/admin/settings/room-locator",
    { enabled },
    { headers: authHeaders() }
  );
  return Boolean(data?.data?.enabled);
}

export async function fetchAdminAssignments() {
  const { data } = await apiClient.get("/admin/assignments", { headers: authHeaders() });
  return data.data;
}

export async function deleteAdminAssignment(id) {
  await apiClient.delete(`/admin/assignments/${id}`, { headers: authHeaders() });
}

export async function fetchAdminBuilderLink() {
  const { data } = await apiClient.get("/admin/settings/builder-link", {
    headers: authHeaders(),
  });
  return data?.data?.url || "";
}

export async function updateAdminBuilderLink(url) {
  const { data } = await apiClient.patch(
    "/admin/settings/builder-link",
    { url },
    { headers: authHeaders() }
  );
  return data?.data?.url || "";
}
