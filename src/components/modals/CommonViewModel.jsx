import React, { useEffect } from "react";
import {
  MdClose,
  MdEdit,
  MdDirectionsCar,
  MdLocalGasStation,
  MdSpeed,
  MdCalendarToday,
  MdCheckCircle,
  MdInfo,
} from "react-icons/md";

const CommonViewModel = ({
  open = false,
  onClose,
  onEdit,

  title = "Vehicle Details",
  description = "Complete registered information",
  entityName = "Vehicle",

  entity = {},
  fields = [],

  avatar = null,
}) => {
  useEffect(() => {
    if (!open) return;

    const handleEscape = (event) => {
      if (event.key === "Escape") {
        onClose?.();
      }
    };

    document.addEventListener("keydown", handleEscape);

    return () => {
      document.removeEventListener("keydown", handleEscape);
    };
  }, [open, onClose]);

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

  const displayNumber =
    entity?.vehicle_number ||
    entity?.employee_id ||
    entity?.driver_id ||
    entity?.id ||
    "Details";

  const displayName =
    entity?.vehicle_name ||
    entity?.driver_name ||
    entity?.name ||
    entity?.vehicle_number ||
    entityName;

  const brand = entity?.brand || "";

  const getValue = (field) => {
    const value = entity?.[field.name];

    if (
      value === null ||
      value === undefined ||
      value === ""
    ) {
      return "—";
    }

    if (field.format) {
      return field.format(value, entity);
    }

    return String(value);
  };

  const getFieldIcon = (field) => {
    const name = String(field.name || "").toLowerCase();

    if (
      name.includes("fuel")
    ) {
      return <MdLocalGasStation size={20} />;
    }

    if (
      name.includes("odometer") ||
      name.includes("distance")
    ) {
      return <MdSpeed size={20} />;
    }

    if (
      name.includes("year") ||
      name.includes("date")
    ) {
      return <MdCalendarToday size={19} />;
    }

    if (
      name.includes("status")
    ) {
      return <MdCheckCircle size={19} />;
    }

    return null;
  };

  return (
    <div
      className="
        fixed
        inset-0
        z-[100]
        flex
        items-center
        justify-center
        bg-slate-950/60
        px-4
        py-5
        backdrop-blur-[6px]
        animate-[viewFadeIn_180ms_ease-out]
      "
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) {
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
          max-w-[896px]
          flex-col
          overflow-hidden
          rounded-[28px]
          bg-white
          shadow-[0_30px_90px_rgba(15,23,42,0.40)]
          animate-[viewModalEnter_280ms_cubic-bezier(0.16,1,0.3,1)]
        "
        onMouseDown={(event) =>
          event.stopPropagation()
        }
      >
        {/* HEADER */}
        <div
          className="
            relative
            shrink-0
            overflow-hidden
            bg-gradient-to-br
            from-[#101d3b]
            via-[#123d8c]
            to-[#1769ff]
            px-7
            py-7
            sm:px-8
          "
        >
          {/* DECORATIVE CIRCLES */}
          <div
            className="
              pointer-events-none
              absolute
              -right-12
              -top-16
              h-[180px]
              w-[180px]
              rounded-full
              bg-white/[0.10]
            "
          />

          <div
            className="
              pointer-events-none
              absolute
              left-[300px]
              -bottom-[120px]
              h-[260px]
              w-[260px]
              rounded-full
              bg-white/[0.07]
            "
          />

          <div
            className="
              pointer-events-none
              absolute
              -right-5
              -top-3
              h-[95px]
              w-[95px]
              rounded-full
              border
              border-white/[0.08]
            "
          />

          <div className="relative flex items-center justify-between gap-5">
            <div className="flex min-w-0 items-center gap-5">
              {/* LOGO */}
              <div
                className="
                  flex
                  h-[96px]
                  w-[96px]
                  shrink-0
                  items-center
                  justify-center
                  overflow-hidden
                  rounded-[23px]
                  border
                  border-white/80
                  bg-white
                  shadow-[0_10px_30px_rgba(15,23,42,0.18)]
                  transition-all
                  duration-300
                  hover:scale-[1.03]
                "
              >
                {avatar || (
                  <MdDirectionsCar
                    size={45}
                    className="text-[#1769ff]"
                  />
                )}
              </div>

              {/* TITLE */}
              <div className="min-w-0">
                <p className="text-[13px] font-semibold text-blue-200">
                  {title}
                </p>

                <h2 className="mt-1 truncate text-[28px] font-extrabold leading-tight text-white sm:text-[31px]">
                  {displayNumber}
                </h2>

                <p className="mt-1 truncate text-[13px] font-semibold text-white/85">
                  {brand}
                  {brand && entity?.model ? " " : ""}
                  {entity?.model || ""}
                </p>

                {/* BADGES */}
                <div className="mt-3 flex flex-wrap gap-2">
                  {brand && (
                    <span className="rounded-full bg-white/10 px-3 py-1 text-[11px] font-bold text-white backdrop-blur-sm">
                      {brand}
                    </span>
                  )}

                  {entity?.model && (
                    <span className="rounded-full bg-white/10 px-3 py-1 text-[11px] font-bold text-white backdrop-blur-sm">
                      {entity.model}
                    </span>
                  )}

                  {entity?.status && (
                    <span
                      className="
                        rounded-full
                        bg-white/15
                        px-3
                        py-1
                        text-[11px]
                        font-bold
                        text-white
                        backdrop-blur-sm
                      "
                    >
                      {entity.status}
                    </span>
                  )}
                </div>
              </div>
            </div>

            {/* CLOSE */}
            <button
              type="button"
              onClick={onClose}
              aria-label="Close"
              className="
                flex
                h-[42px]
                w-[42px]
                shrink-0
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
              "
            >
              <MdClose size={24} />
            </button>
          </div>
        </div>

        {/* BODY */}
        <div
          className="
            min-h-0
            flex-1
            overflow-y-auto
            px-7
            py-7
            sm:px-8
            [&::-webkit-scrollbar]:w-[6px]
            [&::-webkit-scrollbar-track]:bg-transparent
            [&::-webkit-scrollbar-thumb]:rounded-full
            [&::-webkit-scrollbar-thumb]:bg-slate-300
          "
        >
          {/* SECTION HEADER */}
          <div className="mb-5 flex items-center gap-3">
            <div
              className="
                flex
                h-[40px]
                w-[40px]
                shrink-0
                items-center
                justify-center
                rounded-[12px]
                bg-blue-100
                text-[#1769ff]
              "
            >
              <MdInfo size={21} />
            </div>

            <div>
              <h3 className="text-[16px] font-bold text-[#18253d]">
                {entityName} Information
              </h3>

              <p className="text-[12px] text-[#8aa0bd]">
                {description}
              </p>
            </div>
          </div>

          {/* DETAILS */}
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {fields.map((field) => {
              const icon = getFieldIcon(field);

              return (
                <div
                  key={field.name}
                  className="
                    relative
                    min-h-[78px]
                    rounded-[17px]
                    border
                    border-[#e4ebf3]
                    bg-[#f8fafc]
                    p-4
                    transition-all
                    duration-250
                    hover:-translate-y-1
                    hover:border-blue-100
                    hover:bg-white
                    hover:shadow-[0_10px_25px_rgba(15,23,42,0.07)]
                  "
                >
                  <p className="pr-9 text-[11px] font-bold uppercase tracking-wide text-[#8ca0ba]">
                    {field.label}
                  </p>

                  <div className="mt-2 break-words text-[14px] font-semibold text-[#40516b]">
                    {getValue(field)}
                  </div>

                  {icon && (
                    <div
                      className="
                        absolute
                        right-4
                        top-4
                        flex
                        h-[38px]
                        w-[38px]
                        items-center
                        justify-center
                        rounded-[12px]
                        border
                        border-[#e8eef6]
                        bg-white
                        text-[#1769ff]
                        shadow-sm
                        transition-all
                        duration-200
                        hover:scale-105
                      "
                    >
                      {icon}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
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
              "
            >
              Close
            </button>

            {onEdit && (
              <button
                type="button"
                onClick={onEdit}
                className="
                  flex
                  h-[50px]
                  items-center
                  justify-center
                  gap-2
                  rounded-[12px]
                  bg-gradient-to-r
                  from-[#1769ff]
                  to-[#1764ed]
                  px-6
                  text-[15px]
                  font-semibold
                  text-white
                  shadow-[0_8px_20px_rgba(37,99,235,0.25)]
                  transition-all
                  duration-200
                  hover:-translate-y-0.5
                  hover:shadow-[0_12px_25px_rgba(37,99,235,0.35)]
                  active:scale-[0.98]
                "
              >
                <MdEdit size={19} />
                Edit {entityName}
              </button>
            )}
          </div>
        </div>
      </div>

      <style>
        {`
          @keyframes viewFadeIn {
            from {
              opacity: 0;
            }
            to {
              opacity: 1;
            }
          }

          @keyframes viewModalEnter {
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

export default CommonViewModel;