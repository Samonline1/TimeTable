import React from "react";
import { motion } from "framer-motion";
import { FaRedo } from "react-icons/fa";
import { MdCloudOff } from "react-icons/md";

const ApiErrorFallback = ({
  title = "Couldn't load data right now",
  message = "We're having trouble reaching the server. Try again after a moment.",
  onRetry,
}) => {
  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.25 }}
      className="w-full min-h-[50vh] px-4 py-12 flex flex-col items-center justify-center text-center gap-5"
    >
      {/* Seamless animated icon */}
      <div className="relative flex items-center justify-center">
        <span className="absolute h-24 w-24 sm:h-28 sm:w-28 rounded-full bg-red-500/10 animate-ping" />
        <span className="absolute h-20 w-20 sm:h-24 sm:w-24 rounded-full bg-red-500/15 animate-pulse" />
        <motion.div
          animate={{ y: [0, -5, 0], rotate: [0, -6, 6, -3, 3, 0] }}
          transition={{ duration: 2.2, repeat: Infinity, repeatDelay: 1.5 }}
          className="relative h-16 w-16 sm:h-20 sm:w-20 rounded-full bg-red-500/15 flex items-center justify-center text-red-400"
        >
          <MdCloudOff className="text-4xl sm:text-5xl" />
        </motion.div>
      </div>

      <div className="space-y-2 max-w-md w-full">
        <h3 className="text-lg sm:text-2xl font-bold text-white tracking-tight">
          {title}
        </h3>
        <p className="text-xs sm:text-sm text-gray-400 leading-relaxed">
          {message}
        </p>
      </div>

      {onRetry && (
        <button
          type="button"
          onClick={onRetry}
          className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-gray-800/90 hover:bg-gray-700 text-xs sm:text-sm font-semibold text-white transition cursor-pointer active:scale-95"
        >
          <FaRedo className="text-xs" />
          Try Again
        </button>
      )}
    </motion.div>
  );
};

export default ApiErrorFallback;
