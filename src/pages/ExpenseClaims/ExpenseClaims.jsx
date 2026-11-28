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
  MdReceiptLong,
  MdUploadFile,
  MdImage,
  MdError,
  MdExpandMore,
  MdOpenInNew,
  MdPayments,
  MdPendingActions,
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
import CommonBillModel from "../../components/modals/CommonBillModel";
import CommonVehicleAvatar from "../../components/common/VehicleAvatar";
import CommonDriverAvatar from "../../components/common/DriverAvatar";

/* =========================================================
   TABLE: expense_claims
   STORAGE BUCKET: expense-claims (create in Supabase if missing)
========================================================= */

const BUCKET = "expense-claims";

const emptyForm = {
  vehicle_id: "",
  driver_id: "",
  claim_date: new Date().toISOString().slice(0, 10),
  expense_date: "",
  expense_type: "",
  amount: "",
  status: "pending",
  description: "",
  remarks: "",
};

const expenseTypeOptions = [
  "Fuel",
  "Maintenance",
  "Toll",
  "Parking",
  "Food",
  "Travel",
  "Parts",
  "Insurance",
  "Fine",
  "Other",
];

const paymentModeOptions = [
  "Cash",
  "Card",
  "UPI",
  "Bank Transfer",
  "Fuel Card",
  "Credit",
  "Other",
];

