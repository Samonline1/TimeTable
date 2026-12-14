import React, { useEffect, useState } from "react";
import { FaBell } from "react-icons/fa";
import { useNotifications } from "../hooks/useNotifications";
import NotificationDetailModal, { CATEGORY_STYLE } from "./NotificationDetailModal";
import PageSkeleton from "./PageSkeleton";
import ApiErrorFallback from "./ApiErrorFallback";

const Notifications = () => {
  const [category, setCategory] = useState("");
  const [selected, setSelected] = useState(null);

  const { data: items = [], isLoading, error, refetch } = useNotifications({
    category: category || undefined,
    all: true,
  });

  useEffect(() => {
    if (items.length > 0 && items[0]?.id) {
      localStorage.setItem("lastSeenNotificationId", items[0].id);
    }
  }, [items]);

  const formatTiming = (iso) => {
    if (!iso) return "";
    try {
      return new Date(iso).toLocaleString([], {
        day: "2-digit",
        month: "short",
        hour: "2-digit",
        minute: "2-digit",
      });
    } catch {
      return "";
    }
  };

  return (
    <div className="min-h-screen w-full bg-gray-950 text-white px-4 py-5 sm:px-6 lg:px-10 flex flex-col items-center">
      <div className="w-full max-w-6xl mx-auto space-y-6">
        <div className="border-b border-gray-800 pb-4 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
          <div>
            <h1 className="text-2xl sm:text-3xl font-bold flex items-center gap-2">
              <FaBell className="text-gray-300" />
              Notifications &amp; Circulars
            </h1>
            <p className="text-gray-400 text-sm mt-1">
              All official college notices, exam updates, and emergency alerts
            </p>
          </div>

          <div className="flex items-center gap-2 text-xs">
            <span className="inline-flex items-center gap-1.5 px-2 py-1 rounded-lg bg-gray-900 border border-gray-800">
              <span className="h-2 w-2 rounded-full bg-red-500" /> Emergency
            </span>
            <span className="inline-flex items-center gap-1.5 px-2 py-1 rounded-lg bg-gray-900 border border-gray-800">
              <span className="h-2 w-2 rounded-full bg-emerald-500" /> Exam
            </span>
            <span className="inline-flex items-center gap-1.5 px-2 py-1 rounded-lg bg-gray-900 border border-gray-800">
              <span className="h-2 w-2 rounded-full bg-blue-500" /> Update
            </span>
          </div>
        </div>

        {/* Category Filters */}
        <div className="flex flex-wrap gap-1.5">
          {[
            { id: "", label: "All Notifications" },
            { id: "EMERGENCY", label: "Emergency" },
            { id: "EXAM", label: "Exam" },
            { id: "GENERAL", label: "General" },
          ].map((c) => (
            <button
              key={c.id || "all"}
              type="button"
              onClick={() => setCategory(c.id)}
              className={`px-3.5 py-1.5 rounded-xl text-xs font-semibold transition ${
                category === c.id
                  ? "bg-blue-600 text-white"
                  : "bg-gray-900 border border-gray-800 text-gray-400 hover:text-white"
              }`}
            >
              {c.label}
            </button>
          ))}
        </div>

        {/* List */}
        {isLoading ? (
          <PageSkeleton variant="jobs" />
        ) : error ? (
          <ApiErrorFallback
            title="Couldn't load notifications"
            message="We're having trouble reaching the server. Try again after a moment."
            onRetry={refetch}
          />
        ) : items.length === 0 ? (
          <div className="p-8 rounded-2xl bg-gray-900 border border-gray-800 text-center text-gray-400 text-sm">
            No notifications found.
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {items.map((item) => {
              const style = CATEGORY_STYLE[item.category] || CATEGORY_STYLE.GENERAL;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setSelected(item)}
                  className="p-4 rounded-xl bg-gray-900 border border-gray-800 hover:border-gray-700 hover:bg-gray-800/80 transition text-left flex items-start justify-between gap-3 cursor-pointer"
                >
                  <div className="flex items-start gap-3 min-w-0">
                    <span className={`h-2.5 w-2.5 rounded-full mt-1.5 shrink-0 ${style.dot}`} />
                    <div className="min-w-0">
                      <p className="font-semibold text-sm text-white truncate">{item.title}</p>
                      <p className="text-xs text-gray-400 mt-0.5">
                        {formatTiming(item.publishedAt || item.createdAt)}
                        {item.source ? ` • ${item.source}` : ""}
                      </p>
                    </div>
                  </div>
                  <span className="text-xs text-blue-400 font-semibold shrink-0">View</span>
                </button>
              );
            })}
          </div>
        )}
      </div>

      <NotificationDetailModal notification={selected} onClose={() => setSelected(null)} />
    </div>
  );
};

export default Notifications;
