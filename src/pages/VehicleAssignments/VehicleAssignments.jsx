import React, { useEffect, useMemo, useState } from "react";

import {
  MdSearch,
  MdFilterList,
  MdDirectionsCar,
  MdPerson,
  MdClose,
  MdEdit,
  MdDelete,
  MdVisibility,
  MdAdd,
  MdRefresh,
  MdCheckCircle,
  MdWarning,
  MdCalendarToday,
  MdExpandMore,
  MdError,
  MdClear,
  MdAssignment,
  MdEventAvailable,
  MdEventBusy,
  MdSwapHoriz,
  MdNotes,
  MdBadge,
  MdBlock,
  MdInfo,
} from "react-icons/md";

import { supabase } from "../../lib/supabase";

/* =========================================================
   VEHICLE ASSIGNMENT MODULE

   EXACT TABLES

   vehicle_assignments
   vehicle
   drivers

   vehicle_assignments columns

   id
   vehicle_id
   driver_id
   assigned_date
   unassigned_date
   assignment_status
   assigned_by
   remarks
   created_at
   updated_at

   vehicle columns used

   id
   vehicle_number
   vehicle_name
   brand
   model
   vehicle_type
   fuel_type
   status
   driver_id

   drivers columns used

   id
   driver_name
   phone
   license_number
   license_expiry
   joining_date
   status
========================================================= */

const EMPTY_FORM = {
  vehicle_id: "",
  driver_id: "",
  assigned_date: "",
  unassigned_date: "",
  assignment_status: "active",
  assigned_by: "",
  remarks: "",
};

const STATUS_OPTIONS = [
  "active",
  "completed",
  "cancelled",
  "pending",
];

/* =========================================================
   HELPERS
========================================================= */

const displayValue = (value) => {
  if (value === null || value === undefined || value === "") {
    return "—";
  }

  return String(value);
};

const normalizeStatus = (value) =>
  String(value || "")
    .trim()
    .toLowerCase()
    .replace(/\s+/g, "_");

const formatStatus = (value) => {
  const normalized = normalizeStatus(value);

  if (!normalized) {
    return "—";
  }

  return normalized
    .split("_")
    .map(
      (word) =>
        word.charAt(0).toUpperCase() + word.slice(1)
    )
    .join(" ");
};

const formatDate = (value) => {
  if (!value) {
    return "—";
  }

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) {
    return String(value);
  }

  return new Intl.DateTimeFormat("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  }).format(date);
};

const normalizeDateOnly = (value) => {
  if (!value) return "";

  return String(value).slice(0, 10);
};

const getToday = () => {
  const date = new Date();

  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");

  return `${year}-${month}-${day}`;
};

const isDateExpired = (dateValue) => {
  if (!dateValue) return false;

  return normalizeDateOnly(dateValue) < getToday();
};

const getStatusClass = (status) => {
  switch (normalizeStatus(status)) {
    case "active":
      return "bg-green-50 text-green-700 border-green-200";

    case "completed":
      return "bg-blue-50 text-blue-700 border-blue-200";

    case "cancelled":
      return "bg-red-50 text-red-700 border-red-200";

    case "pending":
      return "bg-yellow-50 text-yellow-700 border-yellow-200";

    default:
      return "bg-slate-100 text-slate-600 border-slate-200";
  }
};

const getStatusDot = (status) => {
  switch (normalizeStatus(status)) {
    case "active":
      return "bg-green-500";

    case "completed":
      return "bg-blue-500";

    case "cancelled":
      return "bg-red-500";

    case "pending":
      return "bg-yellow-500";

    default:
      return "bg-slate-400";
  }
};

const getVehicleDisplayName = (vehicle) => {
  if (!vehicle) {
    return "Unknown Vehicle";
  }

  const number = vehicle.vehicle_number || "";
  const name = vehicle.vehicle_name || "";

  if (number && name) {
    return `${number} — ${name}`;
  }

  return number || name || "Vehicle";
};

const getDriverDisplayName = (driver) => {
  if (!driver) {
    return "Unknown Driver";
  }

  return driver.driver_name || "Driver";
};

const getInitials = (name, fallback = "VA") => {
  const value = String(name || fallback).trim();

  if (!value) {
    return fallback;
  }

  const parts = value.split(/\s+/).filter(Boolean);

  if (parts.length === 1) {
    return parts[0].slice(0, 2).toUpperCase();
  }

  return `${parts[0][0]}${parts[
    parts.length - 1
  ][0]}`.toUpperCase();
};

/* =========================================================
   BRAND LOGOS

   Same concept used by Vehicle.jsx.
========================================================= */

const BRAND_LOGO_MAP = {
  tata: "https://cdn.simpleicons.org/tata",
  mahindra: "https://cdn.simpleicons.org/mahindra",
  toyota: "https://cdn.simpleicons.org/toyota",
  honda: "https://cdn.simpleicons.org/honda",
  hyundai: "https://cdn.simpleicons.org/hyundai",
  suzuki: "https://cdn.simpleicons.org/suzuki",
  kia: "https://cdn.simpleicons.org/kia",
  ford: "https://cdn.simpleicons.org/ford",
  volkswagen: "https://cdn.simpleicons.org/volkswagen",
  nissan: "https://cdn.simpleicons.org/nissan",
  renault: "https://cdn.simpleicons.org/renault",
  skoda: "https://cdn.simpleicons.org/skoda",
  bmw: "https://cdn.simpleicons.org/bmw",
  "mercedes benz":
    "https://cdn.simpleicons.org/mercedes",
  mercedes: "https://cdn.simpleicons.org/mercedes",
  audi: "https://cdn.simpleicons.org/audi",
  tesla: "https://cdn.simpleicons.org/tesla",
  jeep: "https://cdn.simpleicons.org/jeep",
  ktm: "https://cdn.simpleicons.org/ktm",
  kawasaki: "https://cdn.simpleicons.org/kawasaki",
  ducati: "https://cdn.simpleicons.org/ducati",
  "royal enfield":
    "https://cdn.simpleicons.org/royalenfield",
  "hero motocorp":
    "https://cdn.simpleicons.org/hero",
  jcb: "https://cdn.simpleicons.org/jcb",
  caterpillar:
    "https://cdn.simpleicons.org/caterpillar",
  volvo: "https://cdn.simpleicons.org/volvo",
  scania: "https://cdn.simpleicons.org/scania",
  isuzu: "https://cdn.simpleicons.org/isuzu",
  byd: "https://cdn.simpleicons.org/byd",
  mg: "https://cdn.simpleicons.org/mg",
};

const BRAND_DOMAIN_MAP = {
  tata: "tatamotors.com",
  "tata motors": "tatamotors.com",

  mahindra: "mahindra.com",
  "mahindra & mahindra": "mahindra.com",

  "maruti suzuki": "marutisuzuki.com",
  maruti: "marutisuzuki.com",

  suzuki: "suzuki.co.in",

  toyota: "toyotabharat.com",

  honda: "honda2wheelersindia.com",

  hyundai: "hyundai.com",

  kia: "kia.com",

  mg: "mgmotor.co.in",
  "mg motor": "mgmotor.co.in",

  volkswagen: "volkswagen.co.in",

  skoda: "skoda-auto.co.in",

  renault: "renault.co.in",

  nissan: "nissan.in",

  citroen: "citroen.in",

  jeep: "jeep-india.com",

  isuzu: "isuzu.in",

  "force motors": "forcemotors.com",
  force: "forcemotors.com",

  "ashok leyland": "ashokleyland.com",
  ashokleyland: "ashokleyland.com",

  eicher: "eichertrucksandbuses.com",

  bharatbenz: "bharatbenz.com",

  "volvo trucks": "volvotrucks.in",

  scania: "scania.com",

  man: "mantruckandbus.com",

  daimler: "daimlertruck.com",

  "mercedes benz": "mercedes-benz.co.in",
  mercedes: "mercedes-benz.co.in",

  bmw: "bmw.in",

  audi: "audi.in",

  jaguar: "jaguar.in",

  "land rover": "landrover.in",

  lexus: "lexusindia.co.in",

  porsche: "porsche.com",

  mini: "mini.in",

  byd: "byd.com",

  tesla: "tesla.com",

  yamaha: "yamaha-motor-india.com",

  ktm: "ktmindia.com",

  kawasaki: "kawasaki-india.com",

  ducati: "ducati.com",

  "royal enfield": "royalenfield.com",

  "hero motocorp": "heromotocorp.com",

  tvs: "tvsmotor.com",

  bajaj: "bajajauto.com",

  jcb: "jcb.com",

  caterpillar: "caterpillar.com",

  volvo: "volvotrucks.in",
};

const normalizeBrand = (brand) =>
  String(brand || "")
    .trim()
    .toLowerCase()
    .replace(/\s+/g, " ");

const compactBrand = (brand) =>
  normalizeBrand(brand).replace(/[^a-z0-9]/g, "");

const BRAND_ALIASES = {
  maruti: "maruti",
  marutisuzuki: "maruti suzuki",
  "maruti suzuki": "maruti suzuki",

  mahindraandmahindra: "mahindra",
  mahindra: "mahindra",

  tatamotors: "tata",
  tata: "tata",

  mgmotor: "mg",

  mercedesbenz: "mercedes benz",

  royal_enfield: "royal enfield",
  royalenfield: "royal enfield",

  heromotocorp: "hero motocorp",
  hero: "hero motocorp",
};

const resolveBrandKey = (brand) => {
  const normalized = normalizeBrand(brand);
  const compact = compactBrand(brand);

  return (
    BRAND_ALIASES[normalized] ||
    BRAND_ALIASES[compact] ||
    normalized
  );
};

