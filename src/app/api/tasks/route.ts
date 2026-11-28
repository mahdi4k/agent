import crypto from "node:crypto";
import { NextResponse } from "next/server";
import { db } from "@/lib/db";

const VALID_STATUS = new Set(["todo", "doing", "done"]);
const VALID_PRIORITY = new Set(["low", "medium", "high"]);

export async function GET() {
  const tasks = db
    .prepare("SELECT * FROM tasks ORDER BY created_at DESC")
    .all();
  return NextResponse.json(tasks);
}

export async function POST(req: Request) {
  const body = await req.json();
  const title = String(body.title || "").trim();
  if (!title) {
    return NextResponse.json({ error: "Title is required" }, { status: 400 });
  }

  const id = crypto.randomUUID();
  const status = VALID_STATUS.has(body.status) ? body.status : "todo";
  const priority = VALID_PRIORITY.has(body.priority) ? body.priority : "medium";
  const dueDate = body.due_date ? String(body.due_date) : null;
  const description = String(body.description || "");

  db.prepare(
    `INSERT INTO tasks (id, title, description, status, priority, due_date)
     VALUES (?, ?, ?, ?, ?, ?)`
  ).run(id, title, description, status, priority, dueDate);

  const task = db.prepare("SELECT * FROM tasks WHERE id = ?").get(id);
  return NextResponse.json(task, { status: 201 });
}