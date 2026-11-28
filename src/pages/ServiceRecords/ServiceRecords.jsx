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
  MdDescription,
  MdHistory,
  MdAttachMoney,
  MdBuild,
  MdUploadFile,
  MdImage,
  MdOpenInNew,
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
import CommonBillModel from "../../components/modals/CommonBillModel";
import CommonVehicleAvatar from "../../components/common/VehicleAvatar";

const BUCKET = "service-bills";
const COMPANY_CARD_PREFIX = "company_card:";

const emptyForm = {
  vehicle_id: "",
  service_date: new Date().toISOString().slice(0, 10),
  service_type: "",
  odometer: "",
  cost: "",
  workshop: "",
  next_service_date: "",
  payment_mode: "",
  description: "",
  remarks: "",
};

const basePaymentModeOptions = [
  { value: "Cash", label: "Cash" },
  { value: "UPI", label: "UPI" },
  { value: "Card", label: "Card" },
  { value: "Fleet Card", label: "Fleet Card" },
  { value: "Other", label: "Other" },
];

const serviceTypeOptions = [
  { value: "General Service", label: "General Service" },
  { value: "Oil Change", label: "Oil Change" },
  { value: "Brake Service", label: "Brake Service" },
  { value: "Tyre Service", label: "Tyre Service" },
  { value: "Battery", label: "Battery" },
  { value: "AC Service", label: "AC Service" },
  { value: "Engine Repair", label: "Engine Repair" },
  { value: "Body Work", label: "Body Work" },
  { value: "Inspection", label: "Inspection" },
  { value: "Other", label: "Other" },
];

