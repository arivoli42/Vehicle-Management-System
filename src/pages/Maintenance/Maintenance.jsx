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
  MdBuild,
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
import CommonBillModel from "../../components/modals/CommonBillModel";
import CommonVehicleAvatar from "../../components/common/VehicleAvatar";

const BUCKET = "maintenance-bills";

const emptyForm = {
  vehicle_id: "",
  maintanance_date: new Date().toISOString().slice(0, 10),
  maintanance_type: "",
  vendor: "",
  cost: "",
  description: "",
  remarks: "",
};

const maintenanceTypeOptions = [
  { value: "preventive", label: "Preventive Maintenance" },
  { value: "corrective", label: "Corrective Maintenance" },
  { value: "routine", label: "Routine Maintenance" },
  { value: "emergency", label: "Emergency Maintenance" },
  { value: "inspection", label: "Inspection" },
  { value: "repair", label: "Repair" },
  { value: "other", label: "Other" },
];

const getMaintenanceTypeLabel = (value) => {
  if (!value) return "—";
  const found = maintenanceTypeOptions.find((item) => item.value === value);
  return found ? found.label : String(value);
};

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

const getTypeClass = (type) => {
  const value = String(type || "").toLowerCase();
  if (value === "preventive") return "border border-blue-200 bg-blue-100 text-blue-700";
  if (value === "corrective") return "border border-orange-200 bg-orange-100 text-orange-700";
  if (value === "routine") return "border border-green-200 bg-green-100 text-green-700";
  if (value === "emergency") return "border border-red-200 bg-red-100 text-red-700";
  if (value === "inspection") return "border border-violet-200 bg-violet-100 text-violet-700";
  if (value === "repair") return "border border-amber-200 bg-amber-100 text-amber-700";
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

const getStorageFileName = (file, recordId) => {
  const originalName = file?.name || "bill";
  const extension = originalName.includes(".")
    ? originalName.split(".").pop().toLowerCase()
    : "jpg";
  const cleanName = originalName
    .replace(/\.[^/.]+$/, "")
    .replace(/[^a-zA-Z0-9_-]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 60);
  return `maintenance/${recordId}-${Date.now()}-${cleanName || "bill"}.${extension}`;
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

const MaintenanceBillUpload = ({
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
            <p className="text-sm font-semibold text-slate-700">Upload maintenance bill</p>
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

const Maintenance = () => {
  const [records, setRecords] = useState([]);
  const [vehicles, setVehicles] = useState([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [search, setSearch] = useState("");
  const [vehicleFilter, setVehicleFilter] = useState("all");
  const [typeFilter, setTypeFilter] = useState("all");
  const [billFilter, setBillFilter] = useState("all");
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
    const [maintenanceResult, vehicleResult] = await Promise.all([
      supabase
        .from("maintanance_records")
        .select(
          "id,vehicle_id,maintanance_date,maintanance_type,vendor,cost,description,remarks,created_at,bill_image_url,bill_image_path"
        )
        .order("maintanance_date", { ascending: false, nullsFirst: false })
        .order("created_at", { ascending: false }),
      supabase
        .from("vehicle")
        .select(
          "id,vehicle_number,vehicle_name,brand,model,vehicle_type,fuel_type,status"
        )
        .order("vehicle_number", { ascending: true }),
    ]);

    if (maintenanceResult.error) throw maintenanceResult.error;
    if (vehicleResult.error) throw vehicleResult.error;

    const vehicleData = vehicleResult.data || [];
    const vehicleMap = new Map(vehicleData.map((v) => [v.id, v]));
    const normalized = (maintenanceResult.data || []).map((record) => ({
      ...record,
      vehicle: vehicleMap.get(record.vehicle_id) || null,
    }));

    setVehicles(vehicleData);
    setRecords(normalized);
  };

  useEffect(() => {
    const load = async () => {
      try {
        setLoading(true);
        setErrorMessage("");
        await fetchAll();
      } catch (error) {
        console.error("MAINTENANCE LOAD ERROR:", error);
        setErrorMessage(error?.message || "Unable to load maintenance records.");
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
      showSuccess("Maintenance records refreshed successfully.");
    } catch (error) {
      console.error("MAINTENANCE REFRESH ERROR:", error);
      setErrorMessage(error?.message || "Unable to refresh maintenance records.");
    } finally {
      setLoading(false);
    }
  };

  const counts = useMemo(() => {
    const totalCost = records.reduce((sum, row) => sum + (Number(row.cost) || 0), 0);
    const withBills = records.filter((row) => row.bill_image_url || row.bill_image_path).length;
    const now = new Date();
    const thisMonth = records.filter((row) => {
      if (!row.maintanance_date) return false;
      const date = new Date(`${String(row.maintanance_date).slice(0, 10)}T00:00:00`);
      return date.getMonth() === now.getMonth() && date.getFullYear() === now.getFullYear();
    }).length;
    return { total: records.length, totalCost, withBills, thisMonth };
  }, [records]);

  const filteredRecords = useMemo(() => {
    const query = search.trim().toLowerCase();
    return records.filter((row) => {
      const vehicle = row.vehicle || {};
      const matchesSearch =
        !query ||
        [
          row.vendor,
          row.maintanance_type,
          row.description,
          row.remarks,
          vehicle.vehicle_number,
          vehicle.vehicle_name,
          vehicle.brand,
          vehicle.model,
        ].some((value) => String(value || "").toLowerCase().includes(query));

      const matchesVehicle = vehicleFilter === "all" || row.vehicle_id === vehicleFilter;
      const matchesType =
        typeFilter === "all" ||
        String(row.maintanance_type || "").toLowerCase() === typeFilter.toLowerCase();
      const hasBill = Boolean(row.bill_image_url || row.bill_image_path);
      const matchesBill =
        billFilter === "all" ||
        (billFilter === "with" && hasBill) ||
        (billFilter === "without" && !hasBill);
      const matchesDate =
        !dateFilter || String(row.maintanance_date || "").slice(0, 10) === dateFilter;

      return matchesSearch && matchesVehicle && matchesType && matchesBill && matchesDate;
    });
  }, [records, search, vehicleFilter, typeFilter, billFilter, dateFilter]);

  const totalPages = Math.max(1, Math.ceil(filteredRecords.length / rowsPerPage));
  const safeCurrentPage = Math.min(currentPage, totalPages);
  const startIndex = (safeCurrentPage - 1) * rowsPerPage;
  const displayedRecords = filteredRecords.slice(startIndex, startIndex + rowsPerPage);

  useEffect(() => {
    setCurrentPage(1);
  }, [search, vehicleFilter, typeFilter, billFilter, dateFilter, rowsPerPage]);

  const clearFilters = () => {
    setSearch("");
    setVehicleFilter("all");
    setTypeFilter("all");
    setBillFilter("all");
    setDateFilter("");
  };

  const hasActiveFilters =
    search ||
    vehicleFilter !== "all" ||
    typeFilter !== "all" ||
    billFilter !== "all" ||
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
      maintanance_date: String(row.maintanance_date || "").slice(0, 10),
      maintanance_type: row.maintanance_type || "",
      vendor: row.vendor || "",
      cost: row.cost ?? "",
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
    maintanance_date: currentForm.maintanance_date || null,
    maintanance_type: String(currentForm.maintanance_type || "").trim() || null,
    vendor: String(currentForm.vendor || "").trim() || null,
    cost: currentForm.cost === "" ? null : Number(currentForm.cost),
    description: String(currentForm.description || "").trim() || null,
    remarks: String(currentForm.remarks || "").trim() || null,
    ...overrides,
  });

  const uploadBill = async (recordId, file) => {
    if (!file) return null;
    const path = getStorageFileName(file, recordId);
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
    if (!currentForm.maintanance_date) {
      setErrorMessage("Please select a maintenance date.");
      return;
    }

    let createdId = null;
    let uploadedPath = null;

    try {
      setSaving(true);
      setErrorMessage("");

      const { data: inserted, error: insertError } = await supabase
        .from("maintanance_records")
        .insert([buildPayload(currentForm)])
        .select(
          "id,vehicle_id,maintanance_date,maintanance_type,vendor,cost,description,remarks,created_at,bill_image_url,bill_image_path"
        )
        .single();

      if (insertError) throw insertError;
      createdId = inserted.id;

      if (billFile) {
        const uploaded = await uploadBill(createdId, billFile);
        uploadedPath = uploaded.path;
        const { error: imageUpdateError } = await supabase
          .from("maintanance_records")
          .update({
            bill_image_url: uploaded.url,
            bill_image_path: uploaded.path,
          })
          .eq("id", createdId);
        if (imageUpdateError) throw imageUpdateError;
      }

      setShowAddModal(false);
      setForm(emptyForm);
      setBillFile(null);
      await fetchAll();
      showSuccess("Maintenance record added successfully.");
    } catch (error) {
      console.error("ADD MAINTENANCE ERROR:", error);
      if (uploadedPath) {
        try {
          await removeStorageFile(uploadedPath);
        } catch (cleanupError) {
          console.error("BILL CLEANUP ERROR:", cleanupError);
        }
      }
      if (createdId) {
        try {
          await supabase.from("maintanance_records").delete().eq("id", createdId);
        } catch (cleanupError) {
          console.error("MAINTENANCE ROLLBACK ERROR:", cleanupError);
        }
      }
      setErrorMessage(error?.message || "Unable to add maintenance record.");
    } finally {
      setSaving(false);
    }
  };

  const handleUpdate = async (submittedForm = form) => {
    const currentForm = submittedForm?.target ? form : submittedForm || form;
    if (!selected?.id) {
      setErrorMessage("Maintenance record ID is missing.");
      return;
    }
    if (!currentForm.vehicle_id) {
      setErrorMessage("Please select a vehicle.");
      return;
    }

    let newUploaded = null;
    const oldPath = selected.bill_image_path || null;

    try {
      setSaving(true);
      setErrorMessage("");

      if (billFile) {
        newUploaded = await uploadBill(selected.id, billFile);
      }

      const imageFields = billFile
        ? { bill_image_url: newUploaded.url, bill_image_path: newUploaded.path }
        : billRemoved
        ? { bill_image_url: null, bill_image_path: null }
        : {};

      const { error: updateError } = await supabase
        .from("maintanance_records")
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

      setShowEditModal(false);
      setSelected(null);
      setBillFile(null);
      setBillRemoved(false);
      await fetchAll();
      showSuccess("Maintenance record updated successfully.");
    } catch (error) {
      console.error("UPDATE MAINTENANCE ERROR:", error);
      if (newUploaded?.path) {
        try {
          await removeStorageFile(newUploaded.path);
        } catch (cleanupError) {
          console.error("NEW BILL CLEANUP ERROR:", cleanupError);
        }
      }
      setErrorMessage(error?.message || "Unable to update maintenance record.");
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!selected?.id) {
      setErrorMessage("Maintenance record ID is missing.");
      return;
    }

    try {
      setSaving(true);
      setErrorMessage("");

      if (selected.bill_image_path) {
        try {
          await removeStorageFile(selected.bill_image_path);
        } catch (storageError) {
          console.error("BILL DELETE ERROR:", storageError);
        }
      }

      const { error } = await supabase
        .from("maintanance_records")
        .delete()
        .eq("id", selected.id);

      if (error) throw error;

      setRecords((previous) => previous.filter((row) => row.id !== selected.id));
      setShowDeleteModal(false);
      setSelected(null);
      showSuccess("Maintenance record deleted successfully.");
    } catch (error) {
      console.error("DELETE MAINTENANCE ERROR:", error);
      setErrorMessage(error?.message || "Unable to delete maintenance record.");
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
      name: "maintanance_date",
      label: "Maintenance Date",
      type: "date",
      required: true,
    },
    {
      name: "maintanance_type",
      label: "Maintenance Type",
      type: "searchable-select",
      options: maintenanceTypeOptions,
      placeholder: "Select or type maintenance type",
      allowCustomValue: true,
    },
    {
      name: "vendor",
      label: "Vendor / Service Center",
      placeholder: "Vendor name",
    },
    {
      name: "cost",
      label: "Cost",
      type: "number",
      placeholder: "e.g. 2500",
    },
    {
      name: "description",
      label: "Description",
      type: "textarea",
      placeholder: "What work was done...",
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
      name: "maintanance_date",
      label: "Maintenance Date",
      format: (value) => formatDate(value),
    },
    {
      name: "maintanance_type",
      label: "Maintenance Type",
      format: (value) => getMaintenanceTypeLabel(value),
    },
    { name: "vendor", label: "Vendor" },
    {
      name: "cost",
      label: "Cost",
      format: (value) => (value != null ? formatCurrency(value) : "—"),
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
      name: "type",
      label: "Maintenance Type",
      type: "select",
      placeholder: "All types",
      options: [
        { label: "All types", value: "" },
        ...maintenanceTypeOptions.map((item) => ({
          label: item.label,
          value: item.value,
        })),
      ],
    },
    {
      name: "bill",
      label: "Bill",
      type: "select",
      placeholder: "All",
      options: [
        { label: "All", value: "" },
        { label: "With bill", value: "with" },
        { label: "Without bill", value: "without" },
      ],
    },
    {
      name: "date",
      label: "Maintenance Date",
      type: "date",
      placeholder: "All dates",
    },
  ];

  const renderBillSection = () => (
    <MaintenanceBillUpload
      billFile={billFile}
      existingBillUrl={
        showEditModal && selected && !billRemoved ? selected.bill_image_url : null
      }
      onFileChange={handleFileChange}
      onRemoveBill={handleRemoveBill}
      saving={saving}
    />
  );

  return (
    <div className="min-h-full bg-[#eef3f8] p-4 sm:p-5 lg:p-6">
      <ModuleHeader
        icon={<MdBuild size={27} />}
        title="Maintenance Management"
        description="Track vehicle maintenance, service costs and bills"
        actionLabel="Add Maintenance"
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
          title="Total Records"
          value={counts.total}
          subtitle="All maintenance entries"
          icon={MdHistory}
          iconClass="bg-blue-50 text-blue-600"
          onClick={clearFilters}
        />
        <DashboardCard
          title="This Month"
          value={counts.thisMonth}
          subtitle="Entries this month"
          icon={MdCalendarToday}
          iconClass="bg-green-50 text-green-600"
          onClick={() => setDateFilter("")}
        />
        <DashboardCard
          title="Total Cost"
          value={formatCurrency(counts.totalCost)}
          subtitle="Across all records"
          icon={MdAttachMoney}
          iconClass="bg-violet-50 text-violet-600"
          onClick={clearFilters}
        />
        <DashboardCard
          title="Bills Uploaded"
          value={counts.withBills}
          subtitle={`${counts.total - counts.withBills} without bill`}
          icon={MdImage}
          iconClass="bg-amber-50 text-amber-600"
          onClick={clearFilters}
        />
      </div>

      <div className="overflow-visible">
        <ModuleToolbar
          searchValue={search}
          onSearchChange={setSearch}
          searchPlaceholder="Search vehicle, vendor, type, description..."
          showFilter={false}
          onRefresh={refreshAll}
        >
          <div className="relative">
            <button
              type="button"
              onClick={() => setShowFilterPopup(true)}
              title="Filter maintenance"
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
            {typeFilter !== "all" && (
              <span className="rounded-full bg-violet-50 px-3 py-1 text-xs font-semibold text-violet-600">
                Type
              </span>
            )}
            {billFilter !== "all" && (
              <span className="rounded-full bg-amber-50 px-3 py-1 text-xs font-semibold text-amber-600">
                Bill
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
            <table className="min-w-[1300px] w-full table-fixed">
              <thead className="sticky top-0 z-10">
                <tr className="bg-gradient-to-r from-[#0d162d] via-[#12244a] to-[#173c80] text-left text-xs font-bold text-white">
                  <th className="w-[11%] px-3 py-4 sm:px-4">Date</th>
                  <th className="w-[18%] px-3 py-4 sm:px-4">Vehicle</th>
                  <th className="w-[14%] px-3 py-4 sm:px-4">Type</th>
                  <th className="w-[14%] px-3 py-4 sm:px-4">Vendor</th>
                  <th className="w-[11%] px-3 py-4 sm:px-4">Cost</th>
                  <th className="w-[16%] px-3 py-4 sm:px-4">Description</th>
                  <th className="w-[7%] px-2 py-4 text-center sm:px-4">Bill</th>
                  <th className="w-[12%] px-2 py-4 text-center sm:px-4">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {loading ? (
                  <tr>
                    <td colSpan="8" className="px-5 py-20 text-center">
                      <div className="mx-auto h-10 w-10 animate-spin rounded-full border-4 border-blue-100 border-t-blue-600" />
                      <p className="mt-4 text-sm font-medium text-slate-500">
                        Loading maintenance records...
                      </p>
                    </td>
                  </tr>
                ) : displayedRecords.length === 0 ? (
                  <tr>
                    <td colSpan="8" className="px-5 py-20 text-center">
                      <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-slate-100 text-slate-400">
                        <MdBuild size={32} />
                      </div>
                      <p className="mt-4 font-semibold text-slate-700">No maintenance records found</p>
                      <p className="mt-1 text-sm text-slate-400">
                        Try changing your search or filters.
                      </p>
                    </td>
                  </tr>
                ) : (
                  displayedRecords.map((row, index) => (
                    <tr
                      key={row.id}
                      className="group border-t border-slate-100 transition-all duration-300 hover:bg-blue-50/40 hover:shadow-[inset_4px_0_0_#1769ff]"
                      style={{
                        animation: "fadeUp 0.35s ease-out both",
                        animationDelay: `${index * 45}ms`,
                      }}
                    >
                      <td className="truncate px-3 py-4 text-xs font-semibold text-slate-700 sm:px-4 sm:text-sm">
                        {formatDate(row.maintanance_date)}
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
                        <span
                          className={`inline-flex max-w-full truncate rounded-full px-2 py-1 text-[10px] font-bold sm:px-3 sm:text-xs ${getTypeClass(
                            row.maintanance_type
                          )}`}
                        >
                          {getMaintenanceTypeLabel(row.maintanance_type)}
                        </span>
                      </td>
                      <td className="truncate px-3 py-4 text-sm text-slate-600 sm:px-4">
                        {row.vendor || "—"}
                      </td>
                      <td className="truncate px-3 py-4 text-xs font-bold text-[#0d1b3e] sm:px-4 sm:text-sm">
                        {formatCurrency(row.cost)}
                      </td>
                      <td className="truncate px-3 py-4 text-sm text-slate-600 sm:px-4" title={row.description || ""}>
                        {row.description || "—"}
                      </td>
                      <td className="px-2 py-4 text-center sm:px-4">
                        {row.bill_image_url ? (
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

          {!loading && filteredRecords.length > 0 && (
            <div className="flex flex-col gap-4 border-t border-slate-100 px-5 py-4 sm:flex-row sm:items-center sm:justify-between">
              <p className="text-sm text-slate-500">
                Showing{" "}
                <span className="font-semibold text-slate-700">{startIndex + 1}</span> to{" "}
                <span className="font-semibold text-slate-700">
                  {Math.min(startIndex + rowsPerPage, filteredRecords.length)}
                </span>{" "}
                of <span className="font-semibold text-slate-700">{filteredRecords.length}</span>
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
        title="View Maintenance"
        description="Complete maintenance record details"
        entityName="Maintenance"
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
        title="Add Maintenance"
        description="Create a new maintenance record"
        entityName="Maintenance"
        initialData={form}
        loading={saving}
        avatar={<MdBuild size={25} />}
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
        title="Edit Maintenance"
        description="Update maintenance record information"
        entityName="Maintenance"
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
        entityName="Maintenance"
        title="Delete Maintenance"
        description="This will permanently delete the maintenance record and its bill file from storage when available."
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
        title="Maintenance Bill"
        subtitle={selected?.vendor || getVehicleLabel(selected?.vehicle)}
        icon={<MdReceiptLong size={25} />}
        billUrl={selected?.bill_image_url || ""}
        billDate={formatDate(selected?.maintanance_date)}
      />

      <CommonFilterForm
        isOpen={showFilterPopup}
        onClose={() => setShowFilterPopup(false)}
        onApply={(values) => {
          setVehicleFilter(values.vehicle || "all");
          setTypeFilter(values.type || "all");
          setBillFilter(values.bill || "all");
          setDateFilter(values.date || "");
          setShowFilterPopup(false);
        }}
        onClear={() => {
          clearFilters();
          setShowFilterPopup(false);
        }}
        moduleLabel="MAINTENANCE"
        title="Filter Maintenance"
        fields={getFilterFields()}
        initialValues={{
          vehicle: vehicleFilter === "all" ? "" : vehicleFilter,
          type: typeFilter === "all" ? "" : typeFilter,
          bill: billFilter === "all" ? "" : billFilter,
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

export default Maintenance;
