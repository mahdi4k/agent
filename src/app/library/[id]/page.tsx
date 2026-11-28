"use client";

import dynamic from "next/dynamic";
import Link from "next/link";
import { useParams } from "next/navigation";
import { Suspense, useCallback, useEffect, useRef, useState } from "react";

const PdfReader = dynamic(() => import("@/components/PdfReader"), {
  ssr: false,
  loading: () => (
    <p className="py-12 text-center text-sm text-zinc-400">Loading reader...</p>
  ),
});

type Book = {
  id: string;
  title: string;
  total_pages: number;
  last_page: number;
};

function BookReaderContent() {
  const params = useParams<{ id: string }>();
  const id = params.id;

  const [book, setBook] = useState<Book | null>(null);
  const [page, setPage] = useState(1);
  const saveTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    fetch(`/api/books/${id}`)
      .then((r) => (r.ok ? r.json() : null))
      .then((data: Book | null) => {
        if (!data) return;
        setBook(data);
        const urlPage = Number(
          new URLSearchParams(window.location.search).get("page")
        );
        setPage(urlPage >= 1 ? urlPage : data.last_page || 1);
      });
  }, [id]);

  const handlePageChange = useCallback(
    (nextPage: number) => {
      setPage(nextPage);
      if (saveTimer.current) clearTimeout(saveTimer.current);
      saveTimer.current = setTimeout(() => {
        fetch(`/api/books/${id}`, {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ last_page: nextPage }),
        });
      }, 400);
    },
    [id]
  );

  const handleTotalPages = useCallback(
    (total: number) => {
      if (book && book.total_pages === 0 && total > 0) {
        fetch(`/api/books/${id}`, {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ total_pages: total }),
        });
      }
    },
    [book, id]
  );

  if (!book) {
    return (
      <p className="py-12 text-center text-sm text-zinc-400">Loading book...</p>
    );
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <Link href="/library" className="text-xs text-zinc-400 hover:text-zinc-200">
          ← Back to Library
        </Link>
        <h1 className="truncate text-sm font-semibold text-zinc-200">
          {book.title}
        </h1>
        <span className="text-xs text-zinc-500">Auto-saved</span>
      </div>

      <PdfReader
        fileUrl={`/api/books/${id}/file`}
        page={page}
        onPageChange={handlePageChange}
        onTotalPages={handleTotalPages}
      />
    </div>
  );
}

export default function BookReaderPage() {
  return (
    <Suspense
      fallback={
        <p className="py-12 text-center text-sm text-zinc-400">
          Loading book...
        </p>
      }
    >
      <BookReaderContent />
    </Suspense>
  );
}