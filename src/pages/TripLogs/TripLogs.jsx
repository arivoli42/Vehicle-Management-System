import React, {
  useEffect,
  useMemo,
  useState,
} from "react";

import {
  MdSearch,
  MdFilterList,
  MdViewList,
  MdDirectionsCar,
  MdPerson,
  MdClose,
  MdEdit,
  MdDelete,
  MdVisibility,
  MdAdd,
  MdRefresh,
  MdCheckCircle,
  MdError,
  MdWarning,
  MdSpeed,
  MdCalendarToday,
  MdLocationOn,
  MdAccessTime,
  MdRoute,
  MdReceiptLong,
  MdRestaurant,
  MdLocalCafe,
  MdLocalGasStation,
  MdBuild,
  MdLocalShipping,
  MdMoreHoriz,
  MdExpandMore,
  MdAttachMoney,
} from "react-icons/md";

import { supabase } from "../../lib/supabase";

import ModuleHeader from "../../components/common/ModuleHeader";
import ModuleToolbar from "../../components/common/ModuleToolbar";
import ModuleTableCard from "../../components/common/ModuleTableCard";

import CommonAddForm from "../../components/forms/CommonAddForm";
import CommonEditForm from "../../components/forms/CommonEditForm";
import CommonFilterForm from "../../components/forms/CommonFilterForm";

import CommonViewModel from "../../components/modals/CommonViewModel";
import CommonDeleteModel from "../../components/modals/CommonDeleteModel";

import CommonVehicleAvatar from "../../components/common/VehicleAvatar";
import CommonDriverAvatar from "../../components/common/DriverAvatar";


/* =========================================================
   FORM OPTIONS
========================================================= */

const emptyTripForm = {
  vehicle_id: "",
  driver_id: "",
  trip_date: "",
  start_location: "",
  destination: "",
  start_odometer: "",
  end_odometer: "",
  distance: "",
  purpose: "",
  purpose_other: "",
  trip_expenses: "",
  remarks: "",
  start_time: "",
  end_time: "",
  status: "planned",
};

const tripStatusOptions = [
  "planned",
  "in_progress",
  "completed",
  "cancelled",
];

const expenseTypeOptions = [
  "food",
  "snacks/tea",
  "toll",
  "maintenance",
  "fuel",
  "others",
];


/* =========================================================
   HELPERS
========================================================= */

const displayValue = (value) => {
  if (
    value === null ||
    value === undefined ||
    value === ""
  ) {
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

  if (!normalized) return "—";

  return normalized
    .split("_")
    .map(
      (word) =>
        word.charAt(0).toUpperCase() +
        word.slice(1)
    )
    .join(" ");
};


const formatDate = (value) => {
  if (!value) return "—";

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


const formatDateTime = (value) => {
  if (!value) return "—";

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) {
    return String(value);
  }

  return new Intl.DateTimeFormat("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  }).format(date);
};


const formatNumber = (
  value,
  maximumFractionDigits = 2
) => {
  if (
    value === null ||
    value === undefined ||
    value === ""
  ) {
    return "—";
  }

  const number = Number(value);

  if (!Number.isFinite(number)) {
    return String(value);
  }

  return new Intl.NumberFormat("en-IN", {
    maximumFractionDigits,
  }).format(number);
};


const formatCurrency = (value) => {
  if (
    value === null ||
    value === undefined ||
    value === ""
  ) {
    return "₹0.00";
  }

  const number = Number(value);

  if (!Number.isFinite(number)) {
    return "₹0.00";
  }

  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 2,
  }).format(number);
};


const normalizeDateOnly = (date) => {
  const year = date.getFullYear();

  const month = String(
    date.getMonth() + 1
  ).padStart(2, "0");

  const day = String(
    date.getDate()
  ).padStart(2, "0");

  return `${year}-${month}-${day}`;
};


const getToday = () =>
  normalizeDateOnly(new Date());


const getDateDaysAgo = (days) => {
  const date = new Date();

  date.setDate(
    date.getDate() - days
  );

  return normalizeDateOnly(date);
};


const calculateDistance = (
  start,
  end
) => {
  if (
    start === "" ||
    end === "" ||
    start === null ||
    end === null ||
    start === undefined ||
    end === undefined
  ) {
    return "";
  }

  const startNumber = Number(start);
  const endNumber = Number(end);

  if (
    !Number.isFinite(startNumber) ||
    !Number.isFinite(endNumber)
  ) {
    return "";
  }

  if (endNumber < startNumber) {
    return "";
  }

  return (
    endNumber - startNumber
  ).toString();
};


/* =========================================================
   VEHICLE STATUS
========================================================= */

const isVehicleActive = (vehicle) =>
  normalizeStatus(vehicle?.status) ===
  "active";


const getVehicleStatusReason = (
  vehicle
) => {
  const status =
    normalizeStatus(vehicle?.status);

  if (status === "maintenance") {
    return "Vehicle is currently under maintenance";
  }

  if (status === "inactive") {
    return "Vehicle is currently inactive";
  }

  if (!status) {
    return "Vehicle status is unavailable";
  }

  return `Vehicle status is ${formatStatus(
    status
  )}`;
};


/* =========================================================
   DRIVER STATUS
========================================================= */

const isDriverActive = (driver) =>
  normalizeStatus(driver?.status) ===
  "active";


const getDriverStatusReason = (
  driver
) => {
  const status =
    normalizeStatus(driver?.status);

  if (status === "inactive") {
    return "Driver is currently inactive";
  }

  if (status === "on_leave") {
    return "Driver is currently on leave";
  }

  if (status === "suspended") {
    return "Driver is currently suspended";
  }

  if (!status) {
    return "Driver status is unavailable";
  }

  return `Driver status is ${formatStatus(
    status
  )}`;
};


/* =========================================================
   VEHICLE LOGO
   Same visual concept as Vehicle.jsx but without relying
   on Simple Icons CDN so brands cannot create 404 errors.
========================================================= */

const vehicleBrandDomains = {
  tata: "tatamotors.com",
  "tata motors": "tatamotors.com",
  mahindra: "mahindra.com",
  "mahindra & mahindra": "mahindra.com",
  maruti: "marutisuzuki.com",
  "maruti suzuki": "marutisuzuki.com",
  suzuki: "suzuki.co.in",
  toyota: "toyotabharat.com",
  honda: "honda2wheelersindia.com",
  hyundai: "hyundai.com",
  kia: "kia.com",
  ford: "ford.com",
  volkswagen: "volkswagen.co.in",
  nissan: "nissan.in",
  renault: "renault.co.in",
  skoda: "skoda-auto.co.in",
  bmw: "bmw.in",
  audi: "audi.in",
  tesla: "tesla.com",
  jeep: "jeep-india.com",
  mg: "mgmotor.co.in",
  "mg motor": "mgmotor.co.in",
  tvs: "tvsmotor.com",
  bajaj: "bajajauto.com",
  "bajaj auto": "bajajauto.com",
  hero: "heromotocorp.com",
  "hero motocorp": "heromotocorp.com",
  "royal enfield": "royalenfield.com",
  yamaha: "yamaha-motor-india.com",
  ktm: "ktmindia.com",
  kawasaki: "kawasaki-india.com",
  ducati: "ducati.com",
  ola: "olaelectric.com",
  "ola electric": "olaelectric.com",
  ather: "atherenergy.com",
  jcb: "jcb.com",
  caterpillar: "cat.com",
  volvo: "volvo.com",
  scania: "scania.com",
};


const normalizeBrand = (brand) =>
  String(brand || "")
    .trim()
    .toLowerCase()
    .replace(/\s+/g, " ");


const getVehicleTypeIcon = (
  vehicleType
) => {
  const value = String(
    vehicleType || ""
  ).toLowerCase();

  if (
    value.includes("bike") ||
    value.includes("motorcycle")
  ) {
    return "🏍️";
  }

  if (
    value.includes("scooter") ||
    value.includes("scooty")
  ) {
    return "🛵";
  }

  if (
    value.includes("truck") ||
    value.includes("lorry")
  ) {
    return "🚚";
  }

  if (value.includes("bus")) {
    return "🚌";
  }

  if (
    value.includes("tractor")
  ) {
    return "🚜";
  }

  return "🚗";
};


const VehicleLogo = ({
  brand,
  vehicleType,
  size = "normal",
}) => {
  const [failed, setFailed] =
    useState(false);

  useEffect(() => {
    setFailed(false);
  }, [brand]);

  const normalized =
    normalizeBrand(brand);

  const domain =
    vehicleBrandDomains[
      normalized
    ];

  const faviconUrl = domain
    ? `https://www.google.com/s2/favicons?domain=${encodeURIComponent(
        domain
      )}&sz=128`
    : "";

  const sizeClass =
    size === "large"
      ? "h-24 w-24 rounded-3xl"
      : "h-12 w-12 rounded-2xl";

  return (
    <div
      className={`
        ${sizeClass}
        group/logo
        relative
        flex
        shrink-0
        items-center
        justify-center
        overflow-hidden
        border
        border-slate-200
        bg-gradient-to-br
        from-white
        via-slate-50
        to-blue-50
        shadow-sm
        transition-all
        duration-300
        hover:-translate-y-1
        hover:scale-105
        hover:border-blue-200
        hover:shadow-lg
      `}
      title={
        brand ||
        vehicleType ||
        "Vehicle"
      }
    >
      {faviconUrl && !failed ? (
        <img
          src={faviconUrl}
          alt={`${brand || "Vehicle"} logo`}
          className="h-[68%] w-[68%] object-contain transition-transform duration-300 group-hover/logo:scale-110"
          onError={() =>
            setFailed(true)
          }
        />
      ) : (
        <span className="text-2xl">
          {getVehicleTypeIcon(
            vehicleType
          )}
        </span>
      )}

      <div className="pointer-events-none absolute inset-0 rounded-[inherit] bg-blue-400/0 transition-all duration-300 group-hover/logo:bg-blue-400/5" />
    </div>
  );
};


/* =========================================================
   DRIVER AVATAR
   Same concept as Driver.jsx
========================================================= */

const getInitials = (name) => {
  const value = String(
    name || "Driver"
  ).trim();

  if (!value) return "DR";

  const parts = value
    .split(/\s+/)
    .filter(Boolean);

  if (parts.length === 1) {
    return parts[0]
      .slice(0, 2)
      .toUpperCase();
  }

  return `${parts[0][0]}${
    parts[parts.length - 1][0]
  }`.toUpperCase();
};


const DriverAvatar = ({
  name,
  size = "normal",
}) => {
  const sizeClass =
    size === "large"
      ? "h-24 w-24 rounded-3xl text-2xl"
      : "h-12 w-12 rounded-2xl text-sm";

  return (
    <div
      className={`
        ${sizeClass}
        flex shrink-0
        items-center justify-center
        bg-gradient-to-br
        from-blue-50
        via-white
        to-indigo-50
        font-bold
        text-blue-600
        shadow-sm
        ring-1
        ring-blue-100
        transition-all
        duration-300
        hover:-translate-y-1
        hover:scale-105
        hover:shadow-lg
      `}
      title={name || "Driver"}
    >
      <MdPerson
        size={
          size === "large"
            ? 46
            : 25
        }
      />
    </div>
  );
};


/* =========================================================
   STATUS STYLE
========================================================= */

const getTripStatusClass = (
  status
) => {
  switch (
    normalizeStatus(status)
  ) {
    case "planned":
      return "bg-blue-50 text-blue-700 border border-blue-200";

    case "in_progress":
      return "bg-yellow-50 text-yellow-700 border border-yellow-200";

    case "completed":
      return "bg-green-50 text-green-700 border border-green-200";

    case "cancelled":
      return "bg-red-50 text-red-700 border border-red-200";

    default:
      return "bg-slate-100 text-slate-600 border border-slate-200";
  }
};


const getTripStatusDot = (
  status
) => {
  switch (
    normalizeStatus(status)
  ) {
    case "planned":
      return "bg-blue-500";

    case "in_progress":
      return "bg-yellow-500";

    case "completed":
      return "bg-green-500";

    case "cancelled":
      return "bg-red-500";

    default:
      return "bg-slate-400";
  }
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
        className={`
          flex h-12 w-12 shrink-0
          items-center justify-center
          rounded-2xl
          ${iconClass}
          shadow-sm
          transition-all
          duration-300
          group-hover:rotate-6
          group-hover:scale-110
        `}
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
  min,
  max,
  step,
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
      min={min}
      max={max}
      step={step}
      className="h-12 w-full rounded-xl border border-slate-200 bg-slate-50 px-4 text-sm text-slate-700 outline-none transition-all duration-200 placeholder:text-slate-400 focus:-translate-y-0.5 focus:border-blue-400 focus:bg-white focus:ring-4 focus:ring-blue-100"
    />
  </div>
);


/* =========================================================
   FORM SELECT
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

        {options.map(
          (option) => (
            <option
              key={option}
              value={option}
            >
              {formatStatus(
                option
              )}
            </option>
          )
        )}
      </select>

      <MdExpandMore
        size={22}
        className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-slate-400"
      />
    </div>
  </div>
);


/* =========================================================
   VEHICLE SELECT
   Inactive options remain visible but disabled.
========================================================= */

