import React, { useEffect, useState } from "react";
import {
  MdClose,
  MdAdd,
  MdDirectionsCar,
  MdSave,
  MdExpandMore,
  MdSearch,
  MdCheck,
} from "react-icons/md";

import { supabase } from "../../lib/supabase";

/**
 * COMMON ADD FORM
 *
 * Reusable across Vehicle, Driver, Maintenance, Fuel, etc.
 *
 * New optional prop:
 * renderPreview(formData)
 *
 * This allows Vehicle.jsx to show a live vehicle-brand
 * preview without coupling this reusable component to vehicles.
 *
 * Master-data dropdown logic:
 * - brand / vehicle_brand -> vehicle_brands.brand_name
 * - vehicle_type -> vehicle_types.name
 * - fuel_type -> fuel_types.name
 *
 * Existing field options are preserved for every other field.
 */

const CommonAddForm = ({
  open,
  onClose,
  onSubmit,
  title = "Add Record",
  description = "Enter the details below",
  entityName = "Record",
  fields = [],
  initialData = {},
  loading = false,
  avatar,
  renderPreview,
}) => {
  const [formData, setFormData] = useState(initialData || {});

  const [masterData, setMasterData] = useState({
    brands: [],
    vehicleTypes: [],
    fuelTypes: [],
  });

  const [masterDataLoading, setMasterDataLoading] = useState(false);

  useEffect(() => {
    if (open) {
      setFormData(initialData || {});
    }
  }, [open, initialData]);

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

    let cancelled = false;

    const fetchMasterData = async () => {
      try {
        setMasterDataLoading(true);

        const [brandResult, vehicleTypeResult, fuelTypeResult] =
          await Promise.all([
            supabase
              .from("vehicle_brands")
              .select("brand_name, vehicle_type, is_active")
              .eq("is_active", true)
              .order("brand_name", { ascending: true }),

            supabase
              .from("vehicle_types")
              .select("name, code, is_active")
              .eq("is_active", true)
              .order("name", { ascending: true }),

            supabase
              .from("fuel_types")
              .select("name, code, is_active")
              .eq("is_active", true)
              .order("name", { ascending: true }),
          ]);

        if (brandResult.error) {
          throw brandResult.error;
        }

        if (vehicleTypeResult.error) {
          throw vehicleTypeResult.error;
        }

        if (fuelTypeResult.error) {
          throw fuelTypeResult.error;
        }

        if (cancelled) return;

        const brands = (brandResult.data || []).map((item) => ({
          value: item.brand_name,
          label: item.brand_name,
          vehicleType: item.vehicle_type || "",
        }));

        const vehicleTypes = (vehicleTypeResult.data || []).map(
          (item) => ({
            value: item.name,
            label: item.name,
          })
        );

        const fuelTypes = (fuelTypeResult.data || []).map((item) => ({
          value: item.name,
          label: item.name,
        }));

        setMasterData({
          brands,
          vehicleTypes,
          fuelTypes,
        });
      } catch (error) {
        console.error("COMMON ADD FORM MASTER DATA ERROR:", error);

        if (!cancelled) {
          setMasterData({
            brands: [],
            vehicleTypes: [],
            fuelTypes: [],
          });
        }
      } finally {
        if (!cancelled) {
          setMasterDataLoading(false);
        }
      }
    };

    fetchMasterData();

    return () => {
      cancelled = true;
    };
  }, [open]);

  if (!open) {
    return null;
  }

  const handleChange = (field, value) => {
    setFormData((previous) => ({
      ...previous,
      [field]: value,
    }));
  };

  const handleSubmit = async (event) => {
    event.preventDefault();

    if (!onSubmit) return;

    await onSubmit(formData);
  };

  const getMasterOptions = (fieldName, fallbackOptions) => {
    const normalizedName = String(fieldName || "")
      .trim()
      .toLowerCase();

    if (
      normalizedName === "brand" ||
      normalizedName === "vehicle_brand" ||
      normalizedName === "vehicle_brand_name"
    ) {
      if (masterData.brands.length > 0) {
        const selectedVehicleType = String(
          formData?.vehicle_type || ""
        )
          .trim()
          .toLowerCase();

        if (selectedVehicleType) {
          const matchingBrands = masterData.brands.filter((brand) =>
            String(brand.vehicleType || "")
              .trim()
              .toLowerCase() === selectedVehicleType
          );

          if (matchingBrands.length > 0) {
            return matchingBrands;
          }
        }

        return masterData.brands;
      }

      return fallbackOptions;
    }

    if (normalizedName === "vehicle_type") {
      return masterData.vehicleTypes.length > 0
        ? masterData.vehicleTypes
        : fallbackOptions;
    }

    if (normalizedName === "fuel_type") {
      return masterData.fuelTypes.length > 0
        ? masterData.fuelTypes
        : fallbackOptions;
    }

    return fallbackOptions;
  };

  const renderField = (field) => {
    const {
      name,
      label,
      type = "text",
      placeholder = "",
      required = false,
      options = [],
      disabled = false,
      className = "",
      rows = 4,
      description: fieldDescription,
      allowCustomValue = true,
    } = field;

    const value =
      formData?.[name] !== undefined &&
      formData?.[name] !== null
        ? formData[name]
        : "";

    const fieldOptions = getMasterOptions(name, options);

    const commonClasses = `
      w-full
      rounded-xl
      border
      border-slate-200
      bg-slate-50
      px-4
      py-3
      text-sm
      text-slate-700
      outline-none
      transition-all
      duration-200
      placeholder:text-slate-400
      hover:border-slate-300
      focus:border-blue-400
      focus:bg-white
      focus:ring-4
      focus:ring-blue-50
      disabled:cursor-not-allowed
      disabled:bg-slate-100
      ${className}
    `;

    return (
      <div key={name} className="space-y-1.5">
        <label className="block text-sm font-semibold text-slate-700">
          {label}

          {required && (
            <span className="ml-1 text-red-500">*</span>
          )}
        </label>

        {type === "searchable-select" ? (
          <SearchableSelect
            value={value}
            options={fieldOptions}
            placeholder={
              placeholder || `Type or select ${label.toLowerCase()}`
            }
            disabled={disabled || masterDataLoading}
            required={required}
            allowCustomValue={allowCustomValue}
            onChange={(nextValue) =>
              handleChange(name, nextValue)
            }
          />
        ) : type === "select" ? (
          <div className="relative">
            <select
              value={value}
              disabled={disabled || masterDataLoading}
              required={required}
              onChange={(event) =>
                handleChange(name, event.target.value)
              }
              className={`${commonClasses} appearance-none pr-11`}
            >
              <option value="">
                {placeholder || `Select ${label}`}
              </option>

              {fieldOptions.map((option, index) => {
                const optionValue =
                  typeof option === "object"
                    ? option.value
                    : option;

                const optionLabel =
                  typeof option === "object"
                    ? option.label
                    : option;

                return (
                  <option
                    key={`${optionValue}-${index}`}
                    value={optionValue}
                  >
                    {optionLabel}
                  </option>
                );
              })}
            </select>

            <MdExpandMore
              size={22}
              className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-slate-400"
            />
          </div>
        ) : type === "textarea" ? (
          <textarea
            value={value}
            disabled={disabled}
            required={required}
            rows={rows}
            placeholder={placeholder}
            onChange={(event) =>
              handleChange(name, event.target.value)
            }
            className={`${commonClasses} resize-none`}
          />
        ) : type === "number" ? (
          <input
            type="number"
            value={value}
            disabled={disabled}
            required={required}
            placeholder={placeholder}
            onChange={(event) =>
              handleChange(name, event.target.value)
            }
            className={commonClasses}
          />
        ) : (
          <input
            type={type}
            value={value}
            disabled={disabled}
            required={required}
            placeholder={placeholder}
            onChange={(event) =>
              handleChange(name, event.target.value)
            }
            className={commonClasses}
          />
        )}

        {fieldDescription && (
          <p className="text-xs text-slate-400">
            {fieldDescription}
          </p>
        )}
      </div>
    );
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
        bg-slate-950/55
        p-4
        backdrop-blur-md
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
          flex
          max-h-[94vh]
          w-full
          max-w-4xl
          flex-col
          overflow-hidden
          rounded-[2rem]
          border
          border-white/20
          bg-white
          shadow-[0_30px_100px_rgba(15,23,42,0.35)]
          animate-[modalEnter_250ms_cubic-bezier(0.16,1,0.3,1)]
        "
        onMouseDown={(event) => event.stopPropagation()}
      >
        {/* HEADER */}

        <div
          className="
            relative
            shrink-0
            overflow-hidden
            bg-gradient-to-br
            from-[#08142f]
            via-[#123a7c]
            to-[#1769ff]
            px-5
            py-6
            text-white
            sm:px-8
            sm:py-7
          "
        >
          <div className="pointer-events-none absolute -right-10 -top-16 h-44 w-44 rounded-full bg-white/10" />

          <div className="pointer-events-none absolute -bottom-20 left-1/3 h-44 w-44 rounded-full bg-blue-300/10" />

          {/* CLOSE BUTTON - NO ANIMATION */}

          <button
            type="button"
            aria-label="Close"
            title="Close"
            onClick={onClose}
            disabled={loading}
            className="
              absolute
              right-5
              top-5
              z-30
              flex
              h-11
              w-11
              items-center
              justify-center
              rounded-full
              bg-white/10
              text-white
              backdrop-blur-md
              disabled:cursor-not-allowed
              disabled:opacity-50
            "
          >
            <MdClose size={23} />
          </button>

          <div className="relative pr-14">
            <div
              className="
                mb-3
                flex
                h-12
                w-12
                items-center
                justify-center
                overflow-hidden
                rounded-2xl
                bg-white/15
                backdrop-blur
              "
            >
              {avatar || <MdDirectionsCar size={27} />}
            </div>

            <h2 className="text-2xl font-bold">
              {title}
            </h2>

            <p className="mt-1 text-sm text-blue-100">
              {description}
            </p>
          </div>
        </div>

        {/* FORM */}

        <form
          onSubmit={handleSubmit}
          className="flex min-h-0 flex-1 flex-col"
        >
          <div
            className="
              min-h-0
              flex-1
              overflow-y-auto
              px-5
              py-6
              sm:px-8
              [&::-webkit-scrollbar]:w-2
              [&::-webkit-scrollbar-track]:bg-slate-50
              [&::-webkit-scrollbar-thumb]:rounded-full
              [&::-webkit-scrollbar-thumb]:bg-slate-300
            "
          >
            <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
              {fields.map(renderField)}
            </div>

            {/* LIVE PREVIEW */}

            {renderPreview && (
              <div className="mt-6">
                {renderPreview(formData)}
              </div>
            )}
          </div>

          {/* FOOTER */}

          <div
            className="
              shrink-0
              border-t
              border-slate-100
              bg-white
              px-5
              py-5
              sm:px-8
            "
          >
            <div className="flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
              <button
                type="button"
                onClick={onClose}
                disabled={loading}
                className="
                  rounded-xl
                  border
                  border-slate-200
                  bg-white
                  px-5
                  py-3
                  text-sm
                  font-semibold
                  text-slate-600
                  transition-all
                  hover:bg-slate-50
                  active:scale-95
                  disabled:cursor-not-allowed
                  disabled:opacity-50
                "
              >
                Cancel
              </button>

              <button
                type="submit"
                disabled={loading}
                className="
                  flex
                  items-center
                  justify-center
                  gap-2
                  rounded-xl
                  bg-gradient-to-r
                  from-[#1769ff]
                  to-[#0757e8]
                  px-6
                  py-3
                  text-sm
                  font-semibold
                  text-white
                  shadow-lg
                  shadow-blue-100
                  transition-all
                  hover:-translate-y-0.5
                  hover:shadow-xl
                  active:scale-95
                  disabled:cursor-not-allowed
                  disabled:opacity-60
                "
              >
                {loading ? (
                  <>
                    <span className="h-4 w-4 animate-spin rounded-full border-2 border-white/30 border-t-white" />
                    Saving...
                  </>
                ) : (
                  <>
                    <MdSave size={19} />
                    Add {entityName}
                  </>
                )}
              </button>
            </div>
          </div>
        </form>
      </div>

      <style>
        {`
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
        `}
      </style>
    </div>
  );
};

/* =========================================================
   SEARCHABLE SELECT
========================================================= */

const SearchableSelect = ({
  value,
  options = [],
  placeholder,
  onChange,
  disabled = false,
  required = false,
  allowCustomValue = true,
}) => {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");

  useEffect(() => {
    if (!open) {
      setQuery(value || "");
    }
  }, [value, open]);

  const normalizedQuery = String(query || "")
    .trim()
    .toLowerCase();

  const filteredOptions = options.filter((option) => {
    const label =
      typeof option === "object"
        ? option.label
        : option;

    return String(label || "")
      .toLowerCase()
      .includes(normalizedQuery);
  });

  const selectedOption = options.find((option) => {
    const optionValue =
      typeof option === "object"
        ? option.value
        : option;

    return String(optionValue) === String(value);
  });

  const selectedLabel =
    selectedOption
      ? typeof selectedOption === "object"
        ? selectedOption.label
        : selectedOption
      : value;

  const handleSelect = (option) => {
    const optionDisabled =
      typeof option === "object" &&
      option.disabled === true;

    if (optionDisabled) {
      return;
    }

    const nextValue =
      typeof option === "object"
        ? option.value
        : option;

    onChange(nextValue);

    setQuery(
      typeof option === "object"
        ? option.label
        : option
    );

    setOpen(false);
  };

  return (
    <div className="relative">
      <div className="relative">
        <MdSearch
          size={20}
          className="
            pointer-events-none
            absolute
            left-4
            top-1/2
            z-10
            -translate-y-1/2
            text-slate-400
          "
        />

        <input
          type="text"
          value={open ? query : selectedLabel || ""}
          disabled={disabled}
          required={required && !value}
          placeholder={placeholder}
          onFocus={() => {
            setQuery(value || "");
            setOpen(true);
          }}
          onChange={(event) => {
            const next = event.target.value;

            setQuery(next);
            setOpen(true);

            if (allowCustomValue) {
              onChange(next);
            }
          }}
          className="
            h-12
            w-full
            rounded-xl
            border
            border-slate-200
            bg-slate-50
            pl-11
            pr-11
            text-sm
            text-slate-700
            outline-none
            transition-all
            duration-200
            placeholder:text-slate-400
            hover:border-slate-300
            focus:border-blue-400
            focus:bg-white
            focus:ring-4
            focus:ring-blue-50
            disabled:cursor-not-allowed
            disabled:bg-slate-100
          "
        />

        <MdExpandMore
          size={22}
          className={`
            pointer-events-none
            absolute
            right-3
            top-1/2
            -translate-y-1/2
            text-slate-400
            transition-transform
            ${open ? "rotate-180" : ""}
          `}
        />
      </div>

      {open && !disabled && (
        <>
          <button
            type="button"
            className="fixed inset-0 z-[100]"
            onClick={() => setOpen(false)}
            aria-label="Close suggestions"
          />

          <div
            className="
              absolute
              left-0
              right-0
              top-[calc(100%+6px)]
              z-[110]
              max-h-60
              overflow-y-auto
              rounded-xl
              border
              border-slate-200
              bg-white
              p-1.5
              shadow-2xl
            "
          >
            {filteredOptions.length > 0 ? (
              filteredOptions.map((option, index) => {
                const optionValue =
                  typeof option === "object"
                    ? option.value
                    : option;

                const optionLabel =
                  typeof option === "object"
                    ? option.label
                    : option;

                const optionReason =
                  typeof option === "object"
                    ? option.reason
                    : "";

                const optionDisabled =
                  typeof option === "object" &&
                  option.disabled === true;

                const selected =
                  String(optionValue) ===
                  String(value);

                return (
                  <button
                    key={`${optionValue}-${index}`}
                    type="button"
                    disabled={optionDisabled}
                    onClick={() =>
                      handleSelect(option)
                    }
                    className={`
                      flex
                      w-full
                      items-center
                      justify-between
                      gap-3
                      rounded-lg
                      px-3
                      py-2.5
                      text-left
                      text-sm
                      transition-colors
                      ${
                        optionDisabled
                          ? "cursor-not-allowed bg-red-50 text-red-600"
                          : "text-slate-700 hover:bg-blue-50 hover:text-blue-700"
                      }
                    `}
                  >
                    <span className="min-w-0 flex-1">
                      <span className="block truncate font-medium">
                        {optionLabel}
                      </span>

                      {optionReason && (
                        <span className="mt-0.5 block text-xs font-semibold text-red-500">
                          {optionReason}
                        </span>
                      )}
                    </span>

                    {selected && !optionDisabled && (
                      <MdCheck
                        size={18}
                        className="shrink-0 text-blue-600"
                      />
                    )}
                  </button>
                );
              })
            ) : (
              <div className="px-3 py-3 text-sm text-slate-400">
                No matching options
              </div>
            )}
          </div>
        </>
      )}
    </div>
  );
};

export default CommonAddForm;
