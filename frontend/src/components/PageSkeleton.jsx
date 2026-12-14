import React from "react";

const SubjectCardSkeleton = () => (
  <div className="p-3 min-h-[68px] rounded-xl bg-gray-900 border border-gray-800/80 animate-pulse flex items-center gap-3">
    <div className="flex flex-col items-center justify-center border-r border-gray-800 pr-3 min-w-[44px] gap-1.5 shrink-0">
      <div className="h-5 w-6 rounded bg-gray-800" />
      <div className="h-3 w-7 rounded bg-gray-800" />
    </div>
    <div className="flex-1 min-w-0 space-y-2">
      <div className="h-4 w-3/4 rounded bg-gray-800" />
      <div className="h-3 w-1/2 rounded bg-gray-800" />
    </div>
    <div className="flex flex-col items-end justify-center gap-1.5 shrink-0">
      <div className="h-5 w-16 rounded bg-gray-800" />
      <div className="h-3 w-11 rounded bg-gray-800" />
    </div>
  </div>
);

const CalendarCardSkeleton = () => (
  <div className="w-full h-[340px] rounded-xl bg-[#0a0e17] border border-gray-800/80 p-5 animate-pulse flex flex-col justify-between">
    <div className="space-y-2">
      <div className="h-6 w-28 rounded bg-gray-800" />
      <div className="h-3.5 w-16 rounded bg-gray-800/70" />
    </div>
    <div className="grid grid-cols-7 gap-2">
      {Array.from({ length: 7 }).map((_, i) => (
        <div key={`w-${i}`} className="h-4 rounded bg-gray-800/50" />
      ))}
      {Array.from({ length: 28 }).map((_, i) => (
        <div key={`d-${i}`} className="h-8 rounded-lg bg-gray-800/80" />
      ))}
    </div>
  </div>
);

export const PageSkeleton = ({ variant = "jobs" }) => {
  if (variant === "timetable") {
    return (
      <div className="w-full">
        {/* Mobile: swipeable calendars + concise stacked subject cards */}
        <div className="lg:hidden flex flex-col gap-4 w-full">
          <div className="flex justify-between px-1">
            <div className="h-3.5 w-36 rounded bg-gray-800 animate-pulse" />
            <div className="h-3.5 w-16 rounded bg-gray-800 animate-pulse" />
          </div>
          <div className="flex gap-3 overflow-hidden w-full">
            <div className="shrink-0 w-[86vw] sm:w-[340px]">
              <CalendarCardSkeleton />
            </div>
            <div className="shrink-0 w-[86vw] sm:w-[340px] opacity-60">
              <CalendarCardSkeleton />
            </div>
          </div>
          <div className="space-y-2 w-full">
            {[0, 1, 2, 3, 4].map((i) => (
              <SubjectCardSkeleton key={i} />
            ))}
          </div>
        </div>

        {/* Desktop: 12-col split matching TimeTable.jsx */}
        <div className="hidden lg:grid lg:grid-cols-12 gap-6 w-full items-start">
          <div className="lg:col-span-5 space-y-4">
            {[0, 1, 2].map((i) => (
              <CalendarCardSkeleton key={i} />
            ))}
          </div>
          <div className="lg:col-span-7 grid grid-cols-1 xl:grid-cols-2 gap-3 content-start">
            {[0, 1, 2, 3, 4, 5, 6, 7].map((i) => (
              <SubjectCardSkeleton key={i} />
            ))}
          </div>
        </div>
      </div>
    );
  }

  if (variant === "buildings") {
    return (
      <div className="space-y-4 w-full">
        <div className="flex flex-wrap gap-2">
          {[0, 1, 2].map((i) => (
            <div
              key={i}
              className="h-9 w-36 rounded-xl bg-gray-900 border border-gray-800 animate-pulse"
            />
          ))}
        </div>
        <div className="bg-gray-900 border border-gray-800 rounded-2xl overflow-hidden animate-pulse">
          <div className="w-full h-56 bg-gray-800" />
          <div className="p-5 space-y-4">
            <div className="space-y-2">
              <div className="h-6 w-48 rounded bg-gray-800" />
              <div className="h-3.5 w-32 rounded bg-gray-800" />
              <div className="h-4 w-2/3 rounded bg-gray-800" />
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3 pt-2 border-t border-gray-800">
              {[0, 1, 2, 3, 4, 5].map((i) => (
                <div
                  key={i}
                  className="h-16 rounded-xl bg-gray-950 border border-gray-800"
                />
              ))}
            </div>
          </div>
        </div>
      </div>
    );
  }

  if (variant === "resources") {
    return (
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 w-full">
        {[0, 1, 2, 3, 4, 5].map((i) => (
          <div
            key={i}
            className="p-4 min-h-[148px] rounded-2xl bg-gray-900 border border-gray-800 animate-pulse flex flex-col justify-between gap-3"
          >
            <div className="space-y-2.5">
              <div className="flex justify-between">
                <div className="h-5 w-20 rounded bg-gray-800" />
                <div className="h-5 w-24 rounded bg-gray-800" />
              </div>
              <div className="h-5 w-3/4 rounded bg-gray-800" />
              <div className="h-3.5 w-full rounded bg-gray-800" />
            </div>
            <div className="flex justify-between pt-2 border-t border-gray-800/80">
              <div className="h-3.5 w-24 rounded bg-gray-800" />
              <div className="h-3.5 w-24 rounded bg-gray-800" />
            </div>
          </div>
        ))}
      </div>
    );
  }

  // Default: "jobs" (grid-cols-1 lg:grid-cols-2 matching Jobs.jsx)
  return (
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 w-full">
      {[0, 1, 2, 3].map((i) => (
        <div
          key={i}
          className="p-4 min-h-[156px] rounded-xl bg-gray-900 border border-gray-800 animate-pulse flex flex-col justify-between gap-3"
        >
          <div className="space-y-2">
            <div className="flex justify-between gap-2">
              <div className="h-5 w-2/3 rounded bg-gray-800" />
              <div className="h-5 w-20 rounded bg-gray-800" />
            </div>
            <div className="h-4 w-1/2 rounded bg-gray-800" />
            <div className="h-3.5 w-full rounded bg-gray-800" />
          </div>
          <div className="flex justify-between items-center pt-1">
            <div className="h-4 w-28 rounded bg-gray-800" />
            <div className="h-4 w-20 rounded bg-gray-800" />
          </div>
        </div>
      ))}
    </div>
  );
};

export default PageSkeleton;
