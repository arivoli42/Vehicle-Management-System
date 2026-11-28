import React, { useEffect, useMemo, useState } from "react";
import {
  MdFilterList,
  MdClose,
  MdEdit,
  MdDelete,
  MdVisibility,
  MdAdd,
  MdCheckCircle,
  MdCalendarToday,
  MdAttachMoney,
  MdError,
  MdExpandMore,
  MdToll,
  MdLocalAtm,
  MdHistory,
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
   TABLE: toll_logs  (real columns)

   id, vehicle_id, toll_date, toll_amount, payment_mode,
   reciept_number, remarks, created_at, driver_id, toll_plaza
========================================================= */

const emptyForm = {
  vehicle_id: "",
  driver_id: "",
  toll_date: new Date().toISOString().slice(0, 10),
  toll_plaza: "",
  toll_amount: "",
  payment_mode: "FASTag",
  reciept_number: "",
  remarks: "",
};

const paymentModeOptions = [
  { value: "FASTag", label: "FASTag" },
  { value: "Cash", label: "Cash" },
  { value: "Card", label: "Card" },
  { value: "UPI", label: "UPI" },
  { value: "Other", label: "Other" },
];

const formatDate = (value) => {
  if (!value) return "—";
  const date = new Date(`${String(value).slice(0, 10)}T00:00:00`);
  if (Number.isNaN(date.getTime())) return String(value);
  return date.toLocaleDateString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
};

const formatCurrency = (value) => {
  const number = Number(value);
  if (!Number.isFinite(number)) return "—";
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 2,
  }).format(number);
};

const getVehicleLabel = (vehicle) => {
  if (!vehicle) return "Unknown vehicle";
  const number = vehicle.vehicle_number || "No number";
  const name = vehicle.vehicle_name ? ` • ${vehicle.vehicle_name}` : "";
  return `${number}${name}`;
};

const getDriverLabel = (driver) => {
  if (!driver) return "Unassigned";
  return driver.driver_name || "Unnamed driver";
};

