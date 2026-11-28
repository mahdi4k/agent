import fs from "node:fs/promises";
import path from "node:path";
import { NextResponse } from "next/server";
import { BOOKS_DIR, db } from "@/lib/db";

type BookRow = {
  id: string;
  title: string;
  filename: string;
  total_pages: number;
  last_page: number;
};

export async function GET(
  _req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  const book = db.prepare("SELECT * FROM books WHERE id = ?").get(id);
  if (!book) {
    return NextResponse.json({ error: "Book not found" }, { status: 404 });
  }
  return NextResponse.json(book);
}

export async function PATCH(
  req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  const existing = db.prepare("SELECT * FROM books WHERE id = ?").get(id) as
    | BookRow
    | undefined;

  if (!existing) {
    return NextResponse.json({ error: "Book not found" }, { status: 404 });
  }

  const body = await req.json();
  const lastPage =
    typeof body.last_page === "number" && body.last_page >= 1
      ? Math.floor(body.last_page)
      : existing.last_page;
  const totalPages =
    typeof body.total_pages === "number" && body.total_pages >= 0
      ? Math.floor(body.total_pages)
      : existing.total_pages;
  const title =
    body.title !== undefined ? String(body.title).trim() || existing.title : existing.title;

  db.prepare(
    "UPDATE books SET title = ?, last_page = ?, total_pages = ? WHERE id = ?"
  ).run(title, lastPage, totalPages, id);

  const updated = db.prepare("SELECT * FROM books WHERE id = ?").get(id);
  return NextResponse.json(updated);
}

export async function DELETE(
  _req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  const existing = db.prepare("SELECT * FROM books WHERE id = ?").get(id) as
    | BookRow
    | undefined;

  if (!existing) {
    return NextResponse.json({ error: "Book not found" }, { status: 404 });
  }

  db.prepare("DELETE FROM book_pages_fts WHERE book_id = ?").run(id);
  db.prepare("DELETE FROM books WHERE id = ?").run(id);

  const filePath = path.join(BOOKS_DIR, path.basename(existing.filename));
  await fs.unlink(filePath).catch(() => {});

  return NextResponse.json({ ok: true });
}