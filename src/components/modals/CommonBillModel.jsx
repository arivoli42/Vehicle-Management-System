import React, { useEffect } from "react";
import { MdCalendarMonth, MdClose, MdOpenInNew } from "react-icons/md";

const CommonBillModel = ({
  isOpen,
  onClose,

  // Header
  title = "Fuel Bill",
  subtitle = "",
  icon,

  // Bill/document
  billUrl = "",
  billType = "image",

  // Footer
  billDate = "",
  openLabel = "Open full size",

  // Optional custom content
  children,
}) => {
  /* =========================================================
     BODY SCROLL LOCK
  ========================================================= */
  useEffect(() => {
    if (!isOpen) return;

    const originalOverflow = document.body.style.overflow;

    document.body.style.overflow = "hidden";

    return () => {
      document.body.style.overflow = originalOverflow;
    };
  }, [isOpen]);

  /* =========================================================
     ESC KEY
  ========================================================= */
  useEffect(() => {
    if (!isOpen) return;

    const handleKeyDown = (event) => {
      if (event.key === "Escape") {
        onClose?.();
      }
    };

    window.addEventListener("keydown", handleKeyDown);

    return () => {
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [isOpen, onClose]);

  /* =========================================================
     OPEN FULL SIZE
  ========================================================= */
  const handleOpenFullSize = () => {
    if (!billUrl) return;

    window.open(billUrl, "_blank", "noopener,noreferrer");
  };

  /* =========================================================
     IF CLOSED
  ========================================================= */
  if (!isOpen) {
    return null;
  }

  /* =========================================================
     DOCUMENT TYPE
  ========================================================= */
  const normalizedType = String(billType || "").toLowerCase();

  const isPdf =
    normalizedType.includes("pdf") ||
    String(billUrl).toLowerCase().includes(".pdf");

  const isImage =
    normalizedType.includes("image") ||
    normalizedType === "jpg" ||
    normalizedType === "jpeg" ||
    normalizedType === "png" ||
    normalizedType === "webp" ||
    /\.(jpg|jpeg|png|webp|gif)(\?.*)?$/i.test(billUrl || "");

  return (
    <div
      className="fixed inset-0 z-[9999] flex items-center justify-center bg-[#071126]/60 px-3 py-4 backdrop-blur-[6px] sm:px-5 sm:py-6"
      onMouseDown={(event) => {
        /*
          Close only when clicking the dark background.
          Clicking inside the modal will NOT close it.
        */
        if (event.target === event.currentTarget) {
          onClose?.();
        }
      }}
    >
      {/* =====================================================
          MODAL
      ===================================================== */}
      <div
        className="relative flex h-[92vh] w-full max-w-[1150px] flex-col overflow-hidden rounded-[28px] bg-[#eef3f8] shadow-[0_30px_90px_rgba(2,12,35,0.35)] animate-[billModalIn_220ms_ease-out]"
        onMouseDown={(event) => event.stopPropagation()}
      >
        {/* ===================================================
            HEADER
        =================================================== */}
        <div className="relative z-20 flex h-[86px] shrink-0 items-center justify-between overflow-hidden bg-gradient-to-r from-[#0b1734] via-[#122b5f] to-[#173f88] px-5 sm:px-7">
          {/* Decorative glow */}
          <div className="pointer-events-none absolute -right-10 -top-28 h-64 w-64 rounded-full bg-blue-400/10 blur-[2px]" />

          <div className="pointer-events-none absolute right-20 top-[-70px] h-52 w-52 rounded-full border border-white/5" />

          {/* LEFT */}
          <div className="relative flex min-w-0 items-center gap-3.5">
            {/* ICON */}
            <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-[14px] bg-white/10 text-white shadow-inner ring-1 ring-white/10">
              {icon || (
                <MdCalendarMonth
                  size={25}
                  className="text-white"
                />
              )}
            </div>

            {/* TITLE */}
            <div className="min-w-0">
              <h2 className="truncate text-[20px] font-bold leading-tight tracking-[-0.02em] text-white">
                {title}
              </h2>

              {subtitle && (
                <p className="mt-0.5 truncate text-[13px] font-medium text-blue-100/85">
                  {subtitle}
                </p>
              )}
            </div>
          </div>

          {/* CLOSE BUTTON */}
          <button
            type="button"
            onClick={onClose}
            aria-label="Close"
            className="group relative z-10 flex h-11 w-11 shrink-0 items-center justify-center rounded-[14px] bg-white/10 text-white ring-1 ring-white/10 transition-all duration-200 hover:scale-105 hover:bg-white/20 active:scale-95"
          >
            <MdClose
              size={27}
              className="transition-transform duration-200 group-hover:rotate-90"
            />
          </button>
        </div>

        {/* ===================================================
            SCROLLABLE CONTENT
            Scroll starts AFTER header.
        =================================================== */}
        <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain">
          <div className="p-5 sm:p-7">
            {/* =================================================
                DOCUMENT CARD
            ================================================= */}
            <div className="min-h-[420px] overflow-hidden rounded-[18px] border border-slate-200 bg-white shadow-[0_2px_8px_rgba(15,23,42,0.08)] transition-all duration-300 hover:shadow-[0_8px_28px_rgba(15,23,42,0.10)]">
              {/* CUSTOM CONTENT */}
              {children ? (
                <div className="h-full min-h-[420px] w-full">
                  {children}
                </div>
              ) : billUrl && isPdf ? (
                /* =================================================
                   PDF
                ================================================= */
                <iframe
                  src={billUrl}
                  title={title}
                  className="h-[60vh] min-h-[420px] w-full border-0 bg-white"
                />
              ) : billUrl && isImage ? (
                /* =================================================
                   IMAGE
                ================================================= */
                <div className="flex min-h-[420px] items-center justify-center bg-white p-4 sm:p-7">
                  <img
                    src={billUrl}
                    alt={title}
                    className="max-h-[58vh] max-w-full rounded-xl object-contain shadow-sm transition-transform duration-300 hover:scale-[1.01]"
                  />
                </div>
              ) : billUrl ? (
                /* =================================================
                   GENERIC DOCUMENT
                ================================================= */
                <iframe
                  src={billUrl}
                  title={title}
                  className="h-[60vh] min-h-[420px] w-full border-0 bg-white"
                />
              ) : (
                /* =================================================
                   EMPTY STATE
                ================================================= */
                <div className="flex min-h-[420px] items-center justify-center p-8">
                  <div className="text-center">
                    <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-2xl bg-slate-100 text-slate-400">
                      <MdCalendarMonth size={30} />
                    </div>

                    <h3 className="text-base font-semibold text-slate-700">
                      No bill available
                    </h3>

                    <p className="mt-1 text-sm text-slate-400">
                      There is no document attached to this record.
                    </p>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* ===================================================
            FOOTER
        =================================================== */}
        <div className="flex min-h-[78px] shrink-0 items-center justify-between gap-4 border-t border-slate-200 bg-white px-5 py-4 sm:px-7">
          {/* DATE */}
          <div className="min-w-0">
            {billDate && (
              <p className="truncate text-sm font-medium text-[#8aa0c5]">
                {billDate}
              </p>
            )}
          </div>

          {/* OPEN FULL SIZE */}
          <button
            type="button"
            onClick={handleOpenFullSize}
            disabled={!billUrl}
            className={`group flex shrink-0 items-center gap-2 rounded-[14px] px-4 py-2.5 text-sm font-semibold transition-all duration-200 ${
              billUrl
                ? "bg-[#eef5ff] text-[#0d1830] hover:-translate-y-0.5 hover:bg-[#e3efff] hover:shadow-md active:translate-y-0"
                : "cursor-not-allowed bg-slate-100 text-slate-400"
            }`}
          >
            <MdOpenInNew
              size={19}
              className="transition-transform duration-200 group-hover:scale-110"
            />

            <span>{openLabel}</span>
          </button>
        </div>
      </div>

      {/* =====================================================
          ANIMATION
      ===================================================== */}
      <style>{`
        @keyframes billModalIn {
          from {
            opacity: 0;
            transform: translateY(18px) scale(0.985);
          }

          to {
            opacity: 1;
            transform: translateY(0) scale(1);
          }
        }

        @media (prefers-reduced-motion: reduce) {
          * {
            animation-duration: 0.01ms !important;
            animation-iteration-count: 1 !important;
            transition-duration: 0.01ms !important;
          }
        }
      `}</style>
    </div>
  );
};

export default CommonBillModel;