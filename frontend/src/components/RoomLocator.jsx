import React, { useState } from "react";
import { useNavigate } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { FaBuilding, FaChair, FaDoorOpen, FaLock, FaMapMarkerAlt, FaSearch } from "react-icons/fa";
import { MdCancel } from "react-icons/md";
import { fetchRoomAllocations, searchRoomByRoll } from "../api/buildings.api";
import { useBuildingDetail, useBuildings, useRoomLocatorStatus } from "../hooks/useBuildings";
import { recordActivity } from "../utils/history";
import ApiErrorFallback from "./ApiErrorFallback";
import PageSkeleton from "./PageSkeleton";
import SafeImage from "./SafeImage";

const RoomLocator = () => {
  const navigate = useNavigate();
  const [searchMode, setSearchMode] = useState("roll"); // "roll" | "building"
  const [selectedBuildingId, setSelectedBuildingId] = useState("");
  const [roomFilter, setRoomFilter] = useState("");
  const [rollInput, setRollInput] = useState("");
  const [rollSearch, setRollSearch] = useState("");
  const [selectedRoom, setSelectedRoom] = useState(null);

  const { data: isRoomLocatorEnabled = false, isLoading: checkingStatus } = useRoomLocatorStatus();
  const { data: buildings = [], isLoading, error, refetch } = useBuildings(isRoomLocatorEnabled);
  const activeBuildingId = selectedBuildingId || buildings[0]?.id || "";
  const { data: buildingDetail, isLoading: loadingDetail } = useBuildingDetail(
    activeBuildingId,
    isRoomLocatorEnabled
  );

  const { data: rollMatches = [], isFetching: searchingRoll } = useQuery({
    queryKey: ["rooms", "search-roll", rollSearch],
    queryFn: () => searchRoomByRoll(rollSearch),
    enabled: isRoomLocatorEnabled && Boolean(rollSearch),
  });

  const { data: roomAllocations = [], isFetching: loadingRoomSeats } = useQuery({
    queryKey: ["rooms", "allocations", selectedRoom?.id],
    queryFn: () => fetchRoomAllocations(selectedRoom.id),
    enabled: isRoomLocatorEnabled && Boolean(selectedRoom?.id),
  });

  const filteredRooms = (buildingDetail?.rooms || []).filter((room) =>
    room.roomNumber.toLowerCase().includes(roomFilter.trim().toLowerCase())
  );

  const handleRollSearch = (e) => {
    e.preventDefault();
    const q = rollInput.trim();
    setRollSearch(q);
    if (q) {
      recordActivity({ type: "room-locator", query: q });
    }
  };

  if (checkingStatus) {
    return (
      <div className="min-h-screen w-full bg-gray-950 text-white px-4 py-5 sm:px-6 lg:px-10 flex flex-col items-center">
        <div className="w-full max-w-6xl mx-auto">
          <PageSkeleton cards={4} />
        </div>
      </div>
    );
  }

  if (!isRoomLocatorEnabled) {
    return (
      <div className="min-h-screen w-full bg-gray-950 text-white px-4 py-12 flex items-center justify-center">
        <div className="max-w-md w-full bg-[#0a0e17] border border-gray-800 rounded-2xl p-6 text-center space-y-4">
          <div className="mx-auto w-12 h-12 rounded-full bg-gray-900 border border-gray-800 flex items-center justify-center text-gray-300">
            <FaLock className="text-lg" />
          </div>
          <span className="inline-block text-[10px] px-2.5 py-0.5 rounded-full bg-gray-800 text-gray-300 font-semibold uppercase tracking-wider">
            Upcoming
          </span>
          <h1 className="text-xl font-bold text-white">Room Locator is Locked</h1>
          <p className="text-xs sm:text-sm text-gray-400 leading-relaxed">
            Campus Room Locator &amp; seating search is currently locked while seating CSV formats
            and building data are being finalized. It will unlock automatically once enabled by Admin.
          </p>
          <button
            type="button"
            onClick={() => navigate("/")}
            className="px-5 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-500 text-xs font-semibold text-white transition cursor-pointer"
          >
            Back to Home
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen w-full bg-gray-950 text-white px-4 py-5 sm:px-6 lg:px-10 flex flex-col items-center">
      <div className="w-full max-w-6xl mx-auto space-y-6">
        {/* Header + Mode Switcher */}
        <div className="border-b border-gray-800 pb-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl sm:text-3xl font-bold flex items-center gap-2">
              <FaBuilding className="text-gray-300" />
              Campus Room Locator
            </h1>
            <p className="text-gray-400 text-xs sm:text-sm mt-1">
              Find your exam seat by roll number or browse campus buildings and rooms.
            </p>
          </div>

          <div className="flex gap-2 shrink-0">
            <button
              type="button"
              onClick={() => setSearchMode("roll")}
              className={`px-3.5 py-2 rounded-lg text-xs sm:text-sm font-semibold transition cursor-pointer ${
                searchMode === "roll"
                  ? "bg-blue-600 text-white"
                  : "bg-gray-900 text-gray-300 hover:bg-gray-800"
              }`}
            >
              Search by Roll Number
            </button>
            <button
              type="button"
              onClick={() => setSearchMode("building")}
              className={`px-3.5 py-2 rounded-lg text-xs sm:text-sm font-semibold transition cursor-pointer ${
                searchMode === "building"
                  ? "bg-blue-600 text-white"
                  : "bg-gray-900 text-gray-300 hover:bg-gray-800"
              }`}
            >
              Search by Room
            </button>
          </div>
        </div>

        {/* MODE 1: SEARCH BY ROLL NUMBER */}
        {searchMode === "roll" && (
          <div className="space-y-6">
            <form
              onSubmit={handleRollSearch}
              className="p-5 rounded-xl bg-[#0a0e17] flex flex-col sm:flex-row items-stretch sm:items-center gap-3"
            >
              <div className="relative flex-1">
                <FaSearch className="absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-500 text-xs" />
                <input
                  type="text"
                  required
                  value={rollInput}
                  onChange={(e) => setRollInput(e.target.value)}
                  placeholder="Enter your Roll Number (e.g. 230101001)..."
                  className="w-full bg-gray-950 border border-gray-800 rounded-lg pl-9 pr-4 py-2.5 text-sm text-white focus:outline-none focus:border-blue-500"
                />
              </div>
              <button
                type="submit"
                className="px-5 py-2.5 rounded-lg bg-blue-600 hover:bg-blue-500 text-sm font-semibold transition cursor-pointer shrink-0"
              >
                Find Seat
              </button>
            </form>

            {/* Room info hidden until user submits a roll search */}
            {rollSearch && (
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <h2 className="text-sm sm:text-base font-bold text-white">
                    Seat Allocation for &ldquo;{rollSearch}&rdquo;
                  </h2>
                  <button
                    type="button"
                    onClick={() => {
                      setRollInput("");
                      setRollSearch("");
                    }}
                    className="text-xs text-gray-400 hover:text-white cursor-pointer"
                  >
                    Clear Search
                  </button>
                </div>

                {searchingRoll ? (
                  <p className="text-xs text-gray-400">Searching seat allocations...</p>
                ) : rollMatches.length === 0 ? (
                  <div className="p-8 rounded-xl bg-[#0a0e17] text-center text-sm text-gray-400">
                    No seat allocation found for roll number &ldquo;{rollSearch}&rdquo;.
                  </div>
                ) : (
                  <div className="space-y-4">
                    {rollMatches.map((m) => {
                      const photo = m.room?.imageUrl || m.room?.building?.imageUrl;
                      return (
                        <div
                          key={m.id}
                          className="rounded-xl bg-[#0a0e17] overflow-hidden flex flex-col md:flex-row"
                        >
                          <div className="md:w-5/12 shrink-0">
                            <SafeImage
                              src={photo}
                              alt={`Room ${m.room?.roomNumber}`}
                              className="w-full h-56 md:h-full min-h-[220px] object-cover bg-gray-900"
                            />
                          </div>

                          <div className="p-5 sm:p-6 flex-1 flex flex-col justify-between gap-4">
                            <div className="space-y-2">
                              <div className="flex flex-wrap items-center gap-2">
                                <span className="text-xs font-bold px-2.5 py-1 rounded bg-blue-600/20 text-blue-300">
                                  Roll: {m.rollNumber}
                                </span>
                                <span className="inline-flex items-center gap-1.5 text-xs font-bold px-2.5 py-1 rounded bg-emerald-600/20 text-emerald-300">
                                  <FaChair className="text-[11px]" />
                                  Seat: {m.seatNumber}
                                </span>
                              </div>

                              <h3 className="text-xl sm:text-2xl font-bold text-white">
                                Room {m.room?.roomNumber}
                                {m.room?.floor ? ` • ${m.room.floor}` : ""}
                              </h3>

                              <p className="text-sm text-gray-300 font-medium">
                                {m.room?.building?.name} ({m.room?.building?.code})
                              </p>

                              {m.room?.building?.location && (
                                <p className="text-xs sm:text-sm text-gray-400 flex items-center gap-1.5">
                                  <FaMapMarkerAlt className="text-gray-500 shrink-0" />
                                  {m.room.building.location}
                                </p>
                              )}

                              {m.examNote && (
                                <p className="text-xs text-gray-400 pt-1">{m.examNote}</p>
                              )}
                            </div>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            )}
          </div>
        )}

        {/* MODE 2: SEARCH BY ROOM / BUILDING */}
        {searchMode === "building" && (
          <div className="space-y-5">
            {isLoading ? (
              <PageSkeleton variant="buildings" />
            ) : error ? (
              <ApiErrorFallback
                title="Couldn't load campus buildings"
                message="We're having trouble reaching the server. Try again after a moment."
                onRetry={refetch}
              />
            ) : buildings.length === 0 ? (
              <div className="bg-[#0a0e17] rounded-xl p-8 text-center text-gray-400 text-sm">
                No campus buildings have been added yet.
              </div>
            ) : (
              <>
                <div className="flex flex-wrap gap-2">
                  {buildings.map((b) => (
                    <button
                      key={b.id}
                      type="button"
                      onClick={() => setSelectedBuildingId(b.id)}
                      className={`px-4 py-2 rounded-lg text-xs sm:text-sm font-semibold transition cursor-pointer ${
                        activeBuildingId === b.id
                          ? "bg-blue-600 text-white"
                          : "bg-gray-900 text-gray-300 hover:bg-gray-800"
                      }`}
                    >
                      {b.name} ({b.code})
                    </button>
                  ))}
                </div>

                {loadingDetail ? (
                  <PageSkeleton variant="buildings" />
                ) : (
                  buildingDetail && (
                    <div className="space-y-5">
                      {/* Bigger Image on Left + Building Details on Right */}
                      <div className="bg-[#0a0e17] rounded-xl overflow-hidden flex flex-col md:flex-row">
                        <div className="md:w-5/12 shrink-0">
                          <SafeImage
                            src={buildingDetail.imageUrl}
                            alt={buildingDetail.name}
                            className="w-full h-56 md:h-full min-h-[220px] object-cover bg-gray-900"
                          />
                        </div>

                        <div className="p-5 sm:p-6 flex-1 flex flex-col justify-between gap-4">
                          <div className="space-y-2">
                            <span className="text-[11px] uppercase tracking-wider text-blue-400 font-semibold">
                              Building Code: {buildingDetail.code}
                            </span>
                            <h2 className="text-xl sm:text-2xl font-bold text-white">
                              {buildingDetail.name}
                            </h2>
                            {buildingDetail.location && (
                              <p className="text-xs sm:text-sm text-gray-400 flex items-center gap-1.5">
                                <FaMapMarkerAlt className="text-gray-500 shrink-0" />
                                {buildingDetail.location}
                              </p>
                            )}
                          {buildingDetail.description && (
                              <p className="text-sm text-gray-300 leading-relaxed pt-1">
                                {buildingDetail.description}
                              </p>
                            )}
                          </div>
                        </div>
                      </div>
                    </div>
                  )
                )}
              </>
            )}
          </div>
        )}
      </div>
    </div>
  );
};

export default RoomLocator;
