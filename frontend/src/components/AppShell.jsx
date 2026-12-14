import React, { useEffect, useState } from "react";
import { Outlet, useLocation, useNavigate } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { AnimatePresence, motion } from "framer-motion";
import { BsThreeDotsVertical } from "react-icons/bs";
import { FaArrowLeft, FaExternalLinkAlt, FaHistory, FaHome } from "react-icons/fa";
import { MdClose } from "react-icons/md";
import { apiClient } from "../api/client";
import { PLATFORM_APPS } from "../config/apps";
import { useRoomLocatorStatus } from "../hooks/useBuildings";

const AppShell = () => {
  const [switcherOpen, setSwitcherOpen] = useState(false);
  const location = useLocation();
  const navigate = useNavigate();
  const { data: roomLocatorEnabled = false } = useRoomLocatorStatus();
  const { data: builderLink = "" } = useQuery({
    queryKey: ["builder-link"],
    queryFn: async () => {
      const { data } = await apiClient.get("/contacts/builder-link");
      return data?.data?.url || "";
    },
    staleTime: 60 * 1000,
    retry: 1,
  });

  useEffect(() => {
    window.scrollTo(0, 0);
  }, [location.pathname]);

  const isActive = (path) => {
    if (path === "/") return location.pathname === "/";
    return location.pathname.startsWith(path);
  };

  const isHome = location.pathname === "/";

  return (
    <div className="min-h-screen w-full bg-gray-950 text-white flex flex-col">
      {/* Main Content with bottom padding so sticky bottom nav never covers elements */}
      <main
        className={`flex-1 w-full ${
          isHome ? "pb-6" : "pb-24"
        } print:pb-0 flex flex-col justify-between`}
      >
        <Outlet />
        <footer className="w-full flex justify-center items-center pt-6 pb-2 print:hidden">
          {builderLink ? (
            <a
              href={builderLink}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-2 text-gray-500 font-semibold hover:text-blue-400 transition text-sm"
            >
              Who built this? <FaExternalLinkAlt className="text-xs" />
            </a>
          ) : (
            <button
              type="button"
              onClick={() => navigate("/help")}
              className="inline-flex items-center gap-2 text-gray-500 font-semibold hover:text-blue-400 transition text-sm cursor-pointer"
            >
              Who built this? • Contact
            </button>
          )}
        </footer>
      </main>

      {/* Sticky Bottom-Middle Rounded Navigation (hidden completely on /) */}
      {!isHome && (
        <nav
          aria-label="Primary bottom navigation"
          className="fixed bottom-4 left-1/2 -translate-x-1/2 z-40 print:hidden"
        >
          <div className="flex items-center gap-1.5 px-2.5 sm:px-3 py-1.5 rounded-full bg-gray-900/90 backdrop-blur-md border border-gray-700/80 shadow-2xl">
            <button
              type="button"
              aria-label="Back"
              onClick={() => navigate(-1)}
              className="flex items-center gap-1.5 p-2 sm:px-3.5 sm:py-1.5 rounded-full text-xs font-semibold text-gray-200 hover:bg-gray-800 hover:text-white transition cursor-pointer"
            >
              <FaArrowLeft className="text-sm sm:text-xs" />
              <span className="hidden sm:inline">Back</span>
            </button>

            <button
              type="button"
              aria-label="Home"
              onClick={() => navigate("/")}
              className="flex items-center gap-1.5 p-2 sm:px-3.5 sm:py-1.5 rounded-full text-xs font-semibold text-gray-200 hover:bg-gray-800 hover:text-white transition cursor-pointer"
            >
              <FaHome className="text-sm sm:text-xs" />
              <span className="hidden sm:inline">Home</span>
            </button>

            <button
              type="button"
              aria-label="History"
              onClick={() => navigate("/history")}
              className={`flex items-center gap-1.5 p-2 sm:px-3.5 sm:py-1.5 rounded-full text-xs font-semibold transition cursor-pointer ${
                location.pathname === "/history"
                  ? "bg-blue-600 text-white"
                  : "text-gray-200 hover:bg-gray-800 hover:text-white"
              }`}
            >
              <FaHistory className="text-sm sm:text-xs" />
              <span className="hidden sm:inline">History</span>
            </button>
          </div>
        </nav>
      )}

      {/* Subtle Backdrop Blur when 3-dots switcher is open */}
      <AnimatePresence>
        {switcherOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.15 }}
            onClick={() => setSwitcherOpen(false)}
            className="fixed inset-0 z-40 bg-black/50 backdrop-blur-sm print:hidden"
          />
        )}
      </AnimatePresence>

      {/* Bottom-Right Floating 3-Dots App Switcher */}
      <div className="fixed bottom-4 right-4 z-50 flex flex-col items-end gap-2 print:hidden">
        <AnimatePresence>
          {switcherOpen && (
            <motion.div
              initial={{ opacity: 0, y: 12, scale: 0.96 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 10, scale: 0.96 }}
              transition={{ duration: 0.18 }}
              className="w-56 rounded-2xl bg-gray-900/95 backdrop-blur-xl border border-gray-700/80 shadow-2xl p-1.5 flex flex-col gap-0.5 mb-1"
            >
              {PLATFORM_APPS.map((app) =>
                app.id === "rooms" ? { ...app, comingSoon: !roomLocatorEnabled } : app
              )
                .filter((app) => !app.comingSoon)
                .reverse()
                .map((app, index) => {
                const Icon = app.icon;
                const active = isActive(app.path);
                return (
                  <motion.button
                    key={app.id}
                    type="button"
                    initial={{ opacity: 0, x: 8 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ duration: 0.14, delay: index * 0.03 }}
                    onClick={() => {
                      setSwitcherOpen(false);
                      navigate(app.path);
                    }}
                    className={`w-full flex items-center justify-between gap-3 px-3 py-2 rounded-xl text-sm font-semibold transition cursor-pointer ${
                      active
                        ? "bg-blue-600 text-white"
                        : "text-gray-100 hover:bg-gray-800/90"
                    }`}
                  >
                    <span className="truncate">{app.name}</span>
                    <Icon
                      className={`text-sm shrink-0 ${
                        active ? "text-white" : app.accent
                      }`}
                    />
                  </motion.button>
                );
              })}
            </motion.div>
          )}
        </AnimatePresence>

        <button
          type="button"
          aria-label="Toggle app switcher"
          onClick={() => setSwitcherOpen((prev) => !prev)}
          className="h-11 w-11 rounded-full bg-blue-600 hover:bg-blue-500 text-white shadow-xl border border-blue-400/40 flex items-center justify-center transition transform hover:scale-105 cursor-pointer"
        >
          {switcherOpen ? (
            <MdClose className="text-xl" />
          ) : (
            <BsThreeDotsVertical className="text-xl" />
          )}
        </button>
      </div>
    </div>
  );
};

export default AppShell;