const VehicleSelect = ({
  vehicles,
  value,
  onChange,
  required = false,
}) => {
  const selectedVehicle =
    vehicles.find(
      (vehicle) =>
        vehicle.id === value
    );

  return (
    <div>
      <label className="mb-2 block text-sm font-semibold text-slate-700">
        Vehicle
        {required && (
          <span className="ml-1 text-red-500">
            *
          </span>
        )}
      </label>

      <div className="relative">
        <select
          name="vehicle_id"
          value={value ?? ""}
          onChange={onChange}
          required={required}
          className="h-12 w-full appearance-none rounded-xl border border-slate-200 bg-slate-50 px-4 pr-11 text-sm text-slate-700 outline-none transition-all duration-200 focus:-translate-y-0.5 focus:border-blue-400 focus:bg-white focus:ring-4 focus:ring-blue-100"
        >
          <option value="">
            Select vehicle
          </option>

          {vehicles.map(
            (vehicle) => {
              const active =
                isVehicleActive(
                  vehicle
                );

              const label =
                vehicle.vehicle_number ||
                vehicle.vehicle_name ||
                "Vehicle";

              return (
                <option
                  key={vehicle.id}
                  value={
                    vehicle.id
                  }
                  disabled={!active}
                >
                  {active
                    ? `${label}${
                        vehicle.brand
                          ? ` — ${vehicle.brand}`
                          : ""
                      }`
                    : `${label} — ${getVehicleStatusReason(
                        vehicle
                      )}`}
                </option>
              );
            }
          )}
        </select>

        <MdExpandMore
          size={22}
          className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-slate-400"
        />
      </div>

      {selectedVehicle &&
        !isVehicleActive(
          selectedVehicle
        ) && (
          <p className="mt-2 flex items-start gap-1 text-xs font-semibold text-red-600">
            <MdWarning
              size={15}
              className="mt-0.5 shrink-0"
            />
            {getVehicleStatusReason(
              selectedVehicle
            )}
          </p>
        )}
    </div>
  );
};


/* =========================================================
   DRIVER SELECT
========================================================= */

const DriverSelect = ({
  drivers,
  value,
  onChange,
  required = false,
}) => {
  const selectedDriver =
    drivers.find(
      (driver) =>
        driver.id === value
    );

  return (
    <div>
      <label className="mb-2 block text-sm font-semibold text-slate-700">
        Driver
        {required && (
          <span className="ml-1 text-red-500">
            *
          </span>
        )}
      </label>

      <div className="relative">
        <select
          name="driver_id"
          value={value ?? ""}
          onChange={onChange}
          required={required}
          className="h-12 w-full appearance-none rounded-xl border border-slate-200 bg-slate-50 px-4 pr-11 text-sm text-slate-700 outline-none transition-all duration-200 focus:-translate-y-0.5 focus:border-blue-400 focus:bg-white focus:ring-4 focus:ring-blue-100"
        >
          <option value="">
            Select driver
          </option>

          {drivers.map(
            (driver) => {
              const active =
                isDriverActive(
                  driver
                );

              const label =
                driver.driver_name ||
                driver.name ||
                "Driver";

              return (
                <option
                  key={driver.id}
                  value={
                    driver.id
                  }
                  disabled={!active}
                >
                  {active
                    ? `${label}${
                        driver.phone
                          ? ` — ${driver.phone}`
                          : ""
                      }`
                    : `${label} — ${getDriverStatusReason(
                        driver
                      )}`}
                </option>
              );
            }
          )}
        </select>

        <MdExpandMore
          size={22}
          className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-slate-400"
        />
      </div>

      {selectedDriver &&
        !isDriverActive(
          selectedDriver
        ) && (
          <p className="mt-2 flex items-start gap-1 text-xs font-semibold text-red-600">
            <MdWarning
              size={15}
              className="mt-0.5 shrink-0"
            />
            {getDriverStatusReason(
              selectedDriver
            )}
          </p>
        )}
    </div>
  );
};


/* =========================================================
   TRIP FORM MODAL
========================================================= */