const statusOptions = [
  { value: "pending", label: "Pending" },
  { value: "approved", label: "Approved" },
  { value: "rejected", label: "Rejected" },
  { value: "paid", label: "Paid" },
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

const formatStatus = (value) => {
  const status = String(value || "").trim().toLowerCase();
  if (!status) return "Unknown";
  return status
    .split("_")
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
    .join(" ");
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

const getStatusClass = (status) => {
  const value = String(status || "").toLowerCase();
  if (value === "approved") return "border border-green-200 bg-green-100 text-green-700";
  if (value === "rejected") return "border border-red-200 bg-red-100 text-red-700";
  if (value === "paid") return "border border-blue-200 bg-blue-100 text-blue-700";
  if (value === "pending") return "border border-amber-200 bg-amber-100 text-amber-700";
  return "border border-slate-200 bg-slate-100 text-slate-700";
};

const getTypeClass = (type) => {
  const value = String(type || "").toLowerCase();
  if (value === "fuel") return "border border-blue-200 bg-blue-100 text-blue-700";
  if (value === "maintenance") return "border border-orange-200 bg-orange-100 text-orange-700";
  if (value === "toll") return "border border-violet-200 bg-violet-100 text-violet-700";
  if (value === "parking") return "border border-teal-200 bg-teal-100 text-teal-700";
  if (value === "food" || value === "travel") return "border border-green-200 bg-green-100 text-green-700";
  return "border border-slate-200 bg-slate-100 text-slate-700";
};

const validateBillFile = (file) => {
  if (!file) return "";
  const allowedTypes = [
    "image/jpeg",
    "image/png",
    "image/webp",
    "image/gif",
    "application/pdf",
  ];
  if (!allowedTypes.includes(file.type)) {
    return "Bill must be JPG, PNG, WEBP, GIF or PDF.";
  }
  if (file.size > 10 * 1024 * 1024) {
    return "Bill file must be 10 MB or smaller.";
  }
  return "";
};

const getStorageFileName = (file, claimId) => {
  const originalName = file?.name || "bill";
  const extension = originalName.includes(".")
    ? originalName.split(".").pop().toLowerCase()
    : "jpg";
  const cleanName = originalName
    .replace(/\.[^/.]+$/, "")
    .replace(/[^a-zA-Z0-9_-]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 60);
  return `expense-claim/${claimId}-${Date.now()}-${cleanName || "bill"}.${extension}`;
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

const ClaimBillUpload = ({
  billFile,
  existingBillUrl,
  onFileChange,
  onRemoveBill,
  saving = false,
}) => (
  <div className="space-y-4">
    <div>
      <p className="mb-2 text-sm font-semibold text-slate-700">Bill image / PDF</p>
      <div className="rounded-2xl border border-dashed border-slate-300 bg-slate-50 p-4">
        {billFile || existingBillUrl ? (
          <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex min-w-0 items-center gap-3">
              <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-blue-50 text-blue-600">
                <MdReceiptLong size={25} />
              </div>
              <div className="min-w-0">
                <p className="truncate text-sm font-semibold text-slate-700">
                  {billFile?.name || "Existing bill"}
                </p>
                <p className="text-xs text-slate-400">
                  {billFile
                    ? `${(billFile.size / 1024 / 1024).toFixed(2)} MB`
                    : "Stored in Supabase Storage"}
                </p>
              </div>
            </div>
            <div className="flex shrink-0 gap-2">
              {existingBillUrl && !billFile && (
                <a
                  href={existingBillUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="flex items-center gap-2 rounded-xl bg-blue-50 px-3 py-2 text-sm font-semibold text-blue-600 hover:bg-blue-100"
                >
                  <MdOpenInNew size={18} />
                  View
                </a>
              )}
              <label className="flex cursor-pointer items-center gap-2 rounded-xl bg-white px-3 py-2 text-sm font-semibold text-slate-600 shadow-sm hover:bg-slate-100">
                <MdUploadFile size={18} />
                Replace
                <input type="file" accept="image/*,.pdf" onChange={onFileChange} className="hidden" />
              </label>
              <button
                type="button"
                onClick={onRemoveBill}
                disabled={saving}
                className="flex items-center gap-2 rounded-xl bg-red-50 px-3 py-2 text-sm font-semibold text-red-600 hover:bg-red-100 disabled:opacity-50"
              >
                <MdClose size={18} />
                Remove
              </button>
            </div>
          </div>
        ) : (
          <label className="flex cursor-pointer flex-col items-center justify-center rounded-xl px-4 py-8 text-center transition hover:bg-blue-50/50">
            <div className="mb-3 flex h-14 w-14 items-center justify-center rounded-2xl bg-blue-100 text-blue-600">
              <MdUploadFile size={28} />
            </div>
            <p className="text-sm font-semibold text-slate-700">Upload claim bill</p>
            <p className="mt-1 text-xs text-slate-400">
              JPG, PNG, WEBP, GIF or PDF • maximum 10 MB
            </p>
            <input type="file" accept="image/*,.pdf" onChange={onFileChange} className="hidden" />
          </label>
        )}
      </div>
    </div>
  </div>
);

const ExpenseClaims = () => {
  const [claims, setClaims] = useState([]);
  const [vehicles, setVehicles] = useState([]);
  const [drivers, setDrivers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [search, setSearch] = useState("");
  const [vehicleFilter, setVehicleFilter] = useState("all");
  const [driverFilter, setDriverFilter] = useState("all");
  const [typeFilter, setTypeFilter] = useState("all");
  const [statusFilter, setStatusFilter] = useState("all");
  const [dateFilter, setDateFilter] = useState("");
  const [rowsPerPage, setRowsPerPage] = useState(10);
  const [currentPage, setCurrentPage] = useState(1);
  const [selected, setSelected] = useState(null);
  const [showAddModal, setShowAddModal] = useState(false);
  const [showEditModal, setShowEditModal] = useState(false);
  const [showViewModal, setShowViewModal] = useState(false);
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [showBillModal, setShowBillModal] = useState(false);
  const [showFilterPopup, setShowFilterPopup] = useState(false);
  const [form, setForm] = useState(emptyForm);
  const [billFile, setBillFile] = useState(null);
  const [billRemoved, setBillRemoved] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");
  const [successMessage, setSuccessMessage] = useState("");

  const showSuccess = (message) => {
    setSuccessMessage(message);
    window.setTimeout(() => setSuccessMessage(""), 3000);
  };

  const fetchAll = async () => {
    const [claimsResult, vehicleResult, driverResult] = await Promise.all([
      supabase
        .from("expense_claims")
        .select(
          `
          *,
          vehicle:vehicle_id (
            id, vehicle_number, vehicle_name, brand, model, vehicle_type, status
          ),
          driver:driver_id (
            id, driver_name, phone, status, photo_url
          )
        `
        )
        .order("claim_date", { ascending: false })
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

    if (claimsResult.error) throw claimsResult.error;
    if (vehicleResult.error) throw vehicleResult.error;
    if (driverResult.error) throw driverResult.error;

    setClaims(claimsResult.data || []);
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
        console.error("EXPENSE CLAIMS LOAD ERROR:", error);
        setErrorMessage(error?.message || "Unable to load expense claims.");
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
      showSuccess("Expense claims refreshed successfully.");
    } catch (error) {
      console.error("EXPENSE CLAIMS REFRESH ERROR:", error);
      setErrorMessage(error?.message || "Unable to refresh expense claims.");
    } finally {
      setLoading(false);
    }
  };

  const counts = useMemo(() => {
    const totalAmount = claims.reduce((sum, row) => sum + (Number(row.amount) || 0), 0);
    const pending = claims.filter(
      (row) => String(row.status || "").toLowerCase() === "pending"
    ).length;
    const approved = claims.filter(
      (row) => String(row.status || "").toLowerCase() === "approved"
    ).length;
    const withBills = claims.filter((row) => row.receipt_url).length;
    return { total: claims.length, totalAmount, pending, approved, withBills };
  }, [claims]);

  const filteredClaims = useMemo(() => {
    const query = search.trim().toLowerCase();
    return claims.filter((row) => {
      const vehicle = row.vehicle || {};
      const driver = row.driver || {};
      const matchesSearch =
        !query ||
        [
          row.expense_type,
          row.description,
          row.remarks,
          row.status,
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
        (typeFilter === "all" ||
          String(row.expense_type || "").toLowerCase() === typeFilter.toLowerCase()) &&
        (statusFilter === "all" ||
          String(row.status || "").toLowerCase() === statusFilter.toLowerCase()) &&
        (!dateFilter || String(row.claim_date || "").slice(0, 10) === dateFilter)
      );
    });
  }, [claims, search, vehicleFilter, driverFilter, typeFilter, statusFilter, dateFilter]);

  const totalPages = Math.max(1, Math.ceil(filteredClaims.length / rowsPerPage));
  const safeCurrentPage = Math.min(currentPage, totalPages);
  const startIndex = (safeCurrentPage - 1) * rowsPerPage;
  const displayedClaims = filteredClaims.slice(startIndex, startIndex + rowsPerPage);

  useEffect(() => {
    setCurrentPage(1);
  }, [search, vehicleFilter, driverFilter, typeFilter, statusFilter, dateFilter, rowsPerPage]);

  const clearFilters = () => {
    setSearch("");
    setVehicleFilter("all");
    setDriverFilter("all");
    setTypeFilter("all");
    setStatusFilter("all");
    setDateFilter("");
  };

  const hasActiveFilters =
    search ||
    vehicleFilter !== "all" ||
    driverFilter !== "all" ||
    typeFilter !== "all" ||
    statusFilter !== "all" ||
    dateFilter;

  const handleOpenAdd = () => {
    setSelected(null);
    setForm({ ...emptyForm });
    setBillFile(null);
    setBillRemoved(false);
    setErrorMessage("");
    setShowAddModal(true);
  };

  const handleView = (row) => {
    setSelected(row);
    setErrorMessage("");
    setShowViewModal(true);
  };

  const handleBillView = (row) => {
    setSelected(row);
    setShowBillModal(true);
  };

  const handleEdit = (row) => {
    setSelected(row);
    setForm({
      vehicle_id: row.vehicle_id || "",
      driver_id: row.driver_id || "",
      claim_date: String(row.claim_date || "").slice(0, 10),
      expense_date: String(row.expense_date || "").slice(0, 10),
      expense_type: row.expense_type || "",
      amount: row.amount ?? "",
      status: row.status || "pending",
      description: row.description || "",
      remarks: row.remarks || "",
    });
    setBillFile(null);
    setBillRemoved(false);
    setErrorMessage("");
    setShowViewModal(false);
    setShowBillModal(false);
    setShowEditModal(true);
  };

  const handleFileChange = (event) => {
    const file = event.target.files?.[0] || null;
    event.target.value = "";
    const validationError = validateBillFile(file);
    if (validationError) {
      setErrorMessage(validationError);
      return;
    }
    setBillFile(file);
    setBillRemoved(false);
    setErrorMessage("");
  };

  const handleRemoveBill = () => {
    setBillFile(null);
    setBillRemoved(true);
  };

  const buildPayload = (currentForm = form, overrides = {}) => ({
    vehicle_id: currentForm.vehicle_id || null,
    driver_id: currentForm.driver_id || null,
    claim_date: currentForm.claim_date || null,
    expense_date: currentForm.expense_date || null,
    expense_type: String(currentForm.expense_type || "").trim() || null,
    amount: currentForm.amount === "" ? null : Number(currentForm.amount),
    status: currentForm.status || "pending",
    description: String(currentForm.description || "").trim() || null,
    remarks: String(currentForm.remarks || "").trim() || null,
    // approved_by has a bad uuid default in DB — always send null unless you set a real users.id
    approved_by: null,
    ...overrides,
  });

  const uploadBill = async (claimId, file) => {
    if (!file) return null;
    const path = getStorageFileName(file, claimId);
    const { error: uploadError } = await supabase.storage.from(BUCKET).upload(path, file, {
      cacheControl: "3600",
      upsert: false,
      contentType: file.type || undefined,
    });
    if (uploadError) throw uploadError;
    const { data: publicData } = supabase.storage.from(BUCKET).getPublicUrl(path);
    if (!publicData?.publicUrl) {
      await supabase.storage.from(BUCKET).remove([path]);
      throw new Error("Unable to generate bill URL.");
    }
    return { path, url: publicData.publicUrl };
  };

  const removeStorageFile = async (path) => {
    if (!path) return;
    const { error } = await supabase.storage.from(BUCKET).remove([path]);
    if (error) throw error;
  };

  const handleAdd = async (submittedForm = form) => {
    const currentForm = submittedForm?.target ? form : submittedForm || form;
    if (!currentForm.vehicle_id) {
      setErrorMessage("Please select a vehicle.");
      return;
    }
    if (!currentForm.claim_date) {
      setErrorMessage("Please select a claim date.");
      return;
    }
    if (currentForm.amount === "" || Number(currentForm.amount) < 0) {
      setErrorMessage("Please enter a valid amount.");
      return;
    }

    let createdId = null;
    let uploadedPath = null;

    try {
      setSaving(true);
      setErrorMessage("");

      const { data: inserted, error: insertError } = await supabase
        .from("expense_claims")
        .insert([buildPayload(currentForm)])
        .select("*")
        .single();

      if (insertError) throw insertError;
      createdId = inserted.id;

      if (billFile) {
        const uploaded = await uploadBill(createdId, billFile);
        uploadedPath = uploaded.path;
        const { error: imageUpdateError } = await supabase
          .from("expense_claims")
          .update({
            receipt_url: uploaded.url,
          })
          .eq("id", createdId);
        if (imageUpdateError) throw imageUpdateError;
      }

      setShowAddModal(false);
      setForm(emptyForm);
      setBillFile(null);
      await fetchAll();
      showSuccess("Expense claim added successfully.");
    } catch (error) {
      console.error("ADD EXPENSE CLAIM ERROR:", error);
      if (uploadedPath) {
        try {
          await removeStorageFile(uploadedPath);
        } catch (cleanupError) {
          console.error("BILL CLEANUP ERROR:", cleanupError);
        }
      }
      if (createdId) {
        try {
          await supabase.from("expense_claims").delete().eq("id", createdId);
        } catch (cleanupError) {
          console.error("CLAIM ROLLBACK ERROR:", cleanupError);
        }
      }
      setErrorMessage(error?.message || "Unable to add expense claim.");
    } finally {
      setSaving(false);
    }
  };

  const syncSourceLogPaymentStatusFromClaim = async (claimRow, nextStatus) => {
    const remarks = String(claimRow?.remarks || "");
    const status = String(nextStatus || "").toLowerCase();
    const paymentStatus = status === "paid" ? "paid" : "waiting";

    const fuelMatch = remarks.match(/fuel_log_id:([0-9a-fA-F-]{36})/);
    if (fuelMatch?.[1] && (status === "paid" || status === "pending" || status === "rejected")) {
      const { error } = await supabase
        .from("fuel_logs")
        .update({ payment_status: paymentStatus })
        .eq("id", fuelMatch[1]);
      if (error) console.warn("FUEL PAYMENT STATUS SYNC:", error.message);
    }

    const serviceMatch = remarks.match(/service_log_id:([0-9a-fA-F-]{36})/);
    if (serviceMatch?.[1] && (status === "paid" || status === "pending" || status === "rejected")) {
      const { error } = await supabase
        .from("service_records")
        .update({ payment_status: paymentStatus })
        .eq("id", serviceMatch[1]);
      if (error) console.warn("SERVICE PAYMENT STATUS SYNC:", error.message);
    }
  };

  const handleUpdate = async (submittedForm = form) => {

    const currentForm = submittedForm?.target ? form : submittedForm || form;
    if (!selected?.id) {
      setErrorMessage("Expense claim ID is missing.");
      return;
    }
    if (!currentForm.vehicle_id) {
      setErrorMessage("Please select a vehicle.");
      return;
    }

    let newUploaded = null;
    const oldPath = null; // receipt path is not stored in this table

    try {
      setSaving(true);
      setErrorMessage("");

      if (billFile) {
        newUploaded = await uploadBill(selected.id, billFile);
      }

      const imageFields = billFile
        ? { receipt_url: newUploaded.url }
        : billRemoved
        ? { receipt_url: null }
        : {};

      const { error: updateError } = await supabase
        .from("expense_claims")
        .update(buildPayload(currentForm, imageFields))
        .eq("id", selected.id);

      if (updateError) throw updateError;

      if ((billFile || billRemoved) && oldPath && oldPath !== newUploaded?.path) {
        try {
          await removeStorageFile(oldPath);
        } catch (storageError) {
          console.error("OLD BILL DELETE ERROR:", storageError);
        }
      }

      // Sync linked fuel log payment_status when claim status changes
      try {
        await syncSourceLogPaymentStatusFromClaim(
          selected,
          currentForm.status
        );
      } catch (syncError) {
        console.warn("FUEL LOG SYNC WARNING:", syncError);
      }

      setShowEditModal(false);
      setSelected(null);
      setBillFile(null);
      setBillRemoved(false);
      await fetchAll();
      showSuccess("Expense claim updated successfully.");
    } catch (error) {
      console.error("UPDATE EXPENSE CLAIM ERROR:", error);
      if (newUploaded?.path) {
        try {
          await removeStorageFile(newUploaded.path);
        } catch (cleanupError) {
          console.error("NEW BILL CLEANUP ERROR:", cleanupError);
        }
      }
      setErrorMessage(error?.message || "Unable to update expense claim.");
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!selected?.id) {
      setErrorMessage("Expense claim ID is missing.");
      return;
    }

    try {
      setSaving(true);
      setErrorMessage("");

      const { error } = await supabase.from("expense_claims").delete().eq("id", selected.id);
      if (error) throw error;

      setClaims((previous) => previous.filter((row) => row.id !== selected.id));
      setShowDeleteModal(false);
      setSelected(null);
      showSuccess("Expense claim deleted successfully.");
    } catch (error) {
      console.error("DELETE EXPENSE CLAIM ERROR:", error);
      setErrorMessage(error?.message || "Unable to delete expense claim.");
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

  const driverSelectOptions = drivers.map((driver) => ({
    value: driver.id,
    label: `${driver.driver_name || "Driver"}${driver.phone ? ` — ${driver.phone}` : ""}`,
  }));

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
      name: "claim_date",
      label: "Claim Date",
      type: "date",
      required: true,
    },
    {
      name: "expense_type",
      label: "Expense Type",
      type: "searchable-select",
      options: expenseTypeOptions.map((type) => ({ value: type, label: type })),
      placeholder: "Select or type expense type",
      allowCustomValue: true,
    },
    {
      name: "expense_date",
      label: "Expense Date",
      type: "date",
    },
    {
      name: "amount",
      label: "Amount",
      type: "number",
      placeholder: "e.g. 1500",
      required: true,
    },
    {
      name: "status",
      label: "Status",
      type: "select",
      options: statusOptions,
      placeholder: "Select status",
    },
    {
      name: "description",
      label: "Description",
      type: "textarea",
      placeholder: "What is this claim for...",
      rows: 3,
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
      name: "claim_date",
      label: "Claim Date",
      format: (value) => formatDate(value),
    },
    {
      name: "expense_date",
      label: "Expense Date",
      format: (value) => formatDate(value),
    },
    { name: "expense_type", label: "Expense Type" },
    {
      name: "amount",
      label: "Amount",
      format: (value) => (value != null ? formatCurrency(value) : "—"),
    },
    {
      name: "status",
      label: "Status",
      format: (value) => formatStatus(value),
    },
    { name: "description", label: "Description" },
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
      name: "type",
      label: "Expense Type",
      type: "select",
      placeholder: "All types",
      options: [
        { label: "All types", value: "" },
        ...expenseTypeOptions.map((type) => ({ label: type, value: type })),
      ],
    },
    {
      name: "status",
      label: "Status",
      type: "select",
      placeholder: "All statuses",
      options: [
        { label: "All statuses", value: "" },
        ...statusOptions.map((item) => ({ label: item.label, value: item.value })),
      ],
    },
    {
      name: "date",
      label: "Claim Date",
      type: "date",
      placeholder: "All dates",
    },
  ];

  const renderBillSection = () => (
    <ClaimBillUpload
      billFile={billFile}
      existingBillUrl={
        showEditModal && selected && !billRemoved ? selected.receipt_url : null
      }
      onFileChange={handleFileChange}
      onRemoveBill={handleRemoveBill}
      saving={saving}
    />
  );

  return (
    <div className="min-h-full bg-[#eef3f8] p-4 sm:p-5 lg:p-6">
      <ModuleHeader
        icon={<MdPayments size={27} />}
        title="Expense Claims"
        description="Track vehicle expense claims, approvals and bills"
        actionLabel="Add Claim"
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
          title="Total Claims"
          value={counts.total}
          subtitle="All expense claims"
          icon={MdReceiptLong}
          iconClass="bg-blue-50 text-blue-600"
          onClick={clearFilters}
        />
        <DashboardCard
          title="Pending"
          value={counts.pending}
          subtitle={`${counts.approved} approved`}
          icon={MdPendingActions}
          iconClass="bg-amber-50 text-amber-600"
          onClick={() => setStatusFilter("pending")}
        />
        <DashboardCard
          title="Total Amount"
          value={formatCurrency(counts.totalAmount)}
          subtitle="Across all claims"
          icon={MdAttachMoney}
          iconClass="bg-violet-50 text-violet-600"
          onClick={clearFilters}
        />
        <DashboardCard
          title="Bills Uploaded"
          value={counts.withBills}
          subtitle={`${counts.total - counts.withBills} without bill`}
          icon={MdImage}
          iconClass="bg-green-50 text-green-600"
          onClick={clearFilters}
        />
      </div>

      <div className="overflow-visible">
        <ModuleToolbar
          searchValue={search}
          onSearchChange={setSearch}
          searchPlaceholder="Search vehicle, driver, type, bill, status..."
          showFilter={false}
          onRefresh={refreshAll}
        >
          <div className="relative">
            <button
              type="button"
              onClick={() => setShowFilterPopup(true)}
              title="Filter claims"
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
            {typeFilter !== "all" && (
              <span className="rounded-full bg-violet-50 px-3 py-1 text-xs font-semibold text-violet-600">
                Type
              </span>
            )}
            {statusFilter !== "all" && (
              <span className="rounded-full bg-amber-50 px-3 py-1 text-xs font-semibold text-amber-600">
                Status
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
            <table className="min-w-[1400px] w-full table-fixed">
              <thead className="sticky top-0 z-10">
                <tr className="bg-gradient-to-r from-[#0d162d] via-[#12244a] to-[#173c80] text-left text-xs font-bold text-white">
                  <th className="w-[10%] px-3 py-4 sm:px-4">Date</th>
                  <th className="w-[15%] px-3 py-4 sm:px-4">Vehicle</th>
                  <th className="w-[13%] px-3 py-4 sm:px-4">Driver</th>
                  <th className="w-[11%] px-3 py-4 sm:px-4">Type</th>
                  <th className="w-[10%] px-3 py-4 sm:px-4">Amount</th>
                  <th className="w-[10%] px-3 py-4 sm:px-4">Status</th>
                  <th className="w-[12%] px-3 py-4 sm:px-4">Description</th>
                  <th className="w-[7%] px-2 py-4 text-center sm:px-4">Bill</th>
                  <th className="w-[12%] px-2 py-4 text-center sm:px-4">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {loading ? (
                  <tr>
                    <td colSpan="9" className="px-5 py-20 text-center">
                      <div className="mx-auto h-10 w-10 animate-spin rounded-full border-4 border-blue-100 border-t-blue-600" />
                      <p className="mt-4 text-sm font-medium text-slate-500">
                        Loading expense claims...
                      </p>
                    </td>
                  </tr>
                ) : displayedClaims.length === 0 ? (
                  <tr>
                    <td colSpan="9" className="px-5 py-20 text-center">
                      <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-slate-100 text-slate-400">
                        <MdPayments size={32} />
                      </div>
                      <p className="mt-4 font-semibold text-slate-700">No expense claims found</p>
                      <p className="mt-1 text-sm text-slate-400">
                        Try changing your search or filters, or add a new claim.
                      </p>
                    </td>
                  </tr>
                ) : (
                  displayedClaims.map((row, index) => (
                    <tr
                      key={row.id}
                      className="group border-t border-slate-100 transition-all duration-300 hover:bg-blue-50/40 hover:shadow-[inset_4px_0_0_#1769ff]"
                      style={{
                        animation: "fadeUp 0.35s ease-out both",
                        animationDelay: `${index * 45}ms`,
                      }}
                    >
                      <td className="truncate px-3 py-4 text-xs font-semibold text-slate-700 sm:px-4 sm:text-sm">
                        {formatDate(row.claim_date)}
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
                            <CommonDriverAvatar
                              driver={row.driver}
                              name={row.driver?.driver_name}
                              photoUrl={row.driver?.photo_url}
                              size="md"
                            />
                          ) : (
                            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-slate-100 text-slate-400 text-xs font-bold">
                              —
                            </div>
                          )}
                          <div className="min-w-0">
                            <p className="truncate text-xs font-semibold text-slate-700 sm:text-sm">
                              {row.driver?.driver_name || "Unassigned"}
                            </p>
                          </div>
                        </div>
                      </td>
                      <td className="overflow-hidden px-3 py-4 sm:px-4">
                        <span
                          className={`inline-flex max-w-full truncate rounded-full px-2 py-1 text-[10px] font-bold sm:px-3 sm:text-xs ${getTypeClass(
                            row.expense_type
                          )}`}
                        >
                          {row.expense_type || "—"}
                        </span>
                      </td>
                      <td className="truncate px-3 py-4 text-xs font-bold text-[#0d1b3e] sm:px-4 sm:text-sm">
                        {formatCurrency(row.amount)}
                      </td>
                      <td className="overflow-hidden px-3 py-4 sm:px-4">
                        <span
                          className={`inline-flex max-w-full truncate rounded-full px-2 py-1 text-[10px] font-bold sm:px-3 sm:text-xs ${getStatusClass(
                            row.status
                          )}`}
                        >
                          {formatStatus(row.status)}
                        </span>
                      </td>
                      <td className="truncate px-3 py-4 text-sm text-slate-600 sm:px-4" title={row.description || ""}>
                        {row.description || "—"}
                      </td>
                      <td className="px-2 py-4 text-center sm:px-4">
                        {row.receipt_url ? (
                          <button
                            type="button"
                            title="View bill"
                            onClick={() => handleBillView(row)}
                            className="mx-auto flex h-9 w-9 items-center justify-center rounded-xl bg-blue-50 text-blue-600 transition-all duration-200 hover:-translate-y-1 hover:bg-blue-100 hover:shadow-md active:scale-90"
                          >
                            <MdReceiptLong size={20} />
                          </button>
                        ) : (
                          <span className="text-xs font-semibold text-slate-300">—</span>
                        )}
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

          {!loading && filteredClaims.length > 0 && (
            <div className="flex flex-col gap-4 border-t border-slate-100 px-5 py-4 sm:flex-row sm:items-center sm:justify-between">
              <p className="text-sm text-slate-500">
                Showing{" "}
                <span className="font-semibold text-slate-700">{startIndex + 1}</span> to{" "}
                <span className="font-semibold text-slate-700">
                  {Math.min(startIndex + rowsPerPage, filteredClaims.length)}
                </span>{" "}
                of <span className="font-semibold text-slate-700">{filteredClaims.length}</span>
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
        title="View Expense Claim"
        description="Complete claim details"
        entityName="Expense Claim"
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
            setBillFile(null);
            setErrorMessage("");
          }
        }}
        onSubmit={handleAdd}
        title="Add Expense Claim"
        description="Create a new expense claim"
        entityName="Expense Claim"
        initialData={form}
        loading={saving}
        avatar={<MdPayments size={25} />}
        fields={getFormFields(true)}
        renderPreview={renderBillSection}
      />

      <CommonEditForm
        open={showEditModal && Boolean(selected)}
        onClose={() => {
          if (!saving) {
            setShowEditModal(false);
            setSelected(null);
            setBillFile(null);
            setBillRemoved(false);
            setErrorMessage("");
          }
        }}
        onSubmit={handleUpdate}
        title="Edit Expense Claim"
        description="Update claim information"
        entityName="Expense Claim"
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
        renderPreview={renderBillSection}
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
        entityName="Expense Claim"
        title="Delete Expense Claim"
        description="This will permanently delete the claim and its bill file from storage when available."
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

      <CommonBillModel
        isOpen={showBillModal && Boolean(selected)}
        onClose={() => setShowBillModal(false)}
        title="Claim Bill"
        subtitle={selected?.expense_type || getVehicleLabel(selected?.vehicle)}
        icon={<MdReceiptLong size={25} />}
        billUrl={selected?.receipt_url || ""}
        billDate={formatDate(selected?.claim_date)}
      />

      <CommonFilterForm
        isOpen={showFilterPopup}
        onClose={() => setShowFilterPopup(false)}
        onApply={(values) => {
          setVehicleFilter(values.vehicle || "all");
          setDriverFilter(values.driver || "all");
          setTypeFilter(values.type || "all");
          setStatusFilter(values.status || "all");
          setDateFilter(values.date || "");
          setShowFilterPopup(false);
        }}
        onClear={() => {
          clearFilters();
          setShowFilterPopup(false);
        }}
        moduleLabel="EXPENSE CLAIMS"
        title="Filter Expense Claims"
        fields={getFilterFields()}
        initialValues={{
          vehicle: vehicleFilter === "all" ? "" : vehicleFilter,
          driver: driverFilter === "all" ? "" : driverFilter,
          type: typeFilter === "all" ? "" : typeFilter,
          status: statusFilter === "all" ? "" : statusFilter,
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

export default ExpenseClaims;
