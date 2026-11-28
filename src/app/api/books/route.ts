import crypto from "node:crypto";
import fs from "node:fs/promises";
import path from "node:path";
import { NextResponse } from "next/server";
import { extractText, getDocumentProxy } from "unpdf";
import { BOOKS_DIR, db } from "@/lib/db";

export async function GET() {
  const books = db.prepare("SELECT * FROM books ORDER BY created_at DESC").all();
  return NextResponse.json(books);
}

export async function POST(req: Request) {
  const form = await req.formData();
  const file = form.get("file") as File | null;
  if (!file || !file.name.toLowerCase().endsWith(".pdf")) {
    return NextResponse.json({ error: "PDF file required" }, { status: 400 });
  }

  const id = crypto.randomUUID();
  const title = String(form.get("title") || file.name.replace(/\.pdf$/i, "")).trim();
  const filename = `${id}.pdf`;
  const bytes = new Uint8Array(await file.arrayBuffer());

  // Write to disk before pdf.js parses the buffer
  await fs.writeFile(path.join(BOOKS_DIR, filename), bytes);

  let totalPages = 0;
  let pages: string[] = [];

  try {
    const pdf = await getDocumentProxy(new Uint8Array(bytes));
    const extracted = await extractText(pdf, { mergePages: false });
    totalPages = extracted.totalPages;
    pages = Array.isArray(extracted.text) ? extracted.text : [extracted.text];
  } catch {
    // Still keep the PDF readable even if text extraction fails on a scanned file
    totalPages = 0;
    pages = [];
  }

  db.prepare(
    "INSERT INTO books (id, title, filename, total_pages) VALUES (?, ?, ?, ?)"
  ).run(id, title, filename, totalPages);

  if (pages.length > 0) {
    const insertPage = db.prepare(
      "INSERT INTO book_pages_fts (book_id, page_num, content) VALUES (?, ?, ?)"
    );
    db.exec("BEGIN");
    try {
      pages.forEach((pageText, i) => insertPage.run(id, i + 1, pageText || ""));
      db.exec("COMMIT");
    } catch (err) {
      db.exec("ROLLBACK");
      throw err;
    }
  }

  const book = db.prepare("SELECT * FROM books WHERE id = ?").get(id);
  return NextResponse.json(book, { status: 201 });
}