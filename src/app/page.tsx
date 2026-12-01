"use client";

import { useEffect, useState } from "react";

type Task = {
  id: string;
  title: string;
  description?: string;
  status: "todo" | "doing" | "done";
  priority: "low" | "medium" | "high";
  due_date: string | null;
};

const COLUMNS: { key: Task["status"]; label: string }[] = [
  { key: "todo", label: "To Do" },
  { key: "doing", label: "Doing" },
  { key: "done", label: "Done" },
];

function formatDueDate(value: string) {
  if (!value.includes("T")) return value;
  const [date, time] = value.split("T");
  return `${date} · ${time.slice(0, 5)}`;
}

function toDateTimeInput(value: string | null) {
  if (!value) return "";
  return value.includes("T") ? value.slice(0, 16) : `${value}T09:00`;
}

export default function KanbanPage() {
  const [tasks, setTasks] = useState<Task[]>([]);
  const [title, setTitle] = useState("");
  const [dueDate, setDueDate] = useState("");
  const [priority, setPriority] = useState<Task["priority"]>("medium");
  const [description, setDescription] = useState("");
  const [editingTask, setEditingTask] = useState<Task | null>(null);

  async function loadTasks() {
    const res = await fetch("/api/tasks");
    if (res.ok) setTasks(await res.json());
  }

  useEffect(() => {
    loadTasks();
  }, []);

  async function addTask(e: React.FormEvent) {
    e.preventDefault();
    if (!title.trim()) return;
    await fetch("/api/tasks", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ title, due_date: dueDate || null, priority, description }),
    });
    setTitle("");
    setDueDate("");
    setDescription("");
    loadTasks();
  }

  async function moveTask(id: string, status: Task["status"]) {
    await fetch(`/api/tasks/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status }),
    });
    loadTasks();
  }

  async function deleteTask(id: string) {
    await fetch(`/api/tasks/${id}`, { method: "DELETE" });
    loadTasks();
  }

  async function saveEdit() {
    if (!editingTask) return;
    await fetch(`/api/tasks/${editingTask.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        title: editingTask.title,
        priority: editingTask.priority,
        due_date: editingTask.due_date || null,
        description: editingTask.description || "",
      }),
    });
    setEditingTask(null);
    loadTasks();
  }

  return (
    <div className="space-y-6">
      <form
        onSubmit={addTask}
        className="flex flex-wrap gap-2 rounded-xl border border-zinc-800 bg-zinc-900/60 p-3"
      >
        <input
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          placeholder="Add a task..."
          className="min-w-[200px] flex-1 rounded-lg border border-zinc-700 bg-zinc-950 px-3 py-2 text-sm outline-none focus:border-blue-500"
        />
        <input
          type="datetime-local"
          value={dueDate}
          onChange={(e) => setDueDate(e.target.value)}
          min="2024-01-01T00:00"
          max="2099-12-31T23:59"
          className="rounded-lg border border-zinc-700 bg-zinc-900 px-3 py-2 text-sm text-zinc-100 [color-scheme:dark]"
        />
        <select
          value={priority}
          onChange={(e) => setPriority(e.target.value as Task["priority"])}
          className="rounded-lg border border-zinc-700 bg-zinc-950 px-3 py-2 text-sm text-zinc-300"
        >
          <option value="low">Low</option>
          <option value="medium">Medium</option>
          <option value="high">High</option>
        </select>
        <button
          type="submit"
          className="rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-500"
        >
          Add
        </button>
      </form>

      <div className="grid gap-4 md:grid-cols-3">
        {COLUMNS.map((col, colIdx) => {
          const items = tasks.filter((t) => t.status === col.key);
          return (
            <section
              key={col.key}
              className="rounded-xl border border-zinc-800 bg-zinc-900/40 p-3"
            >
              <div className="mb-3 flex items-center justify-between">
                <h2 className="text-sm font-semibold text-zinc-200">{col.label}</h2>
                <span className="rounded bg-zinc-800 px-2 py-0.5 text-xs text-zinc-400">
                  {items.length}
                </span>
              </div>
              <div className="space-y-2.5">
                {items.map((task) => (
                  <div
                    key={task.id}
                    className="rounded-lg border border-zinc-800 bg-zinc-900 p-3"
                  >
                    <p className="text-sm font-medium text-zinc-100">{task.title}</p>
                    <div className="mt-2 flex flex-wrap items-center gap-2 text-xs text-zinc-400">
                      <span className="rounded bg-zinc-800 px-1.5 py-0.5 capitalize">
                        {task.priority}
                      </span>
                      {task.due_date && <span>Due: {formatDueDate(task.due_date)}</span>}
                    </div>
                    <div className="mt-3 flex items-center justify-between text-xs">
                      <div className="flex gap-1.5">
                        {colIdx > 0 && (
                          <button
                            onClick={() => moveTask(task.id, COLUMNS[colIdx - 1].key)}
                            className="rounded border border-zinc-700 px-2 py-0.5 hover:bg-zinc-800"
                          >
                            ←
                          </button>
                        )}
                        {colIdx < COLUMNS.length - 1 && (
                          <button
                            onClick={() => moveTask(task.id, COLUMNS[colIdx + 1].key)}
                            className="rounded border border-zinc-700 px-2 py-0.5 hover:bg-zinc-800"
                          >
                            →
                          </button>
                        )}
                      </div>
                      <div className="flex gap-2">
                        <button
                          onClick={() =>
                            setEditingTask({
                              ...task,
                              due_date: task.due_date,
                            })
                          }
                          className="text-zinc-400 hover:text-zinc-200"
                        >
                          Edit
                        </button>
                        <button
                          onClick={() => deleteTask(task.id)}
                          className="text-zinc-500 hover:text-zinc-200"
                        >
                          Delete
                        </button>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </section>
          );
        })}
      </div>

      {editingTask && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4">
          <div className="w-full max-w-md space-y-3 rounded-xl border border-zinc-800 bg-zinc-900 p-4">
            <h2 className="text-sm font-semibold text-zinc-200">Edit task</h2>
            <input
              value={editingTask.title}
              onChange={(e) =>
                setEditingTask({ ...editingTask, title: e.target.value })
              }
              className="w-full rounded-lg border border-zinc-700 bg-zinc-950 px-3 py-2 text-sm outline-none focus:border-blue-500"
            />
            <textarea
              value={editingTask.description || ""}
              onChange={(e) =>
                setEditingTask({ ...editingTask, description: e.target.value })
              }
              rows={3}
              className="w-full rounded-lg border border-zinc-700 bg-zinc-950 px-3 py-2 text-sm outline-none focus:border-blue-500"
            />
            <div className="flex gap-2">
              <select
                value={editingTask.priority}
                onChange={(e) =>
                  setEditingTask({
                    ...editingTask,
                    priority: e.target.value as Task["priority"],
                  })
                }
                className="rounded-lg border border-zinc-700 bg-zinc-950 px-3 py-2 text-sm text-zinc-300"
              >
                <option value="low">Low</option>
                <option value="medium">Medium</option>
                <option value="high">High</option>
              </select>
              <input
                type="datetime-local"
                value={toDateTimeInput(editingTask.due_date)}
                onChange={(e) =>
                  setEditingTask({
                    ...editingTask,
                    due_date: e.target.value || null,
                  })
                }
                min="2024-01-01T00:00"
                max="2099-12-31T23:59"
                className="flex-1 rounded-lg border border-zinc-700 bg-zinc-900 px-3 py-2 text-sm text-zinc-100 [color-scheme:dark]"
              />
            </div>
            <div className="flex justify-end gap-2">
              <button
                onClick={() => setEditingTask(null)}
                className="rounded-lg border border-zinc-700 px-3 py-1.5 text-sm hover:bg-zinc-800"
              >
                Cancel
              </button>
              <button
                onClick={saveEdit}
                className="rounded-lg bg-blue-600 px-3 py-1.5 text-sm font-medium text-white hover:bg-blue-500"
              >
                Save
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}