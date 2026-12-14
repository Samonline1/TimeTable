import React, { useState } from "react";
import { useNavigate } from "react-router-dom";
import { motion } from "framer-motion";
import { FaInfoCircle } from "react-icons/fa";
import { PLATFORM_APPS } from "../config/apps";
import { useRoomLocatorStatus } from "../hooks/useBuildings";
import { useNotifications } from "../hooks/useNotifications";

const Home = () => {
  const navigate = useNavigate();
  const [openAboutId, setOpenAboutId] = useState(null);
  const { data: notifications = [] } = useNotifications({ all: true });
  const { data: roomLocatorEnabled = false } = useRoomLocatorStatus();
  const latestNotifId = notifications[0]?.id || "";
  const lastSeenNotifId =
    typeof window !== "undefined" ? localStorage.getItem("lastSeenNotificationId") || "" : "";
  const hasUnreadNotification = Boolean(latestNotifId && latestNotifId !== lastSeenNotifId);

  const visibleApps = PLATFORM_APPS.filter((a) => a.id !== "history").map((app) =>
    app.id === "rooms" ? { ...app, comingSoon: !roomLocatorEnabled } : app
  );

  return (
    <div className="min-h-screen w-full bg-gray-950 text-white px-4 py-8 sm:px-6 lg:px-10 flex flex-col items-center justify-between gap-8">
      <div className="w-full max-w-6xl mx-auto flex flex-col items-center gap-7 mt-2">
        {/* Title */}
        <div className="text-center space-y-2 border-b border-gray-800/80 pb-5 w-full">
          <h1 className="text-3xl sm:text-4xl font-extrabold tracking-tight bg-gradient-to-r from-white via-blue-100 to-gray-400 bg-clip-text text-transparent">
            JSU Student Portal
          </h1>
          <p className="text-gray-400 text-xs sm:text-sm max-w-2xl mx-auto leading-relaxed">
            Your all-in-one campus hub for live exam schedules, official notices, room locator,
            project partners, lost &amp; found, cover generator, and career tools.
          </p>
        </div>

        {/* Expressive App Cards: Left Background Watermark Logo, Top-Right Info Hover/Tap, Center-Right App Name */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 w-full">
          {visibleApps.map((app, index) => {
            const Icon = app.icon;
            const isAboutOpen = openAboutId === app.id;

            return (
              <motion.div
                key={app.id}
                role="button"
                tabIndex={0}
                initial={{ opacity: 0, y: 16 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.25, delay: index * 0.04 }}
                onClick={() => {
                  if (!app.comingSoon) navigate(app.path);
                }}
                onKeyDown={(e) => {
                  if (!app.comingSoon && (e.key === "Enter" || e.key === " ")) {
                    e.preventDefault();
                    navigate(app.path);
                  }
                }}
                className={`relative overflow-hidden h-36 sm:h-40 rounded-2xl bg-gradient-to-br ${app.glow} bg-gray-900/90 border p-4 flex flex-col justify-between transition-all duration-300 group ${
                  app.comingSoon
                    ? "opacity-60 cursor-not-allowed"
                    : "cursor-pointer hover:-translate-y-1 hover:shadow-2xl"
                } ${
                  app.id === "notifications" && hasUnreadNotification
                    ? "ring-2 ring-blue-500/70 animate-pulse"
                    : ""
                }`}
              >
                {/* Bold Left Watermark Logo in Background */}
                <Icon
                  aria-hidden="true"
                  className={`absolute -left-3 -bottom-3 text-[5.5rem] sm:text-[6.2rem] ${app.accent} opacity-15 group-hover:opacity-25 group-hover:scale-110 group-hover:-rotate-6 transition-all duration-300 pointer-events-none`}
                />

                {/* Top-Right About / Info Trigger (hover on desktop, tap on mobile) */}
                <div className="relative z-20 flex items-center justify-between gap-2">
                  {app.comingSoon ? (
                    <span className="text-[10px] px-2 py-0.5 rounded-full bg-gray-800 text-gray-300 font-semibold uppercase">
                      Upcoming
                    </span>
                  ) : (
                    <span />
                  )}
                  <div
                    className="relative group/info"
                    onClick={(e) => {
                      e.stopPropagation();
                      setOpenAboutId((prev) => (prev === app.id ? null : app.id));
                    }}
                  >
                    <button
                      type="button"
                      aria-label={`About ${app.name}`}
                      className="p-1.5 rounded-full bg-gray-950/70 border border-gray-700/70 text-gray-400 hover:text-white hover:border-gray-500 transition"
                    >
                      <FaInfoCircle className="text-xs" />
                    </button>

                    {/* Hover / Tap About Tooltip */}
                    <div
                      className={`absolute right-0 top-8 w-56 p-3 rounded-xl bg-gray-950/95 backdrop-blur-md border border-gray-700 shadow-2xl text-left text-[11px] leading-relaxed text-gray-200 transition-all duration-200 pointer-events-none ${
                        isAboutOpen
                          ? "opacity-100 translate-y-0"
                          : "opacity-0 -translate-y-1 group-hover/info:opacity-100 group-hover/info:translate-y-0"
                      }`}
                    >
                      <p className={`font-bold mb-1 ${app.accent}`}>{app.name}</p>
                      <p>{app.about}</p>
                    </div>
                  </div>
                </div>

                {/* Middle-Center / Right App Name & Short Tag */}
                <div className="relative z-10 flex flex-col items-end sm:items-center text-right sm:text-center my-auto pl-14 sm:pl-6">
                  <h2 className="text-lg sm:text-xl font-bold tracking-tight text-white">
                    {app.name}
                  </h2>
                  <p className="text-xs text-gray-400 mt-0.5">{app.shortDesc}</p>
                </div>
              </motion.div>
            );
          })}
        </div>
      </div>
    </div>
  );
};

export default Home;
