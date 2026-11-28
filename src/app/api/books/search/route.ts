import { NextResponse } from "next/server";
import { db } from "@/lib/db";

export async function GET(req: Request) {
  const { searchParams } = new URL(req.url);
  const rawQuery = (searchParams.get("q") || "").trim();
  const bookId = (searchParams.get("bookId") || "").trim();

  if (!rawQuery) {
    return NextResponse.json([]);
  }

  // Quote each word so punctuation like C++ or hyphens never breaks FTS5 syntax
  const ftsQuery = rawQuery
    .split(/\s+/)
    .filter(Boolean)
    .map((word) => `"${word.replace(/"/g, '""')}"`)
    .join(" ");

  const sql = `
    SELECT
      f.book_id,
      b.title AS book_title,
      f.page_num,
      snippet(book_pages_fts, 2, '[', ']', '...', 24) AS snippet
    FROM book_pages_fts f
    JOIN books b ON b.id = f.book_id
    WHERE book_pages_fts MATCH ?
    ${bookId ? "AND f.book_id = ?" : ""}
    LIMIT 20
  `;

  const rows = bookId
    ? db.prepare(sql).all(ftsQuery, bookId)
    : db.prepare(sql).all(ftsQuery);

  return NextResponse.json(rows);
}