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
  MdLocalGasStation,
  MdHistory,
  MdAttachMoney,
  MdSpeed,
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
import CommonDriverAvatar from "../../components/common/DriverAvatar";

const BUCKET = "fuel-bills";

const emptyForm = {
  vehicle_id: "",
  driver_id: "",
  fuel_date: new Date().toISOString().slice(0, 10),
  odometer: "",
  fuel_type: "",
  fuel_quantity: "",
  quantity_unit: "Litres",
  price_per_litre: "",
  total_cost: "",
  fuel_station: "",
  payment_mode: "",
  bill_number: "",
  remarks: "",
};

const quantityUnitOptions = [
  { value: "Litres", label: "Litres" },
  { value: "Gallons", label: "Gallons" },
  { value: "kg", label: "kg" },
];

const basePaymentModeOptions = [
  { value: "Cash", label: "Cash" },
  { value: "UPI", label: "UPI" },
  { value: "Card", label: "Card" },
  { value: "Fleet Card", label: "Fleet Card" },
  { value: "Other", label: "Other" },
];

const COMPANY_CARD_PREFIX = "company_card:";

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


const calcMileage = (currentOdo, previousOdo, previousQty) => {
  const curr = Number(currentOdo);
  const prev = Number(previousOdo);
  const qty = Number(previousQty);
  if (!Number.isFinite(curr) || !Number.isFinite(prev) || !Number.isFinite(qty)) return null;
  if (curr <= prev || qty <= 0) return null;
  const km = curr - prev;
  return Number((km / qty).toFixed(2));
};

const formatMileage = (value) => {
  if (value == null || !Number.isFinite(Number(value))) return "—";
  return `${Number(value).toFixed(2)} km/L`;
};

