import React from "react";
import { useQuery } from "@tanstack/react-query";
import { FaEnvelope, FaLifeRing, FaPhoneAlt } from "react-icons/fa";
import { fetchContacts } from "../api/admin.api";
import ApiErrorFallback from "./ApiErrorFallback";
import PageSkeleton from "./PageSkeleton";

const HelpContacts = () => {
  const {
    data: contacts = [],
    isLoading,
    error,
    refetch,
  } = useQuery({
    queryKey: ["help-contacts"],
    queryFn: fetchContacts,
    staleTime: 1000 * 60 * 5,
  });

  return (
    <div className="min-h-screen w-full bg-gray-950 text-white px-4 py-5 sm:px-6 lg:px-10 flex flex-col items-center">
      <div className="w-full max-w-6xl mx-auto space-y-6">
        <div className="border-b border-gray-800 pb-4">
          <h1 className="text-2xl sm:text-3xl font-bold flex items-center gap-2">
            <FaLifeRing className="text-gray-300" />
            Campus Help &amp; Contacts
          </h1>
          <p className="text-gray-400 text-sm mt-1">
            Examination coordination and academic support contacts.
          </p>
        </div>

        <div className="p-4 rounded-xl bg-gray-900/70 text-xs text-gray-300">
          <strong className="text-white">Note:</strong> These contacts are for ordinary academic
          and examination coordination only. This application does not provide emergency response
          services.
        </div>

        {isLoading ? (
          <PageSkeleton variant="jobs" />
        ) : error ? (
          <ApiErrorFallback
            title="Couldn't load help contacts"
            message="We're having trouble reaching the server. Try again after a moment."
            onRetry={refetch}
          />
        ) : contacts.length === 0 ? (
          <div className="p-8 text-center text-gray-400 text-sm">
            No contacts published yet. Admin can add contacts from the Admin Dashboard.
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {contacts.map((c) => (
              <div
                key={c.id}
                className="p-5 rounded-xl bg-[#0a0e17] space-y-2"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h2 className="text-lg font-bold">{c.role}</h2>
                  <span className="text-xs px-2.5 py-0.5 rounded bg-gray-800 text-gray-300">
                    {c.department}
                  </span>
                </div>
                {c.notes && <p className="text-sm text-gray-400">{c.notes}</p>}
                {c.availability && (
                  <p className="text-xs text-gray-500">Availability: {c.availability}</p>
                )}

                <div className="flex flex-wrap gap-4 pt-2 text-sm">
                  {c.email && (
                    <a
                      href={`mailto:${c.email}`}
                      className="inline-flex items-center gap-1.5 text-blue-400 hover:underline"
                    >
                      <FaEnvelope /> {c.email}
                    </a>
                  )}
                  {c.phone && (
                    <a
                      href={`tel:${c.phone}`}
                      className="inline-flex items-center gap-1.5 text-emerald-400 hover:underline"
                    >
                      <FaPhoneAlt /> {c.phone}
                    </a>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};

export default HelpContacts;
