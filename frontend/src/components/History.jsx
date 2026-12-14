import React, { useState } from "react";
import { motion } from "framer-motion";
import { useNavigate } from "react-router-dom";
import {
  FaBuilding,
  FaCalendarAlt,
  FaShieldAlt,
  FaTrash,
} from "react-icons/fa";
import { clearActivityHistory, getActivityHistory } from "../utils/history";
import ConfirmDialog from "./ConfirmDialog";

const History = () => {
  const navigate = useNavigate();
  const [items, setItems] = useState(() => getActivityHistory());
  const [confirmClear, setConfirmClear] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");

  const filteredItems = items.filter((item) => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return true;
    return [item.company, item.role, item.course, item.branch, item.query]
      .filter(Boolean)
      .some((v) => String(v).toLowerCase().includes(q));
  });

  const handleClear = () => {
    clearActivityHistory();
    setItems([]);
    setConfirmClear(false);
  };

  const formatTime = (ts) => {
    if (!ts) return "";
    try {
      return new Date(ts).toLocaleString();
    } catch {
      return "";
    }
  };

  return (
    <div className="min-h-screen w-full bg-gray-950 text-white px-4 py-5 sm:px-6 lg:px-10 flex flex-col items-center">
      <div className="w-full max-w-6xl mx-auto mb-6 mt-2 flex items-center justify-between border-b border-gray-800 pb-4">
        <div>
          <h1 className="text-3xl font-bold tracking-wide">History</h1>
          <p className="text-gray-400 text-sm mt-1">
            Recently searched exam timetables, TrustHire checks &amp; room lookups
          </p>
        </div>
        {items.length > 0 && (
          <button
            type="button"
            onClick={() => setConfirmClear(true)}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-gray-900 border border-gray-800 hover:border-red-700 text-xs text-gray-300 hover:text-red-400 transition cursor-pointer"
          >
            <FaTrash /> Clear
          </button>
        )}
      </div>

      <ConfirmDialog
        open={confirmClear}
        variant="danger"
        title="Clear Activity History?"
        message="This will permanently remove all saved exam timetables, TrustHire analyses, and room searches from this browser."
        confirmLabel="Yes, Clear All"
        onConfirm={handleClear}
        onCancel={() => setConfirmClear(false)}
      />

      <div className="w-full max-w-6xl mx-auto mb-4">
        {items.length > 0 && (
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Filter history by company name, role, or course..."
            className="w-full sm:w-80 bg-gray-900 border border-gray-800 rounded-xl px-4 py-2 text-xs sm:text-sm text-white placeholder-gray-500 focus:outline-none focus:border-blue-500"
          />
        )}
      </div>

      <div className="w-full max-w-6xl mx-auto grid grid-cols-1 md:grid-cols-2 gap-3">
        {filteredItems.length === 0 ? (
          <p className="text-gray-500 text-center py-10">No history found yet.</p>
        ) : (
          filteredItems.map((item, index) => {
            if (item.type === "trust-hire") {
              return (
                <motion.div
                  key={index}
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.25, delay: Math.min(index * 0.04, 0.3) }}
                  onClick={() =>
                    navigate("/trust-hire", {
                      state: item.analysisResult
                        ? { storedResult: item.analysisResult }
                        : undefined,
                    })
                  }
                  className="p-4 rounded-xl bg-gray-900 border border-gray-800 hover:border-gray-700 transition cursor-pointer flex items-center justify-between gap-3"
                >
                  <div className="flex items-start gap-3">
                    <FaShieldAlt className="text-gray-300 mt-1 shrink-0" />
                    <div>
                      <p className="font-bold text-sm text-white">
                        {item.company || "Unspecified Company"}
                      </p>
                      <p className="text-xs text-gray-300 mt-0.5">
                        {item.role} • TrustHire: {item.decision} ({item.score}/100)
                      </p>
                      <p className="text-[11px] text-gray-500 mt-0.5">{formatTime(item.time)}</p>
                    </div>
                  </div>
                  <span className="text-xs text-blue-400 font-semibold shrink-0">Open →</span>
                </motion.div>
              );
            }

            if (item.type === "room-locator") {
              return (
                <motion.div
                  key={index}
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.25, delay: Math.min(index * 0.04, 0.3) }}
                  onClick={() => navigate("/rooms")}
                  className="p-4 rounded-xl bg-gray-900 border border-gray-800 hover:border-gray-700 transition cursor-pointer flex items-center justify-between gap-3"
                >
                  <div className="flex items-start gap-3">
                    <FaBuilding className="text-gray-300 mt-1 shrink-0" />
                    <div>
                      <p className="font-semibold text-sm">
                        Room Search: Roll No. {item.query}
                      </p>
                      <p className="text-xs text-gray-400 mt-0.5">
                        Room Locator • {formatTime(item.time)}
                      </p>
                    </div>
                  </div>
                  <span className="text-xs text-blue-400 font-semibold shrink-0">Open →</span>
                </motion.div>
              );
            }

            return (
              <motion.div
                key={index}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.25, delay: Math.min(index * 0.04, 0.3) }}
                onClick={() => navigate(`/${item.course}/${item.branch}/${item.sem}`)}
                className="p-4 rounded-xl bg-gray-900 border border-gray-800 hover:border-gray-700 transition cursor-pointer flex items-center justify-between gap-3"
              >
                <div className="flex items-start gap-3">
                  <FaCalendarAlt className="text-gray-300 mt-1 shrink-0" />
                  <div>
                    <p className="text-base font-semibold uppercase">
                      {item.course} / {item.branch} / Sem {item.sem}
                    </p>
                    <p className="text-gray-400 text-xs mt-0.5">
                      Exam Timetable • {formatTime(item.time)}
                    </p>
                  </div>
                </div>
                <span className="text-xs text-blue-400 font-semibold shrink-0">View →</span>
              </motion.div>
            );
          })
        )}
      </div>
    </div>
  );
};

export default History;
