"use client";

import { useRef, useState } from "react";

export default function ProofUpload({
  value,
  onChange,
}: {
  value: string;
  onChange: (v: string) => void;
}) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const inputRef = useRef<HTMLInputElement>(null);

  async function upload(file: File) {
    setError("");

    if (file.size > 5 * 1024 * 1024) {
      setError("The proof must be smaller than 5 MB.");
      return;
    }

    if (
      !["image/jpeg", "image/png", "image/webp", "application/pdf"].includes(
        file.type,
      )
    ) {
      setError("Only JPG, PNG, WebP and PDF files are allowed.");
      return;
    }

    setBusy(true);

    try {
      const form = new FormData();
      form.append("file", file);

      const response = await fetch("/api/upload", {
        method: "POST",
        body: form,
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || "Upload failed.");
      }

      onChange(data.url);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Upload failed.");
    } finally {
      setBusy(false);
    }
  }

  function handleDrop(event: React.DragEvent<HTMLDivElement>) {
    event.preventDefault();

    if (busy) return;

    const file = event.dataTransfer.files?.[0];

    if (file) {
      upload(file);
    }
  }

  function handleFileChange(event: React.ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];

    if (file) {
      upload(file);
    }

    // Allow selecting the same file again
    event.target.value = "";
  }

  const image = value && (value.includes("type=image") || /\.(jpg|jpeg|png|webp)(\?|$)/i.test(value));

  return (
    <div className="w-full">
      {!value ? (
        <>
          <div
            onClick={() => !busy && inputRef.current?.click()}
            onDragOver={(event) => {
              event.preventDefault();
              if (!busy) {
                event.currentTarget.classList.add("border-[#b99a65]");
              }
            }}
            onDragLeave={(event) => {
              event.currentTarget.classList.remove("border-[#b99a65]");
            }}
            onDrop={(event) => {
              event.currentTarget.classList.remove("border-[#b99a65]");
              handleDrop(event);
            }}
            className={`
              relative
              flex
              min-h-[165px]
              w-full
              cursor-pointer
              flex-col
              items-center
              justify-center
              overflow-hidden
              rounded-[14px]
              border-[1.5px]
              border-dashed
              border-[#d8c8a8]
              px-5
              py-7
              text-center
              transition-all
              duration-200
              hover:border-[#c6ad7e]
              hover:bg-[#faf5e9]
              ${busy ? "cursor-wait opacity-70" : ""}
            `}
            style={{
              backgroundColor: "#fbf8ef",
              backgroundImage:
                "repeating-linear-gradient(135deg, rgba(214,198,166,0.22) 0px, rgba(214,198,166,0.22) 8px, transparent 8px, transparent 18px)",
            }}
          >
            <input
              ref={inputRef}
              type="file"
              accept=".jpg,.jpeg,.png,.webp,.pdf"
              disabled={busy}
              onChange={handleFileChange}
              className="hidden"
            />

            {/* Upload icon */}
            <div
              className="
                mb-3
                flex
                h-[48px]
                w-[48px]
                items-center
                justify-center
                rounded-[13px]
                border
                border-[#e6dcc9]
                bg-white
                text-[#77736b]
                shadow-[0_1px_2px_rgba(0,0,0,0.03)]
              "
            >
              {busy ? (
                <svg
                  className="h-5 w-5 animate-spin"
                  viewBox="0 0 24 24"
                  fill="none"
                >
                  <circle
                    cx="12"
                    cy="12"
                    r="9"
                    stroke="currentColor"
                    strokeWidth="2"
                    opacity=".25"
                  />
                  <path
                    d="M21 12a9 9 0 0 1-9 9"
                    stroke="currentColor"
                    strokeWidth="2"
                    strokeLinecap="round"
                  />
                </svg>
              ) : (
                <svg
                  width="20"
                  height="20"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.8"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                >
                  <path d="M12 16V4" />
                  <path d="m7 9 5-5 5 5" />
                  <path d="M5 20h14" />
                </svg>
              )}
            </div>

            {/* Main text */}
            <div className="text-[15px] font-medium text-[#45413a]">
              {busy
                ? "Uploading securely…"
                : "Drop your SMS screenshot or bank slip"}
            </div>

            {/* File information */}
            {!busy && (
              <>
                <div className="mt-2 text-[12px] tracking-[0.01em] text-[#8a8175]">JPG · PNG · WebP · PDF · max 5 MB · optional</div>
                <div className="mt-1 text-[12px] text-[#8a8175]">Stored securely in the system and available for 6 months.</div>
              </>
            )}

            {busy && (
              <div className="mt-2 text-[11px] text-[#aaa39a]">
                Please wait while your proof is uploaded
              </div>
            )}
          </div>

          {error && (
            <div className="mt-2 text-[12px] text-[var(--orange)]">{error}</div>
          )}
        </>
      ) : (
        /* Uploaded proof */
        <div className="rounded-[14px] border border-[#e3d9c7] bg-[#fbf8ef] p-3">
          {image ? (
            <div className="overflow-hidden rounded-[10px] border border-[#e5dccd] bg-white">
              <img
                src={value}
                alt="Uploaded payment proof preview"
                className="
                  max-h-[220px]
                  w-full
                  object-contain
                  bg-white
                "
              />
            </div>
          ) : (
            <div className="flex items-center gap-3 rounded-[10px] border border-[#e5dccd] bg-white px-4 py-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-[#f5efe2] text-[#77736b]">
                <svg
                  width="19"
                  height="19"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.8"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                >
                  <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
                  <path d="M14 2v6h6" />
                </svg>
              </div>

              <a
                href={value}
                target="_blank"
                rel="noreferrer"
                className="text-sm font-medium text-[#4b473f] hover:underline"
              >
                Open uploaded proof
              </a>
            </div>
          )}

          <div className="mt-3 flex justify-end">
            <button
              type="button"
              onClick={() => onChange("")}
              className="
                rounded-lg
                border
                border-[#d9ccb7]
                bg-white
                px-4
                py-2
                text-xs
                font-medium
                text-[#625c52]
                transition
                hover:bg-[#f8f3e9]
              "
            >
              Replace
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
