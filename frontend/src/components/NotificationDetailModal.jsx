import React from "react";
import { AnimatePresence, motion } from "framer-motion";
import { MdCancel } from "react-icons/md";

export const CATEGORY_STYLE = {
  EMERGENCY: {
    dot: "bg-red-500",
    badge: "bg-red-950/70 text-red-300 border-red-700/50",
    label: "Emergency",
  },
  EXAM: {
    dot: "bg-emerald-500",
    badge: "bg-emerald-950/70 text-emerald-300 border-emerald-700/50",
    label: "Exam Update",
  },
  GENERAL: {
    dot: "bg-blue-500",
    badge: "bg-blue-950/70 text-blue-300 border-blue-700/50",
    label: "Campus Update",
  },
};

const NotificationDetailModal = ({ notification, onClose }) => {
  const style = notification
    ? CATEGORY_STYLE[notification.category] || CATEGORY_STYLE.GENERAL
    : CATEGORY_STYLE.GENERAL;

  const formatTime = (iso) => {
    if (!iso) return "";
    try {
      return new Date(iso).toLocaleString();
    } catch {
      return "";
    }
  };

  return (
    <AnimatePresence>
      {notification && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.15 }}
          onClick={onClose}
          className="fixed inset-0 z-50 bg-black/75 backdrop-blur-md flex items-center justify-center p-4"
        >
          <motion.div
            initial={{ opacity: 0, scale: 0.95, y: 10 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.95, y: 10 }}
            transition={{ duration: 0.16 }}
            onClick={(e) => e.stopPropagation()}
            className="relative w-full max-w-lg max-h-[85vh] overflow-y-auto no-scrollbar rounded-2xl bg-gray-900 border border-gray-700/80 shadow-2xl p-5 space-y-4 text-white"
          >
            <button
              type="button"
              aria-label="Close notification"
              onClick={onClose}
              className="absolute top-4 right-4 text-2xl text-gray-400 hover:text-red-400 transition"
            >
              <MdCancel />
            </button>

            <div className="pr-8 space-y-2">
              <div className="flex items-center gap-2 flex-wrap">
                <span
                  className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-semibold border ${style.badge}`}
                >
                  <span className={`h-2 w-2 rounded-full ${style.dot}`} />
                  {style.label}
                </span>
                <span className="text-xs text-gray-400">
                  {formatTime(notification.publishedAt || notification.createdAt)}
                </span>
              </div>

              <h2 className="text-xl font-bold">{notification.title}</h2>

              {notification.source && (
                <p className="text-xs text-gray-400">
                  Source: <span className="text-gray-200 font-semibold">{notification.source}</span>
                </p>
              )}
            </div>

            {notification.imageUrl && (
              <div className="rounded-xl overflow-hidden border border-gray-800 bg-gray-950">
                <img
                  src={notification.imageUrl}
                  alt={notification.title}
                  className="w-full max-h-72 object-contain"
                />
              </div>
            )}

            <p className="text-sm text-gray-200 whitespace-pre-line leading-relaxed">
              {notification.message}
            </p>

            <div className="pt-3 border-t border-gray-800 flex flex-wrap gap-1.5 text-[11px] text-gray-400">
              {notification.isGlobal ? (
                <span className="px-2 py-0.5 rounded bg-gray-800 text-gray-300">
                  All Students
                </span>
              ) : (
                <>
                  {(notification.targetPrograms || []).map((p) => (
                    <span key={`p-${p}`} className="px-2 py-0.5 rounded bg-gray-800 uppercase">
                      {p}
                    </span>
                  ))}
                  {(notification.targetBranches || []).map((b) => (
                    <span key={`b-${b}`} className="px-2 py-0.5 rounded bg-gray-800 uppercase">
                      {b}
                    </span>
                  ))}
                  {(notification.targetSemesters || []).map((s) => (
                    <span key={`s-${s}`} className="px-2 py-0.5 rounded bg-gray-800">
                      Sem {s}
                    </span>
                  ))}
                </>
              )}
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};

export default NotificationDetailModal;
