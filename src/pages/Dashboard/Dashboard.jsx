import React, {
  useEffect,
  useMemo,
  useState,
} from "react";

import { useNavigate } from "react-router-dom";

import { motion } from "framer-motion";

import {
  AreaChart,
  Area,
  BarChart,
  Bar,
  PieChart,
  Pie,
  Cell,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer,
} from "recharts";

import {
  MdDashboard,
  MdDirectionsCar,
  MdPerson,
  MdRoute,
  MdLocalGasStation,
  MdBuild,
  MdReceiptLong,
  MdDescription,
  MdSecurity,
  MdEventBusy,
  MdTrendingUp,
  MdTrendingDown,
  MdArrowForward,
  MdError,
  MdPictureAsPdf,
  MdDownload,
  MdSpeed,
  MdAccessTime,
  MdCalendarToday,
  MdEmojiEvents,
  MdAccountBalanceWallet,
  MdToll,
} from "react-icons/md";

import jsPDF from "jspdf";
import autoTable from "jspdf-autotable";

import { supabase } from "../../lib/supabase";

import ModuleHeader from "../../components/common/ModuleHeader";
import CommonVehicleAvatar from "../../components/common/VehicleAvatar";


/* =========================================================
   THEME
========================================================= */

const CHART_COLORS = {
  fuel: "#1769ff",
  maintenance: "#f59e0b",
  service: "#10b981",
  toll: "#8b5cf6",
  blue: "#1769ff",
};

const PIE_COLORS = ["#1769ff", "#10b981", "#f59e0b", "#ef4444", "#94a3b8"];


/* =========================================================
   HELPERS
========================================================= */

const formatCurrency = (value) => {
  const number = Number(value) || 0;
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 0,
  }).format(number);
};

const formatNumber = (value) => {
  const number = Number(value) || 0;
  return new Intl.NumberFormat("en-IN", { maximumFractionDigits: 0 }).format(number);
};

