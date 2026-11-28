import React, { useEffect } from "react";
import {
  MdClose,
  MdDelete,
  MdWarning,
  MdDirectionsCar,
} from "react-icons/md";

const CommonDeleteModel = ({
  open = false,
  onClose,
  onConfirm,

  entity = {},
  entityName = "Record",

  title = "Delete Record?",
  description = "This action permanently removes the record from your database.",

  avatar = null,
  loading = false,
}) => {
  useEffect(() => {
    if (!open) return;

    const handleEscape = (event) => {
      if (event.key === "Escape" && !loading) {
        onClose?.();
      }
    };

    document.addEventListener("keydown", handleEscape);

    return () => {
      document.removeEventListener("keydown", handleEscape);
    };
  }, [open, onClose, loading]);

  useEffect(() => {
    if (!open) return;

    const previousOverflow = document.body.style.overflow;

    document.body.style.overflow = "hidden";

    return () => {
      document.body.style.overflow = previousOverflow;
    };
  }, [open]);

  if (!open) {
    return null;
  }

  const displayName =
    entity?.vehicle_number ||
    entity?.vehicle_name ||
    entity?.driver_name ||
    entity?.name ||
    entityName;

  const secondaryName =
    entity?.vehicle_name ||
    entity?.driver_name ||
    entity?.name ||
    entity?.model ||
    "";

  return (
    <div
      className="
        fixed
        inset-0
        z-[110]
        flex
        items-center
        justify-center
        bg-slate-950/60
        px-4
        py-5
        backdrop-blur-[6px]
        animate-[deleteFadeIn_180ms_ease-out]
      "
      onMouseDown={(event) => {
        if (
          event.target === event.currentTarget &&
          !loading
        ) {
          onClose?.();
        }
      }}
    >
      <div
        className="
          relative
          flex
          max-h-[calc(100vh-36px)]
          w-full
          max-w-[560px]
          flex-col
          overflow-hidden
          rounded-[28px]
          bg-white
          shadow-[0_30px_90px_rgba(15,23,42,0.42)]
          animate-[deleteModalEnter_280ms_cubic-bezier(0.16,1,0.3,1)]
        "
        onMouseDown={(event) =>
          event.stopPropagation()
        }
      >
        {/* RED HEADER */}
        <div
          className="
            relative
            shrink-0
            overflow-hidden
            bg-gradient-to-br
            from-[#ff3342]
            via-[#f3132d]
            to-[#df0015]
            px-7
            py-7
            sm:px-8
          "
        >
          {/* DECORATIVE CIRCLE */}
          <div
            className="
              pointer-events-none
              absolute
              -right-14
              -top-16
              h-[170px]
              w-[170px]
              rounded-full
              bg-white/[0.09]
            "
          />

          <div className="relative">
            <div className="flex items-start justify-between">
              <div
                className="
                  flex
                  h-[54px]
                  w-[54px]
                  items-center
                  justify-center
                  rounded-[16px]
                  bg-white/15
                  text-white
                  shadow-inner
                  backdrop-blur-sm
                  transition-all
                  duration-300
                  hover:scale-105
                "
              >
                <MdDelete size={28} />
              </div>

              <button
                type="button"
                onClick={onClose}
                disabled={loading}
                aria-label="Close"
                className="
                  flex
                  h-[42px]
                  w-[42px]
                  items-center
                  justify-center
                  rounded-full
                  bg-white/10
                  text-white
                  backdrop-blur-sm
                  transition-all
                  duration-200
                  hover:scale-105
                  hover:bg-white/20
                  active:scale-95
                  disabled:cursor-not-allowed
                  disabled:opacity-50
                "
              >
                <MdClose size={24} />
              </button>
            </div>

            <h2 className="mt-5 text-[24px] font-extrabold leading-tight text-white">
              {title}
            </h2>

            <p className="mt-2 max-w-[430px] text-[14px] leading-6 text-white/90">
              {description}
            </p>
          </div>
        </div>

        {/* BODY */}
        <div className="min-h-0 flex-1 overflow-y-auto px-7 py-7 sm:px-8">
          {/* ENTITY CARD */}
          <div
            className="
              rounded-[17px]
              border
              border-[#e0e7ef]
              bg-[#f8fafc]
              p-4
              transition-all
              duration-300
              hover:border-slate-200
              hover:shadow-sm
            "
          >
            <div className="flex items-center gap-4">
              <div
                className="
                  flex
                  h-[52px]
                  w-[52px]
                  shrink-0
                  items-center
                  justify-center
                  overflow-hidden
                  rounded-[15px]
                  border
                  border-[#dce5ef]
                  bg-white
                  shadow-sm
                  transition-all
                  duration-300
                  hover:scale-105
                "
              >
                {avatar || (
                  <MdDirectionsCar
                    size={27}
                    className="text-[#1769ff]"
                  />
                )}
              </div>

              <div className="min-w-0">
                <h3 className="truncate text-[16px] font-bold text-[#18253d]">
                  {displayName}
                </h3>

                {secondaryName && (
                  <p className="mt-1 truncate text-[13px] text-[#71829a]">
                    {secondaryName}
                  </p>
                )}
              </div>
            </div>
          </div>

          {/* WARNING BOX */}
          <div
            className="
              mt-5
              rounded-[17px]
              border
              border-red-200
              bg-gradient-to-r
              from-red-50
              to-white
              p-5
            "
          >
            <div className="flex items-start gap-3">
              <div
                className="
                  flex
                  h-[26px]
                  w-[26px]
                  shrink-0
                  items-center
                  justify-center
                  text-red-600
                "
              >
                <MdWarning size={23} />
              </div>

              <div>
                <p className="text-[14px] font-bold text-red-700">
                  Permanent deletion
                </p>

                <p className="mt-1 text-[13px] leading-6 text-red-600">
                  The {entityName.toLowerCase()} record will be
                  permanently deleted from the database and
                  cannot be recovered from this application.
                </p>
              </div>
            </div>
          </div>

          <p className="mt-5 text-center text-[12px] text-slate-400">
            Please make sure you selected the correct{" "}
            {entityName.toLowerCase()} before continuing.
          </p>
        </div>

        {/* FOOTER */}
        <div
          className="
            shrink-0
            border-t
            border-slate-100
            bg-white
            px-7
            py-5
            sm:px-8
          "
        >
          <div className="flex justify-end gap-3">
            <button
              type="button"
              onClick={onClose}
              disabled={loading}
              className="
                h-[50px]
                rounded-[12px]
                border
                border-[#dce5f0]
                bg-white
                px-5
                text-[15px]
                font-medium
                text-[#50617a]
                transition-all
                duration-200
                hover:-translate-y-0.5
                hover:bg-slate-50
                active:scale-[0.98]
                disabled:cursor-not-allowed
                disabled:opacity-50
              "
            >
              Cancel
            </button>

            <button
              type="button"
              onClick={onConfirm}
              disabled={loading}
              className="
                flex
                h-[50px]
                items-center
                justify-center
                gap-2
                rounded-[12px]
                bg-gradient-to-r
                from-[#f3132d]
                to-[#e60016]
                px-6
                text-[15px]
                font-semibold
                text-white
                shadow-[0_8px_20px_rgba(239,68,68,0.25)]
                transition-all
                duration-200
                hover:-translate-y-0.5
                hover:shadow-[0_12px_25px_rgba(239,68,68,0.35)]
                active:scale-[0.98]
                disabled:cursor-not-allowed
                disabled:opacity-60
              "
            >
              {loading ? (
                <>
                  <span className="h-4 w-4 animate-spin rounded-full border-2 border-white/40 border-t-white" />
                  Deleting...
                </>
              ) : (
                <>
                  <MdDelete size={19} />
                  Permanently Delete
                </>
              )}
            </button>
          </div>
        </div>
      </div>

      <style>
        {`
          @keyframes deleteFadeIn {
            from {
              opacity: 0;
            }
            to {
              opacity: 1;
            }
          }

          @keyframes deleteModalEnter {
            from {
              opacity: 0;
              transform: translateY(20px) scale(0.96);
            }
            to {
              opacity: 1;
              transform: translateY(0) scale(1);
            }
          }
        `}
      </style>
    </div>
  );
};

export default CommonDeleteModel;