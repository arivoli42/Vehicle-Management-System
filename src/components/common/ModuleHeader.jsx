import React from "react";
import { Plus } from "lucide-react";

const ModuleHeader = ({
  icon,
  title,
  description,
  actionLabel = "Add",
  onAction,
  actionIcon,
  showAction = true,
  actions = null,
}) => {
  return (
    <div className="mb-6 overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
      <div className="flex flex-col gap-4 px-5 py-5 sm:px-6 md:flex-row md:items-center md:justify-between">

        {/* =====================================================
            LEFT SIDE
        ===================================================== */}
        <div className="flex min-w-0 items-center gap-4">

          {/* MODULE ICON */}
          <div
            className="
              group flex h-12 w-12 shrink-0 items-center justify-center
              rounded-2xl
              bg-gradient-to-br from-blue-500 to-blue-700
              text-white
              shadow-lg shadow-blue-200
              transition-all duration-300
              hover:-translate-y-1
              hover:scale-105
              hover:shadow-xl
            "
          >
            <div className="transition-transform duration-300 group-hover:rotate-6">
              {icon}
            </div>
          </div>

          {/* TITLE + DESCRIPTION */}
          <div className="min-w-0">
            <h1
              className="
                truncate
                text-2xl font-bold tracking-tight
                text-[#0d1b3e]
                md:text-3xl
              "
            >
              {title}
            </h1>

            {description && (
              <p className="mt-1 truncate text-sm text-slate-500">
                {description}
              </p>
            )}
          </div>
        </div>

        {/* =====================================================
            RIGHT SIDE ACTIONS
            - Pass `actions` for custom buttons (e.g. Back + Add)
            - Or use default single action button
        ===================================================== */}
        {actions ? (
          <div className="flex shrink-0 flex-col gap-2 sm:flex-row sm:items-center sm:justify-end">
            {actions}
          </div>
        ) : (
          showAction &&
          onAction && (
            <button
              type="button"
              onClick={onAction}
              className="
                group
                flex shrink-0 items-center justify-center gap-2
                rounded-2xl
                bg-gradient-to-r from-[#1769ff] to-[#0757e8]
                px-5 py-3.5
                text-sm font-bold text-white
                shadow-lg shadow-blue-200
                transition-all duration-300
                hover:-translate-y-1
                hover:shadow-xl
                active:scale-95
              "
            >
              <span
                className="
                  transition-transform duration-300
                  group-hover:rotate-90
                "
              >
                {actionIcon || (
                  <Plus
                    size={22}
                    strokeWidth={2.5}
                  />
                )}
              </span>

              <span>{actionLabel}</span>
            </button>
          )
        )}
      </div>
    </div>
  );
};

export default ModuleHeader;
