import React from "react";
import { FaSlidersH } from "react-icons/fa";
import CoverPageGenerator from "./CoverPageGenerator";

const Assignment = () => {
  return (
    <div className="min-h-screen w-full bg-gray-950 text-white">
      <div className="w-full border-b border-gray-800/80 bg-gray-950/90 px-4 py-3 flex items-center justify-center gap-2">
        <FaSlidersH className="text-gray-300" />
        <span className="text-xs sm:text-sm font-semibold text-gray-100">
          Custom Cover Generator
        </span>
      </div>

      <CoverPageGenerator />
    </div>
  );
};

export default Assignment;
