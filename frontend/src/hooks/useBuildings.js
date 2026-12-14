import { useQuery } from "@tanstack/react-query";
import {
  fetchBuildingById,
  fetchBuildings,
  fetchRoomLocatorStatus,
  fetchRooms,
} from "../api/buildings.api";

export function useRoomLocatorStatus() {
  return useQuery({
    queryKey: ["room-locator-status"],
    queryFn: fetchRoomLocatorStatus,
    staleTime: 30 * 1000,
    retry: 1,
  });
}

export function useBuildings(enabled = true) {
  return useQuery({
    queryKey: ["buildings"],
    queryFn: fetchBuildings,
    enabled,
    staleTime: 10 * 60 * 1000,
    retry: 1,
  });
}

export function useBuildingDetail(buildingId, enabled = true) {
  return useQuery({
    queryKey: ["building", buildingId],
    queryFn: () => fetchBuildingById(buildingId),
    enabled: Boolean(buildingId) && enabled,
    staleTime: 10 * 60 * 1000,
    retry: 1,
  });
}

export function useRooms(buildingId, enabled = true) {
  return useQuery({
    queryKey: ["rooms", buildingId || "all"],
    queryFn: () => fetchRooms(buildingId),
    enabled,
    staleTime: 10 * 60 * 1000,
    retry: 1,
  });
}