const getVehicleLabel = (vehicle) => {
  if (!vehicle) return "Unknown vehicle";
  return `${vehicle.vehicle_number || "No number"}${
    vehicle.vehicle_name ? ` • ${vehicle.vehicle_name}` : ""
  }`;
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

const FuelLogs = () => {
  const [rows, setRows] = useState([]);
  const [vehicles, setVehicles] = useState([]);
  const [drivers, setDrivers] = useState([]);
  const [fuelTypes, setFuelTypes] = useState([]);
  const [companyCards, setCompanyCards] = useState([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [search, setSearch] = useState("");
  const [vehicleFilter, setVehicleFilter] = useState("all");
  const [driverFilter, setDriverFilter] = useState("all");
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
    const [fuelRes, vehicleRes, driverRes, fuelTypeRes, cardsRes] = await Promise.all([
      supabase
        .from("fuel_logs")
        .select(
          `
          *,
          vehicle:vehicle_id (
            id, vehicle_number, vehicle_name, brand, model, vehicle_type, fuel_type, status
          ),
          driver:driver_id (
            id, driver_name, phone, status, photo_url
          )
        `
        )
        .order("fuel_date", { ascending: false })
        .order("created_at", { ascending: false }),
      supabase
        .from("vehicle")
        .select("id, vehicle_number, vehicle_name, brand, model, vehicle_type, fuel_type, status")
        .order("vehicle_number", { ascending: true }),
      supabase
        .from("drivers")
        .select("id, driver_name, phone, status, photo_url")
        .order("driver_name", { ascending: true }),
      supabase
        .from("fuel_types")
        .select("id, name, code, is_active")
        .order("name", { ascending: true }),
      supabase
        .from("company_cards")
        .select("id, card_name, card_type, bank_name, last_four, status")
        .order("card_name", { ascending: true }),
    ]);

    if (fuelRes.error) throw fuelRes.error;
    if (vehicleRes.error) throw vehicleRes.error;
    if (driverRes.error) throw driverRes.error;
    if (fuelTypeRes.error) {
      console.warn("FUEL TYPES LOAD WARNING:", fuelTypeRes.error);
    }
    if (cardsRes.error) {
      console.warn("COMPANY CARDS LOAD WARNING:", cardsRes.error);
    }

    setRows(fuelRes.data || []);
    setVehicles(vehicleRes.data || []);
    setDrivers(driverRes.data || []);
    setFuelTypes(fuelTypeRes.error ? [] : fuelTypeRes.data || []);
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
        console.error("FUEL LOGS LOAD ERROR:", error);
        setErrorMessage(error?.message || "Unable to load fuel logs.");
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
      showSuccess("Fuel logs refreshed successfully.");
    } catch (error) {
      console.error("FUEL LOGS REFRESH ERROR:", error);
      setErrorMessage(error?.message || "Unable to refresh fuel logs.");
    } finally {
      setLoading(false);
    }
  };

  const counts = useMemo(() => {
    const totalCost = rows.reduce((sum, row) => sum + (Number(row.total_cost) || 0), 0);
    const totalQty = rows.reduce((sum, row) => sum + (Number(row.fuel_quantity ?? row.liters) || 0), 0);
    const thisMonthKey = new Date().toISOString().slice(0, 7);
    const monthRows = rows.filter(
      (row) => String(row.fuel_date || "").slice(0, 7) === thisMonthKey
    );
    const monthCost = monthRows.reduce((sum, row) => sum + (Number(row.total_cost) || 0), 0);
    return {
      total: rows.length,
      totalCost,
      totalQty,
      monthCost,
    };
  }, [rows]);


  // Mileage = (current odometer - previous fill odometer) / previous fill quantity
  const mileageById = useMemo(() => {
    const map = {};
    const byVehicle = {};

    (rows || []).forEach((row) => {
      const vid = row.vehicle_id;
      if (!vid) return;
      if (!byVehicle[vid]) byVehicle[vid] = [];
      byVehicle[vid].push(row);
    });

    Object.keys(byVehicle).forEach((vid) => {
      const list = byVehicle[vid].slice().sort((a, b) => {
        const da = String(a.fuel_date || "");
        const db = String(b.fuel_date || "");
        if (da !== db) return da.localeCompare(db);
        const oa = Number(a.odometer);
        const ob = Number(b.odometer);
        if (Number.isFinite(oa) && Number.isFinite(ob) && oa !== ob) return oa - ob;
        return String(a.created_at || "").localeCompare(String(b.created_at || ""));
      });

      for (let i = 0; i < list.length; i += 1) {
        const current = list[i];
        if (i === 0) {
          map[current.id] = null;
          continue;
        }
        const previous = list[i - 1];
        const prevQty = previous.fuel_quantity ?? previous.liters;
        map[current.id] = calcMileage(current.odometer, previous.odometer, prevQty);
      }
    });

    return map;
  }, [rows]);

  const filteredRows = useMemo(() => {
    const query = search.trim().toLowerCase();
    return rows.filter((row) => {
      const vehicle = row.vehicle || {};
      const driver = row.driver || {};
      const matchesSearch =
        !query ||
        [
          row.fuel_type,
          row.fuel_station,
          row.payment_mode,
          row.bill_number,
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
        (!dateFilter || String(row.fuel_date || "").slice(0, 10) === dateFilter)
      );
    });
  }, [rows, search, vehicleFilter, driverFilter, dateFilter]);

  const totalPages = Math.max(1, Math.ceil(filteredRows.length / rowsPerPage));
  const safeCurrentPage = Math.min(currentPage, totalPages);
  const startIndex = (safeCurrentPage - 1) * rowsPerPage;
  const displayedRows = filteredRows.slice(startIndex, startIndex + rowsPerPage);

  useEffect(() => {
    setCurrentPage(1);
  }, [search, vehicleFilter, driverFilter, dateFilter, rowsPerPage]);

  const clearFilters = () => {
    setSearch("");
    setVehicleFilter("all");
    setDriverFilter("all");
    setDateFilter("");
  };

  const hasActiveFilters =
    search || vehicleFilter !== "all" || driverFilter !== "all" || dateFilter;

  const handleBillPick = (event) => {
    const file = event.target.files?.[0];
    if (!file) return;

    if (file.size > 8 * 1024 * 1024) {
      setErrorMessage("Bill file must be under 8 MB.");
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

  const uploadBill = async (fuelLogId, file) => {
    const extension = String(file.name || "bin").split(".").pop() || "bin";
    const path = `${fuelLogId}/${Date.now()}.${extension}`;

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
    if (error) console.warn("BILL DELETE:", error.message);
  };

  const renderBillPicker = (existingUrl = "") => {
    const preview = billPreview || (!removeExistingBill ? existingUrl : "");
    const hasFile = Boolean(billFile) || (Boolean(existingUrl) && !removeExistingBill);

    return (
      <div className="rounded-2xl border border-slate-200 bg-slate-50 p-4 md:col-span-2">
        <p className="mb-3 text-sm font-semibold text-slate-700">Fuel Bill</p>
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center">
          <div className="flex h-24 w-24 shrink-0 items-center justify-center overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
            {preview ? (
              <img src={preview} alt="Bill preview" className="h-full w-full object-cover" />
            ) : hasFile && billFile ? (
              <MdUploadFile size={28} className="text-blue-500" />
            ) : (
              <MdImage size={28} className="text-slate-300" />
            )}
          </div>

          <div className="min-w-0 flex-1 space-y-2">
            <label className="inline-flex cursor-pointer items-center gap-2 rounded-xl bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-blue-700">
              <MdUploadFile size={18} />
              {hasFile ? "Change Bill" : "Upload Bill"}
              <input
                type="file"
                accept="image/*,.pdf"
                className="hidden"
                onChange={handleBillPick}
              />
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

            {billFile && (
              <p className="text-xs text-slate-500">{billFile.name}</p>
            )}
            <p className="text-xs text-slate-400">Image or PDF up to 8 MB.</p>
          </div>
        </div>
      </div>
    );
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

  const createExpenseClaimFromFuel = async ({
    fuelLogId,
    currentForm,
    paymentLabel,
    companyCardId,
    claimStatus,
  }) => {
    const amount =
      currentForm.total_cost === ""
        ? null
        : Number(currentForm.total_cost);

    // Keep payload aligned with expense_claims columns used by ExpenseClaims module.
    // Avoid columns that may not exist (e.g. payment_mode) — put them in remarks instead.
    const basePayload = {
      vehicle_id: currentForm.vehicle_id || null,
      driver_id: currentForm.driver_id || null,
      claim_date: currentForm.fuel_date || new Date().toISOString().slice(0, 10),
      expense_type: "Fuel",
      amount: Number.isFinite(amount) ? amount : null,
      status: claimStatus === "paid" ? "paid" : "pending",
      description: `Auto-created from Fuel Log${
        paymentLabel ? ` • ${paymentLabel}` : ""
      }`,
      remarks: [
        "source:fuel_log",
        fuelLogId ? `fuel_log_id:${fuelLogId}` : null,
        currentForm.fuel_station ? `Station: ${currentForm.fuel_station}` : null,
        currentForm.bill_number ? `Bill: ${currentForm.bill_number}` : null,
        companyCardId ? `company_card_id:${companyCardId}` : null,
        paymentLabel ? `payment:${paymentLabel}` : null,
        currentForm.remarks || null,
      ]
        .filter(Boolean)
        .join(" | ") || null,
      approved_by: null,
    };

    // Try with expense_date first (if column exists), then without.
    const attempts = [
      { ...basePayload, expense_date: currentForm.fuel_date || null },
      { ...basePayload },
    ];

    // approved_by sometimes has a bad default — if insert fails on it, retry without
    let lastError = null;

    for (const payload of attempts) {
      const { error } = await supabase.from("expense_claims").insert([payload]);
      if (!error) return;

      lastError = error;
      console.warn("EXPENSE CLAIM INSERT ATTEMPT FAILED:", error);

      // If approved_by is the problem, retry this payload without it
      if (
        String(error?.message || "").toLowerCase().includes("approved_by") ||
        String(error?.message || "").toLowerCase().includes("uuid")
      ) {
        const { approved_by, ...withoutApproved } = payload;
        const retry = await supabase.from("expense_claims").insert([withoutApproved]);
        if (!retry.error) return;
        lastError = retry.error;
      }

      // If status "paid" not allowed, fall back to approved/pending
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

  const handleOpenAdd = () => {
    setSelected(null);
    setForm({
      ...emptyForm,
      fuel_date: new Date().toISOString().slice(0, 10),
    });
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
      driver_id: row.driver_id || "",
      fuel_date: String(row.fuel_date || "").slice(0, 10),
      odometer: row.odometer ?? "",
      fuel_type: row.fuel_type || "",
      fuel_quantity: row.fuel_quantity ?? row.liters ?? "",
      quantity_unit: row.quantity_unit || "Litres",
      price_per_litre: row.price_per_litre ?? "",
      total_cost: row.total_cost ?? "",
      fuel_station: row.fuel_station || "",
      payment_mode: (() => {
        const stored = row.payment_mode || "";
        if (!stored) return "";
        if (String(stored).startsWith(COMPANY_CARD_PREFIX)) return stored;
        // Match exact option value/label
        const exact = paymentModeSelectOptions.find(
          (item) => item.value === stored || item.label === stored
        );
        if (exact) return exact.value;
        // Match company card by label text
        const cardMatch = paymentModeSelectOptions.find(
          (item) =>
            String(item.value).startsWith(COMPANY_CARD_PREFIX) &&
            (String(item.label).includes(stored) ||
              String(stored).includes(
                String(item.label).replace("Company Card — ", "")
              ))
        );
        if (cardMatch) return cardMatch.value;
        return stored;
      })(),
      bill_number: row.bill_number || "",
      remarks: row.remarks || "",
    });
    resetBillState();
    setErrorMessage("");
    setShowViewModal(false);
    setShowEditModal(true);
  };

  const buildPayload = (currentForm = form) => {
    const quantity =
      currentForm.fuel_quantity === "" ? null : Number(currentForm.fuel_quantity);
    const price =
      currentForm.price_per_litre === "" ? null : Number(currentForm.price_per_litre);
    const calculatedTotal =
      Number.isFinite(quantity) && Number.isFinite(price)
        ? Number((quantity * price).toFixed(2))
        : null;
    const enteredTotal =
      currentForm.total_cost === "" ? null : Number(currentForm.total_cost);

    return {
      vehicle_id: currentForm.vehicle_id || null,
      driver_id: currentForm.driver_id || null,
      fuel_date: currentForm.fuel_date || null,
      odometer: currentForm.odometer === "" ? null : Number(currentForm.odometer),
      fuel_type: currentForm.fuel_type || null,
      fuel_quantity: quantity,
      quantity_unit: currentForm.quantity_unit || null,
      liters: quantity,
      price_per_litre: price,
      total_cost: enteredTotal ?? calculatedTotal,
      fuel_station: String(currentForm.fuel_station || "").trim() || null,
      payment_mode: resolvePaymentModeValue(currentForm.payment_mode),
      payment_status: getPaymentStatusForMode(currentForm.payment_mode),
      bill_number: String(currentForm.bill_number || "").trim() || null,
      remarks: String(currentForm.remarks || "").trim() || null,
    };
  };

  const validateForm = (currentForm = form) => {
    if (!currentForm.vehicle_id) return "Please select a vehicle.";
    if (!currentForm.fuel_date) return "Please select a fuel date.";
    if (currentForm.fuel_quantity !== "" && Number(currentForm.fuel_quantity) < 0) {
      return "Fuel quantity cannot be negative.";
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

      const { data: inserted, error } = await supabase
        .from("fuel_logs")
        .insert([buildPayload(currentForm)])
        .select("id")
        .single();

      if (error) throw error;

      if (billFile && inserted?.id) {
        try {
          const bill = await uploadBill(inserted.id, billFile);
          await supabase.from("fuel_logs").update(bill).eq("id", inserted.id);
        } catch (billError) {
          console.error("BILL UPLOAD ERROR:", billError);
        }
      }

      // Always auto-create expense claim from fuel log
      if (inserted?.id) {
        try {
          const cardId = isCompanyCardPayment(currentForm.payment_mode)
            ? String(currentForm.payment_mode).slice(COMPANY_CARD_PREFIX.length)
            : null;
          const claimStatus = isCompanyCardPayment(currentForm.payment_mode)
            ? "paid"
            : "pending";

          await createExpenseClaimFromFuel({
            fuelLogId: inserted.id,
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
            "Fuel log saved, but expense claim could not be created automatically."
          );
          return;
        }
      }

      setShowAddModal(false);
      setForm(emptyForm);
      resetBillState();
      await fetchAll();
      showSuccess("Fuel log added and expense claim created.");
    } catch (error) {
      console.error("ADD FUEL LOG ERROR:", error);
      setErrorMessage(error?.message || "Unable to add fuel log.");
    } finally {
      setSaving(false);
    }
  };

  const handleUpdate = async (submittedForm = form) => {
    const currentForm = submittedForm?.target ? form : submittedForm || form;
    if (!selected?.id) {
      setErrorMessage("Fuel log ID is missing.");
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
        if (selected.bill_image_path) {
          await deleteBill(selected.bill_image_path);
        }
        const bill = await uploadBill(selected.id, billFile);
        payload.bill_image_path = bill.bill_image_path;
        payload.bill_image_url = bill.bill_image_url;
      } else if (removeExistingBill) {
        if (selected.bill_image_path) {
          await deleteBill(selected.bill_image_path);
        }
        payload.bill_image_path = null;
        payload.bill_image_url = null;
      }

      const { error } = await supabase
        .from("fuel_logs")
        .update(payload)
        .eq("id", selected.id);

      if (error) throw error;

      setShowEditModal(false);
      setSelected(null);
      setForm(emptyForm);
      resetBillState();
      await fetchAll();
      showSuccess("Fuel log updated successfully.");
    } catch (error) {
      console.error("UPDATE FUEL LOG ERROR:", error);
      setErrorMessage(error?.message || "Unable to update fuel log.");
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!selected?.id) {
      setErrorMessage("Fuel log ID is missing.");
      return;
    }

    try {
      setSaving(true);
      setErrorMessage("");

      if (selected.bill_image_path) {
        await deleteBill(selected.bill_image_path);
      }

      const { error } = await supabase.from("fuel_logs").delete().eq("id", selected.id);
      if (error) throw error;

      setRows((previous) => previous.filter((row) => row.id !== selected.id));
      setShowDeleteModal(false);
      setSelected(null);
      showSuccess("Fuel log deleted successfully.");
    } catch (error) {
      console.error("DELETE FUEL LOG ERROR:", error);
      setErrorMessage(error?.message || "Unable to delete fuel log.");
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

  const fuelTypeSelectOptions = [
    ...fuelTypes
      .filter((item) => item.is_active !== false)
      .map((item) => ({
        value: item.name,
        label: item.name,
      })),
    { value: "Petrol", label: "Petrol" },
    { value: "Diesel", label: "Diesel" },
    { value: "CNG", label: "CNG" },
    { value: "Electric", label: "Electric" },
    { value: "Other", label: "Other" },
  ].filter(
    (item, index, array) =>
      array.findIndex((entry) => entry.value === item.value) === index
  );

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
      name: "fuel_date",
      label: "Fuel Date",
      type: "date",
      required: true,
    },
    {
      name: "odometer",
      label: "Odometer",
      type: "number",
      placeholder: "e.g. 45200",
    },
    {
      name: "fuel_type",
      label: "Fuel Type",
      type: "select",
      options: fuelTypeSelectOptions,
      placeholder: "Select fuel type",
    },
    {
      name: "fuel_quantity",
      label: "Quantity",
      type: "number",
      placeholder: "e.g. 40",
    },
    {
      name: "quantity_unit",
      label: "Unit",
      type: "select",
      options: quantityUnitOptions,
      placeholder: "Select unit",
    },
    {
      name: "price_per_litre",
      label: "Price / Unit",
      type: "number",
      placeholder: "e.g. 96.50",
    },
    {
      name: "total_cost",
      label: "Total Cost",
      type: "number",
      placeholder: "Auto or enter manually",
    },
    {
      name: "fuel_station",
      label: "Fuel Station",
      placeholder: "Station name",
    },
    {
      name: "payment_mode",
      label: "Payment Mode",
      // CommonEditForm supports "select"; CommonAddForm supports searchable-select
      type: forAdd ? "searchable-select" : "select",
      options: (() => {
        const opts = [...paymentModeSelectOptions];
        // Keep currently saved value visible in edit dropdown
        const current = form?.payment_mode;
        if (
          current &&
          !opts.some(
            (item) =>
              item.value === current ||
              item.label === current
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
      name: "bill_number",
      label: "Bill Number",
      placeholder: "Optional bill / receipt no.",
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
      name: "fuel_date",
      label: "Fuel Date",
      format: (value) => formatDate(value),
    },
    {
      name: "odometer",
      label: "Odometer",
      format: (value) => (value != null && value !== "" ? `${value} km` : "—"),
    },
    {
      name: "mileage",
      label: "Mileage",
      format: () => formatMileage(row?.id ? mileageById[row.id] : null),
    },
    { name: "fuel_type", label: "Fuel Type" },
    {
      name: "fuel_quantity",
      label: "Quantity",
      format: () => {
        const qty = row?.fuel_quantity ?? row?.liters;
        if (qty == null || qty === "") return "—";
        return `${qty} ${row?.quantity_unit || ""}`.trim();
      },
    },
    {
      name: "price_per_litre",
      label: "Price / Unit",
      format: (value) => (value != null ? formatCurrency(value) : "—"),
    },
    {
      name: "total_cost",
      label: "Total Cost",
      format: (value) => (value != null ? formatCurrency(value) : "—"),
    },
    { name: "fuel_station", label: "Fuel Station" },
    { name: "payment_mode", label: "Payment Mode" },
    {
      name: "payment_status",
      label: "Payment Status",
      format: (value) => formatPaymentStatus(value || "waiting"),
    },
    { name: "bill_number", label: "Bill Number" },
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
      name: "date",
      label: "Fuel Date",
      type: "date",
      placeholder: "All dates",
    },
  ];

  return (
    <div className="min-h-full bg-[#eef3f8] p-4 sm:p-5 lg:p-6">
      <ModuleHeader
        icon={<MdLocalGasStation size={27} />}
        title="Fuel Logs"
        description="Track fuel fills, costs, odometer and bill uploads"
        actionLabel="Add Fuel Log"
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
          subtitle="All fuel entries"
          icon={MdHistory}
          iconClass="bg-blue-50 text-blue-600"
          onClick={clearFilters}
        />
        <DashboardCard
          title="Total Quantity"
          value={Number(counts.totalQty).toFixed(1)}
          subtitle="Fuel filled"
          icon={MdSpeed}
          iconClass="bg-amber-50 text-amber-600"
          onClick={clearFilters}
        />
        <DashboardCard
          title="Total Cost"
          value={formatCurrency(counts.totalCost)}
          subtitle="All time"
          icon={MdAttachMoney}
          iconClass="bg-green-50 text-green-600"
          onClick={clearFilters}
        />
        <DashboardCard
          title="This Month"
          value={formatCurrency(counts.monthCost)}
          subtitle="Current month spend"
          icon={MdLocalGasStation}
          iconClass="bg-violet-50 text-violet-600"
          onClick={clearFilters}
        />
      </div>

      <div className="overflow-visible">
        <ModuleToolbar
          searchValue={search}
          onSearchChange={setSearch}
          searchPlaceholder="Search vehicle, driver, station, bill..."
          showFilter={false}
          onRefresh={refreshAll}
        >
          <div className="relative">
            <button
              type="button"
              onClick={() => setShowFilterPopup(true)}
              title="Filter fuel logs"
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
                  <th className="w-[8%] px-3 py-4 sm:px-4">Date</th>
                  <th className="w-[12%] px-3 py-4 sm:px-4">Vehicle</th>
                  <th className="w-[11%] px-3 py-4 sm:px-4">Driver</th>
                  <th className="w-[7%] px-3 py-4 sm:px-4">Fuel</th>
                  <th className="w-[7%] px-3 py-4 sm:px-4">Qty</th>
                  <th className="w-[7%] px-3 py-4 sm:px-4">Odo</th>
                  <th className="w-[8%] px-3 py-4 sm:px-4">Mileage</th>
                  <th className="w-[7%] px-3 py-4 sm:px-4">Cost</th>
                  <th className="w-[9%] px-3 py-4 sm:px-4">Station</th>
                  <th className="w-[8%] px-3 py-4 sm:px-4">Pay Status</th>
                  <th className="w-[5%] px-2 py-4 text-center sm:px-4">Bill</th>
                  <th className="w-[11%] px-2 py-4 text-center sm:px-4">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {loading ? (
                  <tr>
                    <td colSpan="12" className="px-5 py-20 text-center">
                      <div className="mx-auto h-10 w-10 animate-spin rounded-full border-4 border-blue-100 border-t-blue-600" />
                      <p className="mt-4 text-sm font-medium text-slate-500">
                        Loading fuel logs...
                      </p>
                    </td>
                  </tr>
                ) : displayedRows.length === 0 ? (
                  <tr>
                    <td colSpan="12" className="px-5 py-20 text-center">
                      <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-slate-100 text-slate-400">
                        <MdLocalGasStation size={32} />
                      </div>
                      <p className="mt-4 font-semibold text-slate-700">No fuel logs found</p>
                      <p className="mt-1 text-sm text-slate-400">
                        Try changing your search or filters.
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
                        {formatDate(row.fuel_date)}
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
                        {row.fuel_type || "—"}
                      </td>
                      <td className="truncate px-3 py-4 text-sm text-slate-700 sm:px-4">
                        {row.fuel_quantity ?? row.liters ?? "—"}
                        {row.quantity_unit ? (
                          <span className="text-xs text-slate-400"> {row.quantity_unit}</span>
                        ) : null}
                      </td>
                      <td className="truncate px-3 py-4 text-sm text-slate-700 sm:px-4">
                        {row.odometer != null && row.odometer !== ""
                          ? `${row.odometer}`
                          : "—"}
                      </td>
                      <td className="truncate px-3 py-4 text-xs font-bold text-[#0d1b3e] sm:px-4 sm:text-sm">
                        {formatMileage(mileageById[row.id])}
                      </td>
                      <td className="truncate px-3 py-4 text-xs font-bold text-[#0d1b3e] sm:px-4 sm:text-sm">
                        {formatCurrency(row.total_cost)}
                      </td>
                      <td className="truncate px-3 py-4 text-sm text-slate-600 sm:px-4">
                        {row.fuel_station || "—"}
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
        title="View Fuel Log"
        description="Fuel fill details and bill"
        entityName="Fuel Log"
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
        title="Add Fuel Log"
        description="Record a new fuel fill with optional bill"
        entityName="Fuel Log"
        initialData={form}
        loading={saving}
        avatar={<MdLocalGasStation size={25} />}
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
        title="Edit Fuel Log"
        description="Update fuel log and bill"
        entityName="Fuel Log"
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
        entityName="Fuel Log"
        title="Delete Fuel Log"
        description="This will permanently delete the fuel log and its bill file."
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
        title="Fuel Bill"
        subtitle={
          selected?.fuel_station ||
          selected?.vehicle?.vehicle_number ||
          selected?.fuel_type ||
          "Fuel log"
        }
        icon={<MdReceiptLong size={25} />}
        billUrl={selected?.bill_image_url || ""}
        billDate={formatDate(selected?.fuel_date)}
        openLabel="Open full size"
      />

      <CommonFilterForm
        isOpen={showFilterPopup}
        onClose={() => setShowFilterPopup(false)}
        onApply={(values) => {
          setVehicleFilter(values.vehicle || "all");
          setDriverFilter(values.driver || "all");
          setDateFilter(values.date || "");
          setShowFilterPopup(false);
        }}
        onClear={() => {
          clearFilters();
          setShowFilterPopup(false);
        }}
        moduleLabel="FUEL LOGS"
        title="Filter Fuel Logs"
        fields={getFilterFields()}
        initialValues={{
          vehicle: vehicleFilter === "all" ? "" : vehicleFilter,
          driver: driverFilter === "all" ? "" : driverFilter,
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

export default FuelLogs;
