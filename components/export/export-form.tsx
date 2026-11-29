"use client";

import { useState } from "react";
import type { Report } from "@/lib/report";

// D17: rendered in a Worker only. A main-thread fallback would need 'wasm-unsafe-eval' in the page
// CSP (yoga-layout is WebAssembly), and module Workers run in every supported browser.
function renderInWorker(report: Report) {
  return new Promise<Blob>((resolve, reject) => {
    const worker = new Worker(new URL("./pdf.worker.ts", import.meta.url), {
      type: "module",
    });
    worker.onmessage = (
      event: MessageEvent<{ blob?: Blob; error?: string }>,
    ) => {
      worker.terminate();
      if (event.data.blob) resolve(event.data.blob);
      else reject(new Error(event.data.error));
    };
    worker.onerror = (event) => {
      worker.terminate();
      reject(new Error(event.message || "worker failed"));
    };
    worker.postMessage(report);
  });
}

function download(file: File) {
  const url = URL.createObjectURL(file);
  const link = document.createElement("a");
  link.href = url;
  link.download = file.name;
  link.click();
  // The click starts the download synchronously; the URL is not needed after it.
  setTimeout(() => URL.revokeObjectURL(url), 0);
}

// PRD §6 Flow ekspor: the share sheet where the device can share files (phones), else a download.
async function deliver(file: File) {
  if (navigator.canShare?.({ files: [file] })) {
    try {
      await navigator.share({ files: [file], title: file.name });
      return;
    } catch (error) {
      if (error instanceof DOMException && error.name === "AbortError") return;
      // Sharing can be refused once the tap is a few seconds old: download instead.
    }
  }
  download(file);
}

export function ExportForm({
  report,
  disabledReason,
}: {
  report: Report | null;
  disabledReason: string | null;
}) {
  const [pending, setPending] = useState(false);
  const [status, setStatus] = useState("");
  const [error, setError] = useState("");

  async function onClick() {
    if (!report) return;
    setPending(true);
    setStatus("");
    setError("");
    try {
      const blob = await renderInWorker(report);
      await deliver(
        new File([blob], report.fileName, { type: "application/pdf" }),
      );
      setStatus(`PDF dibuat: ${report.fileName}`);
    } catch (cause) {
      console.error(cause);
      setError("PDF gagal dibuat. Coba lagi.");
    } finally {
      setPending(false);
    }
  }

  const disabled = pending || !report || disabledReason !== null;
  return (
    <div className="flex flex-col gap-3">
      {disabledReason && <p id="ekspor-alasan">{disabledReason}</p>}
      <button
        type="button"
        className="btn btn-primary"
        disabled={disabled}
        aria-describedby={disabledReason ? "ekspor-alasan" : undefined}
        onClick={onClick}
      >
        {pending ? "Menyiapkan PDF…" : "Unduh PDF"}
      </button>
      <p role="status" className="empty:hidden">
        {status}
      </p>
      <p role="alert" className="font-semibold text-error empty:hidden">
        {error}
      </p>
    </div>
  );
}