const DashboardCard = ({ title, value, subtitle, icon: Icon, iconClass, onClick }) => (
  <button
    type="button"
    onClick={onClick}
    className="group relative overflow-hidden rounded-2xl border border-slate-200 bg-white p-5 text-left shadow-sm transition-all duration-300 hover:-translate-y-1 hover:border-blue-200 hover:shadow-xl"
  >
    <div className="absolute -right-8 -top-8 h-24 w-24 rounded-full bg-blue-50 transition-transform duration-500 group-hover:scale-150" />
    <div className="relative flex items-center justify-between gap-4">
      <div>
        <p className="text-sm font-medium text-slate-500">{title}</p>
        <p className="mt-2 text-3xl font-bold tracking-tight text-[#0d1b3e]">{value}</p>
        <p className="mt-1 text-xs text-slate-400">{subtitle}</p>
      </div>
      <div
        className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl ${iconClass} shadow-sm transition-all duration-300 group-hover:rotate-6 group-hover:scale-110`}
      >
        <Icon size={25} />
      </div>
    </div>
  </button>
);

const TollLogs = () => {
  const [logs, setLogs] = useState([]);
  const [vehicles, setVehicles] = useState([]);
  const [drivers, setDrivers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [search, setSearch] = useState("");
  const [vehicleFilter, setVehicleFilter] = useState("all");
  const [driverFilter, setDriverFilter] = useState("all");
  const [paymentFilter, setPaymentFilter] = useState("all");
  const [dateFilter, setDateFilter] = useState("");
  const [rowsPerPage, setRowsPerPage] = useState(10);
  const [currentPage, setCurrentPage] = useState(1);
  const [selected, setSelected] = useState(null);
  const [showAddModal, setShowAddModal] = useState(false);
  const [showEditModal, setShowEditModal] = useState(false);
  const [showViewModal, setShowViewModal] = useState(false);
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [showFilterPopup, setShowFilterPopup] = useState(false);
  const [form, setForm] = useState(emptyForm);
  const [errorMessage, setErrorMessage] = useState("");
  const [successMessage, setSuccessMessage] = useState("");

  const showSuccess = (message) => {
    setSuccessMessage(message);
    window.setTimeout(() => setSuccessMessage(""), 3000);
  };

  const fetchAll = async () => {
    const [logsResult, vehicleResult, driverResult] = await Promise.all([
      supabase
        .from("toll_logs")
        .select(
          `
          id, vehicle_id, driver_id, toll_date, toll_plaza, toll_amount,
          payment_mode, reciept_number, remarks, created_at,
          vehicle:vehicle_id (
            id, vehicle_number, vehicle_name, brand, model, vehicle_type, status
          ),
          driver:driver_id (
            id, driver_name, phone, status, photo_url
          )
        `
        )
        .order("toll_date", { ascending: false })
        .order("created_at", { ascending: false }),
      supabase
        .from("vehicle")
        .select("id, vehicle_number, vehicle_name, brand, model, vehicle_type, status")
        .order("vehicle_number", { ascending: true }),
      supabase
        .from("drivers")
        .select("id, driver_name, phone, status, photo_url")
        .order("driver_name", { ascending: true }),
    ]);

    if (logsResult.error) throw logsResult.error;
    if (vehicleResult.error) throw vehicleResult.error;
    if (driverResult.error) throw driverResult.error;

    setLogs(logsResult.data || []);
    setVehicles(vehicleResult.data || []);
    setDrivers(driverResult.data || []);
  };

  useEffect(() => {
    const load = async () => {
      try {
        setLoading(true);
        setErrorMessage("");
        await fetchAll();
      } catch (error) {
        console.error("TOLL LOGS LOAD ERROR:", error);
        setErrorMessage(error?.message || "Unable to load toll logs.");
      } finally {
        setLoading(false);
      }
    };
    load();
  }, []);

  const refreshAll = async () => {
    try {
      setLoading(true);
      setErrorMessage("");
      await fetchAll();
      showSuccess("Toll logs refreshed successfully.");
    } catch (error) {
      console.error("TOLL LOGS REFRESH ERROR:", error);
      setErrorMessage(error?.message || "Unable to refresh toll logs.");
    } finally {
      setLoading(false);
    }
  };

  const counts = useMemo(() => {
    const totalAmount = logs.reduce((sum, row) => sum + (Number(row.toll_amount) || 0), 0);
    const now = new Date();
    const thisMonth = logs.filter((row) => {
      if (!row.toll_date) return false;
      const date = new Date(`${String(row.toll_date).slice(0, 10)}T00:00:00`);
      return date.getMonth() === now.getMonth() && date.getFullYear() === now.getFullYear();
    });
    const monthAmount = thisMonth.reduce((sum, row) => sum + (Number(row.toll_amount) || 0), 0);
    const fastagCount = logs.filter(
      (row) => String(row.payment_mode || "").toLowerCase() === "fastag"
    ).length;
    return {
      total: logs.length,
      totalAmount,
      thisMonth: thisMonth.length,
      monthAmount,
      fastagCount,
    };
  }, [logs]);

  const filteredLogs = useMemo(() => {
    const query = search.trim().toLowerCase();
    return logs.filter((row) => {
      const vehicle = row.vehicle || {};
      const driver = row.driver || {};
      const matchesSearch =
        !query ||
        [
          row.toll_plaza,
          row.payment_mode,
          row.reciept_number,
          row.remarks,
          vehicle.vehicle_number,
          vehicle.vehicle_name,
          vehicle.brand,
          driver.driver_name,
          driver.phone,
        ].some((value) => String(value || "").toLowerCase().includes(query));

      return (
        matchesSearch &&
        (vehicleFilter === "all" || row.vehicle_id === vehicleFilter) &&
        (driverFilter === "all" || row.driver_id === driverFilter) &&
        (paymentFilter === "all" ||
          String(row.payment_mode || "").toLowerCase() === paymentFilter.toLowerCase()) &&
        (!dateFilter || String(row.toll_date || "").slice(0, 10) === dateFilter)
      );
    });
  }, [logs, search, vehicleFilter, driverFilter, paymentFilter, dateFilter]);

  const totalPages = Math.max(1, Math.ceil(filteredLogs.length / rowsPerPage));
  const safeCurrentPage = Math.min(currentPage, totalPages);
  const startIndex = (safeCurrentPage - 1) * rowsPerPage;
  const displayedLogs = filteredLogs.slice(startIndex, startIndex + rowsPerPage);

  useEffect(() => {
    setCurrentPage(1);
  }, [search, vehicleFilter, driverFilter, paymentFilter, dateFilter, rowsPerPage]);

  const clearFilters = () => {
    setSearch("");
    setVehicleFilter("all");
    setDriverFilter("all");
    setPaymentFilter("all");
    setDateFilter("");
  };

  const hasActiveFilters =
    search ||
    vehicleFilter !== "all" ||
    driverFilter !== "all" ||
    paymentFilter !== "all" ||
    dateFilter;

  const handleOpenAdd = () => {
    setSelected(null);
    setForm({ ...emptyForm, toll_date: new Date().toISOString().slice(0, 10) });
    setErrorMessage("");
    setShowAddModal(true);
  };

  const handleView = (row) => {
    setSelected(row);
    setErrorMessage("");
    setShowViewModal(true);
  };

  const handleEdit = (row) => {
    setSelected(row);
    setForm({
      vehicle_id: row.vehicle_id || "",
      driver_id: row.driver_id || "",
      toll_date: String(row.toll_date || "").slice(0, 10),
      toll_plaza: row.toll_plaza || "",
      toll_amount: row.toll_amount ?? "",
      payment_mode: row.payment_mode || "FASTag",
      reciept_number: row.reciept_number || "",
      remarks: row.remarks || "",
    });
    setErrorMessage("");
    setShowViewModal(false);
    setShowEditModal(true);
  };

  // Match real DB columns only. Always send driver_id null when empty
  // (table default gen_random_uuid() breaks FK if left unset).
  const buildPayload = (currentForm = form) => ({
    vehicle_id: currentForm.vehicle_id || null,
    driver_id: currentForm.driver_id || null,
    toll_date: currentForm.toll_date || null,
    toll_plaza: String(currentForm.toll_plaza || "").trim() || null,
    toll_amount: currentForm.toll_amount === "" ? null : Number(currentForm.toll_amount),
    payment_mode: currentForm.payment_mode || null,
    reciept_number: String(currentForm.reciept_number || "").trim() || null,
    remarks: String(currentForm.remarks || "").trim() || null,
  });

  const validateForm = (currentForm = form) => {
    if (!currentForm.vehicle_id) return "Please select a vehicle.";
    if (!currentForm.toll_date) return "Please select a toll date.";
    if (currentForm.toll_amount === "" || Number(currentForm.toll_amount) < 0) {
      return "Please enter a valid toll amount.";
    }
    return "";
  };

  const handleAdd = async (submittedForm = form) => {
    const currentForm = submittedForm?.target ? form : submittedForm || form;
    const validationError = validateForm(currentForm);
    if (validationError) {
      setErrorMessage(validationError);
      return;
    }

    try {
      setSaving(true);
      setErrorMessage("");

      const { error } = await supabase
        .from("toll_logs")
        .insert([buildPayload(currentForm)])
        .select("id")
        .single();

      if (error) throw error;

      setShowAddModal(false);
      setForm(emptyForm);
      await fetchAll();
      showSuccess("Toll log added successfully.");
    } catch (error) {
      console.error("ADD TOLL LOG ERROR:", error);
      setErrorMessage(error?.message || "Unable to add toll log.");
    } finally {
      setSaving(false);
    }
  };

  const handleUpdate = async (submittedForm = form) => {
    const currentForm = submittedForm?.target ? form : submittedForm || form;
    if (!selected?.id) {
      setErrorMessage("Toll log ID is missing.");
      return;
    }

    const validationError = validateForm(currentForm);
    if (validationError) {
      setErrorMessage(validationError);
      return;
    }

    try {
      setSaving(true);
      setErrorMessage("");

      const { error } = await supabase
        .from("toll_logs")
        .update(buildPayload(currentForm))
        .eq("id", selected.id);

      if (error) throw error;

      setShowEditModal(false);
      setSelected(null);
      setForm(emptyForm);
      await fetchAll();
      showSuccess("Toll log updated successfully.");
    } catch (error) {
      console.error("UPDATE TOLL LOG ERROR:", error);
      setErrorMessage(error?.message || "Unable to update toll log.");
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!selected?.id) {
      setErrorMessage("Toll log ID is missing.");
      return;
    }

    try {
      setSaving(true);
      setErrorMessage("");

      const { error } = await supabase.from("toll_logs").delete().eq("id", selected.id);
      if (error) throw error;

      setLogs((previous) => previous.filter((row) => row.id !== selected.id));
      setShowDeleteModal(false);
      setSelected(null);
      showSuccess("Toll log deleted successfully.");
    } catch (error) {
      console.error("DELETE TOLL LOG ERROR:", error);
      setErrorMessage(error?.message || "Unable to delete toll log.");
    } finally {
      setSaving(false);
    }
  };

  const vehicleSelectOptions = vehicles.map((vehicle) => ({
    value: vehicle.id,
    label: `${vehicle.vehicle_number || vehicle.vehicle_name || "Vehicle"}${
      vehicle.brand ? ` — ${vehicle.brand}` : ""
    }`,
  }));

  const driverSelectOptions = [
    { value: "", label: "No driver" },
    ...drivers.map((driver) => ({
      value: driver.id,
      label: `${driver.driver_name || "Driver"}${driver.phone ? ` — ${driver.phone}` : ""}`,
    })),
  ];

  const getFormFields = (forAdd = false) => [
    {
      name: "vehicle_id",
      label: "Vehicle",
      type: forAdd ? "searchable-select" : "select",
      options: vehicleSelectOptions,
      placeholder: forAdd ? "Search or select vehicle" : "Select vehicle",
      required: true,
      allowCustomValue: false,
    },
    {
      name: "driver_id",
      label: "Driver",
      type: forAdd ? "searchable-select" : "select",
      options: driverSelectOptions,
      placeholder: forAdd ? "Search or select driver" : "Select driver",
      allowCustomValue: false,
    },
    {
      name: "toll_date",
      label: "Toll Date",
      type: "date",
      required: true,
    },
    {
      name: "toll_plaza",
      label: "Toll Plaza",
      placeholder: "e.g. Chengalpattu Toll Plaza",
      required: true,
    },
    {
      name: "toll_amount",
      label: "Toll Amount",
      type: "number",
      placeholder: "e.g. 120",
      required: true,
    },
    {
      name: "payment_mode",
      label: "Payment Mode",
      type: "select",
      options: paymentModeOptions,
      placeholder: "Select payment mode",
    },
    {
      name: "reciept_number",
      label: "Receipt Number",
      placeholder: "Receipt / FASTag reference",
    },
    {
      name: "remarks",
      label: "Remarks",
      type: "textarea",
      placeholder: "Additional notes",
      rows: 3,
    },
  ];

  const getViewFields = (row) => [
    {
      name: "vehicle_id",
      label: "Vehicle",
      format: () => getVehicleLabel(row?.vehicle),
    },
    {
      name: "driver_id",
      label: "Driver",
      format: () => getDriverLabel(row?.driver),
    },
    {
      name: "toll_date",
      label: "Toll Date",
      format: (value) => formatDate(value),
    },
    { name: "toll_plaza", label: "Toll Plaza" },
    {
      name: "toll_amount",
      label: "Toll Amount",
      format: (value) => (value != null ? formatCurrency(value) : "—"),
    },
    { name: "payment_mode", label: "Payment Mode" },
    { name: "reciept_number", label: "Receipt Number" },
    { name: "remarks", label: "Remarks" },
  ];

  const getFilterFields = () => [
    {
      name: "vehicle",
      label: "Vehicle",
      type: "searchable-select",
      placeholder: "Search or select vehicle",
      options: [
        { label: "All vehicles", value: "" },
        ...vehicles.map((vehicle) => ({
          value: vehicle.id,
          label: vehicle.vehicle_number || vehicle.vehicle_name || "Vehicle",
        })),
      ],
    },
    {
      name: "driver",
      label: "Driver",
      type: "searchable-select",
      placeholder: "Search or select driver",
      options: [
        { label: "All drivers", value: "" },
        ...drivers.map((driver) => ({
          value: driver.id,
          label: driver.driver_name || "Driver",
        })),
      ],
    },
    {
      name: "payment",
      label: "Payment Mode",
      type: "select",
      placeholder: "All modes",
      options: [
        { label: "All modes", value: "" },
        ...paymentModeOptions.map((item) => ({ label: item.label, value: item.value })),
      ],
    },
    {
      name: "date",
      label: "Toll Date",
      type: "date",
      placeholder: "All dates",
    },
  ];

  return (
    <div className="min-h-full bg-[#eef3f8] p-4 sm:p-5 lg:p-6">
      <ModuleHeader
        icon={<MdToll size={27} />}
        title="Toll Logs"
        description="Track toll plaza charges, FASTag payments and receipt references"
        actionLabel="Add Toll Log"
        actionIcon={
          <MdAdd size={22} className="transition-transform duration-300 group-hover:rotate-90" />
        }
        onAction={handleOpenAdd}
      />

      {errorMessage && !showAddModal && !showEditModal && !showDeleteModal && (
        <div className="mb-5 flex items-start gap-3 rounded-2xl border border-red-200 bg-red-50 p-4 text-red-700">
          <MdError size={22} className="mt-0.5 shrink-0" />
          <div className="min-w-0 flex-1">
            <p className="font-semibold">Something went wrong</p>
            <p className="mt-1 break-words text-sm">{errorMessage}</p>
          </div>
          <button type="button" onClick={() => setErrorMessage("")}>
            <MdClose size={20} />
          </button>
        </div>
      )}

      {successMessage && (
        <div className="mb-5 flex items-center gap-3 rounded-2xl border border-green-200 bg-green-50 p-4 text-green-700">
          <MdCheckCircle size={22} />
          <p className="text-sm font-semibold">{successMessage}</p>
        </div>
      )}

      <div className="mb-6 grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <DashboardCard
          title="Total Logs"
          value={counts.total}
          subtitle="All toll entries"
          icon={MdHistory}
          iconClass="bg-blue-50 text-blue-600"
          onClick={clearFilters}
        />
        <DashboardCard
          title="This Month"
          value={counts.thisMonth}
          subtitle={formatCurrency(counts.monthAmount)}
          icon={MdCalendarToday}
          iconClass="bg-green-50 text-green-600"
          onClick={() => setDateFilter("")}
        />
        <DashboardCard
          title="Total Amount"
          value={formatCurrency(counts.totalAmount)}
          subtitle="Across all tolls"
          icon={MdAttachMoney}
          iconClass="bg-violet-50 text-violet-600"
          onClick={clearFilters}
        />
        <DashboardCard
          title="FASTag Payments"
          value={counts.fastagCount}
          subtitle="Paid via FASTag"
          icon={MdLocalAtm}
          iconClass="bg-amber-50 text-amber-600"
          onClick={() => setPaymentFilter("FASTag")}
        />
      </div>

      <div className="overflow-visible">
        <ModuleToolbar
          searchValue={search}
          onSearchChange={setSearch}
          searchPlaceholder="Search plaza, receipt, vehicle, driver..."
          showFilter={false}
          onRefresh={refreshAll}
        >
          <div className="relative">
            <button
              type="button"
              onClick={() => setShowFilterPopup(true)}
              title="Filter toll logs"
              className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-xl border transition-all hover:bg-white hover:text-blue-600 hover:shadow-md ${
                hasActiveFilters
                  ? "border-blue-300 bg-blue-50 text-blue-600"
                  : "border-slate-200 bg-slate-50 text-slate-600"
              }`}
            >
              <MdFilterList size={23} />
              {hasActiveFilters && (
                <span className="absolute -right-1 -top-1 h-3 w-3 rounded-full bg-blue-600 ring-2 ring-white" />
              )}
            </button>
          </div>
          <div className="relative w-full sm:w-36">
            <select
              value={rowsPerPage}
              onChange={(event) => setRowsPerPage(Number(event.target.value))}
              className="h-12 w-full appearance-none rounded-xl border border-slate-200 bg-slate-50 px-4 pr-10 text-sm font-medium text-slate-700 outline-none transition-all focus:border-blue-400 focus:bg-white focus:ring-4 focus:ring-blue-100"
            >
              <option value={5}>5 rows</option>
              <option value={10}>10 rows</option>
              <option value={20}>20 rows</option>
              <option value={50}>50 rows</option>
            </select>
            <MdExpandMore
              size={22}
              className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-slate-400"
            />
          </div>
        </ModuleToolbar>

        {hasActiveFilters && (
          <div className="mt-3 flex flex-wrap items-center gap-2 border-t border-slate-100 pt-3">
            <span className="text-xs font-semibold text-slate-400">Active filters:</span>
            {vehicleFilter !== "all" && (
              <span className="rounded-full bg-blue-50 px-3 py-1 text-xs font-semibold text-blue-600">
                Vehicle
              </span>
            )}
            {driverFilter !== "all" && (
              <span className="rounded-full bg-green-50 px-3 py-1 text-xs font-semibold text-green-600">
                Driver
              </span>
            )}
            {paymentFilter !== "all" && (
              <span className="rounded-full bg-violet-50 px-3 py-1 text-xs font-semibold text-violet-600">
                Payment
              </span>
            )}
            {dateFilter && (
              <span className="rounded-full bg-slate-100 px-3 py-1 text-xs font-semibold text-slate-600">
                Date
              </span>
            )}
            {search && (
              <span className="rounded-full bg-blue-50 px-3 py-1 text-xs font-semibold text-blue-600">
                Search
              </span>
            )}
            <button
              type="button"
              onClick={clearFilters}
              className="ml-auto text-xs font-bold text-red-500 hover:text-red-700"
            >
              Clear all
            </button>
          </div>
        )}
      </div>

      <div className="mt-6">
        <ModuleTableCard className="hover:shadow-lg">
          <div className="max-h-[620px] overflow-x-auto overflow-y-auto">
            <table className="min-w-[1280px] w-full table-fixed">
              <thead className="sticky top-0 z-10">
                <tr className="bg-gradient-to-r from-[#0d162d] via-[#12244a] to-[#173c80] text-left text-xs font-bold text-white">
                  <th className="w-[11%] px-3 py-4 sm:px-4">Date</th>
                  <th className="w-[17%] px-3 py-4 sm:px-4">Vehicle</th>
                  <th className="w-[15%] px-3 py-4 sm:px-4">Driver</th>
                  <th className="w-[16%] px-3 py-4 sm:px-4">Plaza</th>
                  <th className="w-[11%] px-3 py-4 sm:px-4">Amount</th>
                  <th className="w-[11%] px-3 py-4 sm:px-4">Payment</th>
                  <th className="w-[12%] px-3 py-4 sm:px-4">Receipt</th>
                  <th className="w-[12%] px-2 py-4 text-center sm:px-4">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {loading ? (
                  <tr>
                    <td colSpan="8" className="px-5 py-20 text-center">
                      <div className="mx-auto h-10 w-10 animate-spin rounded-full border-4 border-blue-100 border-t-blue-600" />
                      <p className="mt-4 text-sm font-medium text-slate-500">Loading toll logs...</p>
                    </td>
                  </tr>
                ) : displayedLogs.length === 0 ? (
                  <tr>
                    <td colSpan="8" className="px-5 py-20 text-center">
                      <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-slate-100 text-slate-400">
                        <MdToll size={32} />
                      </div>
                      <p className="mt-4 font-semibold text-slate-700">No toll logs found</p>
                      <p className="mt-1 text-sm text-slate-400">
                        Try changing your search or filters.
                      </p>
                    </td>
                  </tr>
                ) : (
                  displayedLogs.map((row, index) => (
                    <tr
                      key={row.id}
                      className="group border-t border-slate-100 transition-all duration-300 hover:bg-blue-50/40 hover:shadow-[inset_4px_0_0_#1769ff]"
                      style={{
                        animation: "fadeUp 0.35s ease-out both",
                        animationDelay: `${index * 45}ms`,
                      }}
                    >
                      <td className="truncate px-3 py-4 text-xs font-semibold text-slate-700 sm:px-4 sm:text-sm">
                        {formatDate(row.toll_date)}
                      </td>
                      <td className="overflow-hidden px-3 py-4 sm:px-4">
                        <div className="flex min-w-0 items-center gap-2">
                          <CommonVehicleAvatar
                            brand={row.vehicle?.brand}
                            vehicleType={row.vehicle?.vehicle_type}
                            size="md"
                          />
                          <div className="min-w-0">
                            <p className="truncate text-xs font-bold text-[#0d1b3e] group-hover:text-blue-700 sm:text-sm">
                              {row.vehicle?.vehicle_number || "—"}
                            </p>
                            <p className="truncate text-[10px] text-slate-400 sm:text-xs">
                              {row.vehicle?.vehicle_name || row.vehicle?.model || "Vehicle"}
                            </p>
                          </div>
                        </div>
                      </td>
                      <td className="overflow-hidden px-3 py-4 sm:px-4">
                        <div className="flex min-w-0 items-center gap-2">
                          {row.driver ? (
                            <CommonDriverAvatar name={row.driver?.driver_name} photoUrl={row.driver?.photo_url} size="md" />
                          ) : (
                            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-slate-100 text-xs font-bold text-slate-400">
                              —
                            </div>
                          )}
                          <div className="min-w-0">
                            <p className="truncate text-xs font-semibold text-slate-700 sm:text-sm">
                              {row.driver?.driver_name || "Unassigned"}
                            </p>
                            <p className="truncate text-[10px] text-slate-400 sm:text-xs">
                              {row.driver?.phone || ""}
                            </p>
                          </div>
                        </div>
                      </td>
                      <td className="truncate px-3 py-4 text-sm text-slate-700 sm:px-4">
                        {row.toll_plaza || "—"}
                      </td>
                      <td className="truncate px-3 py-4 text-xs font-bold text-[#0d1b3e] sm:px-4 sm:text-sm">
                        {formatCurrency(row.toll_amount)}
                      </td>
                      <td className="truncate px-3 py-4 text-sm text-slate-600 sm:px-4">
                        {row.payment_mode || "—"}
                      </td>
                      <td className="truncate px-3 py-4 text-sm text-slate-600 sm:px-4">
                        {row.reciept_number || "—"}
                      </td>
                      <td className="px-2 py-4 sm:px-4">
                        <div className="flex items-center justify-center gap-1 sm:gap-2">
                          <button
                            type="button"
                            title="View"
                            onClick={() => handleView(row)}
                            className="flex h-9 w-9 items-center justify-center rounded-xl bg-blue-50 text-blue-600 transition-all duration-200 hover:-translate-y-1 hover:bg-blue-100 hover:shadow-md active:scale-90 sm:h-10 sm:w-10"
                          >
                            <MdVisibility size={19} />
                          </button>
                          <button
                            type="button"
                            title="Edit"
                            onClick={() => handleEdit(row)}
                            className="flex h-9 w-9 items-center justify-center rounded-xl bg-yellow-50 text-yellow-600 transition-all duration-200 hover:-translate-y-1 hover:bg-yellow-100 hover:shadow-md active:scale-90 sm:h-10 sm:w-10"
                          >
                            <MdEdit size={18} />
                          </button>
                          <button
                            type="button"
                            title="Delete"
                            onClick={() => {
                              setSelected(row);
                              setErrorMessage("");
                              setShowDeleteModal(true);
                            }}
                            className="flex h-9 w-9 items-center justify-center rounded-xl bg-red-50 text-red-600 transition-all duration-200 hover:-translate-y-1 hover:bg-red-100 hover:shadow-md active:scale-90 sm:h-10 sm:w-10"
                          >
                            <MdDelete size={18} />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>

          {!loading && filteredLogs.length > 0 && (
            <div className="flex flex-col gap-4 border-t border-slate-100 px-5 py-4 sm:flex-row sm:items-center sm:justify-between">
              <p className="text-sm text-slate-500">
                Showing{" "}
                <span className="font-semibold text-slate-700">{startIndex + 1}</span> to{" "}
                <span className="font-semibold text-slate-700">
                  {Math.min(startIndex + rowsPerPage, filteredLogs.length)}
                </span>{" "}
                of <span className="font-semibold text-slate-700">{filteredLogs.length}</span>
              </p>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  disabled={safeCurrentPage === 1}
                  onClick={() => setCurrentPage((page) => Math.max(1, page - 1))}
                  className="rounded-xl border border-slate-200 px-4 py-2 text-sm font-medium text-slate-600 transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-40"
                >
                  Previous
                </button>
                <div className="rounded-xl bg-blue-600 px-4 py-2 text-sm font-semibold text-white shadow-md">
                  {safeCurrentPage} / {totalPages}
                </div>
                <button
                  type="button"
                  disabled={safeCurrentPage === totalPages}
                  onClick={() => setCurrentPage((page) => Math.min(totalPages, page + 1))}
                  className="rounded-xl border border-slate-200 px-4 py-2 text-sm font-medium text-slate-600 transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-40"
                >
                  Next
                </button>
              </div>
            </div>
          )}
        </ModuleTableCard>
      </div>

      <CommonViewModel
        open={showViewModal && Boolean(selected)}
        onClose={() => {
          if (!saving) {
            setShowViewModal(false);
            setSelected(null);
          }
        }}
        onEdit={selected ? () => handleEdit(selected) : undefined}
        title="View Toll Log"
        description="Complete toll transaction details"
        entityName="Toll Log"
        entity={selected || {}}
        avatar={
          selected ? (
            <CommonVehicleAvatar
              brand={selected.vehicle?.brand}
              vehicleType={selected.vehicle?.vehicle_type}
              size="lg"
            />
          ) : null
        }
        fields={getViewFields(selected)}
      />

      <CommonAddForm
        open={showAddModal}
        onClose={() => {
          if (!saving) {
            setShowAddModal(false);
            setForm(emptyForm);
            setErrorMessage("");
          }
        }}
        onSubmit={handleAdd}
        title="Add Toll Log"
        description="Record a new toll plaza payment"
        entityName="Toll Log"
        initialData={form}
        loading={saving}
        avatar={<MdToll size={25} />}
        fields={getFormFields(true)}
      />

      <CommonEditForm
        open={showEditModal && Boolean(selected)}
        onClose={() => {
          if (!saving) {
            setShowEditModal(false);
            setSelected(null);
            setErrorMessage("");
          }
        }}
        onSubmit={handleUpdate}
        title="Edit Toll Log"
        description="Update toll payment details"
        entityName="Toll Log"
        initialData={form}
        loading={saving}
        avatar={
          selected ? (
            <CommonVehicleAvatar
              brand={selected.vehicle?.brand}
              vehicleType={selected.vehicle?.vehicle_type}
              size="lg"
            />
          ) : null
        }
        fields={getFormFields(false)}
      />

      <CommonDeleteModel
        open={showDeleteModal && Boolean(selected)}
        onClose={() => {
          if (!saving) {
            setShowDeleteModal(false);
            setSelected(null);
          }
        }}
        onConfirm={handleDelete}
        entityName="Toll Log"
        title="Delete Toll Log"
        description="This will permanently delete the toll log record."
        entity={selected || {}}
        loading={saving}
        avatar={
          selected ? (
            <CommonVehicleAvatar
              brand={selected.vehicle?.brand}
              vehicleType={selected.vehicle?.vehicle_type}
              size="lg"
            />
          ) : null
        }
      />

      <CommonFilterForm
        isOpen={showFilterPopup}
        onClose={() => setShowFilterPopup(false)}
        onApply={(values) => {
          setVehicleFilter(values.vehicle || "all");
          setDriverFilter(values.driver || "all");
          setPaymentFilter(values.payment || "all");
          setDateFilter(values.date || "");
          setShowFilterPopup(false);
        }}
        onClear={() => {
          clearFilters();
          setShowFilterPopup(false);
        }}
        moduleLabel="TOLL LOGS"
        title="Filter Toll Logs"
        fields={getFilterFields()}
        initialValues={{
          vehicle: vehicleFilter === "all" ? "" : vehicleFilter,
          driver: driverFilter === "all" ? "" : driverFilter,
          payment: paymentFilter === "all" ? "" : paymentFilter,
          date: dateFilter || "",
        }}
        clearLabel="Clear"
        applyLabel="Apply Filters"
      />

      <style>{`
        @keyframes fadeUp {
          from { opacity: 0; transform: translateY(10px); }
          to { opacity: 1; transform: translateY(0); }
        }
      `}</style>
    </div>
  );
};

export default TollLogs;
