import React, { useState } from "react";
import { useNavigate } from "react-router-dom";
import { FaUsers } from "react-icons/fa";
import { useCreateProject } from "../hooks/useProjects";
import ConfirmDialog from "./ConfirmDialog";

const ROLE_OPTIONS = ["Frontend", "Backend", "Full Stack", "Designer", "Marketing", "Investor"];

const CreateProjectPage = () => {
  const navigate = useNavigate();
  const { mutateAsync, isPending, error } = useCreateProject();

  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [peopleRequired, setPeopleRequired] = useState(2);
  const [rolesRequired, setRolesRequired] = useState(["Frontend", "Backend"]);
  const [contactEmail, setContactEmail] = useState("");
  const [contactPhone, setContactPhone] = useState("");
  const [confirmOpen, setConfirmOpen] = useState(false);

  const toggleRole = (role) => {
    setRolesRequired((prev) =>
      prev.includes(role) ? prev.filter((r) => r !== role) : [...prev, role]
    );
  };

  const handleConfirmSubmit = async () => {
    setConfirmOpen(false);
    try {
      await mutateAsync({
        title: title.trim(),
        description: description.trim(),
        peopleRequired: Number(peopleRequired),
        rolesRequired,
        contactEmail: contactEmail.trim(),
        contactPhone: contactPhone.trim() || undefined,
      });
      navigate("/projects", { state: { toast: "Project idea published successfully!" } });
    } catch {
      // handled by mutation error state
    }
  };

  const errMsg =
    error?.response?.status === 429
      ? error.response?.data?.message || "Daily posting limit reached (max 3 per 24h)."
      : error?.response?.data?.message || error?.message;

  return (
    <div className="min-h-screen w-full bg-gray-950 text-white px-4 py-6 sm:px-6 lg:px-10 flex flex-col items-center">
      <div className="w-full max-w-2xl mx-auto space-y-6">
        <div className="border-b border-gray-800 pb-4">
          <h1 className="text-2xl font-bold flex items-center gap-2">
            <FaUsers className="text-gray-300" />
            Post a Project Idea
          </h1>
          <p className="text-xs sm:text-sm text-gray-400 mt-1">
            No login required (max 3 submissions per 24 hours).
          </p>
        </div>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            if (rolesRequired.length === 0) return;
            setConfirmOpen(true);
          }}
          className="bg-[#0a0e17] border border-gray-800 rounded-2xl p-5 space-y-4"
        >
          <div>
            <label className="block text-sm font-semibold mb-1.5">Project Title *</label>
            <input
              type="text"
              required
              minLength={3}
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="AI Campus Study Buddy"
              className="w-full bg-gray-950 border border-gray-800 rounded-xl px-4 py-2.5 text-sm focus:outline-none focus:border-blue-500"
            />
          </div>

          <div>
            <label className="block text-sm font-semibold mb-1.5">Description *</label>
            <textarea
              required
              minLength={10}
              rows={4}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Explain what you are building and what kind of teammates you need..."
              className="w-full bg-gray-950 border border-gray-800 rounded-xl px-4 py-2.5 text-sm focus:outline-none focus:border-blue-500"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-semibold mb-1.5">People Required *</label>
              <input
                type="number"
                required
                min={1}
                max={20}
                value={peopleRequired}
                onChange={(e) => setPeopleRequired(e.target.value)}
                className="w-full bg-gray-950 border border-gray-800 rounded-xl px-4 py-2.5 text-sm focus:outline-none focus:border-blue-500"
              />
            </div>

            <div>
              <label className="block text-sm font-semibold mb-1.5">Contact Email *</label>
              <input
                type="email"
                required
                value={contactEmail}
                onChange={(e) => setContactEmail(e.target.value)}
                placeholder="you@jsu.edu"
                className="w-full bg-gray-950 border border-gray-800 rounded-xl px-4 py-2.5 text-sm focus:outline-none focus:border-blue-500"
              />
            </div>
          </div>

          <div>
            <label className="block text-sm font-semibold mb-1.5">Contact Phone (Optional)</label>
            <input
              type="text"
              value={contactPhone}
              onChange={(e) => setContactPhone(e.target.value)}
              placeholder="+91 98765 43210"
              className="w-full bg-gray-950 border border-gray-800 rounded-xl px-4 py-2.5 text-sm focus:outline-none focus:border-blue-500"
            />
          </div>

          <div>
            <label className="block text-sm font-semibold mb-2">Roles Required *</label>
            <div className="flex flex-wrap gap-2">
              {ROLE_OPTIONS.map((r) => (
                <button
                  key={r}
                  type="button"
                  onClick={() => toggleRole(r)}
                  className={`px-3 py-1.5 rounded-xl text-xs font-semibold transition ${
                    rolesRequired.includes(r)
                      ? "bg-blue-600 text-white"
                      : "bg-gray-950 border border-gray-800 text-gray-300"
                  }`}
                >
                  {r}
                </button>
              ))}
            </div>
            {rolesRequired.length === 0 && (
              <p className="text-xs text-red-400 mt-1">Select at least one role.</p>
            )}
          </div>

          {errMsg && (
            <p className="text-xs sm:text-sm text-red-400 bg-red-950/40 border border-red-800/50 rounded-xl p-3">
              {errMsg}
            </p>
          )}

          <button
            type="submit"
            disabled={isPending || rolesRequired.length === 0}
            className="w-full py-2.5 rounded-xl bg-blue-600 hover:bg-blue-500 disabled:opacity-60 font-semibold text-sm transition"
          >
            {isPending ? "Publishing..." : "Publish Project Listing"}
          </button>
        </form>
      </div>

      <ConfirmDialog
        open={confirmOpen}
        title="Publish Project Listing?"
        message="Your project title, description, required roles, and contact info will be visible to students."
        confirmLabel="Publish"
        onConfirm={handleConfirmSubmit}
        onCancel={() => setConfirmOpen(false)}
      />
    </div>
  );
};

export default CreateProjectPage;
