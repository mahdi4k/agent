"use client";

import { useEffect, useRef, useState } from "react";
import { Document, Page, pdfjs } from "react-pdf";
import "react-pdf/dist/Page/AnnotationLayer.css";
import "react-pdf/dist/Page/TextLayer.css";

pdfjs.GlobalWorkerOptions.workerSrc = "/pdf.worker.min.mjs";

type Props = {
  fileUrl: string;
  page: number;
  onPageChange: (page: number) => void;
  onTotalPages: (total: number) => void;
};

export default function PdfReader({
  fileUrl,
  page,
  onPageChange,
  onTotalPages,
}: Props) {
  const [numPages, setNumPages] = useState(0);
  const [scale, setScale] = useState(1);
  const [pageInput, setPageInput] = useState(String(page));
  const [containerWidth, setContainerWidth] = useState(800);
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    setPageInput(String(page));
  }, [page]);

  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;
    const update = () => setContainerWidth(Math.min(el.clientWidth - 16, 900));
    update();
    const observer = new ResizeObserver(update);
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    function onKeyDown(e: KeyboardEvent) {
      if ((e.target as HTMLElement)?.tagName === "INPUT") return;
      if (e.key === "ArrowLeft" && page > 1) onPageChange(page - 1);
      if (e.key === "ArrowRight" && numPages && page < numPages) onPageChange(page + 1);
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [page, numPages, onPageChange]);

  function jumpToPage(e: React.FormEvent) {
    e.preventDefault();
    const target = Number(pageInput);
    if (Number.isInteger(target) && target >= 1 && (!numPages || target <= numPages)) {
      onPageChange(target);
    }
  }

  return (
    <div className="space-y-4">
      <div className="sticky top-2 z-10 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-zinc-800 bg-zinc-900/95 px-3 py-2 backdrop-blur">
        <div className="flex items-center gap-2 text-sm">
          <button
            disabled={page <= 1}
            onClick={() => onPageChange(page - 1)}
            className="rounded border border-zinc-700 px-3 py-1 hover:bg-zinc-800 disabled:opacity-40"
          >
            Prev
          </button>
          <form onSubmit={jumpToPage} className="flex items-center gap-1.5">
            <input
              value={pageInput}
              onChange={(e) => setPageInput(e.target.value)}
              className="w-14 rounded border border-zinc-700 bg-zinc-950 px-2 py-1 text-center text-sm"
            />
            <span className="text-xs text-zinc-400">/ {numPages || "?"}</span>
          </form>
          <button
            disabled={!numPages || page >= numPages}
            onClick={() => onPageChange(page + 1)}
            className="rounded border border-zinc-700 px-3 py-1 hover:bg-zinc-800 disabled:opacity-40"
          >
            Next
          </button>
        </div>

        <div className="flex items-center gap-1.5 text-sm">
          <button
            onClick={() => setScale((s) => Math.max(0.6, Number((s - 0.15).toFixed(2))))}
            className="rounded border border-zinc-700 px-2.5 py-1 hover:bg-zinc-800"
          >
            -
          </button>
          <span className="w-12 text-center text-xs text-zinc-400">
            {Math.round(scale * 100)}%
          </span>
          <button
            onClick={() => setScale((s) => Math.min(2, Number((s + 0.15).toFixed(2))))}
            className="rounded border border-zinc-700 px-2.5 py-1 hover:bg-zinc-800"
          >
            +
          </button>
        </div>
      </div>

      <div
        ref={containerRef}
        className="flex justify-center overflow-x-auto rounded-xl border border-zinc-800 bg-zinc-900/50 p-2"
      >
        <Document
          file={fileUrl}
          onLoadSuccess={({ numPages: loaded }) => {
            setNumPages(loaded);
            onTotalPages(loaded);
          }}
          loading={<p className="py-12 text-sm text-zinc-400">Loading PDF...</p>}
          error={<p className="py-12 text-sm text-amber-400">Failed to load PDF.</p>}
        >
          <Page
            pageNumber={page}
            width={Math.round(containerWidth * scale)}
            renderTextLayer
            renderAnnotationLayer
          />
        </Document>
      </div>
    </div>
  );
}