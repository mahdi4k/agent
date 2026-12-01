"use client";

import { useEffect, useState } from "react";

type Task = {
  id: string;
  title: string;
  status: "todo" | "doing" | "done";
  due_date: string | null;
};

export default function CalendarPage() {
  const [tasks, setTasks] = useState<Task[]>([]);
  const [current, setCurrent] = useState<Date | null>(null);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setCurrent(new Date());
  }, []);

  useEffect(() => {
    fetch("/api/tasks")
      .then((r) => (r.ok ? r.json() : []))
      .then(setTasks);
  }, []);

  if (!current) return null;

  const year = current.getFullYear();
  const month = current.getMonth();
  const firstDay = new Date(year, month, 1).getDay();
  const daysInMonth = new Date(year, month + 1, 0).getDate();
  const monthLabel = current.toLocaleString("en-US", {
    month: "long",
    year: "numeric",
  });

  const cells: (number | null)[] = [
    ...Array(firstDay).fill(null),
    ...Array.from({ length: daysInMonth }, (_, i) => i + 1),
  ];

  function isoDate(day: number) {
    return `${year}-${String(month + 1).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h1 className="text-lg font-semibold">{monthLabel}</h1>
        <div className="flex gap-2 text-sm">
          <button
            onClick={() => setCurrent(new Date(year, month - 1, 1))}
            className="rounded border border-zinc-700 px-3 py-1 hover:bg-zinc-800"
          >
            Prev
          </button>
          <button
            onClick={() => setCurrent(new Date())}
            className="rounded border border-zinc-700 px-3 py-1 hover:bg-zinc-800"
          >
            Today
          </button>
          <button
            onClick={() => setCurrent(new Date(year, month + 1, 1))}
            className="rounded border border-zinc-700 px-3 py-1 hover:bg-zinc-800"
          >
            Next
          </button>
        </div>
      </div>

      <div className="grid grid-cols-7 gap-2 text-center text-xs text-zinc-400">
        {["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"].map((d) => (
          <div key={d} className="py-1 font-medium">
            {d}
          </div>
        ))}
      </div>

      <div className="grid grid-cols-7 gap-2">
        {cells.map((day, idx) => {
          if (!day) return <div key={`empty-${idx}`} className="min-h-24 rounded-lg bg-zinc-900/20" />;
          const dateStr = isoDate(day);
          const dayTasks = tasks
            .filter((t) => t.due_date?.slice(0, 10) === dateStr)
            .sort((a, b) => (a.due_date ?? "").localeCompare(b.due_date ?? ""));
          return (
            <div
              key={dateStr}
              className="min-h-24 rounded-lg border border-zinc-800 bg-zinc-900/50 p-2"
            >
              <div className="mb-1 text-xs font-medium text-zinc-400">{day}</div>
              <div className="space-y-1">
                {dayTasks.map((task) => {
                  const time = task.due_date?.includes("T")
                    ? task.due_date.split("T")[1].slice(0, 5)
                    : null;
                  return (
                    <div
                      key={task.id}
                      className={`truncate rounded px-1.5 py-0.5 text-xs ${
                        task.status === "done"
                          ? "bg-zinc-800 text-zinc-400 line-through"
                          : "bg-blue-950 text-blue-200"
                      }`}
                    >
                      {time && <span className="mr-1 font-mono text-[10px] opacity-75">{time}</span>}
                      <span>{task.title}</span>
                    </div>
                  );
                })}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}