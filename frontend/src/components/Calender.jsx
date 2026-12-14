import React from "react";
import "./Calender.css";

const Calendar = ({ year, month, examDate, CalDate }) => {
  const today = new Date();
  today.setHours(0, 0, 0, 0);

  const date = new Date(year, month - 1, 1);
  const daysInMonth = new Date(year, month, 0).getDate();
  const firstDay = date.getDay();
  const days = [];

  const safeExamDate = Array.isArray(examDate) ? examDate : [];

  const examCountByDay = {};
  for (const d of safeExamDate) {
    const [y, m, dayNum] = d.trim().split("-").map(Number);
    if (y === year && m === month && dayNum) {
      examCountByDay[dayNum] = (examCountByDay[dayNum] || 0) + 1;
    }
  }

  for (let i = 0; i < (firstDay === 0 ? 6 : firstDay - 1); i++) {
    days.push(<div key={`empty-${i}`} className="day empty"></div>);
  }

  for (let i = 1; i <= daysInMonth; i++) {
    const count = examCountByDay[i] || 0;
    const isExamDay = count > 0;

    const currentDate = new Date(year, month - 1, i);
    currentDate.setHours(0, 0, 0, 0);

    let bgColor = "";
    if (isExamDay) {
      bgColor = currentDate < today ? "#dc2626" : "#16a34a";
    }

    days.push(
      <div
        key={i}
        className="day relative"
        style={{ backgroundColor: bgColor }}
        onClick={() => CalDate(i)}
      >
        {i}
        {count > 1 && (
          <span
            title={`${count} exams on this day`}
            className="absolute -top-1 -right-1 min-w-[16px] h-4 px-1 rounded-full bg-blue-500 text-white text-[9px] font-bold flex items-center justify-center shadow"
          >
            {count}+
          </span>
        )}
      </div>
    );
  }

  const monthNames = [
    "Jan",
    "Feb",
    "Mar",
    "Apr",
    "May",
    "Jun",
    "Jul",
    "Aug",
    "Sep",
    "Oct",
    "Nov",
    "Dec",
  ];

  const totalExamCount = Object.values(examCountByDay).reduce((sum, n) => sum + n, 0);

  return (
    <div className="calendar">
      <div className="title">
        {monthNames[month - 1]} {year}
      </div>
      <div className="subtitle">
        {totalExamCount} {totalExamCount === 1 ? "Exam" : "Exams"} in {monthNames[month - 1]}
      </div>

      <div className="weekdays">
        {["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"].map((day) => (
          <div key={day} className="weekday">
            {day}
          </div>
        ))}
      </div>

      <div className="days-grid">{days}</div>
    </div>
  );
};

export default Calendar;