const formatDate = (value) => {
  if (!value) return "—";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return String(value);
  return new Intl.DateTimeFormat("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  }).format(date);
};

const formatStatus = (value) =>
  String(value || "")
    .trim()
    .toLowerCase()
    .split(/[_\s]+/)
    .filter(Boolean)
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
    .join(" ") || "—";

const monthKey = (date) =>
  `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}`;

const monthLabel = (key) => {
  const [year, month] = key.split("-").map(Number);
  return new Intl.DateTimeFormat("en-IN", { month: "short", year: "2-digit" }).format(
    new Date(year, month - 1, 1)
  );
};

const daysUntil = (dateValue) => {
  if (!dateValue) return null;
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const target = new Date(dateValue);
  target.setHours(0, 0, 0, 0);
  if (Number.isNaN(target.getTime())) return null;
  return Math.round((target.getTime() - today.getTime()) / (1000 * 60 * 60 * 24));
};

const formatRelativeTime = (value) => {
  if (!value) return "—";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "—";

  const diffMs = Date.now() - date.getTime();
  const diffMinutes = Math.floor(diffMs / (1000 * 60));
  const diffHours = Math.floor(diffMinutes / 60);
  const diffDays = Math.floor(diffHours / 24);

  if (diffMinutes < 1) return "Just now";
  if (diffMinutes < 60) return `${diffMinutes}m ago`;
  if (diffHours < 24) return `${diffHours}h ago`;
  if (diffDays === 1) return "Yesterday";
  if (diffDays < 7) return `${diffDays}d ago`;
  return formatDate(value);
};


/* =========================================================
   ANIMATED NUMBER
========================================================= */

const AnimatedNumber = ({ value, formatter }) => {
  const [displayed, setDisplayed] = useState(0);

  useEffect(() => {
    const target = Number(value) || 0;
    const duration = 900;
    const startTime = performance.now();
    const startValue = displayed;

    let frameId;

    const step = (now) => {
      const progress = Math.min((now - startTime) / duration, 1);
      const eased = 1 - Math.pow(1 - progress, 3);
      const current = startValue + (target - startValue) * eased;

      setDisplayed(current);

      if (progress < 1) {
        frameId = requestAnimationFrame(step);
      } else {
        setDisplayed(target);
      }
    };

    frameId = requestAnimationFrame(step);

    return () => cancelAnimationFrame(frameId);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [value]);

  const rounded = Math.round(displayed);

  return <span>{formatter ? formatter(rounded) : formatNumber(rounded)}</span>;
};


/* =========================================================
   KPI CARD
========================================================= */

const KpiCard = ({
  index,
  title,
  value,
  formatter,
  subtitle,
  icon: Icon,
  iconClass,
  delta,
  onClick,
}) => (
  <motion.button
    type="button"
    onClick={onClick}
    initial={{ opacity: 0, y: 16 }}
    animate={{ opacity: 1, y: 0 }}
    transition={{ duration: 0.4, delay: index * 0.06, ease: "easeOut" }}
    whileHover={{ y: -4 }}
    className="group relative overflow-hidden rounded-2xl border border-slate-200 bg-white p-5 text-left shadow-sm transition-shadow duration-300 hover:shadow-xl"
  >
    <div className="absolute -right-8 -top-8 h-24 w-24 rounded-full bg-blue-50 transition-transform duration-500 group-hover:scale-150" />

    <div className="relative flex items-center justify-between gap-4">
      <div className="min-w-0">
        <p className="text-sm font-medium text-slate-500">{title}</p>

        <p className="mt-2 text-2xl font-bold tracking-tight text-[#0d1b3e] sm:text-3xl">
          <AnimatedNumber value={value} formatter={formatter} />
        </p>

        <div className="mt-1 flex items-center gap-2">
          <p className="text-xs text-slate-400">{subtitle}</p>

          {delta !== undefined && delta !== null && (
            <span
              className={`
                inline-flex items-center gap-0.5 text-xs font-semibold
                ${delta >= 0 ? "text-red-500" : "text-green-600"}
              `}
            >
              {delta >= 0 ? <MdTrendingUp size={14} /> : <MdTrendingDown size={14} />}
              {Math.abs(delta).toFixed(0)}%
            </span>
          )}
        </div>
      </div>

      <div
        className={`
          flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl
          ${iconClass} shadow-sm transition-all duration-300
          group-hover:rotate-6 group-hover:scale-110
        `}
      >
        <Icon size={24} />
      </div>
    </div>
  </motion.button>
);


/* =========================================================
   PANEL WRAPPER
========================================================= */

const Panel = ({ title, subtitle, action, children, delay = 0, className = "" }) => (
  <motion.div
    initial={{ opacity: 0, y: 16 }}
    animate={{ opacity: 1, y: 0 }}
    transition={{ duration: 0.45, delay, ease: "easeOut" }}
    className={`rounded-2xl border border-slate-200 bg-white p-5 shadow-sm ${className}`}
  >
    <div className="mb-4 flex items-start justify-between gap-3">
      <div>
        <h3 className="text-sm font-bold text-[#0d1830]">{title}</h3>
        {subtitle && <p className="mt-0.5 text-xs text-slate-400">{subtitle}</p>}
      </div>
      {action}
    </div>

    {children}
  </motion.div>
);


/* =========================================================
   CUSTOM TOOLTIP (recharts)
========================================================= */

const ChartTooltip = ({ active, payload, label }) => {
  if (!active || !payload?.length) return null;

  return (
    <div className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs shadow-lg">
      <p className="mb-1 font-semibold text-slate-600">{label}</p>
      {payload.map((entry) => (
        <p key={entry.dataKey || entry.name} style={{ color: entry.color || entry.fill }}>
          {entry.name}: {formatCurrency(entry.value)}
        </p>
      ))}
    </div>
  );
};


/* =========================================================
   DASHBOARD PAGE
========================================================= */

const Dashboard = () => {
  const navigate = useNavigate();

  const [loading, setLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState("");
  const [generatingReport, setGeneratingReport] = useState(false);

  const [vehicles, setVehicles] = useState([]);
  const [drivers, setDrivers] = useState([]);
  const [tripLogs, setTripLogs] = useState([]);
  const [fuelLogs, setFuelLogs] = useState([]);
  const [maintenanceRecords, setMaintenanceRecords] = useState([]);
  const [serviceRecords, setServiceRecords] = useState([]);
  const [vehicleDocuments, setVehicleDocuments] = useState([]);
  const [insurancePolicies, setInsurancePolicies] = useState([]);
  const [expenseClaims, setExpenseClaims] = useState([]);
  const [tollLogs, setTollLogs] = useState([]);


  /* =======================================================
     FETCH ALL DATA
  ======================================================= */

  const fetchAll = async () => {
    try {
      setLoading(true);
      setErrorMessage("");

      const [
        vehiclesRes,
        driversRes,
        tripLogsRes,
        fuelLogsRes,
        maintenanceRes,
        serviceRes,
        documentsRes,
        insuranceRes,
        expenseRes,
        tollLogsRes,
      ] = await Promise.all([
        supabase.from("vehicle").select("id, vehicle_number, vehicle_name, brand, vehicle_type, status"),
        supabase.from("drivers").select("id, driver_name, status, license_expiry"),
        supabase.from("trip_logs").select("id, vehicle_id, driver_id, trip_date, distance, status, created_at"),
        supabase.from("fuel_logs").select("id, vehicle_id, fuel_date, total_cost, created_at"),
        supabase.from("maintanance_records").select("id, vehicle_id, maintanance_date, cost, created_at"),
        supabase.from("service_records").select("id, vehicle_id, service_date, service_cost, next_service_date, created_at"),
        supabase.from("vehicle_documents").select("id, vehicle_id, document_type, expiry_date"),
        supabase.from("insurance").select("id, vehicle_id, insurance_company, expiry_date"),
        supabase.from("expense_claims").select("id, vehicle_id, amount, expense_date, status, created_at"),
        supabase.from("toll_logs").select("id, vehicle_id, driver_id, toll_date, toll_plaza, toll_amount, payment_mode, reciept_number, created_at"),
      ]);

      const firstError = [
        vehiclesRes,
        driversRes,
        tripLogsRes,
        fuelLogsRes,
        maintenanceRes,
        serviceRes,
        documentsRes,
        insuranceRes,
        expenseRes,
        tollLogsRes,
      ].find((res) => res.error);

      if (firstError) {
        throw firstError.error;
      }

      setVehicles(vehiclesRes.data || []);
      setDrivers(driversRes.data || []);
      setTripLogs(tripLogsRes.data || []);
      setFuelLogs(fuelLogsRes.data || []);
      setMaintenanceRecords(maintenanceRes.data || []);
      setServiceRecords(serviceRes.data || []);
      setVehicleDocuments(documentsRes.data || []);
      setInsurancePolicies(insuranceRes.data || []);
      setExpenseClaims(expenseRes.data || []);
      setTollLogs(tollLogsRes.data || []);
    } catch (error) {
      console.error("DASHBOARD FETCH ERROR:", error);
      setErrorMessage(error?.message || "Unable to load dashboard data.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchAll();
  }, []);


  /* =======================================================
     LOOKUPS
  ======================================================= */

  const vehiclesById = useMemo(() => {
    const map = {};
    vehicles.forEach((vehicle) => {
      map[String(vehicle.id)] = vehicle;
    });
    return map;
  }, [vehicles]);

  const vehicleLabel = (vehicleId) => {
    const vehicle = vehiclesById[String(vehicleId)];
    return vehicle?.vehicle_number || vehicle?.vehicle_name || "Unknown vehicle";
  };


  /* =======================================================
     THIS MONTH / LAST MONTH WINDOWS
  ======================================================= */

  const now = new Date();
  const currentMonthKey = monthKey(now);
  const lastMonthDate = new Date(now.getFullYear(), now.getMonth() - 1, 1);
  const lastMonthKey = monthKey(lastMonthDate);


  /* =======================================================
     KPIs
  ======================================================= */

  const kpis = useMemo(() => {
    const inMonth = (dateValue, key) => {
      if (!dateValue) return false;
      const date = new Date(dateValue);
      if (Number.isNaN(date.getTime())) return false;
      return monthKey(date) === key;
    };

    const sumWhere = (rows, dateField, valueField, key) =>
      rows
        .filter((row) => inMonth(row[dateField], key))
        .reduce((sum, row) => sum + (Number(row[valueField]) || 0), 0);

    const countWhere = (rows, dateField, key) =>
      rows.filter((row) => inMonth(row[dateField], key)).length;

    const activeVehicles = vehicles.filter(
      (vehicle) => String(vehicle.status || "").toLowerCase() === "active"
    ).length;

    const activeDrivers = drivers.filter(
      (driver) => String(driver.status || "").toLowerCase() === "active"
    ).length;

    const tripsThisMonth = countWhere(tripLogs, "trip_date", currentMonthKey);
    const tripsLastMonth = countWhere(tripLogs, "trip_date", lastMonthKey);

    const distanceThisMonth = sumWhere(tripLogs, "trip_date", "distance", currentMonthKey);

    const fuelCostThisMonth = sumWhere(fuelLogs, "fuel_date", "total_cost", currentMonthKey);
    const fuelCostLastMonth = sumWhere(fuelLogs, "fuel_date", "total_cost", lastMonthKey);

    const maintenanceCostThisMonth = sumWhere(
      maintenanceRecords,
      "maintanance_date",
      "cost",
      currentMonthKey
    );
    const maintenanceCostLastMonth = sumWhere(
      maintenanceRecords,
      "maintanance_date",
      "cost",
      lastMonthKey
    );

    const serviceCostThisMonth = sumWhere(
      serviceRecords,
      "service_date",
      "service_cost",
      currentMonthKey
    );
    const serviceCostLastMonth = sumWhere(
      serviceRecords,
      "service_date",
      "service_cost",
      lastMonthKey
    );

    const expenseThisMonth = sumWhere(expenseClaims, "expense_date", "amount", currentMonthKey);

    const tollCostThisMonth = sumWhere(tollLogs, "toll_date", "toll_amount", currentMonthKey);
    const tollCostLastMonth = sumWhere(tollLogs, "toll_date", "toll_amount", lastMonthKey);

    const totalCostThisMonth =
      fuelCostThisMonth +
      maintenanceCostThisMonth +
      serviceCostThisMonth +
      expenseThisMonth +
      tollCostThisMonth;

    const totalCostLastMonth =
      fuelCostLastMonth +
      maintenanceCostLastMonth +
      serviceCostLastMonth +
      tollCostLastMonth;

    const percentDelta = (current, previous) => {
      if (!previous) return current > 0 ? 100 : 0;
      return ((current - previous) / previous) * 100;
    };

    const inactiveVehicles = vehicles.filter(
      (vehicle) => String(vehicle.status || "").toLowerCase() !== "active"
    ).length;

    const inactiveDrivers = drivers.filter(
      (driver) => String(driver.status || "").toLowerCase() !== "active"
    ).length;

    return {
      totalVehicles: vehicles.length,
      activeVehicles,
      inactiveVehicles,
      totalDrivers: drivers.length,
      activeDrivers,
      inactiveDrivers,
      tripsThisMonth,
      tripsDelta: percentDelta(tripsThisMonth, tripsLastMonth),
      distanceThisMonth,
      fuelCostThisMonth,
      fuelDelta: percentDelta(fuelCostThisMonth, fuelCostLastMonth),
      maintenanceCostThisMonth,
      maintenanceDelta: percentDelta(maintenanceCostThisMonth, maintenanceCostLastMonth),
      serviceCostThisMonth,
      serviceDelta: percentDelta(serviceCostThisMonth, serviceCostLastMonth),
      expenseThisMonth,
      tollCostThisMonth,
      tollDelta: percentDelta(tollCostThisMonth, tollCostLastMonth),
      totalCostThisMonth,
      totalCostDelta: percentDelta(totalCostThisMonth, totalCostLastMonth),
    };
  }, [
    vehicles,
    drivers,
    tripLogs,
    fuelLogs,
    maintenanceRecords,
    serviceRecords,
    expenseClaims,
    tollLogs,
    currentMonthKey,
    lastMonthKey,
  ]);


  /* =======================================================
     6-MONTH COST TREND
  ======================================================= */

  const monthlyTrend = useMemo(() => {
    const buckets = {};

    for (let i = 5; i >= 0; i -= 1) {
      const date = new Date(now.getFullYear(), now.getMonth() - i, 1);
      const key = monthKey(date);
      buckets[key] = { key, label: monthLabel(key), fuel: 0, maintenance: 0, service: 0, toll: 0 };
    }

    fuelLogs.forEach((row) => {
      if (!row.fuel_date) return;
      const key = monthKey(new Date(row.fuel_date));
      if (buckets[key]) buckets[key].fuel += Number(row.total_cost) || 0;
    });

    maintenanceRecords.forEach((row) => {
      if (!row.maintanance_date) return;
      const key = monthKey(new Date(row.maintanance_date));
      if (buckets[key]) buckets[key].maintenance += Number(row.cost) || 0;
    });

    serviceRecords.forEach((row) => {
      if (!row.service_date) return;
      const key = monthKey(new Date(row.service_date));
      if (buckets[key]) buckets[key].service += Number(row.service_cost) || 0;
    });

    tollLogs.forEach((row) => {
      if (!row.toll_date) return;
      const key = monthKey(new Date(row.toll_date));
      if (buckets[key]) buckets[key].toll += Number(row.toll_amount) || 0;
    });

    return Object.values(buckets);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [fuelLogs, maintenanceRecords, serviceRecords, tollLogs]);


  /* =======================================================
     TRIP STATUS / VEHICLE STATUS BREAKDOWN
  ======================================================= */

  const tripStatusBreakdown = useMemo(() => {
    const counts = {};
    tripLogs.forEach((trip) => {
      const status = formatStatus(trip.status || "planned");
      counts[status] = (counts[status] || 0) + 1;
    });
    return Object.entries(counts).map(([name, value]) => ({ name, value }));
  }, [tripLogs]);

  const vehicleStatusBreakdown = useMemo(() => {
    const counts = {};
    vehicles.forEach((vehicle) => {
      const status = formatStatus(vehicle.status || "unknown");
      counts[status] = (counts[status] || 0) + 1;
    });
    return Object.entries(counts).map(([name, value]) => ({ name, value }));
  }, [vehicles]);


  /* =======================================================
     TOP 5 VEHICLES BY COST THIS MONTH
  ======================================================= */

  const topVehiclesByCost = useMemo(() => {
    const inMonth = (dateValue) => {
      if (!dateValue) return false;
      const date = new Date(dateValue);
      return !Number.isNaN(date.getTime()) && monthKey(date) === currentMonthKey;
    };

    const totals = {};

    const addCost = (vehicleId, amount) => {
      if (!vehicleId) return;
      const id = String(vehicleId);
      totals[id] = (totals[id] || 0) + (Number(amount) || 0);
    };

    fuelLogs.forEach((row) => inMonth(row.fuel_date) && addCost(row.vehicle_id, row.total_cost));
    maintenanceRecords.forEach(
      (row) => inMonth(row.maintanance_date) && addCost(row.vehicle_id, row.cost)
    );
    serviceRecords.forEach(
      (row) => inMonth(row.service_date) && addCost(row.vehicle_id, row.service_cost)
    );
    tollLogs.forEach(
      (row) => inMonth(row.toll_date) && addCost(row.vehicle_id, row.toll_amount)
    );
    expenseClaims.forEach(
      (row) => inMonth(row.expense_date) && addCost(row.vehicle_id, row.amount)
    );

    return Object.entries(totals)
      .map(([vehicleId, total]) => ({
        vehicle: vehicleLabel(vehicleId),
        total,
      }))
      .sort((a, b) => b.total - a.total)
      .slice(0, 5);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [fuelLogs, maintenanceRecords, serviceRecords, tollLogs, expenseClaims, vehiclesById, currentMonthKey]);


  /* =======================================================
     VEHICLE-WISE REPORT (this month, every vehicle)
     Trips, distance, and every cost category broken out
     per vehicle — this is the detailed table used in the
     expanded monthly PDF report.
  ======================================================= */

  const vehicleWiseReport = useMemo(() => {
    const inMonth = (dateValue) => {
      if (!dateValue) return false;
      const date = new Date(dateValue);
      return !Number.isNaN(date.getTime()) && monthKey(date) === currentMonthKey;
    };

    const rowsByVehicle = {};

    const getRow = (vehicleId) => {
      const id = String(vehicleId);
      if (!rowsByVehicle[id]) {
        rowsByVehicle[id] = {
          vehicleId: id,
          trips: 0,
          distance: 0,
          fuelCost: 0,
          maintenanceCost: 0,
          serviceCost: 0,
          expenseCost: 0,
          tollCost: 0,
        };
      }
      return rowsByVehicle[id];
    };

    // Seed every known vehicle so idle vehicles still show up with zeros
    vehicles.forEach((vehicle) => {
      getRow(vehicle.id);
    });

    tripLogs.forEach((trip) => {
      if (!trip.vehicle_id || !inMonth(trip.trip_date)) return;
      const row = getRow(trip.vehicle_id);
      row.trips += 1;
      row.distance += Number(trip.distance) || 0;
    });

    fuelLogs.forEach((log) => {
      if (!log.vehicle_id || !inMonth(log.fuel_date)) return;
      getRow(log.vehicle_id).fuelCost += Number(log.total_cost) || 0;
    });

    maintenanceRecords.forEach((record) => {
      if (!record.vehicle_id || !inMonth(record.maintanance_date)) return;
      getRow(record.vehicle_id).maintenanceCost += Number(record.cost) || 0;
    });

    serviceRecords.forEach((record) => {
      if (!record.vehicle_id || !inMonth(record.service_date)) return;
      getRow(record.vehicle_id).serviceCost += Number(record.service_cost) || 0;
    });

    expenseClaims.forEach((claim) => {
      if (!claim.vehicle_id || !inMonth(claim.expense_date)) return;
      getRow(claim.vehicle_id).expenseCost += Number(claim.amount) || 0;
    });

    tollLogs.forEach((log) => {
      if (!log.vehicle_id || !inMonth(log.toll_date)) return;
      getRow(log.vehicle_id).tollCost += Number(log.toll_amount) || 0;
    });

    return Object.values(rowsByVehicle)
      .map((row) => ({
        ...row,
        vehicle: vehicleLabel(row.vehicleId),
        totalCost:
          row.fuelCost +
          row.maintenanceCost +
          row.serviceCost +
          row.expenseCost +
          row.tollCost,
      }))
      .sort((a, b) => b.totalCost - a.totalCost);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [
    vehicles,
    tripLogs,
    fuelLogs,
    maintenanceRecords,
    serviceRecords,
    expenseClaims,
    tollLogs,
    vehiclesById,
    currentMonthKey,
  ]);


  /* =======================================================
     ALERTS (documents, insurance, services, licenses)
  ======================================================= */

  const alerts = useMemo(() => {
    const items = [];

    vehicleDocuments.forEach((doc) => {
      const days = daysUntil(doc.expiry_date);
      if (days !== null && days <= 30) {
        items.push({
          id: `doc-${doc.id}`,
          type: "Document",
          label: formatStatus(doc.document_type),
          vehicle: vehicleLabel(doc.vehicle_id),
          days,
          icon: MdDescription,
          route: "/vehicle-documents",
        });
      }
    });

    insurancePolicies.forEach((policy) => {
      const days = daysUntil(policy.expiry_date);
      if (days !== null && days <= 30) {
        items.push({
          id: `insurance-${policy.id}`,
          type: "Insurance",
          label: policy.insurance_company || "Insurance policy",
          vehicle: vehicleLabel(policy.vehicle_id),
          days,
          icon: MdSecurity,
          route: "/insurance",
        });
      }
    });

    serviceRecords.forEach((record) => {
      const days = daysUntil(record.next_service_date);
      if (days !== null && days <= 15) {
        items.push({
          id: `service-${record.id}`,
          type: "Service Due",
          label: "Next service",
          vehicle: vehicleLabel(record.vehicle_id),
          days,
          icon: MdBuild,
          route: "/service-records",
        });
      }
    });

    drivers.forEach((driver) => {
      const days = daysUntil(driver.license_expiry);
      if (days !== null && days <= 30) {
        items.push({
          id: `license-${driver.id}`,
          type: "License",
          label: driver.driver_name || "Driver license",
          vehicle: null,
          days,
          icon: MdPerson,
          route: "/drivers",
        });
      }
    });

    return items.sort((a, b) => a.days - b.days).slice(0, 8);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [vehicleDocuments, insurancePolicies, serviceRecords, drivers, vehiclesById]);


  /* =======================================================
     RECENT ACTIVITY
  ======================================================= */

  const recentActivity = useMemo(() => {
    const items = [];

    tripLogs.forEach((trip) => {
      items.push({
        id: `trip-${trip.id}`,
        icon: MdRoute,
        iconClass: "bg-blue-50 text-blue-600",
        text: `Trip logged for ${vehicleLabel(trip.vehicle_id)}`,
        time: trip.created_at || trip.trip_date,
      });
    });

    fuelLogs.forEach((row) => {
      items.push({
        id: `fuel-${row.id}`,
        icon: MdLocalGasStation,
        iconClass: "bg-green-50 text-green-600",
        text: `Fuel logged for ${vehicleLabel(row.vehicle_id)} — ${formatCurrency(row.total_cost)}`,
        time: row.created_at || row.fuel_date,
      });
    });

    maintenanceRecords.forEach((row) => {
      items.push({
        id: `maintenance-${row.id}`,
        icon: MdBuild,
        iconClass: "bg-yellow-50 text-yellow-600",
        text: `Maintenance recorded for ${vehicleLabel(row.vehicle_id)} — ${formatCurrency(row.cost)}`,
        time: row.created_at || row.maintanance_date,
      });
    });

    serviceRecords.forEach((row) => {
      items.push({
        id: `service-${row.id}`,
        icon: MdReceiptLong,
        iconClass: "bg-purple-50 text-purple-600",
        text: `Service recorded for ${vehicleLabel(row.vehicle_id)} — ${formatCurrency(row.service_cost)}`,
        time: row.created_at || row.service_date,
      });
    });

    tollLogs.forEach((row) => {
      items.push({
        id: `toll-${row.id}`,
        icon: MdToll,
        iconClass: "bg-violet-50 text-violet-600",
        text: `Toll at ${row.toll_plaza || "plaza"} for ${vehicleLabel(row.vehicle_id)} — ${formatCurrency(row.toll_amount)}`,
        time: row.created_at || row.toll_date,
      });
    });

    return items
      .filter((item) => item.time)
      .sort((a, b) => new Date(b.time) - new Date(a.time))
      .slice(0, 8);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [tripLogs, fuelLogs, maintenanceRecords, serviceRecords, tollLogs, vehiclesById]);


  /* =======================================================
     MONTHLY PDF REPORT
  ======================================================= */

  const generateMonthlyReport = () => {
    setGeneratingReport(true);

    try {
      const doc = new jsPDF();
      const monthName = new Intl.DateTimeFormat("en-IN", {
        month: "long",
        year: "numeric",
      }).format(now);

      const pageWidth = doc.internal.pageSize.getWidth();

      // HEADER
      doc.setFillColor(13, 24, 48);
      doc.rect(0, 0, pageWidth, 32, "F");

      doc.setTextColor(255, 255, 255);
      doc.setFontSize(16);
      doc.setFont("helvetica", "bold");
      doc.text("Shakthi Solar — Fleet Management", 14, 15);

      doc.setFontSize(10);
      doc.setFont("helvetica", "normal");
      doc.text(`Monthly Report — ${monthName}`, 14, 23);

      doc.setFontSize(8);
      doc.text(
        `Generated on ${new Intl.DateTimeFormat("en-IN", {
          day: "2-digit",
          month: "short",
          year: "numeric",
          hour: "2-digit",
          minute: "2-digit",
        }).format(new Date())}`,
        pageWidth - 14,
        23,
        { align: "right" }
      );

      doc.setTextColor(20, 20, 20);

      // SUMMARY TABLE
      autoTable(doc, {
        startY: 40,
        head: [["Fleet Summary", "Value"]],
        body: [
          ["Total Vehicles", String(kpis.totalVehicles)],
          ["Active Vehicles", String(kpis.activeVehicles)],
          ["Total Drivers", String(kpis.totalDrivers)],
          ["Active Drivers", String(kpis.activeDrivers)],
          ["Trips This Month", String(kpis.tripsThisMonth)],
          ["Distance Covered (km)", formatNumber(kpis.distanceThisMonth)],
          ["Fuel Cost", formatCurrency(kpis.fuelCostThisMonth)],
          ["Maintenance Cost", formatCurrency(kpis.maintenanceCostThisMonth)],
          ["Service Cost", formatCurrency(kpis.serviceCostThisMonth)],
          ["Toll Cost", formatCurrency(kpis.tollCostThisMonth)],
          ["Expense Claims", formatCurrency(kpis.expenseThisMonth)],
          ["Total Operating Cost", formatCurrency(kpis.totalCostThisMonth)],
        ],
        theme: "striped",
        headStyles: { fillColor: [13, 24, 48] },
        styles: { fontSize: 9 },
        margin: { left: 14, right: 14 },
      });

      // TOP VEHICLES BY COST
      const afterSummaryY = doc.lastAutoTable.finalY + 10;

      autoTable(doc, {
        startY: afterSummaryY,
        head: [["Top Vehicles by Cost This Month", "Total Cost"]],
        body: topVehiclesByCost.length
          ? topVehiclesByCost.map((row) => [row.vehicle, formatCurrency(row.total)])
          : [["No cost data recorded this month", ""]],
        theme: "striped",
        headStyles: { fillColor: [23, 105, 255] },
        styles: { fontSize: 9 },
        margin: { left: 14, right: 14 },
      });

      // VEHICLE-WISE DETAILED REPORT (every vehicle, full breakdown)
      doc.addPage();

      doc.setFillColor(13, 24, 48);
      doc.rect(0, 0, pageWidth, 20, "F");
      doc.setTextColor(255, 255, 255);
      doc.setFontSize(12);
      doc.setFont("helvetica", "bold");
      doc.text(`Vehicle-wise Report — ${monthName}`, 14, 13);
      doc.setTextColor(20, 20, 20);

      autoTable(doc, {
        startY: 28,
        head: [
          [
            "Vehicle",
            "Trips",
            "Distance (km)",
            "Fuel Cost",
            "Maintenance",
            "Service",
            "Toll",
            "Expense",
            "Total",
          ],
        ],
        body: vehicleWiseReport.length
          ? vehicleWiseReport.map((row) => [
              row.vehicle,
              String(row.trips),
              formatNumber(row.distance),
              formatCurrency(row.fuelCost),
              formatCurrency(row.maintenanceCost),
              formatCurrency(row.serviceCost),
              formatCurrency(row.tollCost),
              formatCurrency(row.expenseCost),
              formatCurrency(row.totalCost),
            ])
          : [["No vehicles found", "", "", "", "", "", "", "", ""]],
        foot: vehicleWiseReport.length
          ? [
              [
                "Fleet Total",
                String(vehicleWiseReport.reduce((sum, row) => sum + row.trips, 0)),
                formatNumber(vehicleWiseReport.reduce((sum, row) => sum + row.distance, 0)),
                formatCurrency(vehicleWiseReport.reduce((sum, row) => sum + row.fuelCost, 0)),
                formatCurrency(vehicleWiseReport.reduce((sum, row) => sum + row.maintenanceCost, 0)),
                formatCurrency(vehicleWiseReport.reduce((sum, row) => sum + row.serviceCost, 0)),
                formatCurrency(vehicleWiseReport.reduce((sum, row) => sum + row.tollCost, 0)),
                formatCurrency(vehicleWiseReport.reduce((sum, row) => sum + row.expenseCost, 0)),
                formatCurrency(vehicleWiseReport.reduce((sum, row) => sum + row.totalCost, 0)),
              ],
            ]
          : undefined,
        theme: "striped",
        headStyles: { fillColor: [13, 24, 48], fontSize: 8 },
        footStyles: { fillColor: [230, 236, 245], textColor: [13, 24, 48], fontStyle: "bold", fontSize: 8 },
        styles: { fontSize: 8, cellPadding: 3 },
        columnStyles: {
          0: { cellWidth: 34 },
          1: { halign: "center" },
          2: { halign: "right" },
          3: { halign: "right" },
          4: { halign: "right" },
          5: { halign: "right" },
          6: { halign: "right" },
          7: { halign: "right" },
          8: { halign: "right", fontStyle: "bold" },
        },
        margin: { left: 14, right: 14 },
      });

      // UPCOMING RENEWALS / ALERTS
      const afterVehiclesY = doc.lastAutoTable.finalY + 10;

      autoTable(doc, {
        startY: afterVehiclesY,
        head: [["Type", "Vehicle / Driver", "Details", "Days Remaining"]],
        body: alerts.length
          ? alerts.map((alert) => [
              alert.type,
              alert.vehicle || "—",
              alert.label,
              alert.days < 0 ? `Overdue by ${Math.abs(alert.days)}d` : `${alert.days}d`,
            ])
          : [["No upcoming renewals in the next 30 days", "", "", ""]],
        theme: "striped",
        headStyles: { fillColor: [239, 68, 68] },
        styles: { fontSize: 9 },
        margin: { left: 14, right: 14 },
      });

      // FOOTER (page numbers)
      const pageCount = doc.internal.getNumberOfPages();
      for (let i = 1; i <= pageCount; i += 1) {
        doc.setPage(i);
        doc.setFontSize(8);
        doc.setTextColor(150, 150, 150);
        doc.text(
          `Page ${i} of ${pageCount}`,
          pageWidth - 14,
          doc.internal.pageSize.getHeight() - 8,
          { align: "right" }
        );
        doc.text("Shakthi Solar Fleet Management System", 14, doc.internal.pageSize.getHeight() - 8);
      }

      doc.save(`Shakthi-Solar-Fleet-Report-${monthKey(now)}.pdf`);
    } catch (error) {
      console.error("PDF REPORT ERROR:", error);
      setErrorMessage("Unable to generate the monthly report PDF.");
    } finally {
      setGeneratingReport(false);
    }
  };


  /* =======================================================
     UI
  ======================================================= */

  return (
    <div className="min-h-full bg-[#eef3f8] p-4 sm:p-5 lg:p-6">
      <ModuleHeader
        icon={<MdDashboard size={27} />}
        title="Dashboard"
        actionLabel={generatingReport ? "Generating..." : "Download Monthly Report"}
        actionIcon={
          generatingReport ? (
            <MdDownload size={20} className="animate-bounce" />
          ) : (
            <MdPictureAsPdf size={20} />
          )
        }
        onAction={generateMonthlyReport}
      />

      {errorMessage && (
        <div className="mb-5 mt-5 rounded-2xl border border-red-200 bg-red-50 px-5 py-4 text-sm text-red-700">
          <div className="flex items-start gap-3">
            <MdError size={20} className="mt-0.5 shrink-0" />
            <p>{errorMessage}</p>
          </div>
        </div>
      )}

      {loading ? (
        <div className="flex flex-col items-center py-24">
          <div className="relative h-14 w-14">
            <div className="absolute inset-0 rounded-full border-4 border-blue-100" />
            <div className="absolute inset-0 animate-spin rounded-full border-4 border-transparent border-t-blue-600" />
          </div>
          <p className="mt-5 text-sm text-slate-500">Loading dashboard...</p>
        </div>
      ) : (
        <>
          {/* KPI ROW 1 — FLEET OVERVIEW */}

          <div className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <KpiCard
              index={0}
              title="Total Vehicles"
              value={kpis.totalVehicles}
              subtitle={`${kpis.activeVehicles} active`}
              icon={MdDirectionsCar}
              iconClass="bg-blue-100 text-blue-600"
              onClick={() => navigate("/vehicle")}
            />
            <KpiCard
              index={1}
              title="Non-Active Vehicles"
              value={kpis.inactiveVehicles}
              subtitle={`${kpis.totalVehicles} total fleet`}
              icon={MdDirectionsCar}
              iconClass="bg-slate-100 text-slate-600"
              onClick={() => navigate("/vehicle")}
            />
            <KpiCard
              index={2}
              title="Total Drivers"
              value={kpis.totalDrivers}
              subtitle={`${kpis.activeDrivers} active`}
              icon={MdPerson}
              iconClass="bg-purple-100 text-purple-600"
              onClick={() => navigate("/drivers")}
            />
            <KpiCard
              index={3}
              title="Non-Active Drivers"
              value={kpis.inactiveDrivers}
              subtitle={`${kpis.totalDrivers} total drivers`}
              icon={MdPerson}
              iconClass="bg-orange-100 text-orange-600"
              onClick={() => navigate("/drivers")}
            />
          </div>

          {/* KPI ROW 2 — OPERATIONS THIS MONTH */}

          <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <KpiCard
              index={4}
              title="Trips This Month"
              value={kpis.tripsThisMonth}
              delta={kpis.tripsDelta}
              subtitle="vs last month"
              icon={MdRoute}
              iconClass="bg-green-100 text-green-600"
              onClick={() => navigate("/trip-logs")}
            />
            <KpiCard
              index={5}
              title="Distance This Month"
              value={kpis.distanceThisMonth}
              formatter={(val) => `${formatNumber(val)} km`}
              subtitle="Total distance covered"
              icon={MdSpeed}
              iconClass="bg-yellow-100 text-yellow-600"
              onClick={() => navigate("/trip-logs")}
            />
            <KpiCard
              index={6}
              title="Fuel Cost"
              value={kpis.fuelCostThisMonth}
              formatter={formatCurrency}
              delta={kpis.fuelDelta}
              subtitle="This month"
              icon={MdLocalGasStation}
              iconClass="bg-blue-100 text-blue-600"
              onClick={() => navigate("/fuel-logs")}
            />
            <KpiCard
              index={7}
              title="Toll Cost"
              value={kpis.tollCostThisMonth}
              formatter={formatCurrency}
              delta={kpis.tollDelta}
              subtitle="This month"
              icon={MdToll}
              iconClass="bg-violet-100 text-violet-600"
              onClick={() => navigate("/toll-logs")}
            />
          </div>

          {/* KPI ROW 3 — COSTS THIS MONTH */}

          <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <KpiCard
              index={8}
              title="Maintenance Cost"
              value={kpis.maintenanceCostThisMonth}
              formatter={formatCurrency}
              delta={kpis.maintenanceDelta}
              subtitle="This month"
              icon={MdBuild}
              iconClass="bg-yellow-100 text-yellow-600"
              onClick={() => navigate("/maintenance")}
            />
            <KpiCard
              index={9}
              title="Service Cost"
              value={kpis.serviceCostThisMonth}
              formatter={formatCurrency}
              delta={kpis.serviceDelta}
              subtitle="This month"
              icon={MdReceiptLong}
              iconClass="bg-green-100 text-green-600"
              onClick={() => navigate("/service-records")}
            />
            <KpiCard
              index={10}
              title="Expense Claims"
              value={kpis.expenseThisMonth}
              formatter={formatCurrency}
              subtitle="This month"
              icon={MdAccountBalanceWallet}
              iconClass="bg-purple-100 text-purple-600"
              onClick={() => navigate("/expense-claims")}
            />
            <KpiCard
              index={11}
              title="Total Operating Cost"
              value={kpis.totalCostThisMonth}
              formatter={formatCurrency}
              delta={kpis.totalCostDelta}
              subtitle="Fuel + Maint. + Service + Toll + Expenses"
              icon={MdTrendingUp}
              iconClass="bg-red-100 text-red-600"
            />
          </div>

          {/* CHARTS ROW 1 */}

          <div className="mt-6 grid grid-cols-1 gap-4 xl:grid-cols-3">
            <Panel
              title="6-Month Cost Trend"
              subtitle="Fuel, maintenance, service & toll costs"
              delay={0.1}
              className="xl:col-span-2"
            >
              <ResponsiveContainer width="100%" height={260}>
                <AreaChart data={monthlyTrend}>
                  <defs>
                    <linearGradient id="fuelGradient" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor={CHART_COLORS.fuel} stopOpacity={0.35} />
                      <stop offset="95%" stopColor={CHART_COLORS.fuel} stopOpacity={0} />
                    </linearGradient>
                    <linearGradient id="maintenanceGradient" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor={CHART_COLORS.maintenance} stopOpacity={0.35} />
                      <stop offset="95%" stopColor={CHART_COLORS.maintenance} stopOpacity={0} />
                    </linearGradient>
                    <linearGradient id="serviceGradient" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor={CHART_COLORS.service} stopOpacity={0.35} />
                      <stop offset="95%" stopColor={CHART_COLORS.service} stopOpacity={0} />
                    </linearGradient>
                    <linearGradient id="tollGradient" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor={CHART_COLORS.toll} stopOpacity={0.35} />
                      <stop offset="95%" stopColor={CHART_COLORS.toll} stopOpacity={0} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke="#eef1f6" />
                  <XAxis dataKey="label" tick={{ fontSize: 12, fill: "#94a3b8" }} axisLine={false} tickLine={false} />
                  <YAxis tick={{ fontSize: 12, fill: "#94a3b8" }} axisLine={false} tickLine={false} width={40} />
                  <Tooltip content={<ChartTooltip />} />
                  <Legend wrapperStyle={{ fontSize: 12 }} />
                  <Area type="monotone" dataKey="fuel" name="Fuel" stroke={CHART_COLORS.fuel} fill="url(#fuelGradient)" strokeWidth={2} />
                  <Area type="monotone" dataKey="maintenance" name="Maintenance" stroke={CHART_COLORS.maintenance} fill="url(#maintenanceGradient)" strokeWidth={2} />
                  <Area type="monotone" dataKey="service" name="Service" stroke={CHART_COLORS.service} fill="url(#serviceGradient)" strokeWidth={2} />
                  <Area type="monotone" dataKey="toll" name="Toll" stroke={CHART_COLORS.toll} fill="url(#tollGradient)" strokeWidth={2} />
                </AreaChart>
              </ResponsiveContainer>
            </Panel>

            <Panel title="Trip Status" subtitle="All-time breakdown" delay={0.15}>
              <ResponsiveContainer width="100%" height={260}>
                <PieChart>
                  <Pie
                    data={tripStatusBreakdown}
                    dataKey="value"
                    nameKey="name"
                    innerRadius={55}
                    outerRadius={85}
                    paddingAngle={3}
                    animationDuration={800}
                  >
                    {tripStatusBreakdown.map((entry, i) => (
                      <Cell key={entry.name} fill={PIE_COLORS[i % PIE_COLORS.length]} />
                    ))}
                  </Pie>
                  <Tooltip />
                  <Legend wrapperStyle={{ fontSize: 12 }} />
                </PieChart>
              </ResponsiveContainer>
            </Panel>
          </div>

          {/* CHARTS ROW 2 */}

          <div className="mt-4 grid grid-cols-1 gap-4 xl:grid-cols-3">
            <Panel title="Top Vehicles by Cost" subtitle="This month" delay={0.2} className="xl:col-span-2">
              <ResponsiveContainer width="100%" height={240}>
                <BarChart data={topVehiclesByCost} layout="vertical" margin={{ left: 10 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#eef1f6" horizontal={false} />
                  <XAxis type="number" tick={{ fontSize: 11, fill: "#94a3b8" }} axisLine={false} tickLine={false} />
                  <YAxis
                    type="category"
                    dataKey="vehicle"
                    tick={{ fontSize: 12, fill: "#334155" }}
                    axisLine={false}
                    tickLine={false}
                    width={90}
                  />
                  <Tooltip content={<ChartTooltip />} />
                  <Bar dataKey="total" name="Total Cost" fill={CHART_COLORS.blue} radius={[0, 8, 8, 0]} animationDuration={800} />
                </BarChart>
              </ResponsiveContainer>
            </Panel>

            <Panel title="Vehicle Status" subtitle="Fleet breakdown" delay={0.25}>
              <ResponsiveContainer width="100%" height={240}>
                <PieChart>
                  <Pie
                    data={vehicleStatusBreakdown}
                    dataKey="value"
                    nameKey="name"
                    innerRadius={50}
                    outerRadius={80}
                    paddingAngle={3}
                    animationDuration={800}
                  >
                    {vehicleStatusBreakdown.map((entry, i) => (
                      <Cell key={entry.name} fill={PIE_COLORS[i % PIE_COLORS.length]} />
                    ))}
                  </Pie>
                  <Tooltip />
                  <Legend wrapperStyle={{ fontSize: 12 }} />
                </PieChart>
              </ResponsiveContainer>
            </Panel>
          </div>

          {/* ALERTS + ACTIVITY */}

          <div className="mt-4 grid grid-cols-1 gap-4 xl:grid-cols-2">
            <Panel
              title="Upcoming Renewals & Alerts"
              subtitle="Documents, insurance, service & licenses"
              delay={0.3}
              action={
                <button
                  type="button"
                  onClick={() => navigate("/vehicle-documents")}
                  className="flex items-center gap-1 text-xs font-semibold text-blue-600 hover:text-blue-700"
                >
                  View All
                  <MdArrowForward size={14} />
                </button>
              }
            >
              {alerts.length === 0 ? (
                <div className="flex flex-col items-center py-10 text-center">
                  <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-green-50 text-green-500">
                    <MdEventBusy size={26} />
                  </div>
                  <p className="mt-3 text-sm font-semibold text-slate-600">All caught up</p>
                  <p className="mt-1 text-xs text-slate-400">Nothing due in the next 30 days</p>
                </div>
              ) : (
                <div className="space-y-2">
                  {alerts.map((alert) => {
                    const Icon = alert.icon;
                    const overdue = alert.days < 0;
                    const urgent = alert.days <= 7;

                    return (
                      <button
                        key={alert.id}
                        type="button"
                        onClick={() => navigate(alert.route)}
                        className="flex w-full items-center gap-3 rounded-xl border border-slate-100 p-3 text-left transition-all hover:-translate-y-0.5 hover:border-blue-200 hover:bg-blue-50/40 hover:shadow-sm"
                      >
                        <div
                          className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${
                            overdue
                              ? "bg-red-50 text-red-600"
                              : urgent
                              ? "bg-yellow-50 text-yellow-600"
                              : "bg-slate-100 text-slate-500"
                          }`}
                        >
                          <Icon size={19} />
                        </div>

                        <div className="min-w-0 flex-1">
                          <p className="truncate text-sm font-semibold text-slate-700">
                            {alert.label}
                          </p>
                          <p className="truncate text-xs text-slate-400">
                            {alert.type}
                            {alert.vehicle ? ` • ${alert.vehicle}` : ""}
                          </p>
                        </div>

                        <span
                          className={`
                            shrink-0 whitespace-nowrap rounded-full px-2.5 py-1 text-[11px] font-semibold
                            ${
                              overdue
                                ? "border border-red-200 bg-red-50 text-red-700"
                                : urgent
                                ? "border border-yellow-200 bg-yellow-50 text-yellow-700"
                                : "border border-slate-200 bg-slate-50 text-slate-600"
                            }
                          `}
                        >
                          {overdue ? `${Math.abs(alert.days)}d overdue` : `${alert.days}d left`}
                        </span>
                      </button>
                    );
                  })}
                </div>
              )}
            </Panel>

            <Panel title="Recent Activity" subtitle="Latest fleet events" delay={0.35}>
              {recentActivity.length === 0 ? (
                <div className="flex flex-col items-center py-10 text-center">
                  <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-slate-100 text-slate-400">
                    <MdAccessTime size={26} />
                  </div>
                  <p className="mt-3 text-sm font-semibold text-slate-600">No recent activity</p>
                </div>
              ) : (
                <div className="space-y-2">
                  {recentActivity.map((item) => {
                    const Icon = item.icon;

                    return (
                      <div
                        key={item.id}
                        className="flex items-center gap-3 rounded-xl p-2.5 transition-colors hover:bg-slate-50"
                      >
                        <div className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${item.iconClass}`}>
                          <Icon size={19} />
                        </div>

                        <div className="min-w-0 flex-1">
                          <p className="truncate text-sm text-slate-700">{item.text}</p>
                          <p className="flex items-center gap-1 text-xs text-slate-400">
                            <MdCalendarToday size={11} />
                            {formatRelativeTime(item.time)}
                          </p>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </Panel>
          </div>

          {/* VEHICLE-WISE REPORT */}

          <div className="mt-4">
            <Panel
              title="Vehicle-wise Report"
              subtitle={`Trips, distance & costs per vehicle — ${monthLabel(currentMonthKey)}`}
              delay={0.4}
              action={
                <span className="hidden items-center gap-1.5 rounded-full bg-blue-50 px-3 py-1 text-xs font-semibold text-blue-600 sm:flex">
                  <MdEmojiEvents size={14} />
                  Ranked by cost
                </span>
              }
            >
              {vehicleWiseReport.length === 0 ? (
                <div className="flex flex-col items-center py-10 text-center">
                  <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-slate-100 text-slate-400">
                    <MdDirectionsCar size={26} />
                  </div>
                  <p className="mt-3 text-sm font-semibold text-slate-600">No vehicles found</p>
                </div>
              ) : (
                (() => {
                  const maxTotalCost = Math.max(
                    1,
                    ...vehicleWiseReport.map((row) => row.totalCost)
                  );

                  const rankStyles = [
                    "bg-gradient-to-br from-yellow-400 to-yellow-600 text-white",
                    "bg-gradient-to-br from-slate-300 to-slate-500 text-white",
                    "bg-gradient-to-br from-amber-600 to-amber-800 text-white",
                  ];

                  return (
                    <div className="-mx-5 -mb-5 overflow-hidden rounded-b-2xl">
                      <div className="overflow-x-auto">
                        <table className="w-full min-w-[1000px]">
                          <thead>
                            <tr className="bg-gradient-to-r from-[#0d162d] via-[#12244a] to-[#173c80] text-left text-[11px] font-semibold uppercase tracking-wider text-white">
                              <th className="px-5 py-3.5">Vehicle</th>
                              <th className="px-3 py-3.5 text-center">Trips</th>
                              <th className="px-3 py-3.5 text-right">Distance</th>
                              <th className="px-3 py-3.5 text-right">Fuel</th>
                              <th className="px-3 py-3.5 text-right">Maintenance</th>
                              <th className="px-3 py-3.5 text-right">Service</th>
                              <th className="px-3 py-3.5 text-right">Toll</th>
                              <th className="px-3 py-3.5 text-right">Expense</th>
                              <th className="px-5 py-3.5 text-right">Total Cost</th>
                            </tr>
                          </thead>

                          <tbody>
                            {vehicleWiseReport.map((row, index) => {
                              const vehicle = vehiclesById[row.vehicleId];
                              const barWidth = Math.max(
                                4,
                                (row.totalCost / maxTotalCost) * 100
                              );

                              return (
                                <tr
                                  key={row.vehicleId}
                                  className="group border-b border-slate-100 transition-all duration-300 last:border-b-0 hover:bg-blue-50/40 hover:shadow-[inset_4px_0_0_#1769ff]"
                                  style={{
                                    animation: "fadeUp 0.35s ease-out both",
                                    animationDelay: `${index * 35}ms`,
                                  }}
                                >
                                  <td className="px-5 py-3">
                                    <div className="flex items-center gap-3">
                                      <div
                                        className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-[11px] font-bold shadow-sm ${
                                          index < 3
                                            ? rankStyles[index]
                                            : "bg-slate-100 text-slate-400"
                                        }`}
                                      >
                                        {index + 1}
                                      </div>

                                      <CommonVehicleAvatar
                                        brand={vehicle?.brand}
                                        vehicleType={vehicle?.vehicle_type}
                                        size="sm"
                                      />

                                      <div className="min-w-0">
                                        <p className="truncate text-sm font-bold text-[#17233f]">
                                          {row.vehicle}
                                        </p>
                                        <div className="mt-1.5 h-1 w-24 overflow-hidden rounded-full bg-slate-100">
                                          <div
                                            className="h-full origin-left rounded-full bg-gradient-to-r from-[#1769ff] to-[#123a7c] [animation:growBar_0.8s_ease-out_both]"
                                            style={{
                                              width: `${barWidth}%`,
                                              animationDelay: `${index * 40}ms`,
                                            }}
                                          />
                                        </div>
                                      </div>
                                    </div>
                                  </td>

                                  <td className="px-3 py-3 text-center">
                                    <span className="inline-flex items-center gap-1 rounded-full bg-slate-100 px-2.5 py-1 text-xs font-semibold text-slate-600">
                                      <MdRoute size={12} />
                                      {row.trips}
                                    </span>
                                  </td>

                                  <td className="px-3 py-3 text-right text-sm text-slate-600">
                                    {formatNumber(row.distance)} km
                                  </td>

                                  <td className="px-3 py-3 text-right">
                                    <span className="inline-flex items-center rounded-full bg-blue-50 px-2.5 py-1 text-xs font-semibold text-blue-700">
                                      {formatCurrency(row.fuelCost)}
                                    </span>
                                  </td>

                                  <td className="px-3 py-3 text-right">
                                    <span className="inline-flex items-center rounded-full bg-yellow-50 px-2.5 py-1 text-xs font-semibold text-yellow-700">
                                      {formatCurrency(row.maintenanceCost)}
                                    </span>
                                  </td>

                                  <td className="px-3 py-3 text-right">
                                    <span className="inline-flex items-center rounded-full bg-green-50 px-2.5 py-1 text-xs font-semibold text-green-700">
                                      {formatCurrency(row.serviceCost)}
                                    </span>
                                  </td>

                                  <td className="px-3 py-3 text-right">
                                    <span className="inline-flex items-center rounded-full bg-violet-50 px-2.5 py-1 text-xs font-semibold text-violet-700">
                                      {formatCurrency(row.tollCost)}
                                    </span>
                                  </td>

                                  <td className="px-3 py-3 text-right">
                                    <span className="inline-flex items-center rounded-full bg-purple-50 px-2.5 py-1 text-xs font-semibold text-purple-700">
                                      {formatCurrency(row.expenseCost)}
                                    </span>
                                  </td>

                                  <td className="px-5 py-3 text-right">
                                    <span className="text-base font-extrabold text-[#0d1b3e]">
                                      {formatCurrency(row.totalCost)}
                                    </span>
                                  </td>
                                </tr>
                              );
                            })}
                          </tbody>

                          <tfoot>
                            <tr className="bg-gradient-to-r from-[#0d162d] via-[#12244a] to-[#173c80] text-sm font-bold text-white">
                              <td className="px-5 py-4">
                                <span className="inline-flex items-center gap-2">
                                  <MdAccountBalanceWallet size={16} />
                                  Fleet Total
                                </span>
                              </td>
                              <td className="px-3 py-4 text-center">
                                {vehicleWiseReport.reduce((sum, row) => sum + row.trips, 0)}
                              </td>
                              <td className="px-3 py-4 text-right">
                                {formatNumber(
                                  vehicleWiseReport.reduce((sum, row) => sum + row.distance, 0)
                                )}{" "}
                                km
                              </td>
                              <td className="px-3 py-4 text-right">
                                {formatCurrency(
                                  vehicleWiseReport.reduce((sum, row) => sum + row.fuelCost, 0)
                                )}
                              </td>
                              <td className="px-3 py-4 text-right">
                                {formatCurrency(
                                  vehicleWiseReport.reduce(
                                    (sum, row) => sum + row.maintenanceCost,
                                    0
                                  )
                                )}
                              </td>
                              <td className="px-3 py-4 text-right">
                                {formatCurrency(
                                  vehicleWiseReport.reduce((sum, row) => sum + row.serviceCost, 0)
                                )}
                              </td>
                              <td className="px-3 py-4 text-right">
                                {formatCurrency(
                                  vehicleWiseReport.reduce((sum, row) => sum + row.tollCost, 0)
                                )}
                              </td>
                              <td className="px-3 py-4 text-right">
                                {formatCurrency(
                                  vehicleWiseReport.reduce((sum, row) => sum + row.expenseCost, 0)
                                )}
                              </td>
                              <td className="px-5 py-4 text-right text-base">
                                {formatCurrency(
                                  vehicleWiseReport.reduce((sum, row) => sum + row.totalCost, 0)
                                )}
                              </td>
                            </tr>
                          </tfoot>
                        </table>
                      </div>
                    </div>
                  );
                })()
              )}
            </Panel>
          </div>
        </>
      )}

      <style>{`
        @keyframes fadeUp {
          from { opacity: 0; transform: translateY(6px); }
          to { opacity: 1; transform: translateY(0); }
        }
        @keyframes growBar {
          from { transform: scaleX(0); }
          to { transform: scaleX(1); }
        }
      `}</style>
    </div>
  );
};

export default Dashboard;