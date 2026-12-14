import React, { useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { useQueryClient } from "@tanstack/react-query";
import {
  FaBoxOpen,
  FaCheckCircle,
  FaEnvelope,
  FaMapMarkerAlt,
  FaPhoneAlt,
  FaPlus,
} from "react-icons/fa";
import { MdCancel } from "react-icons/md";
import { getAdminToken, updateItemStatus } from "../api/admin.api";
import { useItems } from "../hooks/useItems";
import ApiErrorFallback from "./ApiErrorFallback";
import ConfirmDialog from "./ConfirmDialog";
import PageSkeleton from "./PageSkeleton";
import SafeImage from "./SafeImage";

const CATEGORIES = ["All", "Electronics", "ID Card", "Books", "Keys", "Accessories", "Other"];

const LostFoundPage = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const queryClient = useQueryClient();
  const [type, setType] = useState("LOST");
  const [category, setCategory] = useState("All");
  const [locationFilter, setLocationFilter] = useState("");
  const [selected, setSelected] = useState(null);
  const [confirmResolve, setConfirmResolve] = useState(false);
  const [resolving, setResolving] = useState(false);
  const [toast, setToast] = useState(() => location.state?.toast || "");
  const isAdmin = Boolean(getAdminToken());

  const { data: items = [], isLoading, error, refetch } = useItems({
    type,
    category,
    location: locationFilter.trim() || undefined,
  });

  return (
    <div className="min-h-screen w-full bg-gray-950 text-white px-4 py-5 sm:px-6 lg:px-10 flex flex-col items-center">
      <div className="w-full max-w-6xl mx-auto space-y-6">
        <div className="border-b border-gray-800 pb-4 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
          <div>
            <h1 className="text-2xl sm:text-3xl font-bold flex items-center gap-2">
              <FaBoxOpen className="text-gray-300" />
              Lost &amp; Found Campus Portal
            </h1>
            <p className="text-gray-400 text-sm mt-1">
              Report lost or found belongings on campus and connect directly
            </p>
          </div>
          <button
            type="button"
            onClick={() => navigate("/lost-found/report")}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-500 text-xs sm:text-sm font-semibold text-white transition self-start"
          >
            <FaPlus /> Report Item
          </button>
        </div>

        {/* LOST / FOUND Tabs + Filters */}
        <div className="space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex gap-2">
              {["LOST", "FOUND"].map((t) => (
                <button
                  key={t}
                  type="button"
                  onClick={() => setType(t)}
                  className={`px-4 py-2 rounded-xl text-xs sm:text-sm font-semibold transition ${
                    type === t
                      ? "bg-blue-600 text-white"
                      : "bg-[#0a0e17] border border-gray-800 text-gray-300 hover:bg-gray-800"
                  }`}
                >
                  {t === "LOST" ? "Lost Items" : "Found Items"}
                </button>
              ))}
            </div>

            <input
              type="text"
              value={locationFilter}
              onChange={(e) => setLocationFilter(e.target.value)}
              placeholder="Filter by location..."
              className="bg-[#0a0e17] border border-gray-800 rounded-xl px-3.5 py-2 text-xs sm:text-sm text-white focus:outline-none focus:border-blue-500"
            />
          </div>

          <div className="flex flex-wrap gap-1.5">
            {CATEGORIES.map((c) => (
              <button
                key={c}
                type="button"
                onClick={() => setCategory(c)}
                className={`px-3 py-1.5 rounded-xl text-xs font-semibold transition ${
                  category === c
                    ? "bg-blue-600 text-white"
                    : "bg-[#0a0e17] border border-gray-800 text-gray-400 hover:text-white"
                }`}
              >
                {c}
              </button>
            ))}
          </div>
        </div>

        {/* Items Grid */}
        {isLoading ? (
          <PageSkeleton variant="resources" />
        ) : error ? (
          <ApiErrorFallback
            title="Couldn't load lost & found items"
            message="We're having trouble reaching the server. Try again after a moment."
            onRetry={refetch}
          />
        ) : items.length === 0 ? (
          <div className="p-8 rounded-2xl bg-[#0a0e17] border border-gray-800 text-center text-gray-400 text-sm">
            No {type.toLowerCase()} items reported yet.
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {items.map((item) => (
              <div
                key={item.id}
                onClick={() => setSelected(item)}
                className="rounded-2xl bg-[#0a0e17] border border-gray-800/70 hover:border-gray-700 overflow-hidden transition cursor-pointer flex flex-col justify-between"
              >
                <SafeImage
                  src={item.imageUrl}
                  alt={item.title}
                  className="w-full h-44 object-cover bg-gray-900"
                />
                <div className="p-4 space-y-2 flex-1 flex flex-col justify-between">
                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[11px] px-2 py-0.5 rounded bg-gray-900 text-gray-300 font-semibold">
                        {item.category}
                      </span>
                      <span className="text-[11px] px-2 py-0.5 rounded bg-gray-900 text-gray-400">
                        {item.status}
                      </span>
                    </div>
                    <h2 className="font-bold text-base text-white">{item.title}</h2>
                    <p className="text-xs text-gray-400 line-clamp-2">{item.description}</p>
                  </div>

                  <div className="flex items-center justify-between pt-2 border-t border-gray-800/70 text-xs text-gray-400">
                    <span className="inline-flex items-center gap-1 truncate">
                      <FaMapMarkerAlt /> {item.location}
                    </span>
                    <span className="inline-flex items-center gap-1 text-blue-400 font-semibold shrink-0">
                      Show Details →
                    </span>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Item Detail Modal */}
      {selected && (
        <div
          onClick={() => setSelected(null)}
          className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="relative w-full max-w-lg max-h-[85vh] overflow-y-auto no-scrollbar rounded-2xl bg-[#0a0e17] border border-gray-700/80 shadow-2xl p-5 space-y-4 text-white"
          >
            <button
              type="button"
              aria-label="Close"
              onClick={() => setSelected(null)}
              className="absolute top-4 right-4 text-2xl text-gray-400 hover:text-red-400"
            >
              <MdCancel />
            </button>

            <div className="pr-8 space-y-1">
              <span className="text-xs text-blue-400 font-semibold uppercase">
                {selected.type} • {selected.category} • {selected.status}
              </span>
              <h2 className="text-xl font-bold">{selected.title}</h2>
              <p className="text-xs text-gray-400 flex items-center gap-1">
                <FaMapMarkerAlt /> {selected.location}
              </p>
            </div>

            <SafeImage
              src={selected.imageUrl}
              alt={selected.title}
              className="w-full max-h-64 object-contain rounded-xl bg-gray-950 border border-gray-800"
              fallbackClassName="w-full h-44 rounded-xl bg-gray-950 border border-gray-800"
            />

            <p className="text-sm text-gray-300 whitespace-pre-line">{selected.description}</p>

            <div className="p-3 rounded-xl bg-gray-950 border border-gray-800 text-xs space-y-1">
              <p className="font-semibold text-gray-300">Claim / Verification Instructions</p>
              <p className="text-gray-400">{selected.claimInstructions}</p>
            </div>

            <div className="pt-2 border-t border-gray-800 space-y-1.5 text-sm">
              <p className="text-xs text-gray-400 font-semibold uppercase">Reporter Contact</p>
              <a
                href={`mailto:${selected.contactEmail}`}
                className="flex items-center gap-2 text-blue-400 hover:underline"
              >
                <FaEnvelope className="text-xs" /> {selected.contactEmail}
              </a>
              {selected.contactPhone && (
                <a
                  href={`tel:${selected.contactPhone}`}
                  className="flex items-center gap-2 text-gray-300 hover:underline"
                >
                  <FaPhoneAlt className="text-xs" /> {selected.contactPhone}
                </a>
              )}
            </div>

            {isAdmin && (
              <div className="pt-2 border-t border-gray-800 flex justify-end">
                {selected.status !== "RESOLVED" ? (
                  <button
                    type="button"
                    disabled={resolving}
                    onClick={() => setConfirmResolve("RESOLVED")}
                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-xs font-semibold text-white cursor-pointer disabled:opacity-50"
                  >
                    <FaCheckCircle />
                    {resolving ? "Updating..." : "Mark as Resolved"}
                  </button>
                ) : (
                  <button
                    type="button"
                    disabled={resolving}
                    onClick={() => setConfirmResolve("OPEN")}
                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-amber-600 hover:bg-amber-500 text-xs font-semibold text-white cursor-pointer disabled:opacity-50"
                  >
                    {resolving ? "Updating..." : "Reopen Item"}
                  </button>
                )}
              </div>
            )}
          </div>
        </div>
      )}

      <ConfirmDialog
        open={Boolean(confirmResolve)}
        title={confirmResolve === "OPEN" ? "Reopen Lost & Found Item?" : "Mark Item as Resolved?"}
        message={
          confirmResolve === "OPEN"
            ? `Reopen "${selected?.title || "this item"}" so it shows as OPEN again?`
            : `Are you sure you want to mark "${selected?.title || "this item"}" as RESOLVED?`
        }
        confirmLabel={confirmResolve === "OPEN" ? "Yes, Reopen" : "Yes, Resolve"}
        onConfirm={async () => {
          if (!selected || !confirmResolve) return;
          const nextStatus = confirmResolve;
          setConfirmResolve(false);
          setResolving(true);
          try {
            await updateItemStatus(selected.id, nextStatus);
            setSelected((prev) => (prev ? { ...prev, status: nextStatus } : null));
            queryClient.invalidateQueries({ queryKey: ["lost-found-items"] });
          } finally {
            setResolving(false);
          }
        }}
        onCancel={() => setConfirmResolve(false)}
      />
    </div>
  );
};

export default LostFoundPage;
