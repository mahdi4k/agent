"use client";

import Link from "next/link";
import { useEffect, useState } from "react";

type Book = {
  id: string;
  title: string;
  total_pages: number;
  last_page: number;
  created_at: string;
};

type SearchHit = {
  book_id: string;
  book_title: string;
  page_num: number;
  snippet: string;
};

export default function LibraryPage() {
  const [books, setBooks] = useState<Book[]>([]);
  const [title, setTitle] = useState("");
  const [file, setFile] = useState<File | null>(null);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState("");

  const [query, setQuery] = useState("");
  const [hits, setHits] = useState<SearchHit[]>([]);
  const [searching, setSearching] = useState(false);

  async function loadBooks() {
    const res = await fetch("/api/books");
    if (res.ok) setBooks(await res.json());
  }

  useEffect(() => {
    loadBooks();
  }, []);

  async function handleUpload(e: React.FormEvent) {
    e.preventDefault();
    if (!file) return;
    setUploading(true);
    setError("");

    const form = new FormData();
    form.append("file", file);
    if (title.trim()) form.append("title", title.trim());

    const res = await fetch("/api/books", { method: "POST", body: form });
    setUploading(false);

    if (!res.ok) {
      const data = await res.json().catch(() => ({}));
      setError(data.error || "Upload failed");
      return;
    }

    setTitle("");
    setFile(null);
    loadBooks();
  }

  async function handleDelete(id: string) {
    await fetch(`/api/books/${id}`, { method: "DELETE" });
    loadBooks();
  }

  async function handleSearch(e: React.FormEvent) {
    e.preventDefault();
    if (!query.trim()) {
      setHits([]);
      return;
    }
    setSearching(true);
    const res = await fetch(`/api/books/search?q=${encodeURIComponent(query.trim())}`);
    setSearching(false);
    if (res.ok) setHits(await res.json());
  }

  return (
    <div className="space-y-6">
      <form
        onSubmit={handleUpload}
        className="flex flex-wrap items-center gap-2 rounded-xl border border-zinc-800 bg-zinc-900/60 p-3"
      >
        <input
          type="file"
          accept="application/pdf"
          onChange={(e) => setFile(e.target.files?.[0] || null)}
          className="text-sm text-zinc-300 file:mr-3 file:rounded-md file:border-0 file:bg-zinc-800 file:px-3 file:py-1.5 file:text-xs file:text-zinc-100 hover:file:bg-zinc-700"
        />
        <input
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          placeholder="Optional title (defaults to filename)"
          className="min-w-[200px] flex-1 rounded-lg border border-zinc-700 bg-zinc-950 px-3 py-1.5 text-sm outline-none focus:border-blue-500"
        />
        <button
          type="submit"
          disabled={!file || uploading}
          className="rounded-lg bg-blue-600 px-4 py-1.5 text-sm font-medium text-white hover:bg-blue-500 disabled:opacity-40"
        >
          {uploading ? "Indexing..." : "Upload PDF"}
        </button>
        {error && <p className="w-full text-xs text-amber-400">{error}</p>}
      </form>

      <form onSubmit={handleSearch} className="flex gap-2">
        <input
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Search inside all uploaded books..."
          className="flex-1 rounded-lg border border-zinc-800 bg-zinc-900 px-3 py-2 text-sm outline-none focus:border-blue-500"
        />
        <button
          type="submit"
          className="rounded-lg border border-zinc-700 px-4 py-2 text-sm hover:bg-zinc-800"
        >
          {searching ? "..." : "Search"}
        </button>
      </form>

      {hits.length > 0 && (
        <div className="space-y-2 rounded-xl border border-zinc-800 bg-zinc-900/50 p-3">
          <div className="flex items-center justify-between text-xs text-zinc-400">
            <span>Search results ({hits.length})</span>
            <button onClick={() => setHits([])} className="hover:text-zinc-200">
              Clear
            </button>
          </div>
          {hits.map((hit, idx) => (
            <Link
              key={`${hit.book_id}-${hit.page_num}-${idx}`}
              href={`/library/${hit.book_id}?page=${hit.page_num}`}
              className="block rounded-lg border border-zinc-800 bg-zinc-950 p-2.5 hover:border-zinc-700"
            >
              <div className="flex items-center justify-between text-xs font-medium text-blue-300">
                <span>{hit.book_title}</span>
                <span>Page {hit.page_num}</span>
              </div>
              <p className="mt-1 text-xs text-zinc-300">{hit.snippet}</p>
            </Link>
          ))}
        </div>
      )}

      {books.length === 0 ? (
        <p className="py-12 text-center text-sm text-zinc-500">
          No books uploaded yet. Upload a PDF above to read and index it.
        </p>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {books.map((book) => {
            const pct =
              book.total_pages > 0
                ? Math.min(100, Math.round((book.last_page / book.total_pages) * 100))
                : 0;
            return (
              <div
                key={book.id}
                className="flex flex-col justify-between rounded-xl border border-zinc-800 bg-zinc-900/60 p-4"
              >
                <div>
                  <h2 className="font-medium text-zinc-100">{book.title}</h2>
                  <p className="mt-1 text-xs text-zinc-400">
                    Page {book.last_page}
                    {book.total_pages > 0 ? ` of ${book.total_pages} (${pct}%)` : ""}
                  </p>
                  {book.total_pages > 0 && (
                    <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-zinc-800">
                      <div
                        className="h-full bg-blue-500"
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                  )}
                </div>

                <div className="mt-4 flex items-center justify-between text-xs">
                  <Link
                    href={`/library/${book.id}`}
                    className="rounded-md bg-zinc-800 px-3 py-1.5 font-medium text-zinc-100 hover:bg-zinc-700"
                  >
                    Read
                  </Link>
                  <button
                    onClick={() => handleDelete(book.id)}
                    className="text-zinc-500 hover:text-zinc-200"
                  >
                    Delete
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}