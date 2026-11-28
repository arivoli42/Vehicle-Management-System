import React, { useEffect, useMemo, useState } from "react";
import {
  MdFilterList,
  MdClose,
  MdEdit,
  MdDelete,
  MdVisibility,
  MdAdd,
  MdCheckCircle,
  MdError,
  MdExpandMore,
  MdHealthAndSafety,
  MdHistory,
  MdWarning,
  MdEventAvailable,
  MdAttachMoney,
  MdUploadFile,
  MdImage,
  MdOpenInNew,
  MdDownload,
  MdReceiptLong,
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

/* =========================================================
   TABLE: insurance (align with dashboard fields + extras)

   Core: id, vehicle_id, insurance_company, expiry_date
   Also used: policy_number, policy_type, start_date,
   premium_amount, coverage_amount, status, document_url,
   document_path, remarks, created_at
========================================================= */

const BUCKET = "insurance-documents";

const emptyForm = {
  vehicle_id: "",
  policy_number: "",
  insurance_company: "",
  policy_type: "Comprehensive",
  start_date: "",
  expiry_date: "",
  premium_amount: "",
  coverage_amount: "",
  status: "active",
  remarks: "",
};

const policyTypeOptions = [
  { value: "Comprehensive", label: "Comprehensive" },
  { value: "Third Party", label: "Third Party" },
  { value: "Own Damage", label: "Own Damage" },
  { value: "Other", label: "Other" },
];

const statusOptions = [
  { value: "active", label: "Active" },
  { value: "expired", label: "Expired" },
  { value: "pending", label: "Pending" },
  { value: "cancelled", label: "Cancelled" },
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
    maximumFractionDigits: 0,
  }).format(number);
};

const formatStatus = (value) =>
  String(value || "")
    .trim()
    .toLowerCase()
    .split(/[_\s]+/)
    .filter(Boolean)
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
    .join(" ") || "—";

const statusClass = (status) => {
  const value = String(status || "").toLowerCase();
  if (value === "active") return "border-green-200 bg-green-50 text-green-700";
  if (value === "expired") return "border-red-200 bg-red-50 text-red-700";
  if (value === "cancelled") return "border-slate-200 bg-slate-100 text-slate-600";
  return "border-amber-200 bg-amber-50 text-amber-700";
};

const daysUntil = (dateValue) => {
  if (!dateValue) return null;
  const end = new Date(`${String(dateValue).slice(0, 10)}T00:00:00`);
  if (Number.isNaN(end.getTime())) return null;
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  return Math.ceil((end - today) / (1000 * 60 * 60 * 24));
};

