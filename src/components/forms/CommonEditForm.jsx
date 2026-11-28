import React, { useEffect, useState } from "react";
import {
  MdClose,
  MdDirectionsCar,
  MdSave,
  MdCheckCircle,
} from "react-icons/md";
import { supabase } from "../../lib/supabase";

const CommonEditForm = ({
  open = false,
  onClose,
  onSubmit,

  title = "Edit Record",
  description = "Update information",
  entityName = "Record",

  fields = [],
  initialData = {},
  loading = false,

  avatar = null,
  renderPreview = null,

  showAvatarPreview = false,
  avatarPreviewTitle = "LOGO PREVIEW",
  avatarPreviewName = "",
  avatarPreviewDescription = "Logo automatically changes with the brand.",
}) => {
  const [formData, setFormData] = useState(initialData || {});

  // =====================================================
  // MASTER DATA - ADDED ONLY FOR VEHICLE MASTER DROPDOWNS
  // =====================================================

  const [masterData, setMasterData] = useState({
    vehicleBrands: [],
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

    let cancelled = false;

    const fetchMasterData = async () => {
      try {
        setMasterDataLoading(true);

        const [brandsResult, typesResult, fuelsResult] = await Promise.all([
          supabase
            .from("vehicle_brands")
            .select("id, brand_name, vehicle_type, logo_path, logo_url, is_active")
            .eq("is_active", true)
            .order("brand_name", { ascending: true }),

          supabase
            .from("vehicle_types")
            .select("id, name, code, is_active")
            .eq("is_active", true)
            .order("name", { ascending: true }),

          supabase
            .from("fuel_types")
            .select("id, name, code, is_active")
            .eq("is_active", true)
            .order("name", { ascending: true }),
        ]);

        if (brandsResult.error) throw brandsResult.error;
        if (typesResult.error) throw typesResult.error;
        if (fuelsResult.error) throw fuelsResult.error;

        if (cancelled) return;

        setMasterData({
          vehicleBrands: brandsResult.data || [],
          vehicleTypes: typesResult.data || [],
          fuelTypes: fuelsResult.data || [],
        });
      } catch (error) {
        console.error("COMMON EDIT FORM MASTER DATA ERROR:", error);

        if (!cancelled) {
          setMasterData({
            vehicleBrands: [],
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

  const handleChange = (name, value) => {
    setFormData((previous) => ({
      ...previous,
      [name]: value,
    }));
  };

  // =====================================================
  // MASTER DATA OPTIONS - ADDED ONLY FOR DROPDOWNS
  // =====================================================

  const getMasterOptions = (name) => {
    if (name === "brand" || name === "vehicle_brand") {
      const selectedVehicleType = String(formData?.vehicle_type || "")
        .trim()
        .toLowerCase();

      let brands = masterData.vehicleBrands;

      if (selectedVehicleType) {
        brands = brands.filter(
          (brand) =>
            String(brand.vehicle_type || "")
              .trim()
              .toLowerCase() === selectedVehicleType
        );
      }

      return brands.map((brand) => ({
        value: brand.brand_name,
        label: brand.brand_name,
      }));
    }

    if (name === "vehicle_type") {
      return masterData.vehicleTypes.map((type) => ({
        value: type.name,
        label: type.name,
      }));
    }

    if (name === "fuel_type") {
      return masterData.fuelTypes.map((fuel) => ({
        value: fuel.name,
        label: fuel.name,
      }));
    }

    return null;
  };

  const handleSubmit = async (event) => {
    event.preventDefault();

    if (!onSubmit || loading) return;

    await onSubmit(formData);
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
      min,
      max,
      step,
    } = field;

    const value =
      formData?.[name] !== undefined && formData?.[name] !== null
        ? formData[name]
        : "";

    const inputClasses = `
      h-[48px]
      w-full
      rounded-[12px]
      border
      border-[#dce5f0]
      bg-[#f8fafc]
      px-4
      text-[15px]
      font-medium
      text-[#40516b]
      outline-none
      transition-all
      duration-200
      placeholder:text-[#91a4bf]
      hover:border-[#c8d5e5]
      hover:bg-white
      focus:border-[#2563eb]
      focus:bg-white
      focus:ring-4
      focus:ring-blue-100
      disabled:cursor-not-allowed
      disabled:opacity-60
      ${className}
    `;

    if (type === "select") {
      const masterOptions = getMasterOptions(name);
      const finalOptions = masterOptions !== null ? masterOptions : options;

      return (
        <div className="relative">
          <select
            value={value}
            disabled={disabled}
            required={required}
            onChange={(event) => handleChange(name, event.target.value)}
            className={`${inputClasses} appearance-none pr-11`}
          >
            <option value="">
              {masterDataLoading &&
              masterOptions !== null &&
              finalOptions.length === 0
                ? `Loading ${label}...`
                : placeholder || `Select ${label}`}
            </option>

            {finalOptions.map((option, index) => {
              const optionValue =
                typeof option === "object" ? option.value : option;

              const optionLabel =
                typeof option === "object" ? option.label : option;

              return (
                <option
                  key={`${name}-${optionValue}-${index}`}
                  value={optionValue}
                >
                  {optionLabel}
                </option>
              );
            })}
          </select>

          <svg
            className="
              pointer-events-none
              absolute
              right-4
              top-1/2
              h-4
              w-4
              -translate-y-1/2
              text-[#8ca0ba]
            "
            viewBox="0 0 20 20"
            fill="currentColor"
          >
            <path
              fillRule="evenodd"
              d="M5.23 7.21a.75.75 0 011.06.02L10 11.168l3.71-3.938a.75.75 0 111.08 1.04l-4.25-4.51a.75.75 0 01.02-1.06l4.25-4.51a.75.75 0 01.02-1.06z"
              clipRule="evenodd"
            />
          </svg>
        </div>
      );
    }

    if (type === "textarea") {
      return (
        <textarea
          value={value}
          disabled={disabled}
          required={required}
          rows={rows}
          placeholder={placeholder}
          onChange={(event) => handleChange(name, event.target.value)}
          className={`${inputClasses} h-auto resize-none py-3`}
        />
      );
    }

    return (
      <input
        type={type}
        value={value}
        disabled={disabled}
        required={required}
        placeholder={placeholder}
        min={min}
        max={max}
        step={step}
        onChange={(event) => handleChange(name, event.target.value)}
        className={inputClasses}
      />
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
        bg-slate-950/60
        px-4
        py-5
        backdrop-blur-[6px]
        animate-[commonEditFadeIn_180ms_ease-out]
      "
      onMouseDown={(event) => {
        if (event.target === event.currentTarget && !loading) {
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
          shadow-[0_30px_90px_rgba(15,23,42,0.38)]
          animate-[commonEditModalEnter_280ms_cubic-bezier(0.16,1,0.3,1)]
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
            from-[#101d3b]
            via-[#123d8c]
            to-[#1769ff]
            px-7
            py-6
            sm:px-8
          "
        >
          <div
            className="
              pointer-events-none
              absolute
              -right-16
              -top-20
              h-[170px]
              w-[170px]
              rounded-full
              bg-white/[0.10]
            "
          />

          <div className="relative flex items-start justify-between gap-5">
            <div className="flex min-w-0 items-start gap-4">
              <div
                className="
                  flex
                  h-[48px]
                  w-[48px]
                  shrink-0
                  items-center
                  justify-center
                  rounded-[15px]
                  bg-white/15
                  text-white
                  shadow-inner
                  backdrop-blur-sm
                  transition-all
                  duration-300
                  hover:scale-105
                "
              >
                {avatar || <MdDirectionsCar size={25} />}
              </div>

              <div className="min-w-0">
                <h2 className="text-[23px] font-extrabold leading-tight text-white">
                  {title}
                </h2>

                <p className="mt-1 text-[14px] text-blue-100">
                  {description}
                </p>
              </div>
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
                disabled:cursor-not-allowed
                disabled:opacity-50
              "
            >
              <MdClose size={24} />
            </button>
          </div>
        </div>

        {/* BODY */}
        <form onSubmit={handleSubmit} className="flex min-h-0 flex-1 flex-col">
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
            <div className="grid grid-cols-1 gap-x-5 gap-y-5 md:grid-cols-2">
              {fields.map((field) => (
                <div
                  key={field.name}
                  className={field.fullWidth ? "md:col-span-2" : ""}
                >
                  <label className="mb-2 block text-[14px] font-semibold text-[#40516b]">
                    {field.label}

                    {field.required && (
                      <span className="ml-1 text-red-500">*</span>
                    )}
                  </label>

                  {renderField(field)}
                </div>
              ))}
            </div>

            {renderPreview && (
              <div className="mt-6">
                {typeof renderPreview === "function"
                  ? renderPreview(formData)
                  : renderPreview}
              </div>
            )}

            {/* LOGO PREVIEW */}
            {showAvatarPreview && (
              <div
                className="
                  mt-7
                  rounded-[15px]
                  border
                  border-blue-100
                  bg-gradient-to-r
                  from-[#f5faff]
                  to-white
                  p-4
                  transition-all
                  duration-300
                  hover:border-blue-200
                  hover:shadow-sm
                "
              >
                <div className="flex items-center gap-4">
                  <div
                    className="
                      flex
                      h-[50px]
                      w-[50px]
                      shrink-0
                      items-center
                      justify-center
                      overflow-hidden
                      rounded-[15px]
                      border
                      border-[#dce6f2]
                      bg-white
                      shadow-sm
                    "
                  >
                    {avatar || (
                      <MdDirectionsCar
                        size={25}
                        className="text-[#1769ff]"
                      />
                    )}
                  </div>

                  <div className="min-w-0">
                    <p className="text-[11px] font-bold tracking-[1px] text-[#1769ff]">
                      {avatarPreviewTitle}
                    </p>

                    <p className="mt-1 truncate text-[15px] font-bold text-[#18253d]">
                      {avatarPreviewName || formData?.brand || "Enter a brand"}
                    </p>

                    <p className="mt-0.5 text-[12px] text-slate-500">
                      {avatarPreviewDescription}
                    </p>
                  </div>
                </div>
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
                type="submit"
                disabled={loading}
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
                  disabled:cursor-not-allowed
                  disabled:opacity-60
                "
              >
                {loading ? (
                  <>
                    <span className="h-4 w-4 animate-spin rounded-full border-2 border-white/40 border-t-white" />
                    Updating...
                  </>
                ) : (
                  <>
                    <MdCheckCircle size={19} />
                    Save Changes
                  </>
                )}
              </button>
            </div>
          </div>
        </form>
      </div>

      <style>
        {`
          @keyframes commonEditFadeIn {
            from {
              opacity: 0;
            }
            to {
              opacity: 1;
            }
          }

          @keyframes commonEditModalEnter {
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

export default CommonEditForm;