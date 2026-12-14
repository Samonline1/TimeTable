import { apiClient } from "./client";

export async function fetchRoomLocatorStatus() {
  const { data } = await apiClient.get("/rooms/status");
  return Boolean(data?.data?.roomLocatorEnabled);
}

export async function fetchBuildings() {
  const { data } = await apiClient.get("/buildings", { params: { limit: 100 } });
  return data.data;
}

export async function fetchBuildingById(id) {
  const { data } = await apiClient.get(`/buildings/${encodeURIComponent(id)}`);
  return data.data;
}

export async function fetchRooms(buildingId) {
  const { data } = await apiClient.get("/rooms", {
    params: { ...(buildingId ? { buildingId } : {}), limit: 100 },
  });
  return data.data;
}

export async function searchRoomByRoll(roll) {
  const { data } = await apiClient.get("/rooms/search-roll", {
    params: { roll },
  });
  return data.data;
}

export async function fetchRoomAllocations(roomId) {
  const { data } = await apiClient.get(`/rooms/${encodeURIComponent(roomId)}/allocations`);
  return data.data;
}
