import { NextResponse } from "next/server";
import { db } from "@/lib/db";

const VALID_STATUS = new Set(["todo", "doing", "done"]);
const VALID_PRIORITY = new Set(["low", "medium", "high"]);
const DUE_DATE_RE = /^\d{4}-\d{2}-\d{2}(T\d{2}:\d{2})?$/;

export async function PATCH(
  req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  const existing = db.prepare("SELECT * FROM tasks WHERE id = ?").get(id) as
    | Record<string, unknown>
    | undefined;

  if (!existing) {
    return NextResponse.json({ error: "Task not found" }, { status: 404 });
  }

  const body = await req.json();
  const title = body.title !== undefined ? String(body.title).trim() : existing.title;
  const description =
    body.description !== undefined ? String(body.description) : existing.description;
  const status = VALID_STATUS.has(body.status) ? body.status : existing.status;
  const priority = VALID_PRIORITY.has(body.priority) ? body.priority : existing.priority;
  const dueDate =
    body.due_date !== undefined
      ? body.due_date === null || body.due_date === ""
        ? null
        : DUE_DATE_RE.test(String(body.due_date))
          ? String(body.due_date)
          : existing.due_date
      : existing.due_date;

  db.prepare(
    `UPDATE tasks
     SET title = ?, description = ?, status = ?, priority = ?, due_date = ?
     WHERE id = ?`
  ).run(
    String(title),
    String(description),
    String(status),
    String(priority),
    dueDate ? String(dueDate) : null,
    id
  );

  const updated = db.prepare("SELECT * FROM tasks WHERE id = ?").get(id);
  return NextResponse.json(updated);
}

export async function DELETE(
  _req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  db.prepare("DELETE FROM tasks WHERE id = ?").run(id);
  return NextResponse.json({ ok: true });
}