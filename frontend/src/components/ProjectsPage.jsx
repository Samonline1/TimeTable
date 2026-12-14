import React, { useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { FaCheckCircle, FaEnvelope, FaPhoneAlt, FaPlus, FaUsers } from "react-icons/fa";
import { MdCancel } from "react-icons/md";
import { useProjects } from "../hooks/useProjects";
import PageSkeleton from "./PageSkeleton";
import ApiErrorFallback from "./ApiErrorFallback";

const ROLES = ["All", "Frontend", "Backend", "Full Stack", "Designer", "Marketing", "Investor"];

const ProjectsPage = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const [role, setRole] = useState("All");
  const [searchInput, setSearchInput] = useState("");
  const [searchQuery, setSearchQuery] = useState("");
  const [selected, setSelected] = useState(null);
  const [toast, setToast] = useState(() => location.state?.toast || "");

  const { data: projects = [], isLoading, error, refetch } = useProjects({
    q: searchQuery || undefined,
    role,
  });

  return (
    <div className="min-h-screen w-full bg-gray-950 text-white px-4 py-5 sm:px-6 lg:px-10 flex flex-col items-center">
      <div className="w-full max-w-6xl mx-auto space-y-6">
        <div className="border-b border-gray-800 pb-4 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
          <div>
            <h1 className="text-2xl sm:text-3xl font-bold flex items-center gap-2">
              <FaUsers className="text-gray-300" />
              Project Partner Finder
            </h1>
            <p className="text-gray-400 text-sm mt-1">
              Publish project ideas and find teammates with complementary skills
            </p>
          </div>
          <button
            type="button"
            onClick={() => navigate("/projects/create")}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-500 text-xs sm:text-sm font-semibold text-white transition self-start"
          >
            <FaPlus /> Post Your Project
          </button>
        </div>

        {toast && (
          <div className="px-4 py-3 rounded-xl bg-emerald-950/60 text-emerald-200 text-xs sm:text-sm flex items-center justify-between gap-2">
            <span className="inline-flex items-center gap-2">
              <FaCheckCircle className="text-emerald-400 shrink-0" />
              {toast}
            </span>
            <button
              type="button"
              onClick={() => setToast("")}
              className="text-gray-400 hover:text-white cursor-pointer"
            >
              Dismiss
            </button>
          </div>
        )}

        {/* Search + Role Filter */}
        <div className="space-y-3">
          <form
            onSubmit={(e) => {
              e.preventDefault();
              setSearchQuery(searchInput.trim());
            }}
            className="flex gap-2"
          >
            <input
              type="text"
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
              placeholder="Search projects by title or description..."
              className="flex-1 bg-[#0a0e17] border border-gray-800 rounded-xl px-4 py-2 text-sm text-white focus:outline-none focus:border-blue-500"
            />
            <button
              type="submit"
              className="px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-500 text-sm font-semibold"
            >
              Search
            </button>
          </form>

          <div className="flex flex-wrap gap-1.5">
            {ROLES.map((r) => (
              <button
                key={r}
                type="button"
                onClick={() => setRole(r)}
                className={`px-3 py-1.5 rounded-xl text-xs font-semibold transition ${
                  role === r
                    ? "bg-blue-600 text-white"
                    : "bg-[#0a0e17] border border-gray-800 text-gray-400 hover:text-white"
                }`}
              >
                {r}
              </button>
            ))}
          </div>
        </div>

        {/* Content */}
        {isLoading ? (
          <PageSkeleton variant="jobs" />
        ) : error ? (
          <ApiErrorFallback
            title="Couldn't load project listings"
            message="We're having trouble reaching the server. Try again after a moment."
            onRetry={refetch}
          />
        ) : projects.length === 0 ? (
          <div className="p-8 rounded-2xl bg-[#0a0e17] border border-gray-800 text-center text-gray-400 text-sm">
            No active project listings found. Be the first to post one!
          </div>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            {projects.map((p) => (
              <div
                key={p.id}
                onClick={() => setSelected(p)}
                className="p-4 rounded-2xl bg-[#0a0e17] border border-gray-800/70 hover:border-gray-700 transition cursor-pointer flex flex-col justify-between gap-3"
              >
                <div className="space-y-2">
                  <div className="flex items-start justify-between gap-2">
                    <h2 className="font-bold text-base text-white">{p.title}</h2>
                    <span className="text-[11px] px-2.5 py-0.5 rounded-full bg-gray-900 border border-gray-800 text-gray-300 shrink-0">
                      {p.peopleRequired} needed
                    </span>
                  </div>
                  <p className="text-xs sm:text-sm text-gray-400 line-clamp-2">{p.description}</p>
                </div>

                <div className="flex items-center justify-between gap-2 pt-2 border-t border-gray-800/70">
                  <div className="flex flex-wrap gap-1.5">
                    {(p.rolesRequired || []).map((r, i) => (
                      <span
                        key={i}
                        className="text-[11px] px-2 py-0.5 rounded bg-gray-900 text-gray-300"
                      >
                        {r}
                      </span>
                    ))}
                  </div>
                  <span className="text-xs text-blue-400 font-semibold shrink-0">
                    View Details →
                  </span>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Project Detail Modal (Scrollable Description, Responsive Height) */}
      {selected && (
        <div
          onClick={() => setSelected(null)}
          className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="relative w-full max-w-lg max-h-[85vh] flex flex-col overflow-hidden rounded-2xl bg-[#0a0e17] border border-gray-700/80 shadow-2xl p-5 gap-4 text-white"
          >
            <button
              type="button"
              aria-label="Close"
              onClick={() => setSelected(null)}
              className="absolute top-4 right-4 text-2xl text-gray-400 hover:text-red-400 cursor-pointer"
            >
              <MdCancel />
            </button>

            <div className="pr-8 space-y-1 shrink-0">
              <span className="text-xs text-blue-400 font-semibold">
                Looking for {selected.peopleRequired} teammate(s)
              </span>
              <h2 className="text-xl font-bold">{selected.title}</h2>
            </div>

            <div className="overflow-y-auto flex-1 pr-1 space-y-4">
              <p className="text-sm text-gray-300 whitespace-pre-line leading-relaxed">
                {selected.description}
              </p>

              <div className="flex flex-wrap gap-1.5">
                {(selected.rolesRequired || []).map((r, i) => (
                  <span key={i} className="text-xs px-2.5 py-1 rounded-lg bg-gray-900 text-gray-200">
                    {r}
                  </span>
                ))}
              </div>
            </div>

            <div className="pt-3 border-t border-gray-800 space-y-1.5 text-sm shrink-0">
              <p className="text-xs text-gray-400 font-semibold uppercase">Contact</p>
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
          </div>
        </div>
      )}
    </div>
  );
};

export default ProjectsPage;