const getBrandLogoSources = (brand) => {
  const normalized = normalizeBrand(brand);
  const key = resolveBrandKey(brand);

  // Do NOT use Simple Icons CDN here. Some vehicle brands, including
  // Yamaha, do not have a Simple Icons entry and return HTTP 404.
  // Use the official brand domain through favicon services instead.
  const domain =
    BRAND_DOMAIN_MAP[normalized] ||
    BRAND_DOMAIN_MAP[key] ||
    null;

  if (!domain) {
    return [];
  }

  return [
    `https://www.google.com/s2/favicons?domain=${encodeURIComponent(
      domain
    )}&sz=128`,
    `https://icons.duckduckgo.com/ip3/${domain}.ico`,
  ];
};

/* =========================================================
   VEHICLE TYPE ICON
========================================================= */

const getVehicleTypeIcon = (type) => {
  const value = String(type || "").toLowerCase();

  if (
    value.includes("bike") ||
    value.includes("motorcycle")
  ) {
    return MdDirectionsCar;
  }

  if (
    value.includes("scooty") ||
    value.includes("scooter")
  ) {
    return MdDirectionsCar;
  }

  if (
    value.includes("truck") ||
    value.includes("lorry") ||
    value.includes("pickup")
  ) {
    return MdDirectionsCar;
  }

  if (
    value.includes("bus") ||
    value.includes("van")
  ) {
    return MdDirectionsCar;
  }

  return MdDirectionsCar;
};

/* =========================================================
   VEHICLE LOGO

   This reproduces the visual logo behaviour from Vehicle.jsx.
========================================================= */

const VehicleLogo = ({
  vehicle,
  size = "normal",
}) => {
  const [sourceIndex, setSourceIndex] = useState(0);

  const brand = vehicle?.brand || "";
  const vehicleType = vehicle?.vehicle_type || "";

  useEffect(() => {
    setSourceIndex(0);
  }, [brand]);

  const sources = useMemo(
    () => getBrandLogoSources(brand),
    [brand]
  );

  const currentSource = sources[sourceIndex];

  const TypeIcon = getVehicleTypeIcon(vehicleType);

  const sizeClass =
    size === "large"
      ? "h-24 w-24 rounded-3xl"
      : "h-12 w-12 rounded-2xl";

  const iconSize =
    size === "large" ? 48 : 25;

  return (
    <div
      className={`group/logo relative flex shrink-0 items-center justify-center overflow-hidden border border-blue-100 bg-gradient-to-br from-blue-50 via-white to-indigo-100 shadow-sm transition-all duration-300 hover:-translate-y-1 hover:scale-105 hover:border-blue-200 hover:shadow-lg ${sizeClass}`}
      title={
        vehicle?.brand
          ? `${vehicle.brand} vehicle`
          : "Vehicle"
      }
    >
      <div className="absolute inset-0 bg-gradient-to-br from-blue-500/10 to-indigo-500/10 opacity-0 transition-opacity duration-300 group-hover/logo:opacity-100" />

      {currentSource ? (
        <img
          src={currentSource}
          alt={vehicle?.brand || "Vehicle logo"}
          className={`relative z-10 object-contain ${
            size === "large"
              ? "h-16 w-16"
              : "h-8 w-8"
          }`}
          onError={() => {
            setSourceIndex((current) =>
              current + 1 < sources.length
                ? current + 1
                : sources.length
            );
          }}
        />
      ) : (
        <TypeIcon
          size={iconSize}
          className="relative z-10 text-blue-600"
        />
      )}

      <TypeIcon
        size={size === "large" ? 34 : 22}
        className="absolute -bottom-2 -right-2 text-blue-100"
      />
    </div>
  );
};

/* =========================================================
   DRIVER AVATAR
========================================================= */

const DriverAvatar = ({
  driver,
  size = "normal",
}) => {
  const name = getDriverDisplayName(driver);

  const initials = getInitials(
    driver?.driver_name,
    "DR"
  );

  const sizeClass =
    size === "large"
      ? "h-24 w-24 rounded-3xl text-2xl"
      : "h-12 w-12 rounded-2xl text-sm";

  return (
    <div
      className={`group/avatar relative flex shrink-0 items-center justify-center overflow-hidden border border-blue-100 bg-gradient-to-br from-blue-50 via-white to-indigo-100 font-extrabold text-[#1769ff] shadow-sm transition-all duration-300 hover:-translate-y-1 hover:scale-105 hover:border-blue-200 hover:shadow-lg ${sizeClass}`}
      title={name}
    >
      <div className="absolute inset-0 bg-gradient-to-br from-blue-500/10 to-indigo-500/10 opacity-0 transition-opacity duration-300 group-hover/avatar:opacity-100" />

      <MdPerson
        className="absolute -bottom-3 -right-3 text-blue-100"
        size={46}
      />

      <span className="relative z-10">
        {initials}
      </span>
    </div>
  );
};

/* =========================================================
   AVAILABILITY HELPERS
========================================================= */

const getVehicleAvailability = (
  vehicle,
  assignments,
  currentAssignmentId = null
) => {
  if (!vehicle) {
    return {
      available: false,
      reason: "Vehicle record is unavailable.",
    };
  }

  const status = normalizeStatus(vehicle.status);

  if (status !== "active") {
    return {
      available: false,
      reason: `Vehicle status is ${formatStatus(
        vehicle.status
      )}. Only active vehicles can be assigned.`,
    };
  }

  const activeAssignment = assignments.find(
    (assignment) =>
      assignment.vehicle_id === vehicle.id &&
      assignment.id !== currentAssignmentId &&
      normalizeStatus(
        assignment.assignment_status
      ) === "active"
  );

  if (activeAssignment) {
    const assignedDriver =
      activeAssignment.driver?.driver_name ||
      "another driver";

    return {
      available: false,
      reason: `Already assigned to ${assignedDriver}.`,
    };
  }

  if (
    vehicle.driver_id &&
    vehicle.driver_id !==
      activeAssignment?.driver_id &&
    vehicle.driver_id !== null
  ) {
    const linkedAssignment = assignments.find(
      (assignment) =>
        assignment.vehicle_id === vehicle.id &&
        assignment.id !== currentAssignmentId &&
        normalizeStatus(
          assignment.assignment_status
        ) === "active"
    );

    if (linkedAssignment) {
      return {
        available: false,
        reason:
          "Vehicle is already linked to an active driver.",
      };
    }
  }

  return {
    available: true,
    reason: "",
  };
};

const getDriverAvailability = (
  driver,
  assignments,
  currentAssignmentId = null
) => {
  if (!driver) {
    return {
      available: false,
      reason: "Driver record is unavailable.",
    };
  }

  const status = normalizeStatus(driver.status);

  if (status !== "active") {
    return {
      available: false,
      reason: `Driver status is ${formatStatus(
        driver.status
      )}. Only active drivers can be assigned.`,
    };
  }

  if (isDateExpired(driver.license_expiry)) {
    return {
      available: false,
      reason: "Driving license has expired.",
    };
  }

  const activeAssignment = assignments.find(
    (assignment) =>
      assignment.driver_id === driver.id &&
      assignment.id !== currentAssignmentId &&
      normalizeStatus(
        assignment.assignment_status
      ) === "active"
  );

  if (activeAssignment) {
    const vehicleName = getVehicleDisplayName(
      activeAssignment.vehicle
    );

    return {
      available: false,
      reason: `Already assigned to ${vehicleName}.`,
    };
  }

  return {
    available: true,
    reason: "",
  };
};

/* =========================================================
   DASHBOARD CARD
========================================================= */