const getVehicleLabel = (vehicle) => {
  if (!vehicle) return "Unknown vehicle";
  return `${vehicle.vehicle_number || "No number"}${
    vehicle.vehicle_name ? ` • ${vehicle.vehicle_name}` : ""
  }`;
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

const Insurance = () => {
  const [rows, setRows] = useState([]);
  const [vehicles, setVehicles] = useState([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [search, setSearch] = useState("");
  const [vehicleFilter, setVehicleFilter] = useState("all");
  const [statusFilter, setStatusFilter] = useState("all");
  const [typeFilter, setTypeFilter] = useState("all");
  const [rowsPerPage, setRowsPerPage] = useState(10);
  const [currentPage, setCurrentPage] = useState(1);
  const [selected, setSelected] = useState(null);
  const [showAddModal, setShowAddModal] = useState(false);
  const [showEditModal, setShowEditModal] = useState(false);
  const [showViewModal, setShowViewModal] = useState(false);
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [showFilterPopup, setShowFilterPopup] = useState(false);
  const [showDocModal, setShowDocModal] = useState(false);
  const [form, setForm] = useState(emptyForm);
  const [docFile, setDocFile] = useState(null);
  const [docPreview, setDocPreview] = useState("");
  const [removeExistingDoc, setRemoveExistingDoc] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");
  const [successMessage, setSuccessMessage] = useState("");

  const showSuccess = (message) => {
    setSuccessMessage(message);
    window.setTimeout(() => setSuccessMessage(""), 3000);
  };

  const resetDocState = () => {
    setDocFile(null);
    setDocPreview("");
    setRemoveExistingDoc(false);
  };

  const fetchAll = async () => {
    const [insuranceRes, vehicleRes] = await Promise.all([
      supabase
        .from("insurance")
        .select(
          `
          *,
          vehicle:vehicle_id (
            id, vehicle_number, vehicle_name, brand, model, vehicle_type, status
          )
        `
        )
        .order("expiry_date", { ascending: true }),
      supabase
        .from("vehicle")
        .select("id, vehicle_number, vehicle_name, brand, model, vehicle_type, status")
        .order("vehicle_number", { ascending: true }),
    ]);

    if (insuranceRes.error) throw insuranceRes.error;
    if (vehicleRes.error) throw vehicleRes.error;

    setRows(insuranceRes.data || []);
    setVehicles(vehicleRes.data || []);
  };

  useEffect(() => {
    const load = async () => {
      try {
        setLoading(true);
        setErrorMessage("");
        await fetchAll();
      } catch (error) {
        console.error("INSURANCE LOAD ERROR:", error);
        setErrorMessage(error?.message || "Unable to load insurance policies.");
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
      showSuccess("Insurance policies refreshed successfully.");
    } catch (error) {
      console.error("INSURANCE REFRESH ERROR:", error);
      setErrorMessage(error?.message || "Unable to refresh insurance policies.");
    } finally {
      setLoading(false);
    }
  };

  const counts = useMemo(() => {
    let active = 0;
    let expiring = 0;
    let expired = 0;
    let totalPremium = 0;

    rows.forEach((row) => {
      totalPremium += Number(row.premium_amount) || 0;
      const days = daysUntil(row.expiry_date);
      const status = String(row.status || "").toLowerCase();

      if (status === "expired" || (days != null && days < 0)) {
        expired += 1;
      } else if (days != null && days <= 30) {
        expiring += 1;
      } else if (status === "active") {
        active += 1;
      }
    });

    return {
      total: rows.length,
      active,
      expiring,
      expired,
      totalPremium,
    };
  }, [rows]);

  const filteredRows = useMemo(() => {
    const query = search.trim().toLowerCase();
    return rows.filter((row) => {
      const vehicle = row.vehicle || {};
      const matchesSearch =
        !query ||
        [
          row.policy_number,
          row.insurance_company,
          row.policy_type,
          row.status,
          row.remarks,
          vehicle.vehicle_number,
          vehicle.vehicle_name,
          vehicle.brand,
        ].some((value) => String(value || "").toLowerCase().includes(query));

      return (
        matchesSearch &&
        (vehicleFilter === "all" || row.vehicle_id === vehicleFilter) &&
        (statusFilter === "all" ||
          String(row.status || "").toLowerCase() === statusFilter.toLowerCase()) &&
        (typeFilter === "all" ||
          String(row.policy_type || "").toLowerCase() === typeFilter.toLowerCase())
      );
    });
  }, [rows, search, vehicleFilter, statusFilter, typeFilter]);

  const totalPages = Math.max(1, Math.ceil(filteredRows.length / rowsPerPage));
  const safeCurrentPage = Math.min(currentPage, totalPages);
  const startIndex = (safeCurrentPage - 1) * rowsPerPage;
  const displayedRows = filteredRows.slice(startIndex, startIndex + rowsPerPage);

  useEffect(() => {
    setCurrentPage(1);
  }, [search, vehicleFilter, statusFilter, typeFilter, rowsPerPage]);

  const clearFilters = () => {
    setSearch("");
    setVehicleFilter("all");
    setStatusFilter("all");
    setTypeFilter("all");
  };

  const hasActiveFilters =
    search || vehicleFilter !== "all" || statusFilter !== "all" || typeFilter !== "all";

  const handleDocPick = (event) => {
    const file = event.target.files?.[0];
    if (!file) return;

    if (file.size > 10 * 1024 * 1024) {
      setErrorMessage("Document must be under 10 MB.");
      return;
    }

    setErrorMessage("");
    setDocFile(file);
    setRemoveExistingDoc(false);

    if (String(file.type || "").startsWith("image/")) {
      const reader = new FileReader();
      reader.onload = () => setDocPreview(String(reader.result || ""));
      reader.readAsDataURL(file);
    } else {
      setDocPreview("");
    }
  };

  const uploadDocument = async (policyId, file) => {
    const extension = String(file.name || "pdf").split(".").pop() || "pdf";
    const path = `${policyId}/${Date.now()}.${extension}`;

    const { error: uploadError } = await supabase.storage.from(BUCKET).upload(path, file, {
      cacheControl: "3600",
      upsert: true,
      contentType: file.type || undefined,
    });

    if (uploadError) throw uploadError;

    const { data } = supabase.storage.from(BUCKET).getPublicUrl(path);
    return {
      document_path: path,
      document_url: data?.publicUrl || null,
    };
  };

  const deleteDocument = async (path) => {
    if (!path) return;
    const { error } = await supabase.storage.from(BUCKET).remove([path]);
    if (error) console.warn("INSURANCE DOC DELETE:", error.message);
  };

  const renderDocPicker = (existingUrl = "") => {
    const preview = docPreview || (!removeExistingDoc ? existingUrl : "");
    const hasFile = Boolean(docFile) || (Boolean(existingUrl) && !removeExistingDoc);

    return (
      <div className="rounded-2xl border border-slate-200 bg-slate-50 p-4 md:col-span-2">
        <p className="mb-3 text-sm font-semibold text-slate-700">Policy Document</p>
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center">
          <div className="flex h-24 w-24 shrink-0 items-center justify-center overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
            {(
              (preview && String(preview).match(/\.(jpg|jpeg|png|webp|gif)/i)) ||
              (docPreview && docPreview.startsWith("data:image"))
            ) ? (
              <img src={preview} alt="Document preview" className="h-full w-full object-cover" />
            ) : hasFile ? (
              <MdUploadFile size={28} className="text-blue-500" />
            ) : (
              <MdImage size={28} className="text-slate-300" />
            )}
          </div>

          <div className="min-w-0 flex-1 space-y-2">
            <label className="inline-flex cursor-pointer items-center gap-2 rounded-xl bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-blue-700">
              <MdUploadFile size={18} />
              {hasFile ? "Change Document" : "Upload Document"}
              <input
                type="file"
                accept="image/*,.pdf"
                className="hidden"
                onChange={handleDocPick}
              />
            </label>

            {hasFile && (
              <button
                type="button"
                onClick={() => {
                  setDocFile(null);
                  setDocPreview("");
                  if (existingUrl) setRemoveExistingDoc(true);
                }}
                className="ml-2 text-sm font-semibold text-red-500 hover:text-red-700"
              >
                Remove
              </button>
            )}

            {docFile && <p className="text-xs text-slate-500">{docFile.name}</p>}
            <p className="text-xs text-slate-400">Image or PDF up to 10 MB.</p>
          </div>
        </div>
      </div>
    );
  };

  const handleOpenAdd = () => {
    setSelected(null);
    setForm({ ...emptyForm });
    resetDocState();
    setErrorMessage("");
    setShowAddModal(true);
  };

  const handleView = (row) => {
    setSelected(row);
    setErrorMessage("");
    setShowViewModal(true);
  };

  const handleDocView = (row) => {
    setSelected(row);
    setShowDocModal(true);
  };

  const getDocumentFileName = (row) => {
    const company = String(row?.insurance_company || "insurance")
      .replace(/[^a-zA-Z0-9_-]+/g, "-")
      .slice(0, 40);
    const policy = String(row?.policy_number || "policy")
      .replace(/[^a-zA-Z0-9_-]+/g, "-")
      .slice(0, 30);
    return `${company}-${policy}-document`;
  };

  const handleEdit = (row) => {
    setSelected(row);
    setForm({
      vehicle_id: row.vehicle_id || "",
      policy_number: row.policy_number || "",
      insurance_company: row.insurance_company || "",
      policy_type: row.policy_type || "Comprehensive",
      start_date: String(row.start_date || "").slice(0, 10),
      expiry_date: String(row.expiry_date || "").slice(0, 10),
      premium_amount: row.premium_amount ?? "",
      coverage_amount: row.coverage_amount ?? "",
      status: row.status || "active",
      remarks: row.remarks || "",
    });
    resetDocState();
    setErrorMessage("");
    setShowViewModal(false);
    setShowEditModal(true);
  };

  const buildPayload = (currentForm = form) => ({
    vehicle_id: currentForm.vehicle_id || null,
    policy_number: String(currentForm.policy_number || "").trim() || null,
    insurance_company: String(currentForm.insurance_company || "").trim() || null,
    policy_type: currentForm.policy_type || null,
    start_date: currentForm.start_date || null,
    expiry_date: currentForm.expiry_date || null,
    premium_amount:
      currentForm.premium_amount === "" ? null : Number(currentForm.premium_amount),
    coverage_amount:
      currentForm.coverage_amount === "" ? null : Number(currentForm.coverage_amount),
    status: currentForm.status || "active",
    remarks: String(currentForm.remarks || "").trim() || null,
  });

  const validateForm = (currentForm = form) => {
    if (!currentForm.vehicle_id) return "Please select a vehicle.";
    if (!String(currentForm.insurance_company || "").trim()) {
      return "Please enter the insurance company.";
    }
    if (!currentForm.expiry_date) return "Please select an expiry date.";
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

      const { data: inserted, error } = await supabase
        .from("insurance")
        .insert([buildPayload(currentForm)])
        .select("id")
        .single();

      if (error) throw error;

      if (docFile && inserted?.id) {
        try {
          const doc = await uploadDocument(inserted.id, docFile);
          await supabase.from("insurance").update(doc).eq("id", inserted.id);
        } catch (docError) {
          console.error("INSURANCE DOC UPLOAD ERROR:", docError);
        }
      }

      setShowAddModal(false);
      setForm(emptyForm);
      resetDocState();
      await fetchAll();
      showSuccess("Insurance policy added successfully.");
    } catch (error) {
      console.error("ADD INSURANCE ERROR:", error);
      setErrorMessage(error?.message || "Unable to add insurance policy.");
    } finally {
      setSaving(false);
    }
  };

  const handleUpdate = async (submittedForm = form) => {
    const currentForm = submittedForm?.target ? form : submittedForm || form;
    if (!selected?.id) {
      setErrorMessage("Insurance ID is missing.");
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

      const payload = buildPayload(currentForm);

      if (docFile) {
        if (selected.document_path) {
          await deleteDocument(selected.document_path);
        }
        const doc = await uploadDocument(selected.id, docFile);
        payload.document_path = doc.document_path;
        payload.document_url = doc.document_url;
      } else if (removeExistingDoc) {
        if (selected.document_path) {
          await deleteDocument(selected.document_path);
        }
        payload.document_path = null;
        payload.document_url = null;
      }

      const { error } = await supabase
        .from("insurance")
        .update(payload)
        .eq("id", selected.id);

      if (error) throw error;

      setShowEditModal(false);
      setSelected(null);
      setForm(emptyForm);
      resetDocState();
      await fetchAll();
      showSuccess("Insurance policy updated successfully.");
    } catch (error) {
      console.error("UPDATE INSURANCE ERROR:", error);
      setErrorMessage(error?.message || "Unable to update insurance policy.");
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!selected?.id) {
      setErrorMessage("Insurance ID is missing.");
      return;
    }

    try {
      setSaving(true);
      setErrorMessage("");

      if (selected.document_path) {
        await deleteDocument(selected.document_path);
      }

      const { error } = await supabase.from("insurance").delete().eq("id", selected.id);
      if (error) throw error;

      setRows((previous) => previous.filter((row) => row.id !== selected.id));
      setShowDeleteModal(false);
      setSelected(null);
      showSuccess("Insurance policy deleted successfully.");
    } catch (error) {
      console.error("DELETE INSURANCE ERROR:", error);
      setErrorMessage(error?.message || "Unable to delete insurance policy.");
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
      name: "policy_number",
      label: "Policy Number",
      placeholder: "e.g. POL-2026-001",
    },
    {
      name: "insurance_company",
      label: "Insurance Company",
      placeholder: "e.g. ICICI Lombard",
      required: true,
    },
    {
      name: "policy_type",
      label: "Policy Type",
      type: "select",
      options: policyTypeOptions,
      placeholder: "Select type",
    },
    {
      name: "start_date",
      label: "Start Date",
      type: "date",
    },
    {
      name: "expiry_date",
      label: "Expiry Date",
      type: "date",
      required: true,
    },
    {
      name: "premium_amount",
      label: "Premium Amount",
      type: "number",
      placeholder: "e.g. 15000",
    },
    {
      name: "coverage_amount",
      label: "Coverage Amount",
      type: "number",
      placeholder: "e.g. 500000",
    },
    {
      name: "status",
      label: "Status",
      type: "select",
      options: statusOptions,
      placeholder: "Select status",
      required: true,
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
    { name: "policy_number", label: "Policy Number" },
    { name: "insurance_company", label: "Insurance Company" },
    { name: "policy_type", label: "Policy Type" },
    {
      name: "start_date",
      label: "Start Date",
      format: (value) => formatDate(value),
    },
    {
      name: "expiry_date",
      label: "Expiry Date",
      format: (value) => formatDate(value),
    },
    {
      name: "premium_amount",
      label: "Premium",
      format: (value) => (value != null ? formatCurrency(value) : "—"),
    },
    {
      name: "coverage_amount",
      label: "Coverage",
      format: (value) => (value != null ? formatCurrency(value) : "—"),
    },
    {
      name: "status",
      label: "Status",
      format: (value) => formatStatus(value),
    },
    {
      name: "document_url",
      label: "Document",
      format: (value) =>
        value ? (
          <div className="flex flex-wrap items-center gap-2">
            <a
              href={value}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1 rounded-xl bg-blue-50 px-3 py-1.5 text-sm font-semibold text-blue-600 transition hover:bg-blue-100"
            >
              <MdOpenInNew size={16} />
              View
            </a>
            <a
              href={value}
              download={getDocumentFileName(row)}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1 rounded-xl bg-green-50 px-3 py-1.5 text-sm font-semibold text-green-700 transition hover:bg-green-100"
            >
              <MdDownload size={16} />
              Download
            </a>
          </div>
        ) : (
          "—"
        ),
    },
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
      name: "type",
      label: "Policy Type",
      type: "select",
      placeholder: "All types",
      options: [
        { label: "All types", value: "" },
        ...policyTypeOptions.map((item) => ({ label: item.label, value: item.value })),
      ],
    },
  ];

  return (
    <div className="min-h-full bg-[#eef3f8] p-4 sm:p-5 lg:p-6">
      <ModuleHeader
        icon={<MdHealthAndSafety size={27} />}
        title="Insurance"
        description="Manage vehicle insurance policies, expiry and documents"
        actionLabel="Add Policy"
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
          title="Total Policies"
          value={counts.total}
          subtitle="All insurance records"
          icon={MdHistory}
          iconClass="bg-blue-50 text-blue-600"
          onClick={clearFilters}
        />
        <DashboardCard
          title="Active"
          value={counts.active}
          subtitle="Valid policies"
          icon={MdEventAvailable}
          iconClass="bg-green-50 text-green-600"
          onClick={() => setStatusFilter("active")}
        />
        <DashboardCard
          title="Expiring Soon"
          value={counts.expiring}
          subtitle="Within 30 days"
          icon={MdWarning}
          iconClass="bg-amber-50 text-amber-600"
          onClick={clearFilters}
        />
        <DashboardCard
          title="Total Premium"
          value={formatCurrency(counts.totalPremium)}
          subtitle={`${counts.expired} expired`}
          icon={MdAttachMoney}
          iconClass="bg-violet-50 text-violet-600"
          onClick={clearFilters}
        />
      </div>

      <div className="overflow-visible">
        <ModuleToolbar
          searchValue={search}
          onSearchChange={setSearch}
          searchPlaceholder="Search policy, company, vehicle..."
          showFilter={false}
          onRefresh={refreshAll}
        >
          <div className="relative">
            <button
              type="button"
              onClick={() => setShowFilterPopup(true)}
              title="Filter policies"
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
            {statusFilter !== "all" && (
              <span className="rounded-full bg-amber-50 px-3 py-1 text-xs font-semibold text-amber-600">
                Status
              </span>
            )}
            {typeFilter !== "all" && (
              <span className="rounded-full bg-violet-50 px-3 py-1 text-xs font-semibold text-violet-600">
                Type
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
            <table className="min-w-[1500px] w-full table-fixed">
              <thead className="sticky top-0 z-10">
                <tr className="bg-gradient-to-r from-[#0d162d] via-[#12244a] to-[#173c80] text-left text-xs font-bold text-white">
                  <th className="w-[15%] px-3 py-4 sm:px-4">Vehicle</th>
                  <th className="w-[11%] px-3 py-4 sm:px-4">Policy No.</th>
                  <th className="w-[13%] px-3 py-4 sm:px-4">Company</th>
                  <th className="w-[10%] px-3 py-4 sm:px-4">Type</th>
                  <th className="w-[10%] px-3 py-4 sm:px-4">Expiry</th>
                  <th className="w-[9%] px-3 py-4 sm:px-4">Premium</th>
                  <th className="w-[9%] px-3 py-4 sm:px-4">Status</th>
                  <th className="w-[7%] px-2 py-4 text-center sm:px-4">Doc</th>
                  <th className="w-[12%] px-2 py-4 text-center sm:px-4">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {loading ? (
                  <tr>
                    <td colSpan="9" className="px-5 py-20 text-center">
                      <div className="mx-auto h-10 w-10 animate-spin rounded-full border-4 border-blue-100 border-t-blue-600" />
                      <p className="mt-4 text-sm font-medium text-slate-500">
                        Loading insurance policies...
                      </p>
                    </td>
                  </tr>
                ) : displayedRows.length === 0 ? (
                  <tr>
                    <td colSpan="9" className="px-5 py-20 text-center">
                      <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-slate-100 text-slate-400">
                        <MdHealthAndSafety size={32} />
                      </div>
                      <p className="mt-4 font-semibold text-slate-700">No policies found</p>
                      <p className="mt-1 text-sm text-slate-400">
                        Try changing filters or add a new policy.
                      </p>
                    </td>
                  </tr>
                ) : (
                  displayedRows.map((row, index) => {
                    const days = daysUntil(row.expiry_date);
                    const expiryWarn = days != null && days <= 30 && days >= 0;
                    const isExpired = days != null && days < 0;

                    return (
                      <tr
                        key={row.id}
                        className="group border-t border-slate-100 transition-all duration-300 hover:bg-blue-50/40 hover:shadow-[inset_4px_0_0_#1769ff]"
                        style={{
                          animation: "fadeUp 0.35s ease-out both",
                          animationDelay: `${index * 45}ms`,
                        }}
                      >
                        <td className="overflow-hidden px-3 py-4 sm:px-4">
                          <div className="flex min-w-0 items-center gap-2">
                            <CommonVehicleAvatar
                              brand={row.vehicle?.brand}
                              vehicleType={row.vehicle?.vehicle_type}
                              vehicle={row.vehicle}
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
                        <td className="truncate px-3 py-4 text-sm font-semibold text-slate-700 sm:px-4">
                          {row.policy_number || "—"}
                        </td>
                        <td className="truncate px-3 py-4 text-sm text-slate-700 sm:px-4">
                          {row.insurance_company || "—"}
                        </td>
                        <td className="truncate px-3 py-4 text-sm text-slate-600 sm:px-4">
                          {row.policy_type || "—"}
                        </td>
                        <td className="px-3 py-4 sm:px-4">
                          <p
                            className={`text-xs font-semibold sm:text-sm ${
                              isExpired
                                ? "text-red-600"
                                : expiryWarn
                                ? "text-amber-600"
                                : "text-slate-700"
                            }`}
                          >
                            {formatDate(row.expiry_date)}
                          </p>
                          {days != null && (
                            <p className="text-[10px] text-slate-400">
                              {isExpired
                                ? `${Math.abs(days)} days overdue`
                                : `${days} days left`}
                            </p>
                          )}
                        </td>
                        <td className="truncate px-3 py-4 text-xs font-bold text-[#0d1b3e] sm:px-4 sm:text-sm">
                          {formatCurrency(row.premium_amount)}
                        </td>
                        <td className="px-3 py-4 sm:px-4">
                          <span
                            className={`inline-flex rounded-full border px-2.5 py-1 text-[11px] font-semibold ${statusClass(
                              row.status
                            )}`}
                          >
                            {formatStatus(row.status)}
                          </span>
                        </td>
                        <td className="px-2 py-4 text-center sm:px-4">
                          {row.document_url ? (
                            <button
                              type="button"
                              title="View / download document"
                              onClick={() => handleDocView(row)}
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
                    );
                  })
                )}
              </tbody>
            </table>
          </div>

          {!loading && filteredRows.length > 0 && (
            <div className="flex flex-col gap-4 border-t border-slate-100 px-5 py-4 sm:flex-row sm:items-center sm:justify-between">
              <p className="text-sm text-slate-500">
                Showing{" "}
                <span className="font-semibold text-slate-700">{startIndex + 1}</span> to{" "}
                <span className="font-semibold text-slate-700">
                  {Math.min(startIndex + rowsPerPage, filteredRows.length)}
                </span>{" "}
                of <span className="font-semibold text-slate-700">{filteredRows.length}</span>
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
        title="View Insurance Policy"
        description="Policy and vehicle details"
        entityName="Insurance"
        entity={selected || {}}
        avatar={
          selected ? (
            <CommonVehicleAvatar
              brand={selected.vehicle?.brand}
              vehicleType={selected.vehicle?.vehicle_type}
              vehicle={selected.vehicle}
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
            resetDocState();
            setErrorMessage("");
          }
        }}
        onSubmit={handleAdd}
        title="Add Insurance Policy"
        description="Create a new vehicle insurance policy"
        entityName="Insurance"
        initialData={form}
        loading={saving}
        avatar={<MdHealthAndSafety size={25} />}
        fields={getFormFields(true)}
        renderPreview={() => renderDocPicker("")}
      />

      <CommonEditForm
        open={showEditModal && Boolean(selected)}
        onClose={() => {
          if (!saving) {
            setShowEditModal(false);
            setSelected(null);
            resetDocState();
            setErrorMessage("");
          }
        }}
        onSubmit={handleUpdate}
        title="Edit Insurance Policy"
        description="Update policy details and document"
        entityName="Insurance"
        initialData={form}
        loading={saving}
        avatar={
          selected ? (
            <CommonVehicleAvatar
              brand={selected.vehicle?.brand}
              vehicleType={selected.vehicle?.vehicle_type}
              vehicle={selected.vehicle}
              size="lg"
            />
          ) : null
        }
        fields={getFormFields(false)}
        renderPreview={() => renderDocPicker(selected?.document_url || "")}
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
        entityName="Insurance"
        title="Delete Insurance Policy"
        description="This will permanently delete the policy and its document."
        entity={selected || {}}
        loading={saving}
        avatar={
          selected ? (
            <CommonVehicleAvatar
              brand={selected.vehicle?.brand}
              vehicleType={selected.vehicle?.vehicle_type}
              vehicle={selected.vehicle}
              size="lg"
            />
          ) : null
        }
      />


      {/* DOCUMENT VIEW / DOWNLOAD MODAL */}

      {showDocModal && selected?.document_url && (
        <div
          className="fixed inset-0 z-[110] flex items-center justify-center bg-slate-950/55 p-4 backdrop-blur-md"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) {
              setShowDocModal(false);
            }
          }}
        >
          <div className="w-full max-w-lg overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-2xl">
            <div className="flex items-center justify-between border-b border-slate-100 bg-gradient-to-r from-[#0d162d] via-[#12244a] to-[#173c80] px-5 py-4 text-white">
              <div className="flex items-center gap-3">
                <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-white/10">
                  <MdReceiptLong size={24} />
                </div>
                <div>
                  <p className="text-sm font-bold">Policy Document</p>
                  <p className="text-xs text-blue-100">
                    {selected.policy_number || selected.insurance_company || "Insurance"}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setShowDocModal(false)}
                className="rounded-xl p-2 text-white/80 transition hover:bg-white/10 hover:text-white"
              >
                <MdClose size={22} />
              </button>
            </div>

            <div className="space-y-4 p-5">
              <div className="rounded-2xl border border-slate-200 bg-slate-50 p-4">
                <p className="text-sm font-semibold text-slate-700">
                  {selected.vehicle?.vehicle_number || "Vehicle"}
                </p>
                <p className="mt-1 text-xs text-slate-500">
                  {selected.insurance_company || "—"}
                  {selected.policy_number ? ` • ${selected.policy_number}` : ""}
                </p>
                <p className="mt-1 text-xs text-slate-400">
                  Expiry: {formatDate(selected.expiry_date)}
                </p>
              </div>

              {/* Preview for images */}
              {/\.(jpg|jpeg|png|webp|gif)(\?|$)/i.test(String(selected.document_url || "")) ? (
                <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white">
                  <img
                    src={selected.document_url}
                    alt="Insurance document"
                    className="max-h-72 w-full object-contain"
                  />
                </div>
              ) : (
                <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-slate-300 bg-slate-50 px-4 py-10 text-center">
                  <MdReceiptLong size={40} className="text-blue-500" />
                  <p className="mt-3 text-sm font-semibold text-slate-700">PDF / document ready</p>
                  <p className="mt-1 text-xs text-slate-400">
                    Open to view in a new tab or download to your device.
                  </p>
                </div>
              )}

              <div className="flex flex-col gap-2 sm:flex-row">
                <a
                  href={selected.document_url}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex flex-1 items-center justify-center gap-2 rounded-xl bg-blue-600 px-4 py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-blue-700"
                >
                  <MdOpenInNew size={18} />
                  View Document
                </a>
                <a
                  href={selected.document_url}
                  download={getDocumentFileName(selected)}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex flex-1 items-center justify-center gap-2 rounded-xl border border-green-200 bg-green-50 px-4 py-3 text-sm font-semibold text-green-700 transition hover:bg-green-100"
                >
                  <MdDownload size={18} />
                  Download
                </a>
              </div>
            </div>
          </div>
        </div>
      )}

      <CommonFilterForm
        isOpen={showFilterPopup}
        onClose={() => setShowFilterPopup(false)}
        onApply={(values) => {
          setVehicleFilter(values.vehicle || "all");
          setStatusFilter(values.status || "all");
          setTypeFilter(values.type || "all");
          setShowFilterPopup(false);
        }}
        onClear={() => {
          clearFilters();
          setShowFilterPopup(false);
        }}
        moduleLabel="INSURANCE"
        title="Filter Insurance Policies"
        fields={getFilterFields()}
        initialValues={{
          vehicle: vehicleFilter === "all" ? "" : vehicleFilter,
          status: statusFilter === "all" ? "" : statusFilter,
          type: typeFilter === "all" ? "" : typeFilter,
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

export default Insurance;