const TripFormModal = ({
  title,
  subtitle,
  form,
  vehicles,
  drivers,
  onChange,
  onSubmit,
  onClose,
  saving,
  submitText,
}) => {
  const calculatedDistance =
    calculateDistance(
      form.start_odometer,
      form.end_odometer
    );

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-3 backdrop-blur-sm sm:p-4"
      onMouseDown={(event) => {
        if (
          event.target ===
          event.currentTarget &&
          !saving
        ) {
          onClose();
        }
      }}
    >
      <div className="flex max-h-[94vh] w-full max-w-4xl flex-col overflow-hidden rounded-[2rem] bg-white shadow-2xl animate-[modalIn_0.3s_ease-out]">
        {/* HEADER */}

        <div className="relative overflow-hidden bg-gradient-to-br from-[#08142f] to-[#1769ff] px-5 py-6 text-white sm:px-8">
          <div className="absolute -right-10 -top-16 h-40 w-40 rounded-full bg-white/10" />

          <button
            type="button"
            onClick={onClose}
            disabled={saving}
            className="absolute right-5 top-5 flex h-10 w-10 items-center justify-center rounded-full bg-white/10 text-white transition-all hover:rotate-90 hover:bg-white/20 disabled:opacity-50"
          >
            <MdClose
              size={21}
            />
          </button>

          <div className="relative pr-12">
            <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-2xl bg-white/15 backdrop-blur">
              <MdRoute
                size={26}
              />
            </div>

            <h2 className="text-3xl font-bold sm:text-4xl">
              {title}
            </h2>

            <p className="mt-1 text-sm text-blue-100">
              {subtitle}
            </p>
          </div>
        </div>

        {/* FORM */}

        <form onSubmit={onSubmit} className="flex min-h-0 flex-1 flex-col">
          <div className="min-h-0 flex-1 overflow-y-auto">
            <div className="grid grid-cols-1 gap-5 p-5 sm:p-8 md:grid-cols-2">
            <VehicleSelect
              vehicles={vehicles}
              value={form.vehicle_id}
              onChange={onChange}
              required
            />

            <DriverSelect
              drivers={drivers}
              value={form.driver_id}
              onChange={onChange}
              required
            />

            <FormInput
              label="Trip Date"
              name="trip_date"
              type="date"
              value={form.trip_date}
              onChange={onChange}
              required
            />

            <FormSelect
              label="Status"
              name="status"
              value={form.status}
              onChange={onChange}
              options={
                tripStatusOptions
              }
              placeholder="Select status"
              required
            />

            <FormInput
              label="Start Location"
              name="start_location"
              value={
                form.start_location
              }
              onChange={onChange}
              placeholder="Enter starting location"
              required
            />

            <FormInput
              label="Destination"
              name="destination"
              value={
                form.destination
              }
              onChange={onChange}
              placeholder="Enter destination"
              required
            />

            <FormInput
              label="Start Odometer (km)"
              name="start_odometer"
              type="number"
              min="0"
              value={
                form.start_odometer
              }
              onChange={onChange}
              placeholder="25000"
              required
            />

            <FormInput
              label="End Odometer (km)"
              name="end_odometer"
              type="number"
              min="0"
              value={
                form.end_odometer
              }
              onChange={onChange}
              placeholder="25150"
            />

            <FormInput
              label="Distance (km)"
              name="distance"
              type="number"
              min="0"
              step="0.01"
              value={
                calculatedDistance !== ""
                  ? calculatedDistance
                  : form.distance
              }
              onChange={onChange}
              placeholder="Automatically calculated"
            />

            <FormSelect
              label="Purpose"
              name="purpose"
              value={form.purpose}
              onChange={onChange}
              options={[
                "business trip",
                "delivery",
                "site visit",
                "official travel",
                "pickup",
                "drop-off",
                "other",
              ]}
              placeholder="Select purpose"
            />

            <FormInput
              label="Start Time"
              name="start_time"
              type="datetime-local"
              value={
                form.start_time
              }
              onChange={onChange}
            />

            <FormInput
              label="End Time"
              name="end_time"
              type="datetime-local"
              value={
                form.end_time
              }
              onChange={onChange}
            />

            <div className="md:col-span-2">
              <label className="mb-2 block text-sm font-semibold text-slate-700">
                Remarks
              </label>

              <textarea
                name="remarks"
                value={
                  form.remarks
                }
                onChange={onChange}
                rows={4}
                placeholder="Enter any additional remarks..."
                className="w-full rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm text-slate-700 outline-none transition-all duration-200 placeholder:text-slate-400 focus:border-blue-400 focus:bg-white focus:ring-4 focus:ring-blue-100"
              />
            </div>
          </div>

          {/* PREVIEW */}

          <div className="mx-5 mb-5 rounded-2xl border border-blue-100 bg-blue-50/50 p-4 sm:mx-8">
            <div className="flex flex-wrap items-center gap-4">
              {form.vehicle_id &&
                vehicles.find(
                  (vehicle) =>
                    vehicle.id ===
                    form.vehicle_id
                ) && (
                  <VehicleLogo
                    brand={
                      vehicles.find(
                        (vehicle) =>
                          vehicle.id ===
                          form.vehicle_id
                      )?.brand
                    }
                    vehicleType={
                      vehicles.find(
                        (vehicle) =>
                          vehicle.id ===
                          form.vehicle_id
                      )?.vehicle_type
                    }
                  />
                )}

              {form.driver_id &&
                drivers.find(
                  (driver) =>
                    driver.id ===
                    form.driver_id
                ) && (
                  <DriverAvatar
                    name={
                      drivers.find(
                        (driver) =>
                          driver.id ===
                          form.driver_id
                      )?.driver_name
                    }
                  />
                )}

              <div className="min-w-0">
                <p className="text-xs font-semibold uppercase tracking-wider text-blue-500">
                  Trip Preview
                </p>

                <p className="mt-1 font-bold text-slate-800">
                  {form.start_location ||
                    "Start location"}{" "}
                  →{" "}
                  {form.destination ||
                    "Destination"}
                </p>

                <p className="text-xs text-slate-500">
                  {calculatedDistance
                    ? `${formatNumber(
                        calculatedDistance
                      )} km`
                    : "Distance will be calculated from odometer"}
                </p>
              </div>
            </div>
          </div>

          </div>

          {/* FOOTER */}

          <div className="flex shrink-0 flex-col-reverse gap-3 border-t border-slate-100 px-5 py-5 sm:flex-row sm:justify-end sm:px-8">
            <button
              type="button"
              onClick={onClose}
              disabled={saving}
              className="rounded-xl border border-slate-200 px-5 py-3 text-sm font-semibold text-slate-600 transition-all hover:bg-slate-50 disabled:opacity-50"
            >
              Cancel
            </button>

            <button
              type="submit"
              disabled={saving}
              className="flex items-center justify-center gap-2 rounded-xl bg-[#1769ff] px-6 py-3 text-sm font-semibold text-white shadow-lg shadow-blue-100 transition-all hover:-translate-y-0.5 hover:bg-[#0757e8] hover:shadow-xl disabled:cursor-not-allowed disabled:opacity-60"
            >
              {saving ? (
                <>
                  <span className="h-4 w-4 animate-spin rounded-full border-2 border-white/30 border-t-white" />
                  Saving...
                </>
              ) : (
                <>
                  <MdCheckCircle
                    size={18}
                  />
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
   EXPENSE MODAL
========================================================= */

const ExpenseModal = ({
  trips,
  fuelRecords,
  maintenanceRecords,
  tollRecords,
  form,
  onChange,
  onSubmit,
  onClose,
  saving,
}) => {
  const [expenseType, setExpenseType] = useState("");
  const [referenceId, setReferenceId] = useState("");
  const [amount, setAmount] = useState("");
  const [reason, setReason] = useState("");
  const [items, setItems] = useState([]);
  const [localError, setLocalError] = useState("");

  const selectedTrip = trips.find(
    (trip) => trip.id === form.trip_id
  );

  const existingTotal = Number(selectedTrip?.trip_expenses) || 0;
  const addedTotal = items.reduce(
    (sum, item) => sum + Number(item.amount || 0),
    0
  );
  const totalExpenses = existingTotal + addedTotal;

  const getReferenceRecords = () => {
    if (expenseType === "fuel") return fuelRecords;
    if (expenseType === "maintenance") return maintenanceRecords;
    if (expenseType === "toll") return tollRecords;
    return [];
  };

  const getReferenceAmount = (record) => {
    if (!record) return "";
    if (expenseType === "fuel") {
      return record.total_cost ?? "";
    }
    if (expenseType === "maintenance") {
      return record.cost ?? "";
    }
    if (expenseType === "toll") {
      return record.amount ?? "";
    }
    return "";
  };

  const handleTypeChange = (event) => {
    const value = event.target.value;
    setExpenseType(value);
    setReferenceId("");
    setAmount("");
    setReason("");
    setLocalError("");
  };

  const handleReferenceChange = (event) => {
    const value = event.target.value;
    setReferenceId(value);
    setLocalError("");

    const record = getReferenceRecords().find(
      (item) => item.id === value
    );

    const linkedAmount = getReferenceAmount(record);
    setAmount(linkedAmount === "" ? "" : String(linkedAmount));
  };

  const addExpenseItem = () => {
    setLocalError("");

    if (!expenseType) {
      setLocalError("Please select an expense type.");
      return;
    }

    if (["fuel", "maintenance", "toll"].includes(expenseType) && !referenceId) {
      setLocalError(`Please select a ${formatStatus(expenseType)} record from the last 15 days.`);
      return;
    }

    if (expenseType === "others" && !reason.trim()) {
      setLocalError("Please enter the reason for Other expense.");
      return;
    }

    const numericAmount = Number(amount);
    if (!Number.isFinite(numericAmount) || numericAmount <= 0) {
      setLocalError("Please enter a valid amount greater than zero.");
      return;
    }

    const record = getReferenceRecords().find(
      (item) => item.id === referenceId
    );

    const item = {
      id: `${Date.now()}-${Math.random()}`,
      expense_type: expenseType,
      reference_id: referenceId || null,
      amount: numericAmount,
      reason: reason.trim() || null,
      reference_record: record || null,
    };

    setItems((previous) => [...previous, item]);
    setExpenseType("");
    setReferenceId("");
    setAmount("");
    setReason("");
  };

  const removeExpenseItem = (id) => {
    setItems((previous) =>
      previous.filter((item) => item.id !== id)
    );
  };

  const handleSubmit = (event) => {
    event.preventDefault();
    setLocalError("");

    if (!form.trip_id) {
      setLocalError("Please select a trip.");
      return;
    }

    if (items.length === 0) {
      setLocalError("Please add at least one expense before saving.");
      return;
    }

    onSubmit(items, form.trip_id);
  };

  return (
    <div
      className="fixed inset-0 z-[55] flex items-center justify-center bg-slate-950/70 p-3 backdrop-blur-sm sm:p-4"
      onMouseDown={(event) => {
        if (
          event.target === event.currentTarget &&
          !saving
        ) {
          onClose();
        }
      }}
    >
      <div className="flex max-h-[94vh] w-full max-w-3xl flex-col overflow-hidden rounded-[2rem] bg-white shadow-2xl animate-[modalIn_0.3s_ease-out]">
        {/* DARK BLUE HEADER */}
        <div className="relative shrink-0 overflow-hidden bg-gradient-to-br from-[#08142f] via-[#123a7c] to-[#1769ff] px-5 py-6 text-white sm:px-8">
          <div className="absolute -right-12 -top-16 h-48 w-48 rounded-full bg-white/10" />

          <button
            type="button"
            onClick={onClose}
            disabled={saving}
            aria-label="Close expense form"
            className="absolute right-5 top-5 z-10 flex h-10 w-10 items-center justify-center rounded-full bg-white/10 text-white transition-all hover:rotate-90 hover:bg-white/20 disabled:opacity-50"
          >
            <MdClose size={21} />
          </button>

          <div className="relative pr-12">
            <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-2xl bg-white/15 backdrop-blur">
              <MdAttachMoney size={26} />
            </div>

            <h2 className="text-3xl font-bold sm:text-4xl">
              Add Trip Expenses
            </h2>

            <p className="mt-1 text-sm text-blue-100">
              Add multiple expenses and calculate the total trip expense
            </p>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="flex min-h-0 flex-1 flex-col">
          <div className="min-h-0 flex-1 overflow-y-auto p-5 sm:p-8">
            {localError && (
              <div className="mb-5 flex items-start gap-3 rounded-2xl border border-red-200 bg-red-50 px-4 py-3 text-sm font-semibold text-red-700">
                <MdError size={20} className="mt-0.5 shrink-0" />
                <span>{localError}</span>
              </div>
            )}

            {/* TRIP */}
            <div>
              <label className="mb-2 block text-sm font-semibold text-slate-700">
                Trip
                <span className="ml-1 text-red-500">*</span>
              </label>

              <div className="relative">
                <select
                  name="trip_id"
                  value={form.trip_id}
                  onChange={onChange}
                  required
                  className="h-12 w-full appearance-none rounded-xl border border-slate-200 bg-slate-50 px-4 pr-11 text-sm text-slate-700 outline-none transition-all focus:border-blue-400 focus:bg-white focus:ring-4 focus:ring-blue-100"
                >
                  <option value="">Select trip</option>
                  {trips.map((trip) => (
                    <option key={trip.id} value={trip.id}>
                      {formatDate(trip.trip_date)} — {displayValue(trip.start_location)} → {displayValue(trip.destination)}
                    </option>
                  ))}
                </select>
                <MdExpandMore
                  size={22}
                  className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-slate-400"
                />
              </div>

              {selectedTrip && (
                <p className="mt-2 text-xs font-semibold text-slate-500">
                  Existing trip expenses: <span className="text-blue-600">{formatCurrency(existingTotal)}</span>
                </p>
              )}
            </div>

            {/* EXPENSE ENTRY */}
            <div className="mt-6 rounded-2xl border border-slate-200 bg-slate-50/70 p-4 sm:p-5">
              <div className="mb-4">
                <h3 className="text-lg font-bold text-[#0d1830]">
                  Add Expense Item
                </h3>
                <p className="mt-1 text-xs text-slate-500">
                  Select an expense type, enter the amount, then add it to the trip.
                </p>
              </div>

              <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                <div>
                  <label className="mb-2 block text-sm font-semibold text-slate-700">
                    Expense Type <span className="text-red-500">*</span>
                  </label>
                  <div className="relative">
                    <select
                      value={expenseType}
                      onChange={handleTypeChange}
                      className="h-12 w-full appearance-none rounded-xl border border-slate-200 bg-white px-4 pr-11 text-sm text-slate-700 outline-none transition-all focus:border-blue-400 focus:ring-4 focus:ring-blue-100"
                    >
                      <option value="">Select expense type</option>
                      {expenseTypeOptions.map((type) => (
                        <option key={type} value={type}>
                          {formatStatus(type)}
                        </option>
                      ))}
                    </select>
                    <MdExpandMore
                      size={22}
                      className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-slate-400"
                    />
                  </div>
                </div>

                <div>
                  <label className="mb-2 block text-sm font-semibold text-slate-700">
                    Amount <span className="text-red-500">*</span>
                  </label>
                  <div className="relative">
                    <span className="absolute left-4 top-1/2 -translate-y-1/2 font-semibold text-slate-400">₹</span>
                    <input
                      type="number"
                      min="0"
                      step="0.01"
                      value={amount}
                      onChange={(event) => setAmount(event.target.value)}
                      placeholder="0.00"
                      className="h-12 w-full rounded-xl border border-slate-200 bg-white pl-9 pr-4 text-sm text-slate-700 outline-none transition-all focus:border-blue-400 focus:ring-4 focus:ring-blue-100"
                    />
                  </div>
                </div>

                {["fuel", "maintenance", "toll"].includes(expenseType) && (
                  <div className="md:col-span-2 rounded-2xl border border-blue-100 bg-blue-50/60 p-4">
                    <label className="mb-2 block text-sm font-semibold text-slate-700">
                      {formatStatus(expenseType)} Record — Last 15 Days <span className="text-red-500">*</span>
                    </label>
                    <div className="relative">
                      <select
                        value={referenceId}
                        onChange={handleReferenceChange}
                        className="h-12 w-full appearance-none rounded-xl border border-slate-200 bg-white px-4 pr-11 text-sm text-slate-700 outline-none transition-all focus:border-blue-400 focus:ring-4 focus:ring-blue-100"
                      >
                        <option value="">Select {formatStatus(expenseType)} record</option>
                        {getReferenceRecords().map((record) => {
                          const date = record.fuel_date || record.maintanance_date || record.toll_date || record.date;
                          const cost = record.total_cost ?? record.cost ?? record.amount ?? 0;
                          const label = record.fuel_station || record.vendor || record.toll_plaza || record.location || "Record";
                          return (
                            <option key={record.id} value={record.id}>
                              {formatDate(date)} — {formatCurrency(cost)} — {displayValue(label)}
                            </option>
                          );
                        })}
                      </select>
                      <MdExpandMore
                        size={22}
                        className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-slate-400"
                      />
                    </div>
                  </div>
                )}

                {expenseType === "others" && (
                  <div className="md:col-span-2">
                    <label className="mb-2 block text-sm font-semibold text-slate-700">
                      Reason <span className="text-red-500">*</span>
                    </label>
                    <input
                      value={reason}
                      onChange={(event) => setReason(event.target.value)}
                      placeholder="Enter the reason for this expense"
                      className="h-12 w-full rounded-xl border border-slate-200 bg-white px-4 text-sm text-slate-700 outline-none transition-all focus:border-blue-400 focus:ring-4 focus:ring-blue-100"
                    />
                  </div>
                )}
              </div>

              <button
                type="button"
                onClick={addExpenseItem}
                className="mt-5 flex w-full items-center justify-center gap-2 rounded-xl bg-[#1769ff] px-5 py-3 text-sm font-bold text-white shadow-lg shadow-blue-100 transition-all hover:-translate-y-0.5 hover:bg-[#0757e8] hover:shadow-xl active:scale-95"
              >
                <MdAdd size={20} />
                Add Expense
              </button>
            </div>

            {/* ADDED EXPENSES */}
            <div className="mt-6">
              <div className="mb-3 flex items-center justify-between gap-3">
                <div>
                  <h3 className="text-lg font-bold text-[#0d1830]">Added Expenses</h3>
                  <p className="text-xs text-slate-400">Review all expense items before saving.</p>
                </div>
                <span className="rounded-full bg-blue-50 px-3 py-1 text-xs font-bold text-blue-600">
                  {items.length} item{items.length === 1 ? "" : "s"}
                </span>
              </div>

              {items.length === 0 ? (
                <div className="rounded-2xl border border-dashed border-slate-200 bg-slate-50 p-7 text-center text-sm text-slate-400">
                  No new expenses added yet.
                </div>
              ) : (
                <div className="space-y-3">
                  {items.map((item) => (
                    <div
                      key={item.id}
                      className="flex items-start justify-between gap-4 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm"
                    >
                      <div className="min-w-0">
                        <p className="font-bold capitalize text-slate-800">
                          {formatStatus(item.expense_type)}
                        </p>
                        {item.reason && (
                          <p className="mt-1 text-xs text-slate-500">{item.reason}</p>
                        )}
                        {item.reference_record && (
                          <p className="mt-1 text-xs text-slate-400">
                            Linked record: {formatDate(item.reference_record.fuel_date || item.reference_record.maintanance_date || item.reference_record.toll_date || item.reference_record.date)}
                          </p>
                        )}
                      </div>

                      <div className="flex shrink-0 items-center gap-3">
                        <span className="font-bold text-[#0d1830]">
                          {formatCurrency(item.amount)}
                        </span>
                        <button
                          type="button"
                          onClick={() => removeExpenseItem(item.id)}
                          aria-label="Remove expense"
                          className="flex h-9 w-9 items-center justify-center rounded-xl bg-red-50 text-red-600 transition-all hover:rotate-90 hover:bg-red-100"
                        >
                          <MdClose size={19} />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* TOTAL */}
            <div className="mt-6 rounded-2xl border border-blue-200 bg-gradient-to-r from-blue-50 to-indigo-50 p-5">
              <div className="flex items-center justify-between gap-4">
                <div>
                  <p className="text-xs font-bold uppercase tracking-wider text-blue-500">Total Trip Expenses</p>
                  <p className="mt-1 text-sm text-slate-500">
                    Existing total + newly added expenses
                  </p>
                </div>
                <p className="text-2xl font-extrabold text-[#0d1830] sm:text-3xl">
                  {formatCurrency(totalExpenses)}
                </p>
              </div>
            </div>
          </div>

          {/* FOOTER */}
          <div className="flex shrink-0 flex-col-reverse gap-3 border-t border-slate-100 bg-white px-5 py-5 sm:flex-row sm:justify-end sm:px-8">
            <button
              type="button"
              onClick={onClose}
              disabled={saving}
              className="rounded-xl border border-slate-200 px-5 py-3 text-sm font-semibold text-slate-600 transition-all hover:bg-slate-50 disabled:opacity-50"
            >
              Cancel
            </button>

            <button
              type="submit"
              disabled={saving || items.length === 0}
              className="flex items-center justify-center gap-2 rounded-xl bg-[#1769ff] px-6 py-3 text-sm font-semibold text-white shadow-lg shadow-blue-100 transition-all hover:-translate-y-0.5 hover:bg-[#0757e8] hover:shadow-xl disabled:cursor-not-allowed disabled:opacity-60"
            >
              {saving ? (
                <>
                  <span className="h-4 w-4 animate-spin rounded-full border-2 border-white/30 border-t-white" />
                  Saving...
                </>
              ) : (
                <>
                  <MdCheckCircle size={18} />
                  Save All Expenses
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
   VIEW MODAL
========================================================= */

const TripViewModal = ({
  trip,
  onClose,
  onEdit,
}) => {
  const vehicle =
    trip?.vehicle;

  const driver =
    trip?.driver;

  const rows = [
    [
      "Vehicle",
      vehicle
        ? `${
            vehicle.vehicle_number ||
            "Vehicle"
          }${
            vehicle.vehicle_name
              ? ` — ${vehicle.vehicle_name}`
              : ""
          }`
        : "—",
    ],
    [
      "Driver",
      driver?.driver_name ||
        "—",
    ],
    [
      "Trip Date",
      formatDate(
        trip?.trip_date
      ),
    ],
    [
      "Start Location",
      trip?.start_location,
    ],
    [
      "Destination",
      trip?.destination,
    ],
    [
      "Start Odometer",
      trip?.start_odometer !=
      null
        ? `${formatNumber(
            trip.start_odometer,
            0
          )} km`
        : "—",
    ],
    [
      "End Odometer",
      trip?.end_odometer !=
      null
        ? `${formatNumber(
            trip.end_odometer,
            0
          )} km`
        : "—",
    ],
    [
      "Distance",
      trip?.distance != null
        ? `${formatNumber(
            trip.distance
          )} km`
        : "—",
    ],
    [
      "Purpose",
      trip?.purpose,
    ],
    [
      "Start Time",
      formatDateTime(
        trip?.start_time
      ),
    ],
    [
      "End Time",
      formatDateTime(
        trip?.end_time
      ),
    ],
    [
      "Status",
      formatStatus(
        trip?.status
      ),
    ],
    [
      "Trip Expenses",
      trip?.trip_expenses !=
      null
        ? formatCurrency(
            trip.trip_expenses
          )
        : "₹0.00",
    ],
    [
      "Remarks",
      trip?.remarks,
    ],
  ];

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-3 backdrop-blur-sm sm:p-4"
      onMouseDown={(event) => {
        if (
          event.target ===
          event.currentTarget
        ) {
          onClose();
        }
      }}
    >
      <div className="flex max-h-[94vh] w-full max-w-4xl flex-col overflow-hidden rounded-[2rem] bg-white shadow-2xl animate-[modalIn_0.3s_ease-out]">
        {/* HEADER */}

        <div className="relative shrink-0 overflow-hidden bg-gradient-to-br from-[#08142f] via-[#123a7c] to-[#1769ff] px-6 py-7 text-white sm:px-8 sm:py-8">
          <div className="absolute -right-16 -top-20 h-64 w-64 rounded-full bg-white/10" />

          <button
            type="button"
            onClick={onClose}
            className="absolute right-5 top-5 z-10 flex h-10 w-10 items-center justify-center rounded-full bg-white/10 text-white backdrop-blur-md transition-all hover:rotate-90 hover:bg-white/20"
          >
            <MdClose
              size={21}
            />
          </button>

          <div className="relative flex flex-col gap-5 sm:flex-row sm:items-center">
            <div className="flex items-center gap-3">
              {vehicle ? (
                <VehicleLogo
                  brand={
                    vehicle.brand
                  }
                  vehicleType={
                    vehicle.vehicle_type
                  }
                  size="large"
                />
              ) : (
                <div className="flex h-24 w-24 items-center justify-center rounded-3xl bg-white/10">
                  <MdDirectionsCar
                    size={48}
                  />
                </div>
              )}

              {driver && (
                <DriverAvatar
                  name={
                    driver.driver_name
                  }
                  size="large"
                />
              )}
            </div>

            <div className="min-w-0">
              <p className="text-sm font-medium text-blue-200">
                Trip Details
              </p>

              <h2 className="mt-1 break-words text-3xl font-bold sm:text-4xl">
                {displayValue(
                  trip?.start_location
                )}{" "}
                →{" "}
                {displayValue(
                  trip?.destination
                )}
              </h2>

              <p className="mt-1 text-sm text-blue-100">
                {formatDate(
                  trip?.trip_date
                )}
              </p>

              <div className="mt-4 flex flex-wrap items-center gap-2">
                <span
                  className={`rounded-full px-3 py-1.5 text-xs font-semibold ${getTripStatusClass(
                    trip?.status
                  )}`}
                >
                  {formatStatus(
                    trip?.status
                  )}
                </span>

                {trip?.distance !=
                  null && (
                  <span className="rounded-full bg-white/10 px-3 py-1.5 text-xs font-semibold backdrop-blur">
                    {formatNumber(
                      trip.distance
                    )}{" "}
                    km
                  </span>
                )}
              </div>
            </div>
          </div>
        </div>

        {/* BODY */}

        <div className="min-h-0 flex-1 overflow-y-auto p-5 sm:p-8">
          <div className="mb-5 flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-blue-100 text-blue-600">
              <MdRoute
                size={21}
              />
            </div>

            <div>
              <h3 className="font-bold text-[#0d1b3e]">
                Trip Information
              </h3>

              <p className="text-xs text-slate-400">
                Complete trip record
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {rows.map(
              ([label, value]) => (
                <div
                  key={label}
                  className="group rounded-2xl border border-slate-100 bg-slate-50 p-4 transition-all duration-300 hover:-translate-y-1 hover:border-blue-100 hover:bg-blue-50/40 hover:shadow-md"
                >
                  <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
                    {label}
                  </p>

                  <p className="mt-2 break-words text-sm font-semibold text-slate-700">
                    {displayValue(
                      value
                    )}
                  </p>
                </div>
              )
            )}
          </div>
        </div>

        {/* FOOTER */}

        <div className="flex flex-col-reverse gap-3 border-t border-slate-100 px-5 py-5 sm:flex-row sm:justify-end sm:px-8">
          <button
            type="button"
            onClick={onClose}
            className="rounded-xl border border-slate-200 px-5 py-3 text-sm font-semibold text-slate-600 transition-all hover:bg-slate-50"
          >
            Close
          </button>

          <button
            type="button"
            onClick={onEdit}
            className="flex items-center justify-center gap-2 rounded-xl bg-blue-600 px-5 py-3 text-sm font-semibold text-white shadow-lg shadow-blue-100 transition-all hover:-translate-y-0.5 hover:bg-blue-700 hover:shadow-xl"
          >
            <MdEdit
              size={18}
            />
            Edit Trip
          </button>
        </div>
      </div>
    </div>
  );
};


/* =========================================================
   DELETE MODAL
========================================================= */

const DeleteTripModal = ({
  trip,
  saving,
  onCancel,
  onDelete,
}) => (
  <div
    className="fixed inset-0 z-[60] flex items-center justify-center bg-slate-950/70 p-4 backdrop-blur-sm"
    onMouseDown={(event) => {
      if (
        event.target ===
        event.currentTarget &&
        !saving
      ) {
        onCancel();
      }
    }}
  >
    <div className="w-full max-w-md overflow-hidden rounded-[2rem] bg-white shadow-2xl animate-[modalIn_0.3s_ease-out]">
      {/* RED HEADER */}

      <div className="relative bg-gradient-to-br from-red-500 to-red-700 px-7 py-7 text-white">
        <button
          type="button"
          onClick={onCancel}
          disabled={saving}
          aria-label="Close delete confirmation"
          className="absolute right-5 top-5 flex h-10 w-10 items-center justify-center rounded-full bg-white/10 text-white transition-all hover:rotate-90 hover:bg-white/20 disabled:opacity-50"
        >
          <MdClose size={21} />
        </button>

        <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-white/20 backdrop-blur-sm">
          <MdDelete
            size={30}
          />
        </div>

        <h2 className="mt-5 pr-12 text-3xl font-bold sm:text-4xl">
          Delete Trip?
        </h2>

        <p className="mt-2 text-sm leading-6 text-red-100">
          This action permanently removes the trip record from your database.
        </p>
      </div>

      <div className="p-7">
        <div className="flex items-center gap-4 rounded-2xl border border-slate-200 bg-slate-50 p-4">
          <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-blue-100 text-blue-600">
            <MdRoute
              size={25}
            />
          </div>

          <div className="min-w-0">
            <p className="font-bold text-slate-800">
              {trip?.start_location ||
                "Trip"}{" "}
              →{" "}
              {trip?.destination ||
                ""}
            </p>

            <p className="truncate text-sm text-slate-500">
              {formatDate(
                trip?.trip_date
              )}
            </p>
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
            The trip record will be deleted from the Supabase{" "}
            <strong>
              trip_logs
            </strong>{" "}
            table and cannot be recovered from this application.
          </p>
        </div>

        <div className="mt-6 flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
          <button
            type="button"
            disabled={saving}
            onClick={
              onCancel
            }
            className="rounded-xl border border-slate-200 px-5 py-3 text-sm font-semibold text-slate-600 transition-all hover:bg-slate-50 disabled:opacity-50"
          >
            Cancel
          </button>

          <button
            type="button"
            disabled={saving}
            onClick={
              onDelete
            }
            className="flex items-center justify-center gap-2 rounded-xl bg-red-600 px-5 py-3 text-sm font-semibold text-white shadow-lg shadow-red-100 transition-all hover:-translate-y-0.5 hover:bg-red-700 hover:shadow-xl disabled:cursor-not-allowed disabled:opacity-60"
          >
            {saving ? (
              <>
                <span className="h-4 w-4 animate-spin rounded-full border-2 border-white/30 border-t-white" />
                Deleting...
              </>
            ) : (
              <>
                <MdDelete
                  size={18}
                />
                Permanently Delete
              </>
            )}
          </button>
        </div>
      </div>
    </div>
  </div>
);


/* =========================================================
   MAIN COMPONENT
========================================================= */

const TripLogs = () => {
  const [trips, setTrips] =
    useState([]);

  const [vehicles, setVehicles] =
    useState([]);

  const [drivers, setDrivers] =
    useState([]);

  const [
    fuelRecords,
    setFuelRecords,
  ] = useState([]);

  const [
    maintenanceRecords,
    setMaintenanceRecords,
  ] = useState([]);

  const [
    tollRecords,
    setTollRecords,
  ] = useState([]);

  const [loading, setLoading] =
    useState(true);

  const [saving, setSaving] =
    useState(false);

  const [search, setSearch] =
    useState("");

  const [
    statusFilter,
    setStatusFilter,
  ] = useState("all");

  const [
    routeFilter,
    setRouteFilter,
  ] = useState("all");

  const [
    vehicleFilter,
    setVehicleFilter,
  ] = useState("all");

  const [
    driverFilter,
    setDriverFilter,
  ] = useState("all");

  const [
    dateFilter,
    setDateFilter,
  ] = useState("all");

  const [
    showFilterForm,
    setShowFilterForm,
  ] = useState(false);

  const [
    rowsPerPage,
    setRowsPerPage,
  ] = useState(10);

  const [
    currentPage,
    setCurrentPage,
  ] = useState(1);

  const [
    selectedTrip,
    setSelectedTrip,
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

  const [
    showExpenseModal,
    setShowExpenseModal,
  ] = useState(false);

  const [
    tripForm,
    setTripForm,
  ] = useState(
    emptyTripForm
  );

  const [
    expenseForm,
    setExpenseForm,
  ] = useState({
    trip_id: "",
    expense_type: "",
    reference_id: "",
    amount: "",
    description: "",
  });

  const [
    tripExpenseDraft,
    setTripExpenseDraft,
  ] = useState({
    expenseType: "",
    referenceId: "",
    amount: "",
    reason: "",
  });

  const [
    tripExpenseItems,
    setTripExpenseItems,
  ] = useState([]);

  const [
    errorMessage,
    setErrorMessage,
  ] = useState("");

  const [
    successMessage,
    setSuccessMessage,
  ] = useState("");


  /* =======================================================
     FETCH ALL DATA
  ======================================================= */

  const fetchAll = async () => {
    try {
      setLoading(true);
      setErrorMessage("");

      const [
        tripsResponse,
        vehiclesResponse,
        driversResponse,
        fuelResponse,
        maintenanceResponse,
        tollResponse,
      ] = await Promise.all([
        supabase
          .from("trip_logs")
          .select(`
            *,
            vehicle:vehicle_id (
              id,
              vehicle_number,
              vehicle_name,
              brand,
              vehicle_type,
              status
            ),
            driver:driver_id (
              id,
              driver_name,
              phone,
              status,
              photo_url
            )
          `)
          .order(
            "trip_date",
            {
              ascending: false,
            }
          ),

        supabase
          .from("vehicle")
          .select("*")
          .order(
            "vehicle_number",
            {
              ascending: true,
            }
          ),

        supabase
          .from("drivers")
          .select("*")
          .order(
            "driver_name",
            {
              ascending: true,
            }
          ),

        supabase
          .from("fuel_logs")
          .select("*")
          .gte(
            "fuel_date",
            getDateDaysAgo(15)
          )
          .order(
            "fuel_date",
            {
              ascending: false,
            }
          ),

        supabase
          .from(
            "maintanance_records"
          )
          .select("*")
          .gte(
            "maintanance_date",
            getDateDaysAgo(15)
          )
          .order(
            "maintanance_date",
            {
              ascending: false,
            }
          ),

        supabase
          .from("toll_logs")
          .select("*")
          .gte(
            "toll_date",
            getDateDaysAgo(15)
          )
          .order(
            "toll_date",
            {
              ascending: false,
            }
          ),
      ]);

      if (
        tripsResponse.error
      ) {
        throw tripsResponse.error;
      }

      if (
        vehiclesResponse.error
      ) {
        throw vehiclesResponse.error;
      }

      if (
        driversResponse.error
      ) {
        throw driversResponse.error;
      }

      /*
        These three modules are optional sources for
        the expense selector. If one table does not
        exist or returns an error, Trip Logs itself
        should still remain usable.
      */

      setTrips(
        tripsResponse.data || []
      );

      setVehicles(
        vehiclesResponse.data || []
      );

      setDrivers(
        driversResponse.data || []
      );

      setFuelRecords(
        fuelResponse.error
          ? []
          : fuelResponse.data || []
      );

      setMaintenanceRecords(
        maintenanceResponse.error
          ? []
          : maintenanceResponse.data ||
              []
      );

      setTollRecords(
        tollResponse.error
          ? []
          : tollResponse.data || []
      );
    } catch (error) {
      console.error(
        "SUPABASE TRIP LOG ERROR:",
        error
      );

      setErrorMessage(
        error?.message ||
          "Unable to load trip logs."
      );
    } finally {
      setLoading(false);
    }
  };


  useEffect(() => {
    fetchAll();
  }, []);


  /* =======================================================
     COUNTS
  ======================================================= */

  const dashboardCounts =
    useMemo(() => {
      const planned =
        trips.filter(
          (trip) =>
            normalizeStatus(
              trip.status
            ) === "planned"
        ).length;

      const inProgress =
        trips.filter(
          (trip) =>
            normalizeStatus(
              trip.status
            ) === "in_progress"
        ).length;

      const completed =
        trips.filter(
          (trip) =>
            normalizeStatus(
              trip.status
            ) === "completed"
        ).length;

      const cancelled =
        trips.filter(
          (trip) =>
            normalizeStatus(
              trip.status
            ) === "cancelled"
        ).length;

      return {
        total: trips.length,
        planned,
        inProgress,
        completed,
        cancelled,
      };
    }, [trips]);


  /* =======================================================
     SEARCH + FILTER
  ======================================================= */

  const filteredTrips =
    useMemo(() => {
      const searchValue =
        search
          .toLowerCase()
          .trim();

      return trips.filter(
        (trip) => {
          const vehicle =
            trip.vehicle;

          const driver =
            trip.driver;

          const routeValue = `${
            trip.start_location || ""
          } → ${trip.destination || ""}`;

          const matchesSearch =
            !searchValue ||
            String(
              vehicle?.vehicle_number ||
                ""
            )
              .toLowerCase()
              .includes(
                searchValue
              ) ||
            String(
              vehicle?.vehicle_name ||
                ""
            )
              .toLowerCase()
              .includes(
                searchValue
              ) ||
            String(
              driver?.driver_name ||
                ""
            )
              .toLowerCase()
              .includes(
                searchValue
              ) ||
            String(
              trip.start_location ||
                ""
            )
              .toLowerCase()
              .includes(
                searchValue
              ) ||
            String(
              trip.destination ||
                ""
            )
              .toLowerCase()
              .includes(
                searchValue
              ) ||
            String(
              trip.purpose ||
                ""
            )
              .toLowerCase()
              .includes(
                searchValue
              );

          const matchesStatus =
            statusFilter ===
              "all" ||
            normalizeStatus(
              trip.status
            ) ===
              normalizeStatus(
                statusFilter
              );

          const matchesRoute =
            routeFilter === "all" ||
            routeValue === routeFilter;

          const matchesVehicle =
            vehicleFilter === "all" ||
            String(
              trip.vehicle_id ||
                vehicle?.id ||
                ""
            ) === String(vehicleFilter);

          const matchesDriver =
            driverFilter === "all" ||
            String(
              trip.driver_id ||
                driver?.id ||
                ""
            ) === String(driverFilter);

          const matchesDate =
            dateFilter === "all" ||
            String(trip.trip_date || "") === String(dateFilter);

          return (
            matchesSearch &&
            matchesStatus &&
            matchesRoute &&
            matchesVehicle &&
            matchesDriver &&
            matchesDate
          );
        }
      );
    }, [
      trips,
      search,
      statusFilter,
      routeFilter,
      vehicleFilter,
      driverFilter,
      dateFilter,
    ]);


  /* =======================================================
     COMMON MODULE FORM / VIEW / FILTER CONFIG
  ======================================================= */

  const vehicleSelectOptions = vehicles.map((vehicle) => {
    const active = isVehicleActive(vehicle);

    return {
      value: vehicle.id,
      label: `${vehicle.vehicle_number || vehicle.vehicle_name || "Vehicle"}${
        vehicle.brand ? ` — ${vehicle.brand}` : ""
      }`,
      disabled: !active,
      reason: active ? "" : getVehicleStatusReason(vehicle),
    };
  });

  const driverSelectOptions = drivers.map((driver) => {
    const active = isDriverActive(driver);

    return {
      value: driver.id,
      label: `${driver.driver_name || driver.name || "Driver"}${
        driver.phone ? ` — ${driver.phone}` : ""
      }`,
      disabled: !active,
      reason: active ? "" : getDriverStatusReason(driver),
    };
  });

  const getTripFormFields = (forAdd = false) => [
    {
      name: "vehicle_id",
      label: "Vehicle",
      type: forAdd ? "searchable-select" : "select",
      options: forAdd
        ? vehicleSelectOptions
        : vehicleSelectOptions.map(({ disabled, reason, ...option }) => option),
      placeholder: forAdd ? "Search or select vehicle" : "Select vehicle",
      required: true,
      allowCustomValue: false,
    },
    {
      name: "driver_id",
      label: "Driver",
      type: forAdd ? "searchable-select" : "select",
      options: forAdd
        ? driverSelectOptions
        : driverSelectOptions.map(({ disabled, reason, ...option }) => option),
      placeholder: forAdd ? "Search or select driver" : "Select driver",
      required: true,
      allowCustomValue: false,
    },
    {
      name: "trip_date",
      label: "Trip Date",
      type: "date",
      required: true,
    },
    {
      name: "status",
      label: "Status",
      type: "select",
      options: tripStatusOptions.map((status) => ({
        value: status,
        label: formatStatus(status),
      })),
      placeholder: "Select status",
      required: true,
    },
    {
      name: "start_location",
      label: "Start Location",
      placeholder: "Enter starting location",
      required: true,
    },
    {
      name: "destination",
      label: "Destination",
      placeholder: "Enter destination",
      required: true,
    },
    {
      name: "start_odometer",
      label: "Start Odometer (km)",
      type: "number",
      placeholder: "25000",
      required: true,
    },
    {
      name: "end_odometer",
      label: "End Odometer (km)",
      type: "number",
      placeholder: "25150",
    },
    {
      name: "distance",
      label: "Distance (km)",
      type: "number",
      placeholder: "Automatically calculated",
    },
    {
      name: "purpose",
      label: "Purpose",
      type: "select",
      options: [
        { value: "business trip", label: "Business Trip" },
        { value: "delivery", label: "Delivery" },
        { value: "site visit", label: "Site Visit" },
        { value: "official travel", label: "Official Travel" },
        { value: "pickup", label: "Pickup" },
        { value: "drop-off", label: "Drop-off" },
        { value: "others", label: "Others" },
      ],
      placeholder: "Select purpose",
    },
    {
      name: "purpose_other",
      label: "Other Purpose",
      placeholder: "Enter purpose when Others is selected",
      description: "Use this field only when Purpose is Others.",
    },
    {
      name: "start_time",
      label: "Start Time",
      type: "datetime-local",
    },
    {
      name: "end_time",
      label: "End Time",
      type: "datetime-local",
    },
    {
      name: "trip_expenses",
      label: "Trip Expenses",
      type: "number",
      min: 0,
      step: "0.01",
      placeholder: "0.00",
    },
    {
      name: "remarks",
      label: "Remarks",
      type: "textarea",
      placeholder: "Enter any additional remarks...",
      rows: 4,
      className: "resize-none",
    },
  ];

  const getTripViewFields = (selectedTripValue) => [
    {
      name: "vehicle_id",
      label: "Vehicle",
      format: () => {
        const vehicle = selectedTripValue?.vehicle;
        return vehicle
          ? `${vehicle.vehicle_number || "Vehicle"}${
              vehicle.vehicle_name
                ? ` — ${vehicle.vehicle_name}`
                : ""
            }`
          : "—";
      },
    },
    {
      name: "driver_id",
      label: "Driver",
      format: () => selectedTripValue?.driver?.driver_name || "—",
    },
    {
      name: "trip_date",
      label: "Trip Date",
      format: (value) => formatDate(value),
    },
    { name: "start_location", label: "Start Location" },
    { name: "destination", label: "Destination" },
    {
      name: "start_odometer",
      label: "Start Odometer",
      format: (value) =>
        value != null
          ? `${formatNumber(value, 0)} km`
          : "—",
    },
    {
      name: "end_odometer",
      label: "End Odometer",
      format: (value) =>
        value != null
          ? `${formatNumber(value, 0)} km`
          : "—",
    },
    {
      name: "distance",
      label: "Distance",
      format: (value) =>
        value != null
          ? `${formatNumber(value)} km`
          : "—",
    },
    { name: "purpose", label: "Purpose" },
    {
      name: "start_time",
      label: "Start Time",
      format: (value) => formatDateTime(value),
    },
    {
      name: "end_time",
      label: "End Time",
      format: (value) => formatDateTime(value),
    },
    {
      name: "status",
      label: "Status",
      format: (value) => formatStatus(value),
    },
    {
      name: "trip_expenses",
      label: "Trip Expenses",
      format: (value) => formatCurrency(value),
    },
    { name: "remarks", label: "Remarks" },
  ];

  const getTripFilterFields = () => {
    const uniqueRoutes = Array.from(
      new Map(
        trips
          .map((trip) => {
            const route = `${trip.start_location || ""} → ${trip.destination || ""}`;
            return route.trim() !== "→"
              ? [route, route]
              : null;
          })
          .filter(Boolean)
      ).values()
    );

    const uniqueVehicles = Array.from(
      new Map(
        trips
          .map((trip) => {
            const vehicle = trip.vehicle;
            const id = trip.vehicle_id || vehicle?.id;
            if (!id) return null;
            return [
              String(id),
              `${vehicle?.vehicle_number || vehicle?.vehicle_name || "Vehicle"}${vehicle?.brand ? ` — ${vehicle.brand}` : ""}`,
            ];
          })
          .filter(Boolean)
      ).values()
    );

    const uniqueDrivers = Array.from(
      new Map(
        trips
          .map((trip) => {
            const driver = trip.driver;
            const id = trip.driver_id || driver?.id;
            if (!id) return null;
            return [
              String(id),
              `${driver?.driver_name || driver?.name || "Driver"}${driver?.phone ? ` — ${driver.phone}` : ""}`,
            ];
          })
          .filter(Boolean)
      ).values()
    );

    return [
      {
        name: "route",
        label: "Route",
        type: "select",
        placeholder: "All routes",
        options: [
          { label: "All routes", value: "" },
          ...uniqueRoutes.map(([value, label]) => ({ label, value })),
        ],
      },
      {
        name: "vehicle",
        label: "Vehicle",
        type: "select",
        placeholder: "All vehicles",
        options: [
          { label: "All vehicles", value: "" },
          ...uniqueVehicles.map(([value, label]) => ({ label, value })),
        ],
      },
      {
        name: "driver",
        label: "Driver",
        type: "select",
        placeholder: "All drivers",
        options: [
          { label: "All drivers", value: "" },
          ...uniqueDrivers.map(([value, label]) => ({ label, value })),
        ],
      },
      {
        name: "date",
        label: "Date",
        type: "select",
        placeholder: "All dates",
        options: [
          { label: "All dates", value: "" },
          ...Array.from(
            new Set(
              trips
                .map((trip) => String(trip.trip_date || "").trim())
                .filter(Boolean)
            )
          )
            .sort((a, b) => b.localeCompare(a))
            .map((date) => ({
              label: formatDate(date),
              value: date,
            })),
        ],
      },
      {
        name: "status",
        label: "Status",
        type: "select",
        placeholder: "All statuses",
        options: [
          { label: "All statuses", value: "" },
          ...Array.from(
            new Set(
              trips
                .map((trip) => normalizeStatus(trip.status))
                .filter(Boolean)
            )
          ).map((status) => ({
            label: formatStatus(status),
            value: status,
          })),
        ],
      },
    ];
  };


  /* =======================================================
     PAGINATION
  ======================================================= */

  const totalPages =
    Math.max(
      1,
      Math.ceil(
        filteredTrips.length /
          rowsPerPage
      )
    );

  const safeCurrentPage =
    Math.min(
      currentPage,
      totalPages
    );

  const startIndex =
    (safeCurrentPage - 1) *
    rowsPerPage;

  const displayedTrips =
    filteredTrips.slice(
      startIndex,
      startIndex +
        rowsPerPage
    );


  useEffect(() => {
    setCurrentPage(1);
  }, [
    search,
    statusFilter,
    routeFilter,
    vehicleFilter,
    driverFilter,
    dateFilter,
    rowsPerPage,
  ]);


  /* =======================================================
     SUCCESS MESSAGE
  ======================================================= */

  const showSuccess = (
    message
  ) => {
    setSuccessMessage(
      message
    );

    window.setTimeout(() => {
      setSuccessMessage("");
    }, 3000);
  };


  /* =======================================================
     FORM CHANGE
  ======================================================= */

  const handleTripFormChange = (
    event
  ) => {
    const {
      name,
      value,
    } = event.target;

    setTripForm(
      (previous) => ({
        ...previous,
        [name]: value,
      })
    );
  };


  /* =======================================================
     EXPENSE FORM CHANGE
  ======================================================= */

  const handleExpenseFormChange =
    (event) => {
      const {
        name,
        value,
      } = event.target;

      setExpenseForm(
        (previous) => {
          if (
            name ===
            "expense_type"
          ) {
            return {
              ...previous,
              expense_type:
                value,
              reference_id:
                "",
            };
          }

          return {
            ...previous,
            [name]: value,
          };
        }
      );
    };


  /* =======================================================
     OPEN ADD
  ======================================================= */

  const openAddModal = () => {
    setTripForm({
      ...emptyTripForm,
      trip_date:
        getToday(),
    });

    setTripExpenseDraft({
      expenseType: "",
      referenceId: "",
      amount: "",
      reason: "",
    });

    setTripExpenseItems([]);

    setSelectedTrip(
      null
    );

    setErrorMessage("");

    setShowAddModal(
      true
    );
  };


  /* =======================================================
     EMBEDDED TRIP EXPENSES
     Same expense selection/calculation logic used by the
     existing Trip Expense workflow, now inside Add Trip Log.
  ======================================================= */

  const getTripExpenseReferenceRecords = () => {
    if (tripExpenseDraft.expenseType === "fuel") return fuelRecords;
    if (tripExpenseDraft.expenseType === "maintenance") return maintenanceRecords;
    if (tripExpenseDraft.expenseType === "toll") return tollRecords;
    return [];
  };

  const getTripExpenseReferenceAmount = (record) => {
    if (!record) return "";
    if (tripExpenseDraft.expenseType === "fuel") return record.total_cost ?? "";
    if (tripExpenseDraft.expenseType === "maintenance") return record.cost ?? "";
    if (tripExpenseDraft.expenseType === "toll") return record.amount ?? "";
    return "";
  };

  const handleTripExpenseTypeChange = (event) => {
    const value = event.target.value;
    setTripExpenseDraft({
      expenseType: value,
      referenceId: "",
      amount: "",
      reason: "",
    });
  };

  const handleTripExpenseReferenceChange = (event) => {
    const value = event.target.value;
    const records = getTripExpenseReferenceRecords();
    const record = records.find((item) => item.id === value);
    const linkedAmount = getTripExpenseReferenceAmount(record);

    setTripExpenseDraft((previous) => ({
      ...previous,
      referenceId: value,
      amount: linkedAmount === "" ? "" : String(linkedAmount),
    }));
  };

  const addTripExpenseItem = () => {
    const { expenseType, referenceId, amount, reason } = tripExpenseDraft;

    if (!expenseType) {
      setErrorMessage("Please select an expense type.");
      return;
    }

    if (["fuel", "maintenance", "toll"].includes(expenseType) && !referenceId) {
      setErrorMessage(`Please select a ${formatStatus(expenseType)} record from the last 15 days.`);
      return;
    }

    if (expenseType === "others" && !reason.trim()) {
      setErrorMessage("Please enter the reason for Other expense.");
      return;
    }

    const numericAmount = Number(amount);
    if (!Number.isFinite(numericAmount) || numericAmount <= 0) {
      setErrorMessage("Please enter a valid amount greater than zero.");
      return;
    }

    const record = getTripExpenseReferenceRecords().find(
      (item) => item.id === referenceId
    );

    setTripExpenseItems((previous) => [
      ...previous,
      {
        id: `${Date.now()}-${Math.random()}`,
        expense_type: expenseType,
        reference_id: referenceId || null,
        amount: numericAmount,
        reason: reason.trim() || null,
        reference_record: record || null,
      },
    ]);

    setTripExpenseDraft({
      expenseType: "",
      referenceId: "",
      amount: "",
      reason: "",
    });
    setErrorMessage("");
  };

  const removeTripExpenseItem = (id) => {
    setTripExpenseItems((previous) =>
      previous.filter((item) => item.id !== id)
    );
  };

  const tripExpenseTotal = tripExpenseItems.reduce(
    (sum, item) => sum + (Number(item.amount) || 0),
    0
  );

  const renderTripExpenseSection = () => (
    <div className="md:col-span-2 mt-2 rounded-2xl border border-blue-100 bg-blue-50/50 p-4 sm:p-5">
      <div className="mb-4 flex flex-col gap-1 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h3 className="text-lg font-bold text-[#0d1830]">Add Trip Expenses</h3>
          <p className="mt-1 text-xs text-slate-500">
            Add multiple expenses using the same fuel, maintenance, toll and other expense logic.
          </p>
        </div>
        <span className="rounded-full bg-white px-3 py-1 text-xs font-bold text-blue-600 shadow-sm">
          {tripExpenseItems.length} item{tripExpenseItems.length === 1 ? "" : "s"}
        </span>
      </div>

      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        <div>
          <label className="mb-2 block text-sm font-semibold text-slate-700">
            Expense Type <span className="text-red-500">*</span>
          </label>
          <div className="relative">
            <select
              value={tripExpenseDraft.expenseType}
              onChange={handleTripExpenseTypeChange}
              className="h-12 w-full appearance-none rounded-xl border border-slate-200 bg-white px-4 pr-11 text-sm text-slate-700 outline-none transition-all focus:border-blue-400 focus:ring-4 focus:ring-blue-100"
            >
              <option value="">Select expense type</option>
              {expenseTypeOptions.map((type) => (
                <option key={type} value={type}>
                  {formatStatus(type)}
                </option>
              ))}
            </select>
            <MdExpandMore size={22} className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-slate-400" />
          </div>
        </div>

        <div>
          <label className="mb-2 block text-sm font-semibold text-slate-700">
            Amount <span className="text-red-500">*</span>
          </label>
          <div className="relative">
            <span className="absolute left-4 top-1/2 -translate-y-1/2 font-semibold text-slate-400">₹</span>
            <input
              type="number"
              min="0"
              step="0.01"
              value={tripExpenseDraft.amount}
              onChange={(event) =>
                setTripExpenseDraft((previous) => ({
                  ...previous,
                  amount: event.target.value,
                }))
              }
              placeholder="0.00"
              className="h-12 w-full rounded-xl border border-slate-200 bg-white pl-9 pr-4 text-sm text-slate-700 outline-none transition-all focus:border-blue-400 focus:ring-4 focus:ring-blue-100"
            />
          </div>
        </div>

        {["fuel", "maintenance", "toll"].includes(tripExpenseDraft.expenseType) && (
          <div className="md:col-span-2 rounded-2xl border border-blue-100 bg-white p-4">
            <label className="mb-2 block text-sm font-semibold text-slate-700">
              {formatStatus(tripExpenseDraft.expenseType)} Record — Last 15 Days <span className="text-red-500">*</span>
            </label>
            <div className="relative">
              <select
                value={tripExpenseDraft.referenceId}
                onChange={handleTripExpenseReferenceChange}
                className="h-12 w-full appearance-none rounded-xl border border-slate-200 bg-white px-4 pr-11 text-sm text-slate-700 outline-none transition-all focus:border-blue-400 focus:ring-4 focus:ring-blue-100"
              >
                <option value="">Select {formatStatus(tripExpenseDraft.expenseType)} record</option>
                {getTripExpenseReferenceRecords().map((record) => {
                  const date = record.fuel_date || record.maintanance_date || record.toll_date || record.date;
                  const cost = record.total_cost ?? record.cost ?? record.amount ?? 0;
                  const label = record.fuel_station || record.vendor || record.toll_plaza || record.location || "Record";
                  return (
                    <option key={record.id} value={record.id}>
                      {formatDate(date)} — {formatCurrency(cost)} — {displayValue(label)}
                    </option>
                  );
                })}
              </select>
              <MdExpandMore size={22} className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-slate-400" />
            </div>
          </div>
        )}

        {tripExpenseDraft.expenseType === "others" && (
          <div className="md:col-span-2">
            <label className="mb-2 block text-sm font-semibold text-slate-700">
              Reason <span className="text-red-500">*</span>
            </label>
            <input
              value={tripExpenseDraft.reason}
              onChange={(event) =>
                setTripExpenseDraft((previous) => ({
                  ...previous,
                  reason: event.target.value,
                }))
              }
              placeholder="Enter the reason for this expense"
              className="h-12 w-full rounded-xl border border-slate-200 bg-white px-4 text-sm text-slate-700 outline-none transition-all focus:border-blue-400 focus:ring-4 focus:ring-blue-100"
            />
          </div>
        )}
      </div>

      <button
        type="button"
        onClick={addTripExpenseItem}
        className="mt-5 flex w-full items-center justify-center gap-2 rounded-xl bg-[#1769ff] px-5 py-3 text-sm font-bold text-white shadow-lg shadow-blue-100 transition-all hover:-translate-y-0.5 hover:bg-[#0757e8] hover:shadow-xl active:scale-95"
      >
        <MdAdd size={20} />
        Add Expense
      </button>

      <div className="mt-5">
        {tripExpenseItems.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-slate-200 bg-white p-6 text-center text-sm text-slate-400">
            No expenses added yet.
          </div>
        ) : (
          <div className="space-y-3">
            {tripExpenseItems.map((item) => (
              <div key={item.id} className="flex items-start justify-between gap-4 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
                <div className="min-w-0">
                  <p className="font-bold capitalize text-slate-800">{formatStatus(item.expense_type)}</p>
                  {item.reason && <p className="mt-1 text-xs text-slate-500">{item.reason}</p>}
                  {item.reference_record && (
                    <p className="mt-1 text-xs text-slate-400">
                      Linked record: {formatDate(item.reference_record.fuel_date || item.reference_record.maintanance_date || item.reference_record.toll_date || item.reference_record.date)}
                    </p>
                  )}
                </div>
                <div className="flex shrink-0 items-center gap-3">
                  <span className="font-bold text-[#0d1830]">{formatCurrency(item.amount)}</span>
                  <button
                    type="button"
                    onClick={() => removeTripExpenseItem(item.id)}
                    aria-label="Remove expense"
                    className="flex h-9 w-9 items-center justify-center rounded-xl bg-red-50 text-red-600 transition-all hover:rotate-90 hover:bg-red-100"
                  >
                    <MdClose size={19} />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      <div className="mt-5 rounded-2xl border border-blue-200 bg-white p-4">
        <div className="flex items-center justify-between gap-4">
          <div>
            <p className="text-xs font-bold uppercase tracking-wider text-blue-500">Total Trip Expenses</p>
            <p className="mt-1 text-xs text-slate-500">Added to this new trip when saved</p>
          </div>
          <p className="text-2xl font-extrabold text-[#0d1830]">{formatCurrency(tripExpenseTotal)}</p>
        </div>
      </div>
    </div>
  );


  /* =======================================================
     ADD TRIP
  ======================================================= */

  const handleAddTrip =
    async (submittedForm = tripForm) => {
      const currentForm =
        submittedForm?.target
          ? tripForm
          : submittedForm || tripForm;

      if (
        !currentForm.vehicle_id
      ) {
        setErrorMessage(
          "Please select a vehicle."
        );
        return;
      }

      if (
        !currentForm.driver_id
      ) {
        setErrorMessage(
          "Please select a driver."
        );
        return;
      }

      const vehicle =
        vehicles.find(
          (item) =>
            item.id ===
            currentForm.vehicle_id
        );

      const driver =
        drivers.find(
          (item) =>
            item.id ===
            currentForm.driver_id
        );

      if (
        !isVehicleActive(
          vehicle
        )
      ) {
        setErrorMessage(
          getVehicleStatusReason(
            vehicle
          )
        );
        return;
      }

      if (
        !isDriverActive(
          driver
        )
      ) {
        setErrorMessage(
          getDriverStatusReason(
            driver
          )
        );
        return;
      }

      if (
        String(currentForm.purpose || "").toLowerCase() === "others" &&
        !String(currentForm.purpose_other || "").trim()
      ) {
        setErrorMessage("Please enter the other purpose.");
        return;
      }

      const distance =
        calculateDistance(
          currentForm.start_odometer,
          currentForm.end_odometer
        );

      if (
        currentForm.end_odometer !==
          "" &&
        currentForm.start_odometer !==
          "" &&
        distance === ""
      ) {
        setErrorMessage(
          "End odometer cannot be less than start odometer."
        );
        return;
      }

      try {
        setSaving(true);
        setErrorMessage("");

        const payload = {
          vehicle_id:
            currentForm.vehicle_id,

          driver_id:
            currentForm.driver_id,

          trip_date:
            currentForm.trip_date ||
            null,

          start_location:
            currentForm.start_location.trim() ||
            null,

          destination:
            currentForm.destination.trim() ||
            null,

          start_odometer:
            currentForm.start_odometer ===
            ""
              ? null
              : Number(
                  currentForm.start_odometer
                ),

          end_odometer:
            currentForm.end_odometer ===
            ""
              ? null
              : Number(
                  currentForm.end_odometer
                ),

          distance:
            distance !== ""
              ? Number(
                  distance
                )
              : currentForm.distance ===
                ""
              ? null
              : Number(
                  currentForm.distance
                ),

          purpose:
            currentForm.purpose === "others"
              ? (currentForm.purpose_other || "").trim() || "Others"
              : currentForm.purpose.trim() || null,

          remarks:
            currentForm.remarks.trim() ||
            null,

          start_time:
            currentForm.start_time ||
            null,

          end_time:
            currentForm.end_time ||
            null,

          status:
            currentForm.status ||
            "planned",

          trip_expenses: tripExpenseTotal,
        };

        const {
          error,
        } = await supabase
          .from("trip_logs")
          .insert([
            payload,
          ]);

        if (error) {
          throw error;
        }

        setShowAddModal(
          false
        );

        setTripForm(
          emptyTripForm
        );

        setTripExpenseDraft({
          expenseType: "",
          referenceId: "",
          amount: "",
          reason: "",
        });

        setTripExpenseItems([]);

        await fetchAll();

        showSuccess(
          "Trip added successfully."
        );
      } catch (error) {
        console.error(
          "ADD TRIP LOG ERROR:",
          error
        );

        setErrorMessage(
          error?.message ||
            "Unable to add trip."
        );
      } finally {
        setSaving(false);
      }
    };


  /* =======================================================
     EDIT
  ======================================================= */

  const handleEdit = (
    trip
  ) => {
    setSelectedTrip(
      trip
    );

    setTripForm({
      vehicle_id:
        trip.vehicle_id ||
        "",

      driver_id:
        trip.driver_id ||
        "",

      trip_date:
        trip.trip_date ||
        "",

      start_location:
        trip.start_location ||
        "",

      destination:
        trip.destination ||
        "",

      start_odometer:
        trip.start_odometer ??
        "",

      end_odometer:
        trip.end_odometer ??
        "",

      distance:
        trip.distance ??
        "",

      purpose:
        [
          "business trip",
          "delivery",
          "site visit",
          "official travel",
          "pickup",
          "drop-off",
        ].includes(
          String(trip.purpose || "").toLowerCase()
        )
          ? trip.purpose
          : trip.purpose
            ? "others"
            : "",

      purpose_other:
        trip.purpose &&
        ![
          "business trip",
          "delivery",
          "site visit",
          "official travel",
          "pickup",
          "drop-off",
        ].includes(
          String(trip.purpose || "").toLowerCase()
        )
          ? trip.purpose
          : "",

      trip_expenses:
        trip.trip_expenses ??
        "",

      remarks:
        trip.remarks ||
        "",

      start_time:
        trip.start_time
          ? String(
              trip.start_time
            ).slice(
              0,
              16
            )
          : "",

      end_time:
        trip.end_time
          ? String(
              trip.end_time
            ).slice(
              0,
              16
            )
          : "",

      status:
        trip.status ||
        "planned",
    });

    setErrorMessage("");

    setShowEditModal(
      true
    );
  };


  /* =======================================================
     UPDATE
  ======================================================= */

  const handleUpdateTrip =
    async (submittedForm = tripForm) => {
      const currentForm =
        submittedForm?.target
          ? tripForm
          : submittedForm || tripForm;

      if (
        !selectedTrip?.id
      ) {
        setErrorMessage(
          "Trip ID is missing."
        );
        return;
      }

      const vehicle =
        vehicles.find(
          (item) =>
            item.id ===
            currentForm.vehicle_id
        );

      const driver =
        drivers.find(
          (item) =>
            item.id ===
            currentForm.driver_id
        );

      /*
        Existing inactive vehicle/driver is allowed to remain
        during edit so old records can still be edited.
        But selecting a different inactive one is prevented.
      */

      const originalVehicle =
        vehicles.find(
          (item) =>
            item.id ===
            selectedTrip.vehicle_id
        );

      const originalDriver =
        drivers.find(
          (item) =>
            item.id ===
            selectedTrip.driver_id
        );

      if (
        !isVehicleActive(
          vehicle
        ) &&
        currentForm.vehicle_id !==
          selectedTrip.vehicle_id
      ) {
        setErrorMessage(
          getVehicleStatusReason(
            vehicle
          )
        );
        return;
      }

      if (
        !isDriverActive(
          driver
        ) &&
        currentForm.driver_id !==
          selectedTrip.driver_id
      ) {
        setErrorMessage(
          getDriverStatusReason(
            driver
          )
        );
        return;
      }

      if (
        String(currentForm.purpose || "").toLowerCase() === "others" &&
        !String(currentForm.purpose_other || "").trim()
      ) {
        setErrorMessage("Please enter the other purpose.");
        return;
      }

      const distance =
        calculateDistance(
          currentForm.start_odometer,
          currentForm.end_odometer
        );

      if (
        currentForm.end_odometer !==
          "" &&
        currentForm.start_odometer !==
          "" &&
        distance === ""
      ) {
        setErrorMessage(
          "End odometer cannot be less than start odometer."
        );
        return;
      }

      try {
        setSaving(true);
        setErrorMessage("");

        const payload = {
          vehicle_id:
            currentForm.vehicle_id,

          driver_id:
            currentForm.driver_id,

          trip_date:
            currentForm.trip_date ||
            null,

          start_location:
            currentForm.start_location.trim() ||
            null,

          destination:
            currentForm.destination.trim() ||
            null,

          start_odometer:
            currentForm.start_odometer ===
            ""
              ? null
              : Number(
                  currentForm.start_odometer
                ),

          end_odometer:
            currentForm.end_odometer ===
            ""
              ? null
              : Number(
                  currentForm.end_odometer
                ),

          distance:
            distance !== ""
              ? Number(
                  distance
                )
              : currentForm.distance ===
                ""
              ? null
              : Number(
                  currentForm.distance
                ),

          purpose:
            currentForm.purpose === "others"
              ? (currentForm.purpose_other || "").trim() || "Others"
              : currentForm.purpose.trim() || null,

          remarks:
            currentForm.remarks.trim() ||
            null,

          start_time:
            currentForm.start_time ||
            null,

          end_time:
            currentForm.end_time ||
            null,

          status:
            currentForm.status ||
            "planned",

          trip_expenses:
            currentForm.trip_expenses === "" ||
            currentForm.trip_expenses === null ||
            currentForm.trip_expenses === undefined
              ? 0
              : Number(currentForm.trip_expenses),
        };

        const {
          error,
        } = await supabase
          .from("trip_logs")
          .update(payload)
          .eq(
            "id",
            selectedTrip.id
          );

        if (error) {
          throw error;
        }

        setShowEditModal(
          false
        );

        setSelectedTrip(
          null
        );

        await fetchAll();

        showSuccess(
          "Trip updated successfully."
        );
      } catch (error) {
        console.error(
          "UPDATE TRIP LOG ERROR:",
          error
        );

        setErrorMessage(
          error?.message ||
            "Unable to update trip."
        );
      } finally {
        setSaving(false);
      }
    };


  /* =======================================================
     DELETE
  ======================================================= */

  const handleDeleteTrip =
    async () => {
      if (
        !selectedTrip?.id
      ) {
        setErrorMessage(
          "Trip ID is missing."
        );
        return;
      }

      try {
        setSaving(true);
        setErrorMessage("");

        const {
          error,
        } = await supabase
          .from("trip_logs")
          .delete()
          .eq(
            "id",
            selectedTrip.id
          );

        if (error) {
          throw error;
        }

        setTrips(
          (previous) =>
            previous.filter(
              (trip) =>
                trip.id !==
                selectedTrip.id
            )
        );

        setShowDeleteModal(
          false
        );

        setSelectedTrip(
          null
        );

        showSuccess(
          "Trip permanently deleted."
        );
      } catch (error) {
        console.error(
          "DELETE TRIP LOG ERROR:",
          error
        );

        setErrorMessage(
          error?.message ||
            "Unable to delete trip."
        );
      } finally {
        setSaving(false);
      }
    };


  /* =======================================================
     ADD EXPENSES
  ======================================================= */

  const openExpenseModal = () => {
    setExpenseForm({
      trip_id: selectedTrip?.id || "",
      expense_type: "",
      reference_id: "",
      amount: "",
      description: "",
    });

    setErrorMessage("");
    setShowExpenseModal(true);
  };


  const handleAddExpense = async (expenseItems, tripId) => {
    if (!tripId) {
      setErrorMessage("Please select a trip.");
      return;
    }

    if (!Array.isArray(expenseItems) || expenseItems.length === 0) {
      setErrorMessage("Please add at least one expense.");
      return;
    }

    try {
      setSaving(true);
      setErrorMessage("");

      const selectedTripRecord = trips.find(
        (trip) => trip.id === tripId
      );

      if (!selectedTripRecord) {
        throw new Error("Selected trip could not be found.");
      }

      const currentExpense =
        Number(selectedTripRecord.trip_expenses) || 0;

      const addedExpense = expenseItems.reduce(
        (sum, item) => sum + (Number(item.amount) || 0),
        0
      );

      const newExpenseTotal = currentExpense + addedExpense;

      const { error } = await supabase
        .from("trip_logs")
        .update({
          trip_expenses: newExpenseTotal,
        })
        .eq("id", tripId);

      if (error) {
        throw error;
      }

      setShowExpenseModal(false);
      setExpenseForm({
        trip_id: "",
        expense_type: "",
        reference_id: "",
        amount: "",
        description: "",
      });
      setSelectedTrip(null);

      await fetchAll();

      showSuccess(
        `${expenseItems.length} expense item${expenseItems.length === 1 ? "" : "s"} added successfully. Total: ${formatCurrency(newExpenseTotal)}`
      );
    } catch (error) {
      console.error("ADD TRIP EXPENSE ERROR:", error);
      setErrorMessage(
        error?.message || "Unable to add trip expenses."
      );
    } finally {
      setSaving(false);
    }
  };


  /* =======================================================
     UI
  ======================================================= */

  return (
    <div className="min-h-full bg-[#eef3f8] p-4 sm:p-5 lg:p-6">
      {/* COMMON MODULE HEADER */}

      <ModuleHeader
        icon={<MdRoute size={27} />}
        title="Trip Logs"
        description="Manage and monitor all company trips"
        actionLabel="Add Trip Log"
        actionIcon={
          <MdAdd
            size={22}
            className="transition-transform duration-300 group-hover:rotate-90"
          />
        }
        onAction={openAddModal}
      />

      {/* SUCCESS */}

      {successMessage && (
        <div className="fixed right-4 top-4 z-[100] flex max-w-[calc(100vw-2rem)] items-center gap-3 rounded-2xl border border-green-200 bg-white px-5 py-4 text-sm font-semibold text-green-700 shadow-2xl sm:right-6 sm:top-6">
          <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-green-100">
            <MdCheckCircle
              size={20}
            />
          </div>

          {successMessage}
        </div>
      )}


      {/* ERROR */}

      {errorMessage && (
        <div className="mb-5 rounded-2xl border border-red-200 bg-red-50 px-5 py-4 text-sm text-red-700">
          <div className="flex items-start justify-between gap-4">
            <div className="flex gap-3">
              <MdError
                size={22}
                className="mt-0.5 shrink-0"
              />

              <div>
                <strong className="font-semibold">
                  Something went wrong
                </strong>

                <p className="mt-1 break-words">
                  {errorMessage}
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={() =>
                setErrorMessage("")
              }
              className="shrink-0 text-lg font-bold text-red-400 transition hover:text-red-700"
            >
              <MdClose />
            </button>
          </div>
        </div>
      )}


      {/* DASHBOARD */}

      <div className="mb-6 grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <DashboardCard
          title="Total Trips"
          value={
            dashboardCounts.total
          }
          subtitle="All recorded trips"
          icon={MdRoute}
          iconClass="bg-blue-100 text-blue-600"
          onClick={() => {
            setStatusFilter(
              "all"
            );
            setRouteFilter("all");
            setVehicleFilter("all");
            setDriverFilter("all");
            setDateFilter("all");
            setSearch("");
          }}
        />

        <DashboardCard
          title="Planned"
          value={
            dashboardCounts.planned
          }
          subtitle="Upcoming trips"
          icon={MdCalendarToday}
          iconClass="bg-blue-100 text-blue-600"
          onClick={() =>
            setStatusFilter(
              "planned"
            )
          }
        />

        <DashboardCard
          title="In Progress"
          value={
            dashboardCounts.inProgress
          }
          subtitle="Currently running"
          icon={MdAccessTime}
          iconClass="bg-yellow-100 text-yellow-600"
          onClick={() =>
            setStatusFilter(
              "in_progress"
            )
          }
        />

        <DashboardCard
          title="Completed"
          value={
            dashboardCounts.completed
          }
          subtitle="Successfully completed"
          icon={MdCheckCircle}
          iconClass="bg-green-100 text-green-600"
          onClick={() =>
            setStatusFilter(
              "completed"
            )
          }
        />
      </div>


      {/* COMMON MODULE TOOLBAR */}

      <div className="mt-6">
        <ModuleToolbar
          searchValue={search}
          onSearchChange={setSearch}
          searchPlaceholder="Search by vehicle, driver, route, type, location, destination..."
          showFilter={false}
          onRefresh={fetchAll}
        >
          <div className="flex items-center gap-2 text-sm text-slate-500">
            <span>Showing</span>
            <span className="font-semibold text-slate-700">
              {filteredTrips.length}
            </span>
            <span>trips</span>
          </div>

          <button
            type="button"
            onClick={() => setShowFilterForm(true)}
            className="group flex h-11 items-center justify-center gap-2 rounded-xl border border-slate-200 bg-slate-50 px-4 text-sm font-semibold text-slate-600 transition-all hover:-translate-y-0.5 hover:bg-white hover:text-blue-600 hover:shadow-md active:scale-95"
          >
            <MdFilterList size={20} />
            Filter
          </button>

          <div className="relative min-w-[140px]">
            <MdViewList
              size={20}
              className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
            />
            <select
              value={rowsPerPage}
              onChange={(event) =>
                setRowsPerPage(Number(event.target.value))
              }
              className="h-11 w-full appearance-none rounded-xl border border-slate-200 bg-slate-50 pl-10 pr-9 text-sm text-slate-700 outline-none transition-all focus:border-blue-400 focus:bg-white focus:ring-2 focus:ring-blue-100"
            >
              <option value={5}>5 Rows</option>
              <option value={10}>10 Rows</option>
              <option value={20}>20 Rows</option>
              <option value={50}>50 Rows</option>
            </select>
            <MdExpandMore
              size={20}
              className="pointer-events-none absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400"
            />
          </div>
        </ModuleToolbar>
      </div>

      {/* TABLE */}

      <div className="mt-6">
        <ModuleTableCard>
          <div className="overflow-x-auto">
          <table className="w-full min-w-[1500px]">
            <thead>
              <tr className="bg-gradient-to-r from-[#0d162d] via-[#12244a] to-[#173c80] text-left text-sm text-white">
                <th className="whitespace-nowrap px-5 py-4 font-semibold">
                  Trip
                </th>

                <th className="whitespace-nowrap px-5 py-4 font-semibold">
                  Vehicle
                </th>

                <th className="whitespace-nowrap px-5 py-4 font-semibold">
                  Driver
                </th>

                <th className="whitespace-nowrap px-5 py-4 font-semibold">
                  Date
                </th>

                <th className="whitespace-nowrap px-5 py-4 font-semibold">
                  Distance
                </th>

                <th className="whitespace-nowrap px-5 py-4 font-semibold">
                  Purpose
                </th>

                <th className="whitespace-nowrap px-5 py-4 font-semibold">
                  Status
                </th>

                <th className="whitespace-nowrap px-5 py-4 font-semibold">
                  Expenses
                </th>

                <th className="whitespace-nowrap px-5 py-4 text-center font-semibold">
                  Actions
                </th>
              </tr>
            </thead>

            <tbody>
              {loading ? (
                <tr>
                  <td
                    colSpan="9"
                    className="px-5 py-20 text-center"
                  >
                    <div className="flex flex-col items-center">
                      <div className="relative h-14 w-14">
                        <div className="absolute inset-0 rounded-full border-4 border-blue-100" />

                        <div className="absolute inset-0 animate-spin rounded-full border-4 border-transparent border-t-blue-600" />
                      </div>

                      <p className="mt-5 text-sm text-slate-500">
                        Loading trips...
                      </p>
                    </div>
                  </td>
                </tr>
              ) : displayedTrips.length ===
                0 ? (
                <tr>
                  <td
                    colSpan="9"
                    className="px-5 py-20 text-center"
                  >
                    <div className="mx-auto flex h-20 w-20 items-center justify-center rounded-3xl bg-blue-50 text-blue-500">
                      <MdRoute
                        size={42}
                      />
                    </div>

                    <p className="mt-4 font-semibold text-slate-700">
                      No trips found
                    </p>

                    <p className="mt-1 text-sm text-slate-500">
                      Try changing your search or filter.
                    </p>
                  </td>
                </tr>
              ) : (
                displayedTrips.map(
                  (
                    trip,
                    index
                  ) => (
                    <tr
                      key={
                        trip.id
                      }
                      className="group border-t border-slate-100 transition-all duration-300 hover:bg-blue-50/40 hover:shadow-[inset_4px_0_0_#1769ff]"
                      style={{
                        animation:
                          "fadeUp 0.35s ease-out both",
                        animationDelay: `${
                          index *
                          45
                        }ms`,
                      }}
                    >
                      {/* TRIP */}

                      <td className="px-5 py-4">
                        <div className="flex items-center gap-3">
                          <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-blue-50 text-blue-600">
                            <MdRoute
                              size={25}
                            />
                          </div>

                          <div className="min-w-0">
                            <div className="font-semibold text-[#17233f] transition-colors group-hover:text-blue-700">
                              {displayValue(
                                trip.start_location
                              )}{" "}
                              →{" "}
                              {displayValue(
                                trip.destination
                              )}
                            </div>

                            <div className="text-xs text-slate-400">
                              ID:{" "}
                              {trip.id
                                ? String(
                                    trip.id
                                  ).slice(
                                    0,
                                    8
                                  )
                                : "—"}
                            </div>
                          </div>
                        </div>
                      </td>

                      {/* VEHICLE */}

                      <td className="px-5 py-4">
                        <div className="flex items-center gap-3">
                          <CommonVehicleAvatar
                            vehicle={trip.vehicle}
                          />

                          <div className="min-w-0">
                            <div className="font-semibold text-slate-700">
                              {displayValue(
                                trip
                                  .vehicle
                                  ?.vehicle_number
                              )}
                            </div>

                            <div className="text-xs text-slate-400">
                              {displayValue(
                                trip
                                  .vehicle
                                  ?.vehicle_name
                              )}
                            </div>
                          </div>
                        </div>
                      </td>

                      {/* DRIVER */}

                      <td className="px-5 py-4">
                        <div className="flex items-center gap-3">
                          <CommonDriverAvatar
                            driver={trip.driver}
                          />

                          <div className="min-w-0">
                            <div className="font-semibold text-slate-700">
                              {displayValue(
                                trip
                                  .driver
                                  ?.driver_name
                              )}
                            </div>

                            <div className="text-xs text-slate-400">
                              {displayValue(
                                trip
                                  .driver
                                  ?.phone
                              )}
                            </div>
                          </div>
                        </div>
                      </td>

                      {/* DATE */}

                      <td className="whitespace-nowrap px-5 py-4 text-sm text-slate-700">
                        <div className="flex items-center gap-2">
                          <MdCalendarToday
                            size={18}
                            className="text-blue-500"
                          />

                          {formatDate(
                            trip.trip_date
                          )}
                        </div>
                      </td>

                      {/* DISTANCE */}

                      <td className="whitespace-nowrap px-5 py-4 text-sm text-slate-700">
                        <div className="flex items-center gap-2">
                          <MdSpeed
                            size={19}
                            className="text-blue-500"
                          />

                          {trip.distance !=
                          null
                            ? `${formatNumber(
                                trip.distance
                              )} km`
                            : "—"}
                        </div>
                      </td>

                      {/* PURPOSE */}

                      <td className="max-w-[220px] px-5 py-4 text-sm text-slate-700">
                        <span className="line-clamp-2">
                          {displayValue(
                            trip.purpose
                          )}
                        </span>
                      </td>

                      {/* STATUS */}

                      <td className="px-5 py-4">
                        <span
                          className={`
                            inline-flex
                            items-center
                            gap-1.5
                            whitespace-nowrap
                            rounded-full
                            px-3 py-1
                            text-xs
                            font-semibold
                            transition-all
                            duration-300
                            hover:scale-105
                            ${getTripStatusClass(
                              trip.status
                            )}
                          `}
                        >
                          <span
                            className={`
                              h-1.5
                              w-1.5
                              rounded-full
                              ${getTripStatusDot(
                                trip.status
                              )}
                            `}
                          />

                          {formatStatus(
                            trip.status
                          )}
                        </span>
                      </td>

                      {/* EXPENSE */}

                      <td className="whitespace-nowrap px-5 py-4 text-sm font-semibold text-slate-700">
                        {formatCurrency(
                          trip.trip_expenses
                        )}
                      </td>

                      {/* ACTIONS */}

                      <td className="px-5 py-4">
                        <div className="flex items-center justify-center gap-2">
                          <button
                            type="button"
                            title="View trip"
                            onClick={() => {
                              setSelectedTrip(
                                trip
                              );
                              setShowViewModal(
                                true
                              );
                            }}
                            className="flex h-10 w-10 items-center justify-center rounded-xl bg-blue-50 text-blue-600 transition-all duration-200 hover:-translate-y-1 hover:bg-blue-100 hover:shadow-md active:scale-90"
                          >
                            <MdVisibility
                              size={20}
                            />
                          </button>

                          <button
                            type="button"
                            title="Edit trip"
                            onClick={() =>
                              handleEdit(
                                trip
                              )
                            }
                            className="flex h-10 w-10 items-center justify-center rounded-xl bg-yellow-50 text-yellow-600 transition-all duration-200 hover:-translate-y-1 hover:bg-yellow-100 hover:shadow-md active:scale-90"
                          >
                            <MdEdit
                              size={19}
                            />
                          </button>

                          <button
                            type="button"
                            title="Permanently delete trip"
                            onClick={() => {
                              setSelectedTrip(
                                trip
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
                  )
                )
              )}
            </tbody>
          </table>
        </div>

        {/* PAGINATION */}

        {!loading &&
          filteredTrips.length >
            0 && (
            <div className="flex flex-col gap-3 border-t border-slate-100 px-5 py-4 sm:flex-row sm:items-center sm:justify-between">
              <p className="text-sm text-slate-500">
                Showing{" "}
                <span className="font-semibold text-slate-700">
                  {startIndex +
                    1}
                </span>{" "}
                to{" "}
                <span className="font-semibold text-slate-700">
                  {Math.min(
                    startIndex +
                      rowsPerPage,
                    filteredTrips.length
                  )}
                </span>{" "}
                of{" "}
                <span className="font-semibold text-slate-700">
                  {
                    filteredTrips.length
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
                  {safeCurrentPage}{" "}
                  /{" "}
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
        </ModuleTableCard>
      </div>


      {/* COMMON VIEW MODEL */}

      <CommonViewModel
        open={showViewModal && Boolean(selectedTrip)}
        onClose={() => {
          setShowViewModal(false);
          setSelectedTrip(null);
        }}
        onEdit={
          selectedTrip
            ? () => {
                setShowViewModal(false);
                handleEdit(selectedTrip);
              }
            : undefined
        }
        title="View Trip Log"
        description="View complete trip information"
        entityName="Trip Log"
        entity={selectedTrip || {}}
        avatar={
          selectedTrip ? (
            <CommonVehicleAvatar vehicle={selectedTrip.vehicle} large />
          ) : null
        }
        fields={getTripViewFields(selectedTrip)}
      />

      {/* COMMON ADD FORM */}

      <CommonAddForm
        open={showAddModal}
        onClose={() => {
          if (!saving) {
            setShowAddModal(false);
            setErrorMessage("");
          }
        }}
        onSubmit={handleAddTrip}
        title="Add Trip Log"
        description="Create a new company trip record"
        entityName="Trip"
        initialData={tripForm}
        loading={saving}
        avatar={<MdDirectionsCar size={25} />}
        fields={getTripFormFields(true)}
        renderPreview={() => renderTripExpenseSection()}
      />

      {/* COMMON EDIT FORM */}

      <CommonEditForm
        open={showEditModal && Boolean(selectedTrip)}
        onClose={() => {
          if (!saving) {
            setShowEditModal(false);
            setSelectedTrip(null);
            setErrorMessage("");
          }
        }}
        onSubmit={handleUpdateTrip}
        title="Edit Trip Log"
        description="Update trip information"
        entityName="Trip"
        initialData={tripForm}
        loading={saving}
        avatar={
          selectedTrip ? (
            <CommonVehicleAvatar vehicle={selectedTrip.vehicle} large />
          ) : null
        }
        fields={getTripFormFields(false)}
      />

      {/* COMMON DELETE MODEL */}

      <CommonDeleteModel
        open={showDeleteModal && Boolean(selectedTrip)}
        onClose={() => {
          if (!saving) {
            setShowDeleteModal(false);
            setSelectedTrip(null);
          }
        }}
        onConfirm={handleDeleteTrip}
        entityName="Trip Log"
        title="Delete Trip Log"
        description="Are you sure you want to permanently delete this trip log? This will remove the record from the Supabase trip_logs table."
        entity={selectedTrip || {}}
        loading={saving}
        avatar={
          selectedTrip ? (
            <CommonVehicleAvatar vehicle={selectedTrip.vehicle} large />
          ) : null
        }
      />

      {/* COMMON FILTER FORM */}

      <CommonFilterForm
        isOpen={showFilterForm}
        onClose={() => setShowFilterForm(false)}
        onApply={(values) => {
          setRouteFilter(values.route || "all");
          setVehicleFilter(values.vehicle || "all");
          setDriverFilter(values.driver || "all");
          setDateFilter(values.date || "all");
          setStatusFilter(values.status || "all");
          setShowFilterForm(false);
        }}
        onClear={() => {
          setSearch("");
          setRouteFilter("all");
          setVehicleFilter("all");
          setDriverFilter("all");
          setDateFilter("all");
          setStatusFilter("all");
          setShowFilterForm(false);
        }}
        moduleLabel="TRIP LOGS"
        title="Filter Trip Logs"
        fields={getTripFilterFields()}
        initialValues={{
          route: routeFilter === "all" ? "" : routeFilter,
          vehicle: vehicleFilter === "all" ? "" : vehicleFilter,
          driver: driverFilter === "all" ? "" : driverFilter,
          date: dateFilter === "all" ? "" : dateFilter,
          status: statusFilter === "all" ? "" : statusFilter,
        }}
        clearLabel="Clear"
        applyLabel="Apply Filters"
      />

      {/* ANIMATIONS */}

      <style>{`
        @keyframes fadeUp {
          from {
            opacity: 0;
            transform: translateY(8px);
          }

          to {
            opacity: 1;
            transform: translateY(0);
          }
        }

        @keyframes modalIn {
          from {
            opacity: 0;
            transform: translateY(18px) scale(0.97);
          }

          to {
            opacity: 1;
            transform: translateY(0) scale(1);
          }
        }

        @keyframes fadeIn {
          from {
            opacity: 0;
          }

          to {
            opacity: 1;
          }
        }
      `}</style>
    </div>
  );
};


export default TripLogs;