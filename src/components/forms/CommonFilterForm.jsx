import React, { useEffect, useState } from "react";
import {
  FiFilter,
  FiX,
  FiCheck,
  FiChevronDown,
  FiCalendar,
  FiSearch,
} from "react-icons/fi";

const CommonFilterForm = ({
  isOpen = false,
  onClose,
  onApply,
  onClear,
  moduleLabel = "MODULE",
  title = "Filter Records",
  fields = [],
  initialValues = {},
  clearLabel = "Clear",
  applyLabel = "Apply Filters",
  footerContent = null,
}) => {
  const [values, setValues] = useState(
    initialValues || {}
  );

  useEffect(() => {
    if (isOpen) {
      setValues(initialValues || {});
    }
  }, [isOpen, initialValues]);

  const handleChange = (name, value) => {
    setValues((previous) => ({
      ...previous,
      [name]: value,
    }));
  };

  const handleClear = () => {
    const emptyValues = {};

    fields.forEach((field) => {
      emptyValues[field.name] = "";
    });

    setValues(emptyValues);

    if (onClear) {
      onClear(emptyValues);
    }
  };

  const handleApply = () => {
    if (onApply) {
      onApply(values);
    }
  };

  useEffect(() => {
    if (!isOpen) return;

    const handleEscape = (event) => {
      if (event.key === "Escape") {
        onClose?.();
      }
    };

    document.addEventListener(
      "keydown",
      handleEscape
    );

    return () => {
      document.removeEventListener(
        "keydown",
        handleEscape
      );
    };
  }, [isOpen, onClose]);

  useEffect(() => {
    if (!isOpen) return;

    const previousOverflow =
      document.body.style.overflow;

    document.body.style.overflow = "hidden";

    return () => {
      document.body.style.overflow =
        previousOverflow;
    };
  }, [isOpen]);

  if (!isOpen) {
    return null;
  }

  const renderField = (field) => {
    const {
      name,
      label,
      type = "select",
      placeholder = "",
      options = [],
      disabled = false,
      className = "",
    } = field;

    const currentValue =
      values[name] !== undefined &&
      values[name] !== null
        ? values[name]
        : "";

    if (type === "searchable-select") {
      return (
        <SearchableFilterSelect
          value={currentValue}
          options={options}
          placeholder={
            placeholder ||
            `Type ${label.toLowerCase()}`
          }
          disabled={disabled}
          onChange={(value) =>
            handleChange(name, value)
          }
          className={className}
        />
      );
    }

    if (type === "select") {
      return (
        <div className={`relative ${className}`}>
          <select
            value={currentValue}
            disabled={disabled}
            onChange={(event) =>
              handleChange(
                name,
                event.target.value
              )
            }
            className="
              h-[54px]
              w-full
              appearance-none
              rounded-[14px]
              border
              border-[#dbe4f0]
              bg-[#f8fafc]
              px-4
              pr-12
              text-[16px]
              font-medium
              text-[#40516b]
              outline-none
              transition-all
              duration-200
              hover:border-[#c8d5e5]
              hover:bg-white
              focus:border-[#2563eb]
              focus:bg-white
              focus:ring-4
              focus:ring-blue-100
              disabled:cursor-not-allowed
              disabled:opacity-60
            "
          >
            {options.length > 0 ? (
              options.map((option, index) => (
                <option
                  key={`${name}-${option.value}-${index}`}
                  value={option.value}
                >
                  {option.label}
                </option>
              ))
            ) : (
              <option value="">
                {placeholder ||
                  `All ${
                    label?.toLowerCase() ||
                    "records"
                  }`}
              </option>
            )}
          </select>

          <FiChevronDown
            size={20}
            className="
              pointer-events-none
              absolute
              right-4
              top-1/2
              -translate-y-1/2
              text-[#8ba0bb]
            "
          />
        </div>
      );
    }

    if (type === "date") {
      return (
        <div className={`relative ${className}`}>
          <input
            type="date"
            value={currentValue}
            disabled={disabled}
            onChange={(event) =>
              handleChange(
                name,
                event.target.value
              )
            }
            className="
              h-[54px]
              w-full
              rounded-[14px]
              border
              border-[#dbe4f0]
              bg-[#f8fafc]
              px-4
              text-[16px]
              font-medium
              text-[#40516b]
              outline-none
              transition-all
              duration-200
              hover:border-[#c8d5e5]
              hover:bg-white
              focus:border-[#2563eb]
              focus:bg-white
              focus:ring-4
              focus:ring-blue-100
            "
          />

          <FiCalendar
            size={19}
            className="
              pointer-events-none
              absolute
              right-4
              top-1/2
              -translate-y-1/2
              text-slate-700
            "
          />
        </div>
      );
    }

    return (
      <div className={`relative ${className}`}>
        <input
          type={type}
          value={currentValue}
          disabled={disabled}
          placeholder={placeholder}
          onChange={(event) =>
            handleChange(
              name,
              event.target.value
            )
          }
          className="
            h-[54px]
            w-full
            rounded-[14px]
            border
            border-[#dbe4f0]
            bg-[#f8fafc]
            px-4
            text-[16px]
            font-medium
            text-[#40516b]
            outline-none
            transition-all
            duration-200
            placeholder:text-[#71829a]
            hover:border-[#c8d5e5]
            hover:bg-white
            focus:border-[#2563eb]
            focus:bg-white
            focus:ring-4
            focus:ring-blue-100
          "
        />
      </div>
    );
  };

  return (
    <div
      className="
        fixed
        inset-0
        z-[9999]
        flex
        items-center
        justify-center
        bg-slate-950/60
        px-4
        py-6
        backdrop-blur-[7px]
        animate-[fadeIn_180ms_ease-out]
      "
      onMouseDown={(event) => {
        if (
          event.target === event.currentTarget
        ) {
          onClose?.();
        }
      }}
    >
      <div
        className="
          relative
          flex
          max-h-[calc(100vh-48px)]
          w-full
          max-w-[576px]
          flex-col
          overflow-hidden
          rounded-[38px]
          bg-white
          shadow-[0_30px_80px_rgba(15,23,42,0.35)]
          animate-[modalEnter_250ms_cubic-bezier(0.16,1,0.3,1)]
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
            via-[#123a82]
            to-[#1764ed]
            px-7
            py-7
          "
        >
          <div className="pointer-events-none absolute -right-16 -top-20 h-[180px] w-[180px] rounded-full bg-white/10" />

          <div className="pointer-events-none absolute -bottom-20 right-[-20px] h-[130px] w-[130px] rounded-full bg-white/[0.06]" />

          <div className="relative flex items-center justify-between gap-4">
            <div className="flex min-w-0 items-center gap-4">
              <div
                className="
                  flex
                  h-[54px]
                  w-[54px]
                  shrink-0
                  items-center
                  justify-center
                  rounded-[17px]
                  bg-white/15
                  text-white
                  shadow-inner
                  backdrop-blur-sm
                "
              >
                <FiFilter
                  size={25}
                  strokeWidth={2.3}
                />
              </div>

              <div className="min-w-0">
                <p className="text-[12px] font-bold uppercase tracking-[3px] text-blue-200">
                  {moduleLabel}
                </p>

                <h2 className="mt-1 truncate text-[24px] font-extrabold leading-tight text-white">
                  {title}
                </h2>
              </div>
            </div>

            <button
              type="button"
              onClick={onClose}
              aria-label="Close filter"
              className="
                flex
                h-[46px]
                w-[46px]
                shrink-0
                items-center
                justify-center
                rounded-full
                bg-white/10
                text-white
                backdrop-blur-sm
                transition-all
                hover:scale-105
                hover:bg-white/20
                active:scale-95
              "
            >
              <FiX
                size={25}
                strokeWidth={2.2}
              />
            </button>
          </div>
        </div>

        {/* CONTENT */}

        <div
          className="
            min-h-0
            flex-1
            overflow-y-auto
            overscroll-contain
            px-7
            py-7
            scrollbar-thin
          "
        >
          <div className="grid grid-cols-1 gap-6">
            {fields.map((field, index) => {
              const isDateField =
                field.type === "date";

              if (isDateField) {
                const previousField =
                  fields[index - 1];

                if (
                  previousField &&
                  previousField.type === "date"
                ) {
                  return null;
                }
              }

              if (
                isDateField &&
                fields[index + 1]?.type ===
                  "date"
              ) {
                const secondDateField =
                  fields[index + 1];

                return (
                  <div
                    key={`${field.name}-date-group`}
                    className="grid grid-cols-1 gap-5 sm:grid-cols-2"
                  >
                    <div>
                      <label className="mb-2.5 block text-[15px] font-semibold text-[#40516b]">
                        {field.label}
                      </label>

                      {renderField(field)}
                    </div>

                    <div>
                      <label className="mb-2.5 block text-[15px] font-semibold text-[#40516b]">
                        {secondDateField.label}
                      </label>

                      {renderField(
                        secondDateField
                      )}
                    </div>
                  </div>
                );
              }

              return (
                <div
                  key={`${field.name}-${index}`}
                >
                  <label className="mb-2.5 block text-[15px] font-semibold text-[#40516b]">
                    {field.label}
                  </label>

                  {renderField(field)}
                </div>
              );
            })}

            {footerContent}
          </div>
        </div>

        {/* FOOTER */}

        <div className="shrink-0 border-t border-slate-100 bg-white px-7 py-5">
          <div className="flex items-center justify-end gap-3">
            <button
              type="button"
              onClick={handleClear}
              className="
                flex
                h-[56px]
                items-center
                justify-center
                gap-2
                rounded-[14px]
                border
                border-[#dbe4f0]
                bg-white
                px-6
                text-[16px]
                font-semibold
                text-[#50617a]
                shadow-sm
                transition-all
                hover:-translate-y-[1px]
                hover:bg-slate-50
                hover:shadow-md
                active:scale-[0.98]
              "
            >
              <FiX size={20} />
              <span>{clearLabel}</span>
            </button>

            <button
              type="button"
              onClick={handleApply}
              className="
                flex
                h-[56px]
                items-center
                justify-center
                gap-2
                rounded-[14px]
                bg-gradient-to-r
                from-[#1764ed]
                to-[#1557dc]
                px-7
                text-[16px]
                font-bold
                text-white
                shadow-[0_8px_20px_rgba(37,99,235,0.25)]
                transition-all
                hover:-translate-y-[1px]
                hover:shadow-[0_12px_25px_rgba(37,99,235,0.35)]
                active:scale-[0.98]
              "
            >
              <FiCheck size={20} />
              <span>{applyLabel}</span>
            </button>
          </div>
        </div>
      </div>

      <style>
        {`
          @keyframes fadeIn {
            from { opacity: 0; }
            to { opacity: 1; }
          }

          @keyframes modalEnter {
            from {
              opacity: 0;
              transform: translateY(18px) scale(0.97);
            }
            to {
              opacity: 1;
              transform: translateY(0) scale(1);
            }
          }

          .scrollbar-thin::-webkit-scrollbar {
            width: 6px;
          }

          .scrollbar-thin::-webkit-scrollbar-track {
            background: transparent;
          }

          .scrollbar-thin::-webkit-scrollbar-thumb {
            background: #cbd5e1;
            border-radius: 999px;
          }
        `}
      </style>
    </div>
  );
};

/* =========================================================
   SEARCHABLE FILTER SELECT
========================================================= */

const SearchableFilterSelect = ({
  value,
  options = [],
  placeholder,
  onChange,
  disabled = false,
}) => {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");

  const selectedOption = options.find(
    (option) =>
      String(option.value) === String(value)
  );

  useEffect(() => {
    if (!open) {
      setQuery(
        selectedOption?.label || ""
      );
    }
  }, [open, selectedOption?.label]);

  const filteredOptions = options.filter(
    (option) =>
      String(option.label || "")
        .toLowerCase()
        .includes(
          String(query || "").toLowerCase()
        )
  );

  const handleFocus = () => {
    setQuery("");
    setOpen(true);
  };

  const handleSelect = (option) => {
    onChange(option.value);
    setQuery(option.label);
    setOpen(false);
  };

  return (
    <div className="relative">
      <div className="relative">
        <FiSearch
          size={19}
          className="
            pointer-events-none
            absolute
            left-4
            top-1/2
            z-10
            -translate-y-1/2
            text-[#8ba0bb]
          "
        />

        <input
          type="text"
          value={
            open
              ? query
              : selectedOption?.label || ""
          }
          disabled={disabled}
          placeholder={placeholder}
          onFocus={handleFocus}
          onChange={(event) => {
            setQuery(event.target.value);
            setOpen(true);
          }}
          className="
            h-[54px]
            w-full
            rounded-[14px]
            border
            border-[#dbe4f0]
            bg-[#f8fafc]
            px-4
            pl-11
            pr-11
            text-[16px]
            font-medium
            text-[#40516b]
            outline-none
            transition-all
            duration-200
            placeholder:text-[#71829a]
            hover:border-[#c8d5e5]
            hover:bg-white
            focus:border-[#2563eb]
            focus:bg-white
            focus:ring-4
            focus:ring-blue-100
          "
        />

        <FiChevronDown
          size={20}
          className={`
            pointer-events-none
            absolute
            right-4
            top-1/2
            -translate-y-1/2
            text-[#8ba0bb]
            transition-transform
            ${open ? "rotate-180" : ""}
          `}
        />
      </div>

      {open && (
        <>
          <button
            type="button"
            className="fixed inset-0 z-[10000] cursor-default"
            onClick={() => setOpen(false)}
            aria-label="Close dropdown"
          />

          <div
            className="
              absolute
              left-0
              right-0
              top-[60px]
              z-[10001]
              max-h-64
              overflow-y-auto
              rounded-[14px]
              border
              border-slate-200
              bg-white
              p-1.5
              shadow-[0_15px_40px_rgba(15,23,42,0.18)]
            "
          >
            {filteredOptions.length > 0 ? (
              filteredOptions.map(
                (option, index) => (
                  <button
                    type="button"
                    key={`${option.value}-${index}`}
                    onClick={() =>
                      handleSelect(option)
                    }
                    className="
                      flex
                      w-full
                      items-center
                      justify-between
                      rounded-xl
                      px-4
                      py-3
                      text-left
                      text-sm
                      font-medium
                      text-slate-700
                      transition-all
                      hover:bg-blue-50
                      hover:text-blue-700
                    "
                  >
                    <span>{option.label}</span>

                    {String(option.value) ===
                      String(value) && (
                      <FiCheck
                        size={18}
                        className="text-blue-600"
                      />
                    )}
                  </button>
                )
              )
            ) : (
              <div className="px-4 py-4 text-sm text-slate-400">
                No matching records
              </div>
            )}
          </div>
        </>
      )}
    </div>
  );
};

export default CommonFilterForm;