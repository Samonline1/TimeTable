import React, { useState } from "react";
import { useNavigate } from "react-router-dom";
import { FaBoxOpen } from "react-icons/fa";
import { useCreateItem } from "../hooks/useItems";
import ConfirmDialog from "./ConfirmDialog";

const CATEGORIES = ["Electronics", "ID Card", "Books", "Keys", "Accessories", "Other"];

const ReportItemPage = () => {
  const navigate = useNavigate();
  const { mutateAsync, isPending, error } = useCreateItem();

  const [type, setType] = useState("LOST");
  const [title, setTitle] = useState("");
  const [category, setCategory] = useState("Electronics");
  const [location, setLocation] = useState("");
  const [imageUrl, setImageUrl] = useState("");
  const [description, setDescription] = useState("");
  const [claimInstructions, setClaimInstructions] = useState("");
  const [contactEmail, setContactEmail] = useState("");
  const [contactPhone, setContactPhone] = useState("");
  const [confirmOpen, setConfirmOpen] = useState(false);

  const handleConfirmSubmit = async () => {
    setConfirmOpen(false);
    try {
      await mutateAsync({
        type,
        title: title.trim(),
        category,
        location: location.trim(),
        imageUrl: imageUrl.trim() || undefined,
        description: description.trim(),
        claimInstructions: claimInstructions.trim(),
        contactEmail: contactEmail.trim(),
        contactPhone: contactPhone.trim() || undefined,
      });
      navigate("/lost-found", { state: { toast: "Lost & Found report submitted!" } });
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
            <FaBoxOpen className="text-gray-300" />
            Report Lost or Found Item
          </h1>
          <p className="text-xs sm:text-sm text-gray-400 mt-1">
            No login required (max 3 reports per 24 hours). Avoid sharing sensitive ID numbers publicly.
          </p>
        </div>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            setConfirmOpen(true);
          }}
          className="bg-[#0a0e17] border border-gray-800 rounded-2xl p-5 space-y-4"
        >
          <div className="flex gap-2">
            {["LOST", "FOUND"].map((t) => (
              <button
                key={t}
                type="button"
                onClick={() => setType(t)}
                className={`flex-1 py-2 rounded-xl text-xs sm:text-sm font-semibold transition ${
                  type === t
                    ? "bg-blue-600 text-white"
                    : "bg-gray-950 border border-gray-800 text-gray-300"
                }`}
              >
                {t === "LOST" ? "I Lost Something" : "I Found Something"}
              </button>
            ))}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-semibold mb-1.5">Item Title *</label>
              <input
                type="text"
                required
                minLength={3}
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="Black Dell Laptop Charger"
                className="w-full bg-gray-950 border border-gray-800 rounded-xl px-4 py-2.5 text-sm focus:outline-none focus:border-blue-500"
              />
            </div>

            <div>
              <label className="block text-sm font-semibold mb-1.5">Category *</label>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                className="w-full bg-gray-950 border border-gray-800 rounded-xl px-4 py-2.5 text-sm focus:outline-none focus:border-blue-500"
              >
                {CATEGORIES.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-semibold mb-1.5">Location *</label>
              <input
                type="text"
                required
                value={location}
                onChange={(e) => setLocation(e.target.value)}
                placeholder="Library 2nd Floor / Block A"
                className="w-full bg-gray-950 border border-gray-800 rounded-xl px-4 py-2.5 text-sm focus:outline-none focus:border-blue-500"
              />
            </div>

            <div>
              <label className="block text-sm font-semibold mb-1.5">Image URL (Optional)</label>
              <input
                type="url"
                value={imageUrl}
                onChange={(e) => setImageUrl(e.target.value)}
                placeholder="https://res.cloudinary.com/..."
                className="w-full bg-gray-950 border border-gray-800 rounded-xl px-4 py-2.5 text-sm focus:outline-none focus:border-blue-500"
              />
            </div>
          </div>

          {imageUrl.trim() && (
            <div className="rounded-xl overflow-hidden border border-gray-800 bg-gray-950 p-2">
              <img
                src={imageUrl}
                alt="Preview"
                className="max-h-40 mx-auto object-contain rounded"
              />
            </div>
          )}

          <div>
            <label className="block text-sm font-semibold mb-1.5">Description *</label>
            <textarea
              required
              minLength={10}
              rows={3}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Describe the item without revealing secret identifying details..."
              className="w-full bg-gray-950 border border-gray-800 rounded-xl px-4 py-2.5 text-sm focus:outline-none focus:border-blue-500"
            />
          </div>

          <div>
            <label className="block text-sm font-semibold mb-1.5">Claim Verification Instructions *</label>
            <input
              type="text"
              required
              minLength={5}
              value={claimInstructions}
              onChange={(e) => setClaimInstructions(e.target.value)}
              placeholder="Tell me the sticker or serial digits to verify ownership"
              className="w-full bg-gray-950 border border-gray-800 rounded-xl px-4 py-2.5 text-sm focus:outline-none focus:border-blue-500"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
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
          </div>

          {errMsg && (
            <p className="text-xs sm:text-sm text-red-400 bg-red-950/40 border border-red-800/50 rounded-xl p-3">
              {errMsg}
            </p>
          )}

          <button
            type="submit"
            disabled={isPending}
            className="w-full py-2.5 rounded-xl bg-blue-600 hover:bg-blue-500 disabled:opacity-60 font-semibold text-sm transition"
          >
            {isPending ? "Submitting..." : "Submit Report"}
          </button>
        </form>
      </div>

      <ConfirmDialog
        open={confirmOpen}
        title="Submit Lost & Found Report?"
        message="This report and your contact info will be visible to students on campus."
        confirmLabel="Submit Report"
        onConfirm={handleConfirmSubmit}
        onCancel={() => setConfirmOpen(false)}
      />
    </div>
  );
};

export default ReportItemPage;
