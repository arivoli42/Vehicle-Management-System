import React from "react";
import {
  RefreshCw,
  Search,
  SlidersHorizontal,
  ChevronDown,
  X,
} from "lucide-react";

const ModuleToolbar = ({
  searchValue = "",
  onSearchChange,
  searchPlaceholder = "Search...",
  onFilter,
  onRefresh,
  filterLabel = "Filter",
  showFilter = true,
  showRefresh = true,
  children,
}) => {
  return (
    <div
      className="
        mb-6
        rounded-2xl
        border border-slate-200
        bg-white
        p-4
        shadow-sm
        transition-all duration-300
        hover:shadow-md
      "
    >
      <div className="flex flex-col gap-3 xl:flex-row xl:items-center">
        
        {/* =====================================================
            SEARCH
        ===================================================== */}
        <div className="relative flex-1">
          <Search
            size={22}
            className="
              pointer-events-none
              absolute left-4 top-1/2
              -translate-y-1/2
              text-slate-400
            "
          />

          <input
            type="text"
            value={searchValue}
            onChange={(event) => {
              if (onSearchChange) {
                onSearchChange(event.target.value);
              }
            }}
            placeholder={searchPlaceholder}
            className="
              h-12
              w-full
              rounded-xl
              border border-slate-200
              bg-slate-50
              pl-11
              pr-11
              text-sm
              text-slate-700
              outline-none

              transition-all duration-200

              placeholder:text-slate-400

              focus:-translate-y-0.5
              focus:border-blue-400
              focus:bg-white
              focus:ring-4
              focus:ring-blue-100
            "
          />

          {/* CLEAR SEARCH */}
          {searchValue && onSearchChange && (
            <button
              type="button"
              onClick={() => onSearchChange("")}
              title="Clear search"
              className="
                absolute right-3 top-1/2
                -translate-y-1/2
                rounded-lg
                p-1
                text-slate-400
                transition-all duration-200
                hover:bg-slate-100
                hover:text-slate-600
                hover:scale-105
                active:scale-90
              "
            >
              <X size={19} />
            </button>
          )}
        </div>

        {/* =====================================================
            RIGHT SIDE CONTROLS
        ===================================================== */}
        <div className="flex flex-wrap items-center gap-2">
          
          {/* CUSTOM CONTROLS */}
          {children}

          {/* FILTER */}
          {showFilter && onFilter && (
            <button
              type="button"
              onClick={onFilter}
              className="
                group
                flex h-12
                items-center gap-2
                rounded-xl
                border border-slate-200
                bg-slate-50
                px-4
                text-sm font-medium
                text-slate-600

                transition-all duration-200

                hover:-translate-y-0.5
                hover:border-blue-200
                hover:bg-white
                hover:text-blue-600
                hover:shadow-md

                active:scale-95
              "
            >
              <SlidersHorizontal
                size={18}
                className="
                  transition-transform duration-300
                  group-hover:rotate-12
                "
              />

              <span>{filterLabel}</span>

              <ChevronDown
                size={16}
                className="text-slate-400"
              />
            </button>
          )}

          {/* REFRESH */}
          {showRefresh && onRefresh && (
            <button
              type="button"
              onClick={onRefresh}
              className="
                group
                flex h-12
                items-center gap-2
                rounded-xl
                border border-slate-200
                bg-slate-50
                px-4
                text-sm font-medium
                text-slate-600

                transition-all duration-200

                hover:-translate-y-0.5
                hover:border-blue-200
                hover:bg-white
                hover:text-blue-600
                hover:shadow-md

                active:scale-95
              "
            >
              <RefreshCw
                size={18}
                className="
                  transition-transform duration-500
                  group-hover:rotate-180
                "
              />

              <span>Refresh</span>
            </button>
          )}
        </div>
      </div>
    </div>
  );
};

export default ModuleToolbar;