import React, { useState } from "react";
import { FaBriefcase, FaExternalLinkAlt } from "react-icons/fa";
import { MdCancel } from "react-icons/md";
import { useJobs } from "../hooks/useJobs";
import ApiErrorFallback from "./ApiErrorFallback";
import PageSkeleton from "./PageSkeleton";

const Jobs = () => {
  const [inputQuery, setInputQuery] = useState("");
  const [searchTerm, setSearchTerm] = useState("");
  const [selectedJob, setSelectedJob] = useState(null);

  const { data: res, isLoading, error, refetch } = useJobs({
    q: searchTerm || undefined,
    limit: 50,
  });
  const jobs = res?.data || [];

  return (
    <div className="min-h-screen w-full bg-gray-950 text-white px-4 py-5 sm:px-6 lg:px-10 flex flex-col items-center">
      <div className="w-full max-w-6xl mx-auto space-y-6">
        <div className="border-b border-gray-800 pb-4">
          <h1 className="text-2xl sm:text-3xl font-bold flex items-center gap-2">
            <FaBriefcase className="text-gray-300" />
            Job Updates
          </h1>
          <p className="text-gray-400 text-sm mt-1">
            Latest campus &amp; off-campus job postings
          </p>
        </div>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            setSearchTerm(inputQuery.trim());
          }}
          className="flex gap-2"
        >
          <input
            type="text"
            value={inputQuery}
            onChange={(e) => setInputQuery(e.target.value)}
            placeholder="Search by title, company, role, or location..."
            className="flex-1 bg-gray-900 border border-gray-800 rounded-xl px-4 py-2 text-sm text-white focus:outline-none focus:border-blue-500"
          />
          <button
            type="submit"
            className="bg-blue-600 hover:bg-blue-500 px-4 py-2 rounded-xl text-sm font-semibold transition cursor-pointer"
          >
            Search
          </button>
        </form>

        <div className="space-y-4">
          {isLoading ? (
            <PageSkeleton variant="jobs" />
          ) : error ? (
            <ApiErrorFallback
              title="Couldn't load job updates"
              message="We're having trouble reaching the server. Try again after a moment."
              onRetry={refetch}
            />
          ) : jobs.length === 0 ? (
            <p className="text-gray-500 text-center py-8">No job updates posted yet.</p>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {jobs.map((job) => (
                <div
                  key={job.id}
                  onClick={() => setSelectedJob(job)}
                  className="p-4 rounded-xl bg-[#0a0e17] border border-gray-800/70 hover:border-gray-700 transition cursor-pointer flex flex-col justify-between gap-3"
                >
                  <div className="space-y-1.5">
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex items-center gap-2 flex-wrap min-w-0">
                        <h2 className="text-base sm:text-lg font-bold text-white truncate">
                          {job.title}
                        </h2>
                        {job.isUrgent && (
                          <span className="text-[10px] px-2 py-0.5 rounded bg-red-700 text-white font-semibold">
                            URGENT
                          </span>
                        )}
                        {job.isPinned && (
                          <span className="text-[10px] px-2 py-0.5 rounded bg-blue-700 text-white font-semibold">
                            PINNED
                          </span>
                        )}
                      </div>
                      <span className="text-[11px] px-2 py-0.5 rounded bg-gray-900 text-gray-300 shrink-0">
                        {job.jobType}
                      </span>
                    </div>

                    <p className="text-xs sm:text-sm text-gray-300">
                      <span className="font-semibold text-white">{job.company}</span> •{" "}
                      {job.role} • {job.location}
                    </p>
                  </div>

                  <div className="flex items-center justify-between pt-2 border-t border-gray-800/70 text-xs">
                    <span className="text-gray-400">
                      {job.salary ? `Package: ${job.salary}` : "Click for details"}
                    </span>
                    <span className="text-blue-400 font-semibold">View Details →</span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Job Detail Modal (Scrollable) */}
      {selectedJob && (
        <div
          onClick={() => setSelectedJob(null)}
          className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="relative w-full max-w-lg max-h-[85vh] flex flex-col overflow-hidden rounded-2xl bg-[#0a0e17] border border-gray-700/80 shadow-2xl p-5 gap-4 text-white"
          >
            <button
              type="button"
              aria-label="Close"
              onClick={() => setSelectedJob(null)}
              className="absolute top-4 right-4 text-2xl text-gray-400 hover:text-red-400 cursor-pointer"
            >
              <MdCancel />
            </button>

            <div className="pr-8 space-y-1 shrink-0">
              <div className="flex items-center gap-2 flex-wrap">
                <span className="text-[11px] px-2 py-0.5 rounded bg-gray-900 text-blue-400 font-semibold uppercase">
                  {selectedJob.jobType}
                </span>
                {selectedJob.isUrgent && (
                  <span className="text-[10px] px-2 py-0.5 rounded bg-red-700 text-white font-semibold">
                    URGENT
                  </span>
                )}
              </div>
              <h2 className="text-xl font-bold">{selectedJob.title}</h2>
              <p className="text-xs sm:text-sm text-gray-300">
                <span className="font-semibold text-white">{selectedJob.company}</span> •{" "}
                {selectedJob.role} • {selectedJob.location}
              </p>
            </div>

            <div className="overflow-y-auto flex-1 pr-1 space-y-3">
              {(selectedJob.salary || selectedJob.eligibility || selectedJob.deadline) && (
                <div className="p-3 rounded-xl bg-gray-950 border border-gray-800 text-xs text-gray-300 space-y-1">
                  {selectedJob.salary && (
                    <p>
                      <strong className="text-gray-400">Package:</strong> {selectedJob.salary}
                    </p>
                  )}
                  {selectedJob.eligibility && (
                    <p>
                      <strong className="text-gray-400">Eligibility:</strong>{" "}
                      {selectedJob.eligibility}
                    </p>
                  )}
                  {selectedJob.deadline && (
                    <p>
                      <strong className="text-gray-400">Deadline:</strong>{" "}
                      {String(selectedJob.deadline).slice(0, 10)}
                    </p>
                  )}
                </div>
              )}

              <p className="text-sm text-gray-300 whitespace-pre-line leading-relaxed">
                {selectedJob.description}
              </p>

              {selectedJob.tags?.length > 0 && (
                <div className="flex flex-wrap gap-1.5 pt-1">
                  {selectedJob.tags.map((tag, i) => (
                    <span
                      key={i}
                      className="text-xs px-2 py-0.5 rounded bg-gray-900 text-gray-300"
                    >
                      #{tag}
                    </span>
                  ))}
                </div>
              )}
            </div>

            {selectedJob.applyUrl && (
              <div className="pt-3 border-t border-gray-800 shrink-0">
                <a
                  href={selectedJob.applyUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="w-full py-2.5 px-4 rounded-xl bg-blue-600 hover:bg-blue-500 text-white text-xs sm:text-sm font-semibold inline-flex items-center justify-center gap-2 transition"
                >
                  Apply Now <FaExternalLinkAlt className="text-xs" />
                </a>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};

export default Jobs;