const DashboardCard = ({
  title,
  value,
  subtitle,
  icon: Icon,
  iconClass,
  onClick,
}) => (
  <button
    type="button"
    onClick={onClick}
    className="group relative overflow-hidden rounded-2xl border border-slate-200 bg-white p-5 text-left shadow-sm transition-all duration-300 hover:-translate-y-1 hover:border-blue-200 hover:shadow-xl"
  >
    <div className="absolute -right-8 -top-8 h-24 w-24 rounded-full bg-blue-50 transition-transform duration-500 group-hover:scale-150" />

    <div className="relative flex items-center justify-between gap-4">
      <div>
        <p className="text-sm font-medium text-slate-500">
          {title}
        </p>

        <p className="mt-2 text-3xl font-bold tracking-tight text-[#0d1b3e]">
          {value}
        </p>

        <p className="mt-1 text-xs text-slate-400">
          {subtitle}
        </p>
      </div>

      <div
        className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl ${iconClass} shadow-sm transition-all duration-300 group-hover:rotate-6 group-hover:scale-110`}
      >
        <Icon size={25} />
      </div>
    </div>
  </button>
);

/* =========================================================
   FORM INPUT
========================================================= */

const FormInput = ({
  label,
  name,
  type = "text",
  value,
  onChange,
  placeholder,
  required = false,
}) => (
  <div>
    <label className="mb-2 block text-sm font-semibold text-slate-700">
      {label}

      {required && (
        <span className="ml-1 text-red-500">
          *
        </span>
      )}
    </label>

    <input
      type={type}
      name={name}
      value={value ?? ""}
      onChange={onChange}
      placeholder={placeholder}
      required={required}
      className="h-12 w-full rounded-xl border border-slate-200 bg-slate-50 px-4 text-sm text-slate-700 outline-none transition-all duration-200 placeholder:text-slate-400 focus:-translate-y-0.5 focus:border-blue-400 focus:bg-white focus:ring-4 focus:ring-blue-100"
    />
  </div>
);

/* =========================================================
   STANDARD SELECT
========================================================= */

const FormSelect = ({
  label,
  name,
  value,
  onChange,
  options,
  placeholder,
  required = false,
}) => (
  <div>
    <label className="mb-2 block text-sm font-semibold text-slate-700">
      {label}

      {required && (
        <span className="ml-1 text-red-500">
          *
        </span>
      )}
    </label>

    <div className="relative">
      <select
        name={name}
        value={value ?? ""}
        onChange={onChange}
        required={required}
        className="h-12 w-full appearance-none rounded-xl border border-slate-200 bg-slate-50 px-4 pr-11 text-sm text-slate-700 outline-none transition-all duration-200 focus:-translate-y-0.5 focus:border-blue-400 focus:bg-white focus:ring-4 focus:ring-blue-100"
      >
        <option value="">
          {placeholder}
        </option>

        {options.map((option) => (
          <option
            key={option.value}
            value={option.value}
          >
            {option.label}
          </option>
        ))}
      </select>

      <MdExpandMore
        size={22}
        className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-slate-400"
      />
    </div>
  </div>
);

/* =========================================================
   RESOURCE SELECT

   Custom dropdown is used because native <option>
   styling is inconsistent between Chrome/Edge/Windows.

   This allows unavailable resources to be visibly RED
   with their exact reason while remaining unselectable.
========================================================= */

const ResourceSelect = ({
  label,
  value,
  onChange,
  options,
  placeholder,
  required = false,
  type,
}) => {
  const [open, setOpen] = useState(false);

  const selected = options.find(
    (option) => option.value === value
  );

  const selectedLabel =
    selected?.label || placeholder;

  const unavailableCount = options.filter(
    (option) => !option.available
  ).length;

  useEffect(() => {
    const handleOutside = (event) => {
      if (
        !event.target.closest(
          "[data-resource-select]"
        )
      ) {
        setOpen(false);
      }
    };

    document.addEventListener(
      "mousedown",
      handleOutside
    );

    return () => {
      document.removeEventListener(
        "mousedown",
        handleOutside
      );
    };
  }, []);

  return (
    <div
      className="relative"
      data-resource-select
    >
      <label className="mb-2 block text-sm font-semibold text-slate-700">
        {label}

        {required && (
          <span className="ml-1 text-red-500">
            *
          </span>
        )}
      </label>

      <button
        type="button"
        onClick={() => setOpen((previous) => !previous)}
        className={`flex h-12 w-full items-center justify-between rounded-xl border bg-slate-50 px-4 text-left text-sm outline-none transition-all duration-200 ${
          open
            ? "border-blue-400 bg-white ring-4 ring-blue-100"
            : "border-slate-200"
        }`}
      >
        <span
          className={
            selected
              ? "truncate font-medium text-slate-700"
              : "truncate text-slate-400"
          }
        >
          {selectedLabel}
        </span>

        <MdExpandMore
          size={22}
          className={`shrink-0 text-slate-400 transition-transform duration-200 ${
            open ? "rotate-180" : ""
          }`}
        />
      </button>

      {open && (
        <div className="absolute left-0 right-0 top-full z-[100] mt-2 max-h-80 overflow-y-auto rounded-2xl border border-slate-200 bg-white p-2 shadow-2xl">
          <button
            type="button"
            onClick={() => {
              onChange("");
              setOpen(false);
            }}
            className="mb-1 flex w-full items-center rounded-xl px-3 py-3 text-left text-sm text-slate-400 transition-colors hover:bg-slate-50"
          >
            {placeholder}
          </button>

          {options.length === 0 ? (
            <div className="p-4 text-center text-sm text-slate-400">
              No {type}s found.
            </div>
          ) : (
            options.map((option) => (
              <button
                key={option.value}
                type="button"
                disabled={!option.available}
                onClick={() => {
                  if (!option.available) {
                    return;
                  }

                  onChange(option.value);
                  setOpen(false);
                }}
                className={`mb-1 w-full rounded-xl p-3 text-left transition-all ${
                  option.available
                    ? value === option.value
                      ? "bg-blue-50 ring-1 ring-blue-200"
                      : "hover:bg-slate-50"
                    : "cursor-not-allowed bg-red-50/70 opacity-90"
                }`}
              >
                <div className="flex items-center gap-3">
                  {type === "vehicle" ? (
                    <VehicleLogo
                      vehicle={option.resource}
                    />
                  ) : (
                    <DriverAvatar
                      driver={option.resource}
                    />
                  )}

                  <div className="min-w-0 flex-1">
                    <p
                      className={`truncate text-sm font-bold ${
                        option.available
                          ? "text-slate-700"
                          : "text-red-700"
                      }`}
                    >
                      {option.label}
                    </p>

                    {option.available ? (
                      <p className="mt-0.5 text-xs text-green-600">
                        Available
                      </p>
                    ) : (
                      <p className="mt-1 flex items-start gap-1 text-xs font-semibold leading-4 text-red-600">
                        <MdBlock
                          size={15}
                          className="mt-0.5 shrink-0"
                        />
                        <span>
                          {option.reason}
                        </span>
                      </p>
                    )}
                  </div>

                  {value === option.value &&
                    option.available && (
                      <MdCheckCircle
                        size={21}
                        className="shrink-0 text-blue-600"
                      />
                    )}
                </div>
              </button>
            ))
          )}

          {unavailableCount > 0 && (
            <div className="mt-2 flex items-start gap-2 rounded-xl border border-red-100 bg-red-50 p-3">
              <MdInfo
                size={18}
                className="mt-0.5 shrink-0 text-red-500"
              />

              <p className="text-xs leading-5 text-red-600">
                <span className="font-bold">
                  {unavailableCount}
                </span>{" "}
                {type}
                {unavailableCount > 1
                  ? "s are"
                  : " is"}{" "}
                unavailable and cannot be selected.
              </p>
            </div>
          )}
        </div>
      )}
    </div>
  );
};

/* =========================================================
   INFO CARD
========================================================= */

const InfoCard = ({
  icon: Icon,
  label,
  value,
  valueClass = "",
}) => (
  <div className="rounded-2xl border border-slate-200 bg-slate-50 p-4 transition-all duration-200 hover:-translate-y-0.5 hover:border-blue-100 hover:bg-white hover:shadow-sm">
    <div className="flex items-start gap-3">
      <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-blue-50 text-blue-600">
        <Icon size={19} />
      </div>

      <div className="min-w-0 flex-1">
        <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
          {label}
        </p>

        <p
          className={`mt-1 break-words text-sm font-semibold text-slate-700 ${valueClass}`}
        >
          {value || "—"}
        </p>
      </div>
    </div>
  </div>
);

/* =========================================================
   VIEW MODAL
========================================================= */

const AssignmentViewModal = ({
  assignment,
  onClose,
  onEdit,
}) => {
  const vehicle = assignment?.vehicle;
  const driver = assignment?.driver;

  const handleBackdropMouseDown = (event) => {
    if (
      event.target === event.currentTarget
    ) {
      onClose();
    }
  };

  return (
    <div
      className="assignment-modal-backdrop fixed inset-0 z-[70] flex items-center justify-center bg-slate-950/70 p-4 backdrop-blur-md"
      onMouseDown={handleBackdropMouseDown}
    >
      <div
        className="assignment-modal-panel max-h-[92vh] w-full max-w-3xl overflow-y-auto rounded-[2rem] bg-white shadow-2xl"
        onMouseDown={(event) =>
          event.stopPropagation()
        }
      >
        {/* HEADER */}

        <div className="relative overflow-hidden bg-gradient-to-br from-[#0d162d] via-[#12356f] to-[#1769ff] px-7 py-8 text-white sm:px-9">
          <div className="absolute -right-16 -top-20 h-56 w-56 rounded-full bg-white/10" />

          <div className="absolute -bottom-24 left-1/3 h-48 w-48 rounded-full bg-blue-300/10" />

          <button
            type="button"
            onClick={onClose}
            aria-label="Close assignment details"
            className="absolute right-5 top-5 z-20 flex h-10 w-10 items-center justify-center rounded-full bg-white/10 transition-all duration-300 hover:rotate-90 hover:bg-white/20 active:scale-90"
          >
            <MdClose size={22} />
          </button>

          <div className="relative">
            <p className="text-xs font-bold uppercase tracking-[0.18em] text-blue-200">
              Vehicle Assignment
            </p>

            <h2 className="mt-2 text-2xl font-bold sm:text-3xl">
              Assignment Details
            </h2>

            <p className="mt-2 text-sm text-blue-100">
              Complete vehicle and driver assignment information
            </p>
          </div>
        </div>

        {/* VEHICLE + DRIVER */}

        <div className="grid gap-5 p-5 sm:grid-cols-2 sm:p-8">
          <div className="rounded-2xl border border-blue-100 bg-gradient-to-r from-blue-50 to-indigo-50 p-5">
            <p className="mb-4 text-[11px] font-bold uppercase tracking-wider text-blue-500">
              Assigned Vehicle
            </p>

            <div className="flex items-center gap-4">
              <VehicleLogo
                vehicle={vehicle}
                size="large"
              />

              <div className="min-w-0">
                <p className="truncate text-lg font-bold text-slate-800">
                  {displayValue(
                    vehicle?.vehicle_number
                  )}
                </p>

                <p className="mt-1 truncate text-sm text-slate-500">
                  {displayValue(
                    vehicle?.vehicle_name
                  )}
                </p>

                {vehicle?.brand && (
                  <p className="mt-1 truncate text-xs text-slate-400">
                    {vehicle.brand}{" "}
                    {vehicle.model || ""}
                  </p>
                )}
              </div>
            </div>
          </div>

          <div className="rounded-2xl border border-blue-100 bg-gradient-to-r from-indigo-50 to-blue-50 p-5">
            <p className="mb-4 text-[11px] font-bold uppercase tracking-wider text-blue-500">
              Assigned Driver
            </p>

            <div className="flex items-center gap-4">
              <DriverAvatar
                driver={driver}
                size="large"
              />

              <div className="min-w-0">
                <p className="truncate text-lg font-bold text-slate-800">
                  {displayValue(
                    driver?.driver_name
                  )}
                </p>

                <p className="mt-1 truncate text-sm text-slate-500">
                  {displayValue(driver?.phone)}
                </p>

                <p className="mt-1 truncate text-xs text-slate-400">
                  {displayValue(
                    driver?.license_number
                  )}
                </p>
              </div>
            </div>
          </div>
        </div>

        {/* DETAILS */}

        <div className="grid gap-4 px-5 pb-5 sm:grid-cols-2 sm:px-8">
          <InfoCard
            icon={MdCalendarToday}
            label="Assigned Date"
            value={formatDate(
              assignment.assigned_date
            )}
          />

          <InfoCard
            icon={MdEventBusy}
            label="Unassigned Date"
            value={formatDate(
              assignment.unassigned_date
            )}
          />

          <InfoCard
            icon={MdAssignment}
            label="Assignment Status"
            value={formatStatus(
              assignment.assignment_status
            )}
            valueClass={`inline-flex rounded-full border px-3 py-1 ${getStatusClass(
              assignment.assignment_status
            )}`}
          />

          <InfoCard
            icon={MdBadge}
            label="Assigned By"
            value={assignment.assigned_by}
          />

          <div className="sm:col-span-2">
            <InfoCard
              icon={MdNotes}
              label="Remarks"
              value={assignment.remarks}
            />
          </div>

          <InfoCard
            icon={MdCalendarToday}
            label="Created At"
            value={
              assignment.created_at
                ? formatDate(
                    assignment.created_at
                  )
                : "—"
            }
          />

          <InfoCard
            icon={MdCalendarToday}
            label="Updated At"
            value={
              assignment.updated_at
                ? formatDate(
                    assignment.updated_at
                  )
                : "—"
            }
          />
        </div>

        {/* FOOTER */}

        <div className="flex flex-col-reverse gap-3 border-t border-slate-100 px-5 py-5 sm:flex-row sm:justify-end sm:px-8">
          <button
            type="button"
            onClick={onClose}
            className="rounded-xl border border-slate-200 px-5 py-3 text-sm font-semibold text-slate-600 transition-all hover:bg-slate-50 active:scale-95"
          >
            Close
          </button>

          <button
            type="button"
            onClick={onEdit}
            className="flex items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-[#1769ff] to-[#0757e8] px-6 py-3 text-sm font-semibold text-white shadow-lg shadow-blue-100 transition-all hover:-translate-y-0.5 hover:shadow-xl active:scale-95"
          >
            <MdEdit size={18} />
            Edit Assignment
          </button>
        </div>
      </div>
    </div>
  );
};

/* =========================================================
   FORM MODAL
========================================================= */

const AssignmentFormModal = ({
  title,
  subtitle,
  form,
  vehicles,
  drivers,
  assignments,
  currentAssignmentId,
  onChange,
  onSubmit,
  onClose,
  saving,
  submitText,
}) => {
  const selectedVehicle = vehicles.find(
    (vehicle) =>
      vehicle.id === form.vehicle_id
  );

  const selectedDriver = drivers.find(
    (driver) =>
      driver.id === form.driver_id
  );

  const vehicleOptions = vehicles.map(
    (vehicle) => {
      const availability =
        getVehicleAvailability(
          vehicle,
          assignments,
          currentAssignmentId
        );

      return {
        value: vehicle.id,
        label: getVehicleDisplayName(
          vehicle
        ),
        resource: vehicle,
        available: availability.available,
        reason: availability.reason,
      };
    }
  );

  const driverOptions = drivers.map(
    (driver) => {
      const availability =
        getDriverAvailability(
          driver,
          assignments,
          currentAssignmentId
        );

      return {
        value: driver.id,
        label: getDriverDisplayName(
          driver
        ),
        resource: driver,
        available: availability.available,
        reason: availability.reason,
      };
    }
  );

  const selectedVehicleAvailability =
    selectedVehicle
      ? getVehicleAvailability(
          selectedVehicle,
          assignments,
          currentAssignmentId
        )
      : null;

  const selectedDriverAvailability =
    selectedDriver
      ? getDriverAvailability(
          selectedDriver,
          assignments,
          currentAssignmentId
        )
      : null;

  const handleBackdropMouseDown = (
    event
  ) => {
    if (
      event.target === event.currentTarget &&
      !saving
    ) {
      onClose();
    }
  };

  return (
    <div
      className="assignment-modal-backdrop fixed inset-0 z-[70] flex items-center justify-center bg-slate-950/70 p-4 backdrop-blur-md"
      onMouseDown={handleBackdropMouseDown}
    >
      <div
        className="assignment-modal-panel max-h-[94vh] w-full max-w-4xl overflow-y-auto rounded-[2rem] bg-white shadow-2xl"
        onMouseDown={(event) =>
          event.stopPropagation()
        }
      >
        {/* HEADER */}

        <div className="relative overflow-hidden bg-gradient-to-br from-[#0d162d] via-[#12356f] to-[#1769ff] px-6 py-7 text-white sm:px-8">
          <div className="absolute -right-12 -top-16 h-44 w-44 rounded-full bg-white/10" />

          <div className="absolute -bottom-20 left-1/2 h-40 w-40 rounded-full bg-blue-300/10" />

          <button
            type="button"
            onClick={onClose}
            aria-label="Close assignment form"
            className="absolute right-5 top-5 z-20 flex h-10 w-10 items-center justify-center rounded-full bg-white/10 transition-all duration-300 hover:rotate-90 hover:bg-white/20 active:scale-90 disabled:opacity-50"
          >
            <MdClose size={21} />
          </button>

          <div className="relative flex items-center gap-4">
            <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-white/15 shadow-lg backdrop-blur-sm">
              <MdAssignment size={30} />
            </div>

            <div className="min-w-0 pr-10">
              <p className="text-[11px] font-bold uppercase tracking-[0.18em] text-blue-200">
                Assignment Management
              </p>

              <h2 className="mt-1 text-2xl font-bold">
                {title}
              </h2>

              <p className="mt-1 text-sm text-blue-100">
                {subtitle}
              </p>
            </div>
          </div>
        </div>

        {/* FORM */}

        <form onSubmit={onSubmit}>
          <div className="grid gap-5 p-5 sm:grid-cols-2 sm:p-8">
            {/* VEHICLE */}

            <div>
              <ResourceSelect
                label="Vehicle"
                value={form.vehicle_id}
                onChange={(value) =>
                  onChange({
                    target: {
                      name: "vehicle_id",
                      value,
                    },
                  })
                }
                options={vehicleOptions}
                placeholder={
                  vehicles.length
                    ? "Select vehicle"
                    : "No vehicles available"
                }
                required
                type="vehicle"
              />

              {selectedVehicle &&
                selectedVehicleAvailability &&
                !selectedVehicleAvailability.available && (
                  <div className="mt-2 flex items-start gap-2 rounded-xl border border-red-200 bg-red-50 px-3 py-2.5 text-xs font-semibold text-red-600">
                    <MdError
                      size={17}
                      className="mt-0.5 shrink-0"
                    />

                    <span>
                      {selectedVehicleAvailability.reason}
                    </span>
                  </div>
                )}
            </div>

            {/* DRIVER */}

            <div>
              <ResourceSelect
                label="Driver"
                value={form.driver_id}
                onChange={(value) =>
                  onChange({
                    target: {
                      name: "driver_id",
                      value,
                    },
                  })
                }
                options={driverOptions}
                placeholder={
                  drivers.length
                    ? "Select driver"
                    : "No drivers available"
                }
                required
                type="driver"
              />

              {selectedDriver &&
                selectedDriverAvailability &&
                !selectedDriverAvailability.available && (
                  <div className="mt-2 flex items-start gap-2 rounded-xl border border-red-200 bg-red-50 px-3 py-2.5 text-xs font-semibold text-red-600">
                    <MdError
                      size={17}
                      className="mt-0.5 shrink-0"
                    />

                    <span>
                      {selectedDriverAvailability.reason}
                    </span>
                  </div>
                )}
            </div>

            <FormInput
              label="Assigned Date"
              name="assigned_date"
              type="date"
              value={form.assigned_date}
              onChange={onChange}
            />

            <FormInput
              label="Unassigned Date"
              name="unassigned_date"
              type="date"
              value={form.unassigned_date}
              onChange={onChange}
            />

            <FormSelect
              label="Assignment Status"
              name="assignment_status"
              value={form.assignment_status}
              onChange={onChange}
              options={STATUS_OPTIONS.map(
                (status) => ({
                  value: status,
                  label: formatStatus(status),
                })
              )}
              placeholder="Select assignment status"
              required
            />

            <FormInput
              label="Assigned By"
              name="assigned_by"
              type="text"
              value={form.assigned_by}
              onChange={onChange}
              placeholder="Enter assigned-by UUID"
            />

            <div className="sm:col-span-2">
              <label className="mb-2 block text-sm font-semibold text-slate-700">
                Remarks
              </label>

              <textarea
                name="remarks"
                value={form.remarks}
                onChange={onChange}
                rows={4}
                placeholder="Enter assignment remarks"
                className="w-full resize-none rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm text-slate-700 outline-none transition-all duration-200 placeholder:text-slate-400 focus:-translate-y-0.5 focus:border-blue-400 focus:bg-white focus:ring-4 focus:ring-blue-100"
              />
            </div>
          </div>

          {/* PREVIEW */}

          <div className="mx-5 mb-5 overflow-hidden rounded-2xl border border-blue-100 bg-gradient-to-r from-blue-50 to-indigo-50 p-4 sm:mx-8">
            <div className="mb-3 flex items-center gap-2">
              <MdSwapHoriz
                className="text-blue-600"
                size={22}
              />

              <p className="text-[11px] font-bold uppercase tracking-wider text-blue-500">
                Assignment Preview
              </p>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              {/* VEHICLE PREVIEW */}

              <div className="flex items-center gap-3">
                <VehicleLogo
                  vehicle={selectedVehicle}
                />

                <div className="min-w-0">
                  <p className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                    Vehicle
                  </p>

                  <p className="truncate font-bold text-slate-800">
                    {selectedVehicle
                      ? getVehicleDisplayName(
                          selectedVehicle
                        )
                      : "Select a vehicle"}
                  </p>

                  {selectedVehicle?.brand && (
                    <p className="truncate text-xs text-slate-400">
                      {selectedVehicle.brand}
                    </p>
                  )}
                </div>
              </div>

              {/* DRIVER PREVIEW */}

              <div className="flex items-center gap-3">
                <DriverAvatar
                  driver={selectedDriver}
                />

                <div className="min-w-0">
                  <p className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                    Driver
                  </p>

                  <p className="truncate font-bold text-slate-800">
                    {selectedDriver
                      ? getDriverDisplayName(
                          selectedDriver
                        )
                      : "Select a driver"}
                  </p>
                </div>
              </div>
            </div>

            <div className="mt-4 flex items-center justify-between gap-3 border-t border-blue-100 pt-3">
              <div>
                <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
                  Status
                </p>

                <span
                  className={`mt-1 inline-flex items-center gap-2 rounded-full border px-3 py-1.5 text-xs font-bold ${getStatusClass(
                    form.assignment_status
                  )}`}
                >
                  <span
                    className={`h-2 w-2 rounded-full ${getStatusDot(
                      form.assignment_status
                    )}`}
                  />

                  {formatStatus(
                    form.assignment_status
                  )}
                </span>
              </div>

              <MdAssignment
                size={42}
                className="text-blue-100"
              />
            </div>
          </div>

          {/* ERROR INSIDE FORM */}

          {/* FOOTER */}

          <div className="flex flex-col-reverse gap-3 border-t border-slate-100 px-5 py-5 sm:flex-row sm:justify-end sm:px-8">
            <button
              type="button"
              onClick={onClose}
              disabled={saving}
              className="rounded-xl border border-slate-200 px-5 py-3 text-sm font-semibold text-slate-600 transition-all hover:bg-slate-50 active:scale-95 disabled:cursor-not-allowed disabled:opacity-50"
            >
              Cancel
            </button>

            <button
              type="submit"
              disabled={
                saving ||
                !form.vehicle_id ||
                !form.driver_id
              }
              className="flex items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-[#1769ff] to-[#0757e8] px-6 py-3 text-sm font-semibold text-white shadow-lg shadow-blue-100 transition-all hover:-translate-y-0.5 hover:shadow-xl active:scale-95 disabled:cursor-not-allowed disabled:opacity-60"
            >
              {saving ? (
                <>
                  <span className="h-4 w-4 animate-spin rounded-full border-2 border-white/30 border-t-white" />
                  Saving...
                </>
              ) : (
                <>
                  <MdCheckCircle size={18} />
                  {submitText}
                </>
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

/* =========================================================
   DELETE MODAL
========================================================= */

const DeleteAssignmentModal = ({
  assignment,
  saving,
  onCancel,
  onDelete,
}) => {
  const vehicle = assignment?.vehicle;
  const driver = assignment?.driver;

  const handleBackdropMouseDown = (
    event
  ) => {
    if (
      event.target === event.currentTarget &&
      !saving
    ) {
      onCancel();
    }
  };

  return (
    <div
      className="assignment-modal-backdrop fixed inset-0 z-[80] flex items-center justify-center bg-slate-950/70 p-4 backdrop-blur-md"
      onMouseDown={handleBackdropMouseDown}
    >
      <div
        className="assignment-modal-panel w-full max-w-md overflow-hidden rounded-[2rem] bg-white shadow-2xl"
        onMouseDown={(event) =>
          event.stopPropagation()
        }
      >
        {/* HEADER */}

        <div className="relative overflow-hidden bg-gradient-to-br from-red-500 to-red-700 px-7 py-7 text-white">
          <div className="absolute -right-10 -top-10 h-40 w-40 rounded-full bg-white/10" />

          <button
            type="button"
            onClick={onCancel}
            disabled={saving}
            aria-label="Close delete dialog"
            className="absolute right-5 top-5 z-20 flex h-10 w-10 items-center justify-center rounded-full bg-white/10 transition-all duration-300 hover:rotate-90 hover:bg-white/20 active:scale-90 disabled:opacity-50"
          >
            <MdClose size={21} />
          </button>

          <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-white/20">
            <MdDelete size={30} />
          </div>

          <h2 className="mt-5 text-2xl font-bold">
            Delete Assignment?
          </h2>

          <p className="mt-2 text-sm leading-6 text-red-100">
            This action permanently removes this vehicle assignment from your database.
          </p>
        </div>

        {/* BODY */}

        <div className="p-7">
          <div className="space-y-3 rounded-2xl border border-slate-200 bg-slate-50 p-4">
            <div className="flex items-center gap-3">
              <VehicleLogo
                vehicle={vehicle}
              />

              <div className="min-w-0">
                <p className="text-xs font-bold uppercase tracking-wider text-slate-400">
                  Vehicle
                </p>

                <p className="truncate font-bold text-slate-800">
                  {displayValue(
                    vehicle?.vehicle_number
                  )}
                </p>

                <p className="truncate text-sm text-slate-500">
                  {displayValue(
                    vehicle?.vehicle_name
                  )}
                </p>
              </div>
            </div>

            <div className="h-px bg-slate-200" />

            <div className="flex items-center gap-3">
              <DriverAvatar driver={driver} />

              <div className="min-w-0">
                <p className="text-xs font-bold uppercase tracking-wider text-slate-400">
                  Driver
                </p>

                <p className="truncate font-bold text-slate-800">
                  {displayValue(
                    driver?.driver_name
                  )}
                </p>
              </div>
            </div>
          </div>

          <div className="mt-5 flex gap-3 rounded-2xl border border-red-200 bg-red-50 p-4 text-sm leading-6 text-red-700">
            <MdWarning
              size={22}
              className="mt-0.5 shrink-0"
            />

            <p>
              <strong>
                Permanent deletion:
              </strong>{" "}
              This assignment record will be deleted from the{" "}
              <strong>
                vehicle_assignments
              </strong>{" "}
              table.
            </p>
          </div>

          <div className="mt-6 flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
            <button
              type="button"
              onClick={onCancel}
              disabled={saving}
              className="rounded-xl border border-slate-200 px-5 py-3 text-sm font-semibold text-slate-600 transition-all hover:bg-slate-50 active:scale-95 disabled:opacity-50"
            >
              Cancel
            </button>

            <button
              type="button"
              onClick={onDelete}
              disabled={saving}
              className="flex items-center justify-center gap-2 rounded-xl bg-red-600 px-5 py-3 text-sm font-semibold text-white shadow-lg shadow-red-100 transition-all hover:bg-red-700 active:scale-95 disabled:cursor-not-allowed disabled:opacity-60"
            >
              {saving ? (
                <>
                  <span className="h-4 w-4 animate-spin rounded-full border-2 border-white/30 border-t-white" />
                  Deleting...
                </>
              ) : (
                <>
                  <MdDelete size={18} />
                  Delete Assignment
                </>
              )}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

/* =========================================================
   MAIN COMPONENT
========================================================= */

const VehicleAssignments = () => {
  const [assignments, setAssignments] =
    useState([]);

  const [vehicles, setVehicles] =
    useState([]);

  const [drivers, setDrivers] =
    useState([]);

  const [loading, setLoading] =
    useState(true);

  const [saving, setSaving] =
    useState(false);

  const [search, setSearch] =
    useState("");

  const [statusFilter, setStatusFilter] =
    useState("all");

  const [rowsPerPage, setRowsPerPage] =
    useState(10);

  const [currentPage, setCurrentPage] =
    useState(1);

  const [
    selectedAssignment,
    setSelectedAssignment,
  ] = useState(null);

  const [
    showViewModal,
    setShowViewModal,
  ] = useState(false);

  const [
    showEditModal,
    setShowEditModal,
  ] = useState(false);

  const [
    showAddModal,
    setShowAddModal,
  ] = useState(false);

  const [
    showDeleteModal,
    setShowDeleteModal,
  ] = useState(false);

  const [form, setForm] =
    useState(EMPTY_FORM);

  const [errorMessage, setErrorMessage] =
    useState("");

  const [successMessage, setSuccessMessage] =
    useState("");

  /* =======================================================
     FETCH ALL DATA

     Fetch separately instead of embedded joins.
  ======================================================= */

  const fetchAssignments = async () => {
    try {
      setLoading(true);
      setErrorMessage("");

      const [
        {
          data: assignmentData,
          error: assignmentError,
        },
        {
          data: vehicleData,
          error: vehicleError,
        },
        {
          data: driverData,
          error: driverError,
        },
      ] = await Promise.all([
        supabase
          .from("vehicle_assignments")
          .select(
            "id,vehicle_id,driver_id,assigned_date,unassigned_date,assignment_status,assigned_by,remarks,created_at,updated_at"
          )
          .order("assigned_date", {
            ascending: false,
            nullsFirst: false,
          }),

        supabase
          .from("vehicle")
          .select(
            "id,vehicle_number,vehicle_name,brand,model,vehicle_type,fuel_type,status,driver_id"
          )
          .order("vehicle_number", {
            ascending: true,
          }),

        supabase
          .from("drivers")
          .select(
            "id,driver_name,phone,license_number,license_expiry,joining_date,adress,status"
          )
          .order("driver_name", {
            ascending: true,
          }),
      ]);

      if (assignmentError) {
        throw assignmentError;
      }

      if (vehicleError) {
        throw vehicleError;
      }

      if (driverError) {
        throw driverError;
      }

      const vehicleMap = new Map(
        (vehicleData || []).map(
          (vehicle) => [
            vehicle.id,
            vehicle,
          ]
        )
      );

      const driverMap = new Map(
        (driverData || []).map(
          (driver) => [
            driver.id,
            driver,
          ]
        )
      );

      const normalizedAssignments =
        (assignmentData || []).map(
          (assignment) => ({
            ...assignment,

            vehicle:
              vehicleMap.get(
                assignment.vehicle_id
              ) || null,

            driver:
              driverMap.get(
                assignment.driver_id
              ) || null,
          })
        );

      setVehicles(vehicleData || []);
      setDrivers(driverData || []);
      setAssignments(
        normalizedAssignments
      );
    } catch (error) {
      console.error(
        "SUPABASE VEHICLE ASSIGNMENT ERROR:",
        error
      );

      setErrorMessage(
        error?.message ||
          "Unable to load vehicle assignments."
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchAssignments();
  }, []);

  /* =======================================================
     COUNTS
  ======================================================= */

  const counts = useMemo(() => {
    const active =
      assignments.filter(
        (assignment) =>
          normalizeStatus(
            assignment.assignment_status
          ) === "active"
      ).length;

    const completed =
      assignments.filter(
        (assignment) =>
          normalizeStatus(
            assignment.assignment_status
          ) === "completed"
      ).length;

    const pending =
      assignments.filter(
        (assignment) =>
          normalizeStatus(
            assignment.assignment_status
          ) === "pending"
      ).length;

    const cancelled =
      assignments.filter(
        (assignment) =>
          normalizeStatus(
            assignment.assignment_status
          ) === "cancelled"
      ).length;

    return {
      total: assignments.length,
      active,
      completed,
      pending,
      cancelled,
    };
  }, [assignments]);

  /* =======================================================
     SEARCH + FILTER
  ======================================================= */

  const filteredAssignments = useMemo(() => {
    const query =
      search.trim().toLowerCase();

    return assignments.filter(
      (assignment) => {
        const vehicle =
          assignment.vehicle;

        const driver =
          assignment.driver;

        const searchable = [
          assignment.id,
          assignment.vehicle_id,
          assignment.driver_id,
          assignment.assigned_date,
          assignment.unassigned_date,
          assignment.assignment_status,
          assignment.assigned_by,
          assignment.remarks,

          vehicle?.vehicle_number,
          vehicle?.vehicle_name,
          vehicle?.brand,
          vehicle?.model,

          driver?.driver_name,
          driver?.phone,
          driver?.license_number,
        ]
          .filter(Boolean)
          .join(" ")
          .toLowerCase();

        const matchesSearch =
          !query ||
          searchable.includes(query);

        const matchesStatus =
          statusFilter === "all" ||
          normalizeStatus(
            assignment.assignment_status
          ) ===
            normalizeStatus(
              statusFilter
            );

        return (
          matchesSearch &&
          matchesStatus
        );
      }
    );
  }, [
    assignments,
    search,
    statusFilter,
  ]);

  /* =======================================================
     PAGINATION
  ======================================================= */

  const totalPages = Math.max(
    1,
    Math.ceil(
      filteredAssignments.length /
        rowsPerPage
    )
  );

  const safeCurrentPage = Math.min(
    currentPage,
    totalPages
  );

  const startIndex =
    (safeCurrentPage - 1) *
    rowsPerPage;

  const displayedAssignments =
    filteredAssignments.slice(
      startIndex,
      startIndex + rowsPerPage
    );

  useEffect(() => {
    setCurrentPage(1);
  }, [
    search,
    statusFilter,
    rowsPerPage,
  ]);

  /* =======================================================
     SUCCESS
  ======================================================= */

  const showSuccess = (message) => {
    setSuccessMessage(message);

    window.setTimeout(() => {
      setSuccessMessage("");
    }, 3000);
  };

  /* =======================================================
     CLOSE ALL MODALS
  ======================================================= */

  const closeAllModals = () => {
    if (saving) {
      return;
    }

    setShowViewModal(false);
    setShowEditModal(false);
    setShowAddModal(false);
    setShowDeleteModal(false);

    setSelectedAssignment(null);

    setForm(EMPTY_FORM);

    setErrorMessage("");
  };

  /* =======================================================
     ESCAPE KEY
  ======================================================= */

  useEffect(() => {
    const handleEscape = (event) => {
      if (
        event.key === "Escape" &&
        !saving
      ) {
        closeAllModals();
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
  }, [saving]);

  /* =======================================================
     VIEW
  ======================================================= */

  const handleView = (assignment) => {
    setSelectedAssignment(
      assignment
    );

    setErrorMessage("");

    setShowViewModal(true);
  };

  /* =======================================================
     ADD
  ======================================================= */

  const handleOpenAdd = () => {
    setSelectedAssignment(null);

    setForm({
      ...EMPTY_FORM,
      assigned_date: getToday(),
      assignment_status: "active",
    });

    setErrorMessage("");

    setShowAddModal(true);
  };

  /* =======================================================
     EDIT
  ======================================================= */

  const handleEdit = (assignment) => {
    setSelectedAssignment(
      assignment
    );

    setForm({
      vehicle_id:
        assignment.vehicle_id || "",

      driver_id:
        assignment.driver_id || "",

      assigned_date:
        normalizeDateOnly(
          assignment.assigned_date
        ),

      unassigned_date:
        normalizeDateOnly(
          assignment.unassigned_date
        ),

      assignment_status:
        assignment.assignment_status ||
        "active",

      assigned_by:
        assignment.assigned_by || "",

      remarks:
        assignment.remarks || "",
    });

    setErrorMessage("");

    setShowViewModal(false);

    setShowEditModal(true);
  };

  /* =======================================================
     FORM CHANGE
  ======================================================= */

  const handleFormChange = (event) => {
    const {
      name,
      value,
    } = event.target;

    setForm((previous) => ({
      ...previous,
      [name]: value,
    }));

    if (errorMessage) {
      setErrorMessage("");
    }
  };

  /* =======================================================
     BUILD PAYLOAD
  ======================================================= */

  const buildPayload = () => ({
    vehicle_id: form.vehicle_id,

    driver_id:
      form.driver_id || null,

    assigned_date:
      form.assigned_date || null,

    unassigned_date:
      form.unassigned_date || null,

    assignment_status:
      form.assignment_status ||
      "active",

    assigned_by:
      String(form.assigned_by || "").trim() || null,

    remarks:
      form.remarks.trim() || null,

    updated_at:
      new Date().toISOString(),
  });

  /* =======================================================
     VALIDATE RESOURCE AVAILABILITY
  ======================================================= */

  const validateResourceAvailability =
    () => {
      if (!form.vehicle_id) {
        return "Vehicle is required.";
      }

      if (!form.driver_id) {
        return "Driver is required.";
      }

      const selectedVehicle =
        vehicles.find(
          (vehicle) =>
            vehicle.id ===
            form.vehicle_id
        );

      const selectedDriver =
        drivers.find(
          (driver) =>
            driver.id ===
            form.driver_id
        );

      const vehicleAvailability =
        getVehicleAvailability(
          selectedVehicle,
          assignments,
          selectedAssignment?.id ||
            null
        );

      if (
        !vehicleAvailability.available
      ) {
        return `Vehicle cannot be assigned: ${vehicleAvailability.reason}`;
      }

      const driverAvailability =
        getDriverAvailability(
          selectedDriver,
          assignments,
          selectedAssignment?.id ||
            null
        );

      if (
        !driverAvailability.available
      ) {
        return `Driver cannot be assigned: ${driverAvailability.reason}`;
      }

      return "";
    };

  /* =======================================================
     VALIDATE FORM
  ======================================================= */

  const validateForm = () => {
    const resourceError =
      validateResourceAvailability();

    if (resourceError) {
      return resourceError;
    }

    if (
      form.assigned_date &&
      form.unassigned_date &&
      form.unassigned_date <
        form.assigned_date
    ) {
      return "Unassigned date cannot be earlier than assigned date.";
    }

    if (!form.assignment_status) {
      return "Assignment status is required.";
    }

    return "";
  };

  /* =======================================================
     ADD ASSIGNMENT
  ======================================================= */

  const handleAddAssignment = async (
    event
  ) => {
    event.preventDefault();

    const validationError =
      validateForm();

    if (validationError) {
      setErrorMessage(
        validationError
      );

      return;
    }

    try {
      setSaving(true);
      setErrorMessage("");

      const payload =
        buildPayload();

      const {
        data,
        error,
      } = await supabase
        .from("vehicle_assignments")
        .insert([payload])
        .select(
          "id,vehicle_id,driver_id,assigned_date,unassigned_date,assignment_status,assigned_by,remarks,created_at,updated_at"
        )
        .single();

      if (error) {
        throw error;
      }

      if (!data) {
        throw new Error(
          "Assignment was not returned after insertion."
        );
      }

      setShowAddModal(false);

      setForm(EMPTY_FORM);

      await fetchAssignments();

      showSuccess(
        "Vehicle assignment added successfully."
      );
    } catch (error) {
      console.error(
        "ADD VEHICLE ASSIGNMENT ERROR:",
        error
      );

      setErrorMessage(
        error?.message ||
          "Unable to add vehicle assignment."
      );
    } finally {
      setSaving(false);
    }
  };

  /* =======================================================
     UPDATE ASSIGNMENT
  ======================================================= */

  const handleUpdateAssignment =
    async (event) => {
      event.preventDefault();

      const validationError =
        validateForm();

      if (validationError) {
        setErrorMessage(
          validationError
        );

        return;
      }

      if (!selectedAssignment?.id) {
        setErrorMessage(
          "Vehicle assignment ID is missing."
        );

        return;
      }

      try {
        setSaving(true);
        setErrorMessage("");

        const payload =
          buildPayload();

        const {
          error,
        } = await supabase
          .from("vehicle_assignments")
          .update(payload)
          .eq(
            "id",
            selectedAssignment.id
          );

        if (error) {
          throw error;
        }

        setShowEditModal(false);

        setSelectedAssignment(
          null
        );

        setForm(EMPTY_FORM);

        await fetchAssignments();

        showSuccess(
          "Vehicle assignment updated successfully."
        );
      } catch (error) {
        console.error(
          "UPDATE VEHICLE ASSIGNMENT ERROR:",
          error
        );

        setErrorMessage(
          error?.message ||
            "Unable to update vehicle assignment."
        );
      } finally {
        setSaving(false);
      }
    };

  /* =======================================================
     DELETE
  ======================================================= */

  const handleDeleteAssignment =
    async () => {
      if (!selectedAssignment?.id) {
        setErrorMessage(
          "Vehicle assignment ID is missing."
        );

        return;
      }

      try {
        setSaving(true);
        setErrorMessage("");

        const {
          error,
        } = await supabase
          .from("vehicle_assignments")
          .delete()
          .eq(
            "id",
            selectedAssignment.id
          );

        if (error) {
          throw error;
        }

        setAssignments(
          (previous) =>
            previous.filter(
              (assignment) =>
                assignment.id !==
                selectedAssignment.id
            )
        );

        setShowDeleteModal(false);

        setSelectedAssignment(
          null
        );

        showSuccess(
          "Vehicle assignment deleted successfully."
        );
      } catch (error) {
        console.error(
          "DELETE VEHICLE ASSIGNMENT ERROR:",
          error
        );

        setErrorMessage(
          error?.message ||
            "Unable to delete vehicle assignment."
        );
      } finally {
        setSaving(false);
      }
    };

  /* =======================================================
     RENDER
  ======================================================= */

  return (
    <div className="min-h-screen bg-[#f5f8fc] p-4 md:p-6">
      {/* HEADER */}

      <div className="mb-6 flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
        <div>
          <div className="flex items-center gap-3">
            <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-gradient-to-br from-blue-500 to-blue-700 text-white shadow-lg shadow-blue-200">
              <MdAssignment
                size={27}
              />
            </div>

            <div>
              <h1 className="text-2xl font-bold tracking-tight text-[#0d1b3e] md:text-3xl">
                Vehicle Assignment
              </h1>

              <p className="mt-1 text-sm text-slate-500">
                Manage vehicle and driver assignments
              </p>
            </div>
          </div>
        </div>

        <button
          type="button"
          onClick={handleOpenAdd}
          className="group flex items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-[#1769ff] to-[#0757e8] px-5 py-3.5 text-sm font-bold text-white shadow-lg shadow-blue-200 transition-all duration-300 hover:-translate-y-1 hover:shadow-xl active:scale-95"
        >
          <MdAdd
            size={22}
            className="transition-transform duration-300 group-hover:rotate-90"
          />

          Add Assignment
        </button>
      </div>

      {/* ERROR */}

      {errorMessage && (
        <div className="mb-5 flex items-start gap-3 rounded-2xl border border-red-200 bg-red-50 p-4 text-red-700 shadow-sm animate-[fadeUp_0.3s_ease-out]">
          <MdError
            size={22}
            className="mt-0.5 shrink-0"
          />

          <div className="min-w-0 flex-1">
            <p className="font-semibold">
              Something went wrong
            </p>

            <p className="mt-1 break-words text-sm">
              {errorMessage}
            </p>
          </div>

          <button
            type="button"
            onClick={() =>
              setErrorMessage("")
            }
            className="rounded-lg p-1 transition-colors hover:bg-red-100"
            aria-label="Close error"
          >
            <MdClose size={20} />
          </button>
        </div>
      )}

      {/* SUCCESS */}

      {successMessage && (
        <div className="mb-5 flex items-center gap-3 rounded-2xl border border-green-200 bg-green-50 p-4 text-green-700 shadow-sm animate-[fadeUp_0.3s_ease-out]">
          <MdCheckCircle size={22} />

          <p className="font-semibold">
            {successMessage}
          </p>
        </div>
      )}

      {/* DASHBOARD CARDS */}

      <div className="mb-6 grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <DashboardCard
          title="Total Assignments"
          value={counts.total}
          subtitle="All assignment records"
          icon={MdAssignment}
          iconClass="bg-blue-100 text-blue-600"
          onClick={() =>
            setStatusFilter("all")
          }
        />

        <DashboardCard
          title="Active"
          value={counts.active}
          subtitle="Currently assigned"
          icon={MdCheckCircle}
          iconClass="bg-green-100 text-green-600"
          onClick={() =>
            setStatusFilter("active")
          }
        />

        <DashboardCard
          title="Completed"
          value={counts.completed}
          subtitle="Completed assignments"
          icon={MdEventAvailable}
          iconClass="bg-indigo-100 text-indigo-600"
          onClick={() =>
            setStatusFilter("completed")
          }
        />

        <DashboardCard
          title="Pending"
          value={counts.pending}
          subtitle="Pending assignments"
          icon={MdWarning}
          iconClass="bg-yellow-100 text-yellow-600"
          onClick={() =>
            setStatusFilter("pending")
          }
        />
      </div>

      {/* FILTER BAR */}

      <div className="mb-5 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
        <div className="flex flex-col gap-3 xl:flex-row xl:items-center">
          {/* SEARCH */}

          <div className="relative flex-1">
            <MdSearch
              size={22}
              className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-slate-400"
            />

            <input
              type="text"
              value={search}
              onChange={(event) =>
                setSearch(
                  event.target.value
                )
              }
              placeholder="Search vehicle, driver, status, remarks..."
              className="h-12 w-full rounded-xl border border-slate-200 bg-slate-50 pl-11 pr-11 text-sm text-slate-700 outline-none transition-all focus:border-blue-400 focus:bg-white focus:ring-4 focus:ring-blue-100"
            />

            {search && (
              <button
                type="button"
                onClick={() =>
                  setSearch("")
                }
                className="absolute right-3 top-1/2 -translate-y-1/2 rounded-lg p-1 text-slate-400 transition-colors hover:bg-slate-100 hover:text-slate-600"
                aria-label="Clear search"
              >
                <MdClear size={20} />
              </button>
            )}
          </div>

          {/* STATUS */}

          <div className="relative min-w-[190px]">
            <MdFilterList
              size={20}
              className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
            />

            <select
              value={statusFilter}
              onChange={(event) =>
                setStatusFilter(
                  event.target.value
                )
              }
              className="h-12 w-full appearance-none rounded-xl border border-slate-200 bg-slate-50 pl-10 pr-10 text-sm font-medium text-slate-700 outline-none transition-all focus:border-blue-400 focus:bg-white focus:ring-4 focus:ring-blue-100"
            >
              <option value="all">
                All Status
              </option>

              {STATUS_OPTIONS.map(
                (status) => (
                  <option
                    key={status}
                    value={status}
                  >
                    {formatStatus(status)}
                  </option>
                )
              )}
            </select>

            <MdExpandMore
              size={22}
              className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-slate-400"
            />
          </div>

          {/* ROWS */}

          <div className="relative min-w-[150px]">
            <select
              value={rowsPerPage}
              onChange={(event) =>
                setRowsPerPage(
                  Number(
                    event.target.value
                  )
                )
              }
              className="h-12 w-full appearance-none rounded-xl border border-slate-200 bg-slate-50 px-4 pr-10 text-sm font-medium text-slate-700 outline-none transition-all focus:border-blue-400 focus:bg-white focus:ring-4 focus:ring-blue-100"
            >
              <option value={5}>
                5 rows
              </option>

              <option value={10}>
                10 rows
              </option>

              <option value={20}>
                20 rows
              </option>

              <option value={50}>
                50 rows
              </option>
            </select>

            <MdExpandMore
              size={22}
              className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-slate-400"
            />
          </div>

          {/* REFRESH */}

          <button
            type="button"
            onClick={fetchAssignments}
            disabled={loading}
            title="Refresh assignments"
            className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl border border-slate-200 bg-slate-50 text-slate-600 transition-all hover:-translate-y-0.5 hover:bg-white hover:text-blue-600 hover:shadow-md disabled:cursor-not-allowed disabled:opacity-50"
          >
            <MdRefresh
              size={22}
              className={
                loading
                  ? "animate-spin"
                  : ""
              }
            />
          </button>
        </div>
      </div>

      {/* TABLE */}

      <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[1100px]">
            <thead>
              <tr className="bg-gradient-to-r from-[#0d162d] via-[#12244a] to-[#173c80] text-left text-sm text-white">
                <th className="px-5 py-4 font-semibold">
                  Vehicle
                </th>

                <th className="px-5 py-4 font-semibold">
                  Driver
                </th>

                <th className="px-5 py-4 font-semibold">
                  Assigned Date
                </th>

                <th className="px-5 py-4 font-semibold">
                  Unassigned Date
                </th>

                <th className="px-5 py-4 font-semibold">
                  Status
                </th>

                <th className="px-5 py-4 font-semibold">
                  Remarks
                </th>

                <th className="px-5 py-4 text-center font-semibold">
                  Actions
                </th>
              </tr>
            </thead>

            <tbody>
              {loading ? (
                <tr>
                  <td
                    colSpan={7}
                    className="px-5 py-24 text-center"
                  >
                    <div className="flex flex-col items-center">
                      <div className="relative h-14 w-14">
                        <div className="absolute inset-0 rounded-full border-4 border-blue-100" />

                        <div className="absolute inset-0 animate-spin rounded-full border-4 border-transparent border-t-blue-600" />
                      </div>

                      <p className="mt-5 text-sm font-medium text-slate-500">
                        Loading vehicle assignments...
                      </p>
                    </div>
                  </td>
                </tr>
              ) : displayedAssignments.length ===
                0 ? (
                <tr>
                  <td
                    colSpan={7}
                    className="px-5 py-24 text-center"
                  >
                    <div className="mx-auto flex h-20 w-20 items-center justify-center rounded-3xl bg-blue-50 text-blue-500">
                      <MdAssignment
                        size={42}
                      />
                    </div>

                    <p className="mt-4 font-semibold text-slate-700">
                      No vehicle assignments found
                    </p>

                    <p className="mt-1 text-sm text-slate-400">
                      Try changing your search or filter.
                    </p>
                  </td>
                </tr>
              ) : (
                displayedAssignments.map(
                  (
                    assignment,
                    index
                  ) => {
                    const vehicle =
                      assignment.vehicle;

                    const driver =
                      assignment.driver;

                    return (
                      <tr
                        key={
                          assignment.id ||
                          `assignment-${index}`
                        }
                        className="group border-t border-slate-100 transition-colors duration-200 hover:bg-blue-50/40"
                      >
                        {/* VEHICLE */}

                        <td className="px-5 py-4">
                          <div className="flex items-center gap-3">
                            <VehicleLogo
                              vehicle={vehicle}
                            />

                            <div className="min-w-0">
                              <p className="truncate font-semibold text-slate-700">
                                {displayValue(
                                  vehicle?.vehicle_number
                                )}
                              </p>

                              <p className="truncate text-xs text-slate-400">
                                {displayValue(
                                  vehicle?.vehicle_name
                                )}
                              </p>
                            </div>
                          </div>
                        </td>

                        {/* DRIVER */}

                        <td className="px-5 py-4">
                          <div className="flex items-center gap-3">
                            <DriverAvatar
                              driver={
                                driver
                              }
                            />

                            <div className="min-w-0">
                              <p className="truncate font-semibold text-slate-700">
                                {displayValue(
                                  driver?.driver_name
                                )}
                              </p>

                              <p className="truncate text-xs text-slate-400">
                                {displayValue(
                                  driver?.phone
                                )}
                              </p>
                            </div>
                          </div>
                        </td>

                        {/* ASSIGNED DATE */}

                        <td className="px-5 py-4">
                          <div className="flex items-center gap-2 text-sm text-slate-600">
                            <MdCalendarToday
                              className="text-slate-400"
                              size={17}
                            />

                            {formatDate(
                              assignment.assigned_date
                            )}
                          </div>
                        </td>

                        {/* UNASSIGNED DATE */}

                        <td className="px-5 py-4">
                          <div className="flex items-center gap-2 text-sm text-slate-600">
                            <MdEventBusy
                              className="text-slate-400"
                              size={18}
                            />

                            {formatDate(
                              assignment.unassigned_date
                            )}
                          </div>
                        </td>

                        {/* STATUS */}

                        <td className="px-5 py-4">
                          <span
                            className={`inline-flex items-center gap-2 rounded-full border px-3 py-1.5 text-xs font-bold ${getStatusClass(
                              assignment.assignment_status
                            )}`}
                          >
                            <span
                              className={`h-2 w-2 rounded-full ${getStatusDot(
                                assignment.assignment_status
                              )}`}
                            />

                            {formatStatus(
                              assignment.assignment_status
                            )}
                          </span>
                        </td>

                        {/* REMARKS */}

                        <td className="max-w-[230px] px-5 py-4">
                          <p
                            className="truncate text-sm text-slate-500"
                            title={
                              assignment.remarks ||
                              ""
                            }
                          >
                            {displayValue(
                              assignment.remarks
                            )}
                          </p>
                        </td>

                        {/* ACTIONS */}

                        <td className="px-5 py-4">
                          <div className="flex items-center justify-center gap-2">
                            {/* VIEW */}

                            <button
                              type="button"
                              title="View assignment"
                              onClick={() =>
                                handleView(
                                  assignment
                                )
                              }
                              className="flex h-10 w-10 items-center justify-center rounded-xl bg-blue-50 text-blue-600 transition-all duration-200 hover:-translate-y-1 hover:bg-blue-100 hover:shadow-md active:scale-90"
                            >
                              <MdVisibility
                                size={20}
                              />
                            </button>

                            {/* EDIT */}

                            <button
                              type="button"
                              title="Edit assignment"
                              onClick={() =>
                                handleEdit(
                                  assignment
                                )
                              }
                              className="flex h-10 w-10 items-center justify-center rounded-xl bg-yellow-50 text-yellow-600 transition-all duration-200 hover:-translate-y-1 hover:bg-yellow-100 hover:shadow-md active:scale-90"
                            >
                              <MdEdit
                                size={19}
                              />
                            </button>

                            {/* DELETE */}

                            <button
                              type="button"
                              title="Delete assignment"
                              onClick={() => {
                                setSelectedAssignment(
                                  assignment
                                );

                                setErrorMessage(
                                  ""
                                );

                                setShowDeleteModal(
                                  true
                                );
                              }}
                              className="flex h-10 w-10 items-center justify-center rounded-xl bg-red-50 text-red-600 transition-all duration-200 hover:-translate-y-1 hover:bg-red-100 hover:shadow-md active:scale-90"
                            >
                              <MdDelete
                                size={19}
                              />
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  }
                )
              )}
            </tbody>
          </table>
        </div>

        {/* PAGINATION */}

        {!loading &&
          filteredAssignments.length >
            0 && (
            <div className="flex flex-col gap-4 border-t border-slate-100 px-5 py-4 sm:flex-row sm:items-center sm:justify-between">
              <p className="text-sm text-slate-500">
                Showing{" "}
                <span className="font-semibold text-slate-700">
                  {startIndex + 1}
                </span>{" "}
                to{" "}
                <span className="font-semibold text-slate-700">
                  {Math.min(
                    startIndex +
                      rowsPerPage,
                    filteredAssignments.length
                  )}
                </span>{" "}
                of{" "}
                <span className="font-semibold text-slate-700">
                  {
                    filteredAssignments.length
                  }
                </span>
              </p>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  disabled={
                    safeCurrentPage ===
                    1
                  }
                  onClick={() =>
                    setCurrentPage(
                      (page) =>
                        Math.max(
                          1,
                          page - 1
                        )
                    )
                  }
                  className="rounded-xl border border-slate-200 px-4 py-2 text-sm font-medium text-slate-600 transition-all hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-40"
                >
                  Previous
                </button>

                <div className="rounded-xl bg-blue-600 px-4 py-2 text-sm font-semibold text-white shadow-md">
                  {safeCurrentPage} /{" "}
                  {totalPages}
                </div>

                <button
                  type="button"
                  disabled={
                    safeCurrentPage ===
                    totalPages
                  }
                  onClick={() =>
                    setCurrentPage(
                      (page) =>
                        Math.min(
                          totalPages,
                          page + 1
                        )
                    )
                  }
                  className="rounded-xl border border-slate-200 px-4 py-2 text-sm font-medium text-slate-600 transition-all hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-40"
                >
                  Next
                </button>
              </div>
            </div>
          )}
      </div>

      {/* =====================================================
          VIEW MODAL
      ===================================================== */}

      {showViewModal &&
        selectedAssignment && (
          <AssignmentViewModal
            assignment={
              selectedAssignment
            }
            onClose={() => {
              if (!saving) {
                setShowViewModal(
                  false
                );

                setSelectedAssignment(
                  null
                );
              }
            }}
            onEdit={() =>
              handleEdit(
                selectedAssignment
              )
            }
          />
        )}

      {/* =====================================================
          ADD MODAL
      ===================================================== */}

      {showAddModal && (
        <AssignmentFormModal
          title="Add Assignment"
          subtitle="Create a new vehicle and driver assignment"
          form={form}
          vehicles={vehicles}
          drivers={drivers}
          assignments={assignments}
          currentAssignmentId={null}
          onChange={handleFormChange}
          onSubmit={
            handleAddAssignment
          }
          onClose={() => {
            if (!saving) {
              setShowAddModal(false);

              setForm(
                EMPTY_FORM
              );

              setErrorMessage("");
            }
          }}
          saving={saving}
          submitText="Add Assignment"
        />
      )}

      {/* =====================================================
          EDIT MODAL
      ===================================================== */}

      {showEditModal &&
        selectedAssignment && (
          <AssignmentFormModal
            title="Edit Assignment"
            subtitle="Update vehicle assignment information"
            form={form}
            vehicles={vehicles}
            drivers={drivers}
            assignments={assignments}
            currentAssignmentId={
              selectedAssignment.id
            }
            onChange={handleFormChange}
            onSubmit={
              handleUpdateAssignment
            }
            onClose={() => {
              if (!saving) {
                setShowEditModal(
                  false
                );

                setSelectedAssignment(
                  null
                );

                setForm(
                  EMPTY_FORM
                );

                setErrorMessage("");
              }
            }}
            saving={saving}
            submitText="Save Changes"
          />
        )}

      {/* =====================================================
          DELETE MODAL
      ===================================================== */}

      {showDeleteModal &&
        selectedAssignment && (
          <DeleteAssignmentModal
            assignment={
              selectedAssignment
            }
            saving={saving}
            onCancel={() => {
              if (!saving) {
                setShowDeleteModal(
                  false
                );

                setSelectedAssignment(
                  null
                );
              }
            }}
            onDelete={
              handleDeleteAssignment
            }
          />
        )}

      {/* =====================================================
          ANIMATIONS
      ===================================================== */}

      <style>{`
        @keyframes fadeUp {
          from {
            opacity: 0;
            transform: translateY(10px);
          }

          to {
            opacity: 1;
            transform: translateY(0);
          }
        }

        @keyframes modalBackdrop {
          from {
            opacity: 0;
          }

          to {
            opacity: 1;
          }
        }

        @keyframes modalIn {
          from {
            opacity: 0;
            transform: translateY(25px) scale(0.96);
          }

          to {
            opacity: 1;
            transform: translateY(0) scale(1);
          }
        }

        .assignment-modal-backdrop {
          animation: modalBackdrop 0.2s ease-out;
        }

        .assignment-modal-panel {
          animation: modalIn 0.3s cubic-bezier(0.16, 1, 0.3, 1);
        }
      `}</style>
    </div>
  );
};

export default VehicleAssignments;