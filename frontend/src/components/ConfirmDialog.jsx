import React, { useEffect, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { FaExclamationTriangle } from "react-icons/fa";

const ConfirmDialog = ({
  open,
  title = "Confirm Action",
  message = "Are you sure you want to proceed?",
  confirmLabel = "Confirm",
  cancelLabel = "Cancel",
  variant = "primary",
  requireText = "",
  onConfirm,
  onCancel,
}) => {
  const [typedText, setTypedText] = useState("");

  useEffect(() => {
    if (!open) setTypedText("");
  }, [open]);

  const isConfirmed = !requireText || typedText.trim() === requireText;

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.15 }}
          onClick={onCancel}
          className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-center justify-center p-4"
        >
          <motion.div
            initial={{ opacity: 0, scale: 0.95, y: 8 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.95, y: 8 }}
            transition={{ duration: 0.15 }}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-sm rounded-2xl bg-gray-900 border border-gray-700/80 shadow-2xl p-5 space-y-4 text-white"
          >
            <div className="flex items-start gap-3">
              <div
                className={`p-2 rounded-xl shrink-0 ${
                  variant === "danger"
                    ? "bg-red-950/70 text-red-400"
                    : "bg-blue-950/70 text-blue-400"
                }`}
              >
                <FaExclamationTriangle className="text-base" />
              </div>
              <div>
                <h3 className="font-bold text-base">{title}</h3>
                <p className="text-xs sm:text-sm text-gray-300 mt-1">{message}</p>
              </div>
            </div>

            {requireText && (
              <div className="space-y-1.5">
                <label className="block text-xs text-gray-400">
                  Type <strong className="text-red-400">{requireText}</strong> to confirm:
                </label>
                <input
                  type="text"
                  autoFocus
                  value={typedText}
                  onChange={(e) => setTypedText(e.target.value)}
                  placeholder={`Type ${requireText}`}
                  className="w-full bg-gray-950 border border-gray-700 rounded-lg px-3 py-2 text-xs sm:text-sm text-white focus:outline-none focus:border-red-500"
                />
              </div>
            )}

            <div className="flex items-center justify-end gap-2 pt-1">
              <button
                type="button"
                onClick={onCancel}
                className="px-4 py-2 rounded-xl bg-gray-800 hover:bg-gray-700 text-xs font-semibold text-gray-200 transition cursor-pointer"
              >
                {cancelLabel}
              </button>
              <button
                type="button"
                disabled={!isConfirmed}
                onClick={onConfirm}
                className={`px-4 py-2 rounded-xl text-xs font-semibold text-white transition cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed ${
                  variant === "danger"
                    ? "bg-red-600 hover:bg-red-500"
                    : "bg-blue-600 hover:bg-blue-500"
                }`}
              >
                {confirmLabel}
              </button>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};

export default ConfirmDialog;