const formatCompanyCardLabel = (card) => {
  const name = card?.card_name || "Company Card";
  const type = String(card?.card_type || "").toLowerCase() === "debit" ? "Debit" : "Credit";
  const last = String(card?.last_four || "").replace(/\D/g, "").slice(-4);
  return last ? `${name} (${type} ••••${last})` : `${name} (${type})`;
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

const ServiceRecords = () => {
  const [rows, setRows] = useState([]);
  const [vehicles, setVehicles] = useState([]);
  const [companyCards, setCompanyCards] = useState([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [search, setSearch] = useState("");
  const [vehicleFilter, setVehicleFilter] = useState("all");
  const [typeFilter, setTypeFilter] = useState("all");
  const [paymentStatusFilter, setPaymentStatusFilter] = useState("all");
  const [dateFilter, setDateFilter] = useState("");
  const [rowsPerPage, setRowsPerPage] = useState(10);
  const [currentPage, setCurrentPage] = useState(1);
  const [selected, setSelected] = useState(null);
  const [showAddModal, setShowAddModal] = useState(false);
  const [showEditModal, setShowEditModal] = useState(false);
  const [showViewModal, setShowViewModal] = useState(false);
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [showFilterPopup, setShowFilterPopup] = useState(false);
  const [showBillModal, setShowBillModal] = useState(false);
  const [form, setForm] = useState(emptyForm);
  const [billFile, setBillFile] = useState(null);
  const [billPreview, setBillPreview] = useState("");
  const [removeExistingBill, setRemoveExistingBill] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");
  const [successMessage, setSuccessMessage] = useState("");

  const showSuccess = (message) => {
    setSuccessMessage(message);
    window.setTimeout(() => setSuccessMessage(""), 3000);
  };

  const resetBillState = () => {
    setBillFile(null);
    setBillPreview("");
    setRemoveExistingBill(false);
  };

  const fetchAll = async () => {
    const [serviceRes, vehicleRes, cardsRes] = await Promise.all([
      supabase
        .from("service_records")
        .select(
          `
          *,
          vehicle:vehicle_id (
            id, vehicle_number, vehicle_name, brand, model, vehicle_type, status
          )
        `
        )
        .order("service_date", { ascending: false })
        .order("created_at", { ascending: false }),
      supabase
        .from("vehicle")
        .select("id, vehicle_number, vehicle_name, brand, model, vehicle_type, status")
        .order("vehicle_number", { ascending: true }),
      supabase
        .from("company_cards")
        .select("id, card_name, card_type, bank_name, last_four, status")
        .order("card_name", { ascending: true }),
    ]);

    if (serviceRes.error) throw serviceRes.error;
    if (vehicleRes.error) throw vehicleRes.error;
    if (cardsRes.error) console.warn("COMPANY CARDS LOAD WARNING:", cardsRes.error);

    setRows(serviceRes.data || []);
    setVehicles(vehicleRes.data || []);
    setCompanyCards(
      cardsRes.error
        ? []
        : (cardsRes.data || []).filter(
            (card) => String(card.status || "active").toLowerCase() === "active"
          )
    );
  };

  useEffect(() => {
    const load = async () => {
      try {
        setLoading(true);
        setErrorMessage("");
        await fetchAll();
      } catch (error) {
        console.error("SERVICE LOGS LOAD ERROR:", error);
        setErrorMessage(error?.message || "Unable to load service logs.");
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
      showSuccess("Service logs refreshed successfully.");
    } catch (error) {
      console.error("SERVICE LOGS REFRESH ERROR:", error);
      setErrorMessage(error?.message || "Unable to refresh service logs.");
    } finally {
      setLoading(false);
    }
  };

  const paymentModeSelectOptions = useMemo(() => {
    const cardOptions = companyCards.map((card) => ({
      value: `${COMPANY_CARD_PREFIX}${card.id}`,
      label: `Company Card — ${formatCompanyCardLabel(card)}`,
    }));
    return [...basePaymentModeOptions, ...cardOptions];
  }, [companyCards]);

  const resolvePaymentModeValue = (rawValue) => {
    const value = String(rawValue || "").trim();
    if (!value) return null;
    if (value.startsWith(COMPANY_CARD_PREFIX)) {
      const cardId = value.slice(COMPANY_CARD_PREFIX.length);
      const card = companyCards.find((item) => item.id === cardId);
      if (card) return formatCompanyCardLabel(card);
      return "Company Card";
    }
    return value;
  };

  const isCompanyCardPayment = (rawValue) =>
    String(rawValue || "").startsWith(COMPANY_CARD_PREFIX);

  const getPaymentStatusForMode = (rawValue) =>
    isCompanyCardPayment(rawValue) ? "paid" : "waiting";

  const paymentStatusClass = (status) => {
    const value = String(status || "").toLowerCase();
    if (value === "paid") return "border-green-200 bg-green-50 text-green-700";
    if (value === "waiting") return "border-amber-200 bg-amber-50 text-amber-700";
    return "border-slate-200 bg-slate-100 text-slate-600";
  };

  const formatPaymentStatus = (status) => {
    const value = String(status || "").toLowerCase();
    if (value === "paid") return "Paid";
    if (value === "waiting") return "Waiting";
    return status ? String(status) : "—";
  };

  const createExpenseClaimFromService = async ({
    serviceLogId,
    currentForm,
    paymentLabel,
    companyCardId,
    claimStatus,
  }) => {
    const amount =
      currentForm.cost === "" ? null : Number(currentForm.cost);

    const basePayload = {
      vehicle_id: currentForm.vehicle_id || null,
      driver_id: null,
      claim_date: currentForm.service_date || new Date().toISOString().slice(0, 10),
      expense_type: "Service",
      amount: Number.isFinite(amount) ? amount : null,
      status: claimStatus === "paid" ? "paid" : "pending",
      description: `Auto-created from Service Log${
        paymentLabel ? ` • ${paymentLabel}` : ""
      }${currentForm.service_type ? ` • ${currentForm.service_type}` : ""}`,
      remarks: [
        "source:service_log",
        serviceLogId ? `service_log_id:${serviceLogId}` : null,
        currentForm.workshop ? `Workshop: ${currentForm.workshop}` : null,
        companyCardId ? `company_card_id:${companyCardId}` : null,
        paymentLabel ? `payment:${paymentLabel}` : null,
        currentForm.remarks || null,
      ]
        .filter(Boolean)
        .join(" | ") || null,
      approved_by: null,
    };

    const attempts = [
      { ...basePayload, expense_date: currentForm.service_date || null },
      { ...basePayload },
    ];

    let lastError = null;
    for (const payload of attempts) {
      const { error } = await supabase.from("expense_claims").insert([payload]);
      if (!error) return;
      lastError = error;
      console.warn("SERVICE EXPENSE CLAIM INSERT FAILED:", error);

      if (
        String(error?.message || "").toLowerCase().includes("approved_by") ||
        String(error?.message || "").toLowerCase().includes("uuid")
      ) {
        const { approved_by, ...withoutApproved } = payload;
        const retry = await supabase.from("expense_claims").insert([withoutApproved]);
        if (!retry.error) return;
        lastError = retry.error;
      }

      if (
        payload.status === "paid" &&
        String(error?.message || "").toLowerCase().includes("status")
      ) {
        const fallback = { ...payload, status: "approved" };
        const retry = await supabase.from("expense_claims").insert([fallback]);
        if (!retry.error) return;
        lastError = retry.error;
      }
    }

    throw lastError || new Error("Unable to create expense claim.");
  };

  const counts = useMemo(() => {
    const totalCost = rows.reduce((sum, row) => sum + (Number(row.cost) || 0), 0);
    const waiting = rows.filter(
      (row) => String(row.payment_status || "").toLowerCase() === "waiting"
    ).length;
    const paid = rows.filter(
      (row) => String(row.payment_status || "").toLowerCase() === "paid"
    ).length;
    return { total: rows.length, totalCost, waiting, paid };
  }, [rows]);

  const filteredRows = useMemo(() => {
    const query = search.trim().toLowerCase();
    return rows.filter((row) => {
      const vehicle = row.vehicle || {};
      const matchesSearch =
        !query ||
        [
          row.service_type,
          row.workshop,
          row.payment_mode,
          row.payment_status,
          row.description,
          row.remarks,
          vehicle.vehicle_number,
          vehicle.vehicle_name,
          vehicle.brand,
        ].some((value) => String(value || "").toLowerCase().includes(query));

      return (
        matchesSearch &&
        (vehicleFilter === "all" || row.vehicle_id === vehicleFilter) &&
        (typeFilter === "all" ||
          String(row.service_type || "").toLowerCase() === typeFilter.toLowerCase()) &&
        (paymentStatusFilter === "all" ||
          String(row.payment_status || "").toLowerCase() ===
            paymentStatusFilter.toLowerCase()) &&
        (!dateFilter || String(row.service_date || "").slice(0, 10) === dateFilter)
      );
    });
  }, [rows, search, vehicleFilter, typeFilter, paymentStatusFilter, dateFilter]);

  const totalPages = Math.max(1, Math.ceil(filteredRows.length / rowsPerPage));
  const safeCurrentPage = Math.min(currentPage, totalPages);
  const startIndex = (safeCurrentPage - 1) * rowsPerPage;
  const displayedRows = filteredRows.slice(startIndex, startIndex + rowsPerPage);

  useEffect(() => {
    setCurrentPage(1);
  }, [search, vehicleFilter, typeFilter, paymentStatusFilter, dateFilter, rowsPerPage]);

  const clearFilters = () => {
    setSearch("");
    setVehicleFilter("all");
    setTypeFilter("all");
    setPaymentStatusFilter("all");
    setDateFilter("");
  };

  const hasActiveFilters =
    search ||
    vehicleFilter !== "all" ||
    typeFilter !== "all" ||
    paymentStatusFilter !== "all" ||
    dateFilter;

  const handleBillPick = (event) => {
    const file = event.target.files?.[0];
    if (!file) return;
    if (file.size > 10 * 1024 * 1024) {
      setErrorMessage("Bill file must be under 10 MB.");
      return;
    }
    setErrorMessage("");
    setBillFile(file);
    setRemoveExistingBill(false);
    if (String(file.type || "").startsWith("image/")) {
      const reader = new FileReader();
      reader.onload = () => setBillPreview(String(reader.result || ""));
      reader.readAsDataURL(file);
    } else {
      setBillPreview("");
    }
  };

  const uploadBill = async (serviceId, file) => {
    const extension = String(file.name || "bin").split(".").pop() || "bin";
    const path = `${serviceId}/${Date.now()}.${extension}`;
    const { error: uploadError } = await supabase.storage.from(BUCKET).upload(path, file, {
      cacheControl: "3600",
      upsert: true,
      contentType: file.type || undefined,
    });
    if (uploadError) throw uploadError;
    const { data } = supabase.storage.from(BUCKET).getPublicUrl(path);
    return {
      bill_image_path: path,
      bill_image_url: data?.publicUrl || null,
    };
  };

  const deleteBill = async (path) => {
    if (!path) return;
    const { error } = await supabase.storage.from(BUCKET).remove([path]);
    if (error) console.warn("SERVICE BILL DELETE:", error.message);
  };

  const renderBillPicker = (existingUrl = "") => {
    const preview = billPreview || (!removeExistingBill ? existingUrl : "");
    const hasFile = Boolean(billFile) || (Boolean(existingUrl) && !removeExistingBill);

    return (
      <div className="rounded-2xl border border-slate-200 bg-slate-50 p-4 md:col-span-2">
        <p className="mb-3 text-sm font-semibold text-slate-700">Service Bill</p>
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center">
          <div className="flex h-24 w-24 shrink-0 items-center justify-center overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
            {(
              (preview && String(preview).match(/\.(jpg|jpeg|png|webp|gif)/i)) ||
              (billPreview && billPreview.startsWith("data:image"))
            ) ? (
              <img src={preview} alt="Bill preview" className="h-full w-full object-cover" />
            ) : hasFile ? (
              <MdUploadFile size={28} className="text-blue-500" />
            ) : (
              <MdImage size={28} className="text-slate-300" />
            )}
          </div>
          <div className="min-w-0 flex-1 space-y-2">
            <label className="inline-flex cursor-pointer items-center gap-2 rounded-xl bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-blue-700">
              <MdUploadFile size={18} />
              {hasFile ? "Change Bill" : "Upload Bill"}
              <input type="file" accept="image/*,.pdf" className="hidden" onChange={handleBillPick} />
            </label>
            {hasFile && (
              <button
                type="button"
                onClick={() => {
                  setBillFile(null);
                  setBillPreview("");
                  if (existingUrl) setRemoveExistingBill(true);
                }}
                className="ml-2 text-sm font-semibold text-red-500 hover:text-red-700"
              >
                Remove
              </button>
            )}
            {billFile && <p className="text-xs text-slate-500">{billFile.name}</p>}
            <p className="text-xs text-slate-400">Image or PDF up to 10 MB.</p>
          </div>
        </div>
      </div>
    );
  };

  const handleOpenAdd = () => {
    setSelected(null);
    setForm({ ...emptyForm, service_date: new Date().toISOString().slice(0, 10) });
    resetBillState();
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
      service_date: String(row.service_date || "").slice(0, 10),
      service_type: row.service_type || "",
      odometer: row.odometer ?? "",
      cost: row.cost ?? "",
      workshop: row.workshop || "",
      next_service_date: String(row.next_service_date || "").slice(0, 10),
      payment_mode: (() => {
        const stored = row.payment_mode || "";
        if (!stored) return "";
        if (String(stored).startsWith(COMPANY_CARD_PREFIX)) return stored;
        const exact = paymentModeSelectOptions.find(
          (item) => item.value === stored || item.label === stored
        );
        if (exact) return exact.value;
        const cardMatch = paymentModeSelectOptions.find(
          (item) =>
            String(item.value).startsWith(COMPANY_CARD_PREFIX) &&
            (String(item.label).includes(stored) ||
              String(stored).includes(String(item.label).replace("Company Card — ", "")))
        );
        if (cardMatch) return cardMatch.value;
        return stored;
      })(),
      description: row.description || "",
      remarks: row.remarks || "",
    });
    resetBillState();
    setErrorMessage("");
    setShowViewModal(false);
    setShowEditModal(true);
  };

  const buildPayload = (currentForm = form) => ({
    vehicle_id: currentForm.vehicle_id || null,
    service_date: currentForm.service_date || null,
    service_type: String(currentForm.service_type || "").trim() || null,
    odometer: currentForm.odometer === "" ? null : Number(currentForm.odometer),
    cost: currentForm.cost === "" ? null : Number(currentForm.cost),
    workshop: String(currentForm.workshop || "").trim() || null,
    next_service_date: currentForm.next_service_date || null,
    payment_mode: resolvePaymentModeValue(currentForm.payment_mode),
    payment_status: getPaymentStatusForMode(currentForm.payment_mode),
    description: String(currentForm.description || "").trim() || null,
    remarks: String(currentForm.remarks || "").trim() || null,
  });

  const validateForm = (currentForm = form) => {
    if (!currentForm.vehicle_id) return "Please select a vehicle.";
    if (!currentForm.service_date) return "Please select a service date.";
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
        .from("service_records")
        .insert([buildPayload(currentForm)])
        .select("id")
        .single();

      if (error) throw error;

      if (billFile && inserted?.id) {
        try {
          const bill = await uploadBill(inserted.id, billFile);
          await supabase.from("service_records").update(bill).eq("id", inserted.id);
        } catch (billError) {
          console.error("SERVICE BILL UPLOAD ERROR:", billError);
        }
      }

      if (inserted?.id) {
        try {
          const cardId = isCompanyCardPayment(currentForm.payment_mode)
            ? String(currentForm.payment_mode).slice(COMPANY_CARD_PREFIX.length)
            : null;
          const claimStatus = isCompanyCardPayment(currentForm.payment_mode)
            ? "paid"
            : "pending";

          await createExpenseClaimFromService({
            serviceLogId: inserted.id,
            currentForm,
            paymentLabel: resolvePaymentModeValue(currentForm.payment_mode),
            companyCardId: cardId,
            claimStatus,
          });
        } catch (claimError) {
          console.error("AUTO EXPENSE CLAIM ERROR:", claimError);
          setShowAddModal(false);
          setForm(emptyForm);
          resetBillState();
          await fetchAll();
          showSuccess(
            "Service log saved, but expense claim could not be created automatically."
          );
          return;
        }
      }

      setShowAddModal(false);
      setForm(emptyForm);
      resetBillState();
      await fetchAll();
      showSuccess("Service log added and expense claim created.");
    } catch (error) {
      console.error("ADD SERVICE LOG ERROR:", error);
      setErrorMessage(error?.message || "Unable to add service log.");
    } finally {
      setSaving(false);
    }
  };

  const handleUpdate = async (submittedForm = form) => {
    const currentForm = submittedForm?.target ? form : submittedForm || form;
    if (!selected?.id) {
      setErrorMessage("Service log ID is missing.");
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

      if (billFile) {
        if (selected.bill_image_path) await deleteBill(selected.bill_image_path);
        const bill = await uploadBill(selected.id, billFile);
        payload.bill_image_path = bill.bill_image_path;
        payload.bill_image_url = bill.bill_image_url;
      } else if (removeExistingBill) {
        if (selected.bill_image_path) await deleteBill(selected.bill_image_path);
        payload.bill_image_path = null;
        payload.bill_image_url = null;
      }

      // Keep existing payment_status unless payment mode is being set from form
      // (edit may store human-readable payment_mode already)
      if (!isCompanyCardPayment(currentForm.payment_mode) && currentForm.payment_mode) {
        // if user re-selected a mode value with prefix or standard
        payload.payment_status = getPaymentStatusForMode(currentForm.payment_mode);
      }

      const { error } = await supabase
        .from("service_records")
        .update(payload)
        .eq("id", selected.id);

      if (error) throw error;

      setShowEditModal(false);
      setSelected(null);
      setForm(emptyForm);
      resetBillState();
      await fetchAll();
      showSuccess("Service log updated successfully.");
    } catch (error) {
      console.error("UPDATE SERVICE LOG ERROR:", error);
      setErrorMessage(error?.message || "Unable to update service log.");
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!selected?.id) {
      setErrorMessage("Service log ID is missing.");
      return;
    }
    try {
      setSaving(true);
      setErrorMessage("");
      if (selected.bill_image_path) await deleteBill(selected.bill_image_path);
      const { error } = await supabase
        .from("service_records")
        .delete()
        .eq("id", selected.id);
      if (error) throw error;
      setRows((previous) => previous.filter((row) => row.id !== selected.id));
      setShowDeleteModal(false);
      setSelected(null);
      showSuccess("Service log deleted successfully.");
    } catch (error) {
      console.error("DELETE SERVICE LOG ERROR:", error);
      setErrorMessage(error?.message || "Unable to delete service log.");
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
      name: "service_date",
      label: "Service Date",
      type: "date",
      required: true,
    },
    {
      name: "service_type",
      label: "Service Type",
      type: "searchable-select",
      options: serviceTypeOptions,
      placeholder: "Select or type service type",
      allowCustomValue: true,
    },
    {
      name: "odometer",
      label: "Odometer",
      type: "number",
      placeholder: "e.g. 45200",
    },
    {
      name: "cost",
      label: "Cost",
      type: "number",
      placeholder: "e.g. 3500",
    },
    {
      name: "workshop",
      label: "Workshop",
      placeholder: "Service centre name",
    },
    {
      name: "next_service_date",
      label: "Next Service Date",
      type: "date",
    },
    {
      name: "payment_mode",
      label: "Payment Mode",
      type: forAdd ? "searchable-select" : "select",
      options: (() => {
        const opts = [...paymentModeSelectOptions];
        const current = form?.payment_mode;
        if (
          current &&
          !opts.some(
            (item) => item.value === current || item.label === current
          )
        ) {
          opts.push({ value: current, label: current });
        }
        return opts;
      })(),
      placeholder: forAdd
        ? "Search Cash / UPI / Company Card / Other..."
        : "Select payment mode",
      allowCustomValue: true,
    },
    {
      name: "description",
      label: "Description",
      type: "textarea",
      placeholder: "Work done",
      rows: 3,
    },
    {
      name: "remarks",
      label: "Remarks",
      type: "textarea",
      placeholder: "Additional notes",
      rows: 2,
    },
  ];

  const getViewFields = (row) => [
    {
      name: "vehicle_id",
      label: "Vehicle",
      format: () => getVehicleLabel(row?.vehicle),
    },
    {
      name: "service_date",
      label: "Service Date",
      format: (value) => formatDate(value),
    },
    { name: "service_type", label: "Service Type" },
    {
      name: "odometer",
      label: "Odometer",
      format: (value) => (value != null && value !== "" ? `${value} km` : "—"),
    },
    {
      name: "cost",
      label: "Cost",
      format: (value) => (value != null ? formatCurrency(value) : "—"),
    },
    { name: "workshop", label: "Workshop" },
    {
      name: "next_service_date",
      label: "Next Service",
      format: (value) => formatDate(value),
    },
    { name: "payment_mode", label: "Payment Mode" },
    {
      name: "payment_status",
      label: "Payment Status",
      format: (value) => formatPaymentStatus(value || "waiting"),
    },
    {
      name: "bill_image_url",
      label: "Bill",
      format: (value) =>
        value ? (
          <button
            type="button"
            onClick={() => {
              setShowViewModal(false);
              setShowBillModal(true);
            }}
            className="inline-flex items-center gap-1 rounded-xl bg-blue-50 px-3 py-1.5 text-sm font-semibold text-blue-600 transition hover:bg-blue-100"
          >
            <MdReceiptLong size={16} />
            View bill
          </button>
        ) : (
          "—"
        ),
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
      label: "Service Type",
      type: "select",
      placeholder: "All types",
      options: [
        { label: "All types", value: "" },
        ...serviceTypeOptions.map((item) => ({ label: item.label, value: item.value })),
      ],
    },
    {
      name: "payment_status",
      label: "Payment Status",
      type: "select",
      placeholder: "All statuses",
      options: [
        { label: "All statuses", value: "" },
        { label: "Paid", value: "paid" },
        { label: "Waiting", value: "waiting" },
      ],
    },
    {
      name: "date",
      label: "Service Date",
      type: "date",
      placeholder: "All dates",
    },
  ];

  return (
    <div className="min-h-full bg-[#eef3f8] p-4 sm:p-5 lg:p-6">
      <ModuleHeader
        icon={<MdDescription size={27} />}
        title="Service Logs"
        description="Track vehicle services, costs, payment status and bills"
        actionLabel="Add Service Log"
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
          subtitle="All service records"
          icon={MdHistory}
          iconClass="bg-blue-50 text-blue-600"
          onClick={clearFilters}
        />
        <DashboardCard
          title="Total Cost"
          value={formatCurrency(counts.totalCost)}
          subtitle="Service spend"
          icon={MdAttachMoney}
          iconClass="bg-violet-50 text-violet-600"
          onClick={clearFilters}
        />
        <DashboardCard
          title="Waiting"
          value={counts.waiting}
          subtitle="Payment pending"
          icon={MdBuild}
          iconClass="bg-amber-50 text-amber-600"
          onClick={() => setPaymentStatusFilter("waiting")}
        />
        <DashboardCard
          title="Paid"
          value={counts.paid}
          subtitle="Payment completed"
          icon={MdCheckCircle}
          iconClass="bg-green-50 text-green-600"
          onClick={() => setPaymentStatusFilter("paid")}
        />
      </div>

      <div className="overflow-visible">
        <ModuleToolbar
          searchValue={search}
          onSearchChange={setSearch}
          searchPlaceholder="Search vehicle, type, workshop, payment..."
          showFilter={false}
          onRefresh={refreshAll}
        >
          <div className="relative">
            <button
              type="button"
              onClick={() => setShowFilterPopup(true)}
              title="Filter service logs"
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
            {paymentStatusFilter !== "all" && (
              <span className="rounded-full bg-amber-50 px-3 py-1 text-xs font-semibold text-amber-600">
                Pay Status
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
            <table className="min-w-[1500px] w-full table-fixed">
              <thead className="sticky top-0 z-10">
                <tr className="bg-gradient-to-r from-[#0d162d] via-[#12244a] to-[#173c80] text-left text-xs font-bold text-white">
                  <th className="w-[9%] px-3 py-4 sm:px-4">Date</th>
                  <th className="w-[15%] px-3 py-4 sm:px-4">Vehicle</th>
                  <th className="w-[12%] px-3 py-4 sm:px-4">Type</th>
                  <th className="w-[10%] px-3 py-4 sm:px-4">Cost</th>
                  <th className="w-[12%] px-3 py-4 sm:px-4">Workshop</th>
                  <th className="w-[11%] px-3 py-4 sm:px-4">Payment</th>
                  <th className="w-[9%] px-3 py-4 sm:px-4">Pay Status</th>
                  <th className="w-[6%] px-2 py-4 text-center sm:px-4">Bill</th>
                  <th className="w-[12%] px-2 py-4 text-center sm:px-4">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {loading ? (
                  <tr>
                    <td colSpan="9" className="px-5 py-20 text-center">
                      <div className="mx-auto h-10 w-10 animate-spin rounded-full border-4 border-blue-100 border-t-blue-600" />
                      <p className="mt-4 text-sm font-medium text-slate-500">
                        Loading service logs...
                      </p>
                    </td>
                  </tr>
                ) : displayedRows.length === 0 ? (
                  <tr>
                    <td colSpan="9" className="px-5 py-20 text-center">
                      <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-slate-100 text-slate-400">
                        <MdDescription size={32} />
                      </div>
                      <p className="mt-4 font-semibold text-slate-700">No service logs found</p>
                      <p className="mt-1 text-sm text-slate-400">
                        Try changing filters or add a new service log.
                      </p>
                    </td>
                  </tr>
                ) : (
                  displayedRows.map((row, index) => (
                    <tr
                      key={row.id}
                      className="group border-t border-slate-100 transition-all duration-300 hover:bg-blue-50/40 hover:shadow-[inset_4px_0_0_#1769ff]"
                      style={{
                        animation: "fadeUp 0.35s ease-out both",
                        animationDelay: `${index * 45}ms`,
                      }}
                    >
                      <td className="truncate px-3 py-4 text-xs font-semibold text-slate-700 sm:px-4 sm:text-sm">
                        {formatDate(row.service_date)}
                      </td>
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
                      <td className="truncate px-3 py-4 text-sm text-slate-700 sm:px-4">
                        {row.service_type || "—"}
                      </td>
                      <td className="truncate px-3 py-4 text-xs font-bold text-[#0d1b3e] sm:px-4 sm:text-sm">
                        {formatCurrency(row.cost)}
                      </td>
                      <td className="truncate px-3 py-4 text-sm text-slate-600 sm:px-4">
                        {row.workshop || "—"}
                      </td>
                      <td className="truncate px-3 py-4 text-sm text-slate-600 sm:px-4">
                        {row.payment_mode || "—"}
                      </td>
                      <td className="px-3 py-4 sm:px-4">
                        <span
                          className={`inline-flex rounded-full border px-2.5 py-1 text-[11px] font-semibold ${paymentStatusClass(
                            row.payment_status || "waiting"
                          )}`}
                        >
                          {formatPaymentStatus(row.payment_status || "waiting")}
                        </span>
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
        title="View Service Log"
        description="Service details and payment status"
        entityName="Service Log"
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
            resetBillState();
            setErrorMessage("");
          }
        }}
        onSubmit={handleAdd}
        title="Add Service Log"
        description="Record a service with payment mode and optional bill"
        entityName="Service Log"
        initialData={form}
        loading={saving}
        avatar={<MdDescription size={25} />}
        fields={getFormFields(true)}
        renderPreview={() => renderBillPicker("")}
      />

      <CommonEditForm
        open={showEditModal && Boolean(selected)}
        onClose={() => {
          if (!saving) {
            setShowEditModal(false);
            setSelected(null);
            resetBillState();
            setErrorMessage("");
          }
        }}
        onSubmit={handleUpdate}
        title="Edit Service Log"
        description="Update service details and bill"
        entityName="Service Log"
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
        renderPreview={() => renderBillPicker(selected?.bill_image_url || "")}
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
        entityName="Service Log"
        title="Delete Service Log"
        description="This will permanently delete the service log and its bill."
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

      <CommonBillModel
        isOpen={showBillModal && Boolean(selected)}
        onClose={() => setShowBillModal(false)}
        title="Service Bill"
        subtitle={
          selected?.service_type ||
          selected?.vehicle?.vehicle_number ||
          "Service log"
        }
        icon={<MdReceiptLong size={25} />}
        billUrl={selected?.bill_image_url || ""}
        billDate={formatDate(selected?.service_date)}
        openLabel="Open full size"
      />

      <CommonFilterForm
        isOpen={showFilterPopup}
        onClose={() => setShowFilterPopup(false)}
        onApply={(values) => {
          setVehicleFilter(values.vehicle || "all");
          setTypeFilter(values.type || "all");
          setPaymentStatusFilter(values.payment_status || "all");
          setDateFilter(values.date || "");
          setShowFilterPopup(false);
        }}
        onClear={() => {
          clearFilters();
          setShowFilterPopup(false);
        }}
        moduleLabel="SERVICE LOGS"
        title="Filter Service Logs"
        fields={getFilterFields()}
        initialValues={{
          vehicle: vehicleFilter === "all" ? "" : vehicleFilter,
          type: typeFilter === "all" ? "" : typeFilter,
          payment_status: paymentStatusFilter === "all" ? "" : paymentStatusFilter,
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

export default ServiceRecords;
