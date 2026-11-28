import React, { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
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
  MdCreditCard,
  MdArrowBack,
  MdHistory,
  MdAccountBalance,
  MdWarning,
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

/* =========================================================
   TABLE: company_cards

   id, card_name, card_type, bank_name, card_network,
   last_four, card_holder_name, expiry_month, expiry_year,
   credit_limit, status, remarks, created_at
========================================================= */

const emptyForm = {
  card_name: "",
  card_type: "credit",
  bank_name: "",
  card_network: "Visa",
  last_four: "",
  card_holder_name: "",
  expiry_month: "",
  expiry_year: "",
  credit_limit: "",
  status: "active",
  remarks: "",
};

const cardTypeOptions = [
  { value: "credit", label: "Credit Card" },
  { value: "debit", label: "Debit Card" },
];

const networkOptions = [
  { value: "Visa", label: "Visa" },
  { value: "Mastercard", label: "Mastercard" },
  { value: "RuPay", label: "RuPay" },
  { value: "Amex", label: "American Express" },
  { value: "Other", label: "Other" },
];

const statusOptions = [
  { value: "active", label: "Active" },
  { value: "inactive", label: "Inactive" },
  { value: "blocked", label: "Blocked" },
  { value: "expired", label: "Expired" },
];

const monthOptions = Array.from({ length: 12 }, (_, i) => {
  const value = String(i + 1).padStart(2, "0");
  return { value, label: value };
});

const currentYear = new Date().getFullYear();
const yearOptions = Array.from({ length: 16 }, (_, i) => {
  const value = String(currentYear + i);
  return { value, label: value };
});

const formatStatus = (value) =>
  String(value || "")
    .trim()
    .toLowerCase()
    .split(/[_\s]+/)
    .filter(Boolean)
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
    .join(" ") || "—";

const formatCardType = (value) => {
  const v = String(value || "").toLowerCase();
  if (v === "credit") return "Credit";
  if (v === "debit") return "Debit";
  return formatStatus(value);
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

const statusClass = (status) => {
  const value = String(status || "").toLowerCase();
  if (value === "active") return "border-green-200 bg-green-50 text-green-700";
  if (value === "blocked") return "border-red-200 bg-red-50 text-red-700";
  if (value === "expired") return "border-amber-200 bg-amber-50 text-amber-700";
  return "border-slate-200 bg-slate-100 text-slate-600";
};

const typeClass = (type) => {
  const value = String(type || "").toLowerCase();
  if (value === "credit") return "border-indigo-200 bg-indigo-50 text-indigo-700";
  if (value === "debit") return "border-teal-200 bg-teal-50 text-teal-700";
  return "border-slate-200 bg-slate-100 text-slate-600";
};

const maskCard = (lastFour) => {
  const digits = String(lastFour || "").replace(/\D/g, "").slice(-4);
  if (!digits) return "•••• ••••";
  return `•••• ${digits}`;
};

const CardVisual = ({ card, size = "md" }) => {
  const isCredit = String(card?.card_type || "").toLowerCase() === "credit";
  const height = size === "lg" ? "h-14 w-22" : "h-11 w-16";

  return (
    <div
      className={`
        ${height}
        relative flex shrink-0 flex-col justify-between overflow-hidden rounded-xl
        border border-white/20 p-2 text-white shadow-md
        ${
          isCredit
            ? "bg-gradient-to-br from-indigo-600 via-blue-600 to-violet-700"
            : "bg-gradient-to-br from-teal-600 via-emerald-600 to-cyan-700"
        }
      `}
      title={card?.card_name || "Card"}
    >
      <div className="text-[8px] font-bold uppercase tracking-wide opacity-90">
        {formatCardType(card?.card_type)}
      </div>
      <div className="text-[10px] font-semibold tracking-wider">
        {maskCard(card?.last_four)}
      </div>
    </div>
  );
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

const CompanyCards = () => {
  const navigate = useNavigate();
  const [rows, setRows] = useState([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [search, setSearch] = useState("");
  const [typeFilter, setTypeFilter] = useState("all");
  const [statusFilter, setStatusFilter] = useState("all");
  const [networkFilter, setNetworkFilter] = useState("all");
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
    const { data, error } = await supabase
      .from("company_cards")
      .select("*")
      .order("created_at", { ascending: false });

    if (error) throw error;
    setRows(data || []);
  };

  useEffect(() => {
    const load = async () => {
      try {
        setLoading(true);
        setErrorMessage("");
        await fetchAll();
      } catch (error) {
        console.error("COMPANY CARDS LOAD ERROR:", error);
        setErrorMessage(error?.message || "Unable to load company cards.");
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
      showSuccess("Company cards refreshed successfully.");
    } catch (error) {
      console.error("COMPANY CARDS REFRESH ERROR:", error);
      setErrorMessage(error?.message || "Unable to refresh company cards.");
    } finally {
      setLoading(false);
    }
  };

  const counts = useMemo(() => {
    const credit = rows.filter((row) => String(row.card_type || "").toLowerCase() === "credit").length;
    const debit = rows.filter((row) => String(row.card_type || "").toLowerCase() === "debit").length;
    const active = rows.filter((row) => String(row.status || "").toLowerCase() === "active").length;
    return { total: rows.length, credit, debit, active };
  }, [rows]);

  const filteredRows = useMemo(() => {
    const query = search.trim().toLowerCase();
    return rows.filter((row) => {
      const matchesSearch =
        !query ||
        [
          row.card_name,
          row.card_type,
          row.bank_name,
          row.card_network,
          row.last_four,
          row.card_holder_name,
          row.status,
          row.remarks,
        ].some((value) => String(value || "").toLowerCase().includes(query));

      return (
        matchesSearch &&
        (typeFilter === "all" ||
          String(row.card_type || "").toLowerCase() === typeFilter.toLowerCase()) &&
        (statusFilter === "all" ||
          String(row.status || "").toLowerCase() === statusFilter.toLowerCase()) &&
        (networkFilter === "all" ||
          String(row.card_network || "").toLowerCase() === networkFilter.toLowerCase())
      );
    });
  }, [rows, search, typeFilter, statusFilter, networkFilter]);

  const totalPages = Math.max(1, Math.ceil(filteredRows.length / rowsPerPage));
  const safeCurrentPage = Math.min(currentPage, totalPages);
  const startIndex = (safeCurrentPage - 1) * rowsPerPage;
  const displayedRows = filteredRows.slice(startIndex, startIndex + rowsPerPage);

  useEffect(() => {
    setCurrentPage(1);
  }, [search, typeFilter, statusFilter, networkFilter, rowsPerPage]);

  const clearFilters = () => {
    setSearch("");
    setTypeFilter("all");
    setStatusFilter("all");
    setNetworkFilter("all");
  };

  const hasActiveFilters =
    search || typeFilter !== "all" || statusFilter !== "all" || networkFilter !== "all";

  const handleOpenAdd = () => {
    setSelected(null);
    setForm({ ...emptyForm });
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
      card_name: row.card_name || "",
      card_type: row.card_type || "credit",
      bank_name: row.bank_name || "",
      card_network: row.card_network || "Visa",
      last_four: row.last_four || "",
      card_holder_name: row.card_holder_name || "",
      expiry_month: row.expiry_month ? String(row.expiry_month).padStart(2, "0") : "",
      expiry_year: row.expiry_year ? String(row.expiry_year) : "",
      credit_limit: row.credit_limit ?? "",
      status: row.status || "active",
      remarks: row.remarks || "",
    });
    setErrorMessage("");
    setShowViewModal(false);
    setShowEditModal(true);
  };

  const buildPayload = (currentForm = form) => ({
    card_name: String(currentForm.card_name || "").trim() || null,
    card_type: currentForm.card_type || "credit",
    bank_name: String(currentForm.bank_name || "").trim() || null,
    card_network: currentForm.card_network || null,
    last_four: String(currentForm.last_four || "").replace(/\D/g, "").slice(-4) || null,
    card_holder_name: String(currentForm.card_holder_name || "").trim() || null,
    expiry_month: currentForm.expiry_month
      ? Number(currentForm.expiry_month)
      : null,
    expiry_year: currentForm.expiry_year ? Number(currentForm.expiry_year) : null,
    credit_limit:
      currentForm.credit_limit === "" ? null : Number(currentForm.credit_limit),
    status: currentForm.status || "active",
    remarks: String(currentForm.remarks || "").trim() || null,
  });

  const validateForm = (currentForm = form) => {
    if (!String(currentForm.card_name || "").trim()) {
      return "Please enter a card name / label.";
    }
    if (!currentForm.card_type) return "Please select credit or debit.";
    const lastFour = String(currentForm.last_four || "").replace(/\D/g, "");
    if (lastFour && lastFour.length !== 4) {
      return "Last 4 digits must be exactly 4 numbers.";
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
        .from("company_cards")
        .insert([buildPayload(currentForm)])
        .select("id")
        .single();

      if (error) throw error;

      setShowAddModal(false);
      setForm(emptyForm);
      await fetchAll();
      showSuccess("Company card added successfully.");
    } catch (error) {
      console.error("ADD COMPANY CARD ERROR:", error);
      setErrorMessage(error?.message || "Unable to add company card.");
    } finally {
      setSaving(false);
    }
  };

  const handleUpdate = async (submittedForm = form) => {
    const currentForm = submittedForm?.target ? form : submittedForm || form;
    if (!selected?.id) {
      setErrorMessage("Card ID is missing.");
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
        .from("company_cards")
        .update(buildPayload(currentForm))
        .eq("id", selected.id);

      if (error) throw error;

      setShowEditModal(false);
      setSelected(null);
      setForm(emptyForm);
      await fetchAll();
      showSuccess("Company card updated successfully.");
    } catch (error) {
      console.error("UPDATE COMPANY CARD ERROR:", error);
      setErrorMessage(error?.message || "Unable to update company card.");
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!selected?.id) {
      setErrorMessage("Card ID is missing.");
      return;
    }

    try {
      setSaving(true);
      setErrorMessage("");

      const { error } = await supabase
        .from("company_cards")
        .delete()
        .eq("id", selected.id);

      if (error) throw error;

      setRows((previous) => previous.filter((row) => row.id !== selected.id));
      setShowDeleteModal(false);
      setSelected(null);
      showSuccess("Company card deleted successfully.");
    } catch (error) {
      console.error("DELETE COMPANY CARD ERROR:", error);
      setErrorMessage(error?.message || "Unable to delete company card.");
    } finally {
      setSaving(false);
    }
  };

  const getFormFields = () => [
    {
      name: "card_name",
      label: "Card Name / Label",
      placeholder: "e.g. Fleet HDFC Credit",
      required: true,
    },
    {
      name: "card_type",
      label: "Card Type",
      type: "select",
      options: cardTypeOptions,
      placeholder: "Select type",
      required: true,
    },
    {
      name: "bank_name",
      label: "Bank Name",
      placeholder: "e.g. HDFC Bank",
    },
    {
      name: "card_network",
      label: "Network",
      type: "select",
      options: networkOptions,
      placeholder: "Select network",
    },
    {
      name: "last_four",
      label: "Last 4 Digits",
      placeholder: "1234",
    },
    {
      name: "card_holder_name",
      label: "Card Holder Name",
      placeholder: "Name on card",
    },
    {
      name: "expiry_month",
      label: "Expiry Month",
      type: "select",
      options: monthOptions,
      placeholder: "MM",
    },
    {
      name: "expiry_year",
      label: "Expiry Year",
      type: "select",
      options: yearOptions,
      placeholder: "YYYY",
    },
    {
      name: "credit_limit",
      label: "Credit Limit (for credit cards)",
      type: "number",
      placeholder: "e.g. 200000",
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
      placeholder: "Notes (who holds the card, usage, etc.)",
      rows: 3,
    },
  ];

  const getViewFields = (row) => [
    { name: "card_name", label: "Card Name" },
    {
      name: "card_type",
      label: "Card Type",
      format: (value) => formatCardType(value),
    },
    { name: "bank_name", label: "Bank" },
    { name: "card_network", label: "Network" },
    {
      name: "last_four",
      label: "Card Number",
      format: (value) => maskCard(value),
    },
    { name: "card_holder_name", label: "Card Holder" },
    {
      name: "expiry_month",
      label: "Expiry",
      format: () => {
        if (!row?.expiry_month && !row?.expiry_year) return "—";
        const mm = String(row?.expiry_month || "").padStart(2, "0");
        return `${mm}/${row?.expiry_year || "—"}`;
      },
    },
    {
      name: "credit_limit",
      label: "Credit Limit",
      format: (value) => (value != null ? formatCurrency(value) : "—"),
    },
    {
      name: "status",
      label: "Status",
      format: (value) => formatStatus(value),
    },
    { name: "remarks", label: "Remarks" },
  ];

  const getFilterFields = () => [
    {
      name: "type",
      label: "Card Type",
      type: "select",
      placeholder: "All types",
      options: [
        { label: "All types", value: "" },
        ...cardTypeOptions.map((item) => ({ label: item.label, value: item.value })),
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
      name: "network",
      label: "Network",
      type: "select",
      placeholder: "All networks",
      options: [
        { label: "All networks", value: "" },
        ...networkOptions.map((item) => ({ label: item.label, value: item.value })),
      ],
    },
  ];

  return (
    <div className="min-h-full bg-[#eef3f8] p-4 sm:p-5 lg:p-6">
      <ModuleHeader
        icon={<MdCreditCard size={27} />}
        title="Company Cards"
        description="Manage company credit and debit cards for fleet payments"
        actions={
          <>
            <button
              type="button"
              onClick={() => navigate("/master-data")}
              className="
                group
                flex shrink-0 items-center justify-center gap-2
                rounded-2xl
                bg-gradient-to-r from-[#1769ff] to-[#0757e8]
                px-5 py-3.5
                text-sm font-bold text-white
                shadow-lg shadow-blue-200
                transition-all duration-300
                hover:-translate-y-1
                hover:shadow-xl
                active:scale-95
              "
            >
              <MdArrowBack
                size={22}
                className="transition-transform duration-300 group-hover:-translate-x-0.5"
              />
              <span>Back</span>
            </button>

            <button
              type="button"
              onClick={handleOpenAdd}
              className="
                group
                flex shrink-0 items-center justify-center gap-2
                rounded-2xl
                bg-gradient-to-r from-[#1769ff] to-[#0757e8]
                px-5 py-3.5
                text-sm font-bold text-white
                shadow-lg shadow-blue-200
                transition-all duration-300
                hover:-translate-y-1
                hover:shadow-xl
                active:scale-95
              "
            >
              <MdAdd
                size={22}
                className="transition-transform duration-300 group-hover:rotate-90"
              />
              <span>Add Card</span>
            </button>
          </>
        }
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
          title="Total Cards"
          value={counts.total}
          subtitle="All company cards"
          icon={MdHistory}
          iconClass="bg-blue-50 text-blue-600"
          onClick={clearFilters}
        />
        <DashboardCard
          title="Credit Cards"
          value={counts.credit}
          subtitle="Company credit cards"
          icon={MdCreditCard}
          iconClass="bg-indigo-50 text-indigo-600"
          onClick={() => setTypeFilter("credit")}
        />
        <DashboardCard
          title="Debit Cards"
          value={counts.debit}
          subtitle="Company debit cards"
          icon={MdAccountBalance}
          iconClass="bg-teal-50 text-teal-600"
          onClick={() => setTypeFilter("debit")}
        />
        <DashboardCard
          title="Active"
          value={counts.active}
          subtitle="Currently usable"
          icon={MdCheckCircle}
          iconClass="bg-green-50 text-green-600"
          onClick={() => setStatusFilter("active")}
        />
      </div>

      <div className="overflow-visible">
        <ModuleToolbar
          searchValue={search}
          onSearchChange={setSearch}
          searchPlaceholder="Search card, bank, holder, last 4..."
          showFilter={false}
          onRefresh={refreshAll}
        >
          <div className="relative">
            <button
              type="button"
              onClick={() => setShowFilterPopup(true)}
              title="Filter cards"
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
            {typeFilter !== "all" && (
              <span className="rounded-full bg-indigo-50 px-3 py-1 text-xs font-semibold text-indigo-600">
                Type
              </span>
            )}
            {statusFilter !== "all" && (
              <span className="rounded-full bg-amber-50 px-3 py-1 text-xs font-semibold text-amber-600">
                Status
              </span>
            )}
            {networkFilter !== "all" && (
              <span className="rounded-full bg-blue-50 px-3 py-1 text-xs font-semibold text-blue-600">
                Network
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
                  <th className="w-[18%] px-3 py-4 sm:px-4">Card</th>
                  <th className="w-[10%] px-3 py-4 sm:px-4">Type</th>
                  <th className="w-[14%] px-3 py-4 sm:px-4">Bank</th>
                  <th className="w-[11%] px-3 py-4 sm:px-4">Network</th>
                  <th className="w-[12%] px-3 py-4 sm:px-4">Number</th>
                  <th className="w-[12%] px-3 py-4 sm:px-4">Holder</th>
                  <th className="w-[10%] px-3 py-4 sm:px-4">Status</th>
                  <th className="w-[13%] px-2 py-4 text-center sm:px-4">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {loading ? (
                  <tr>
                    <td colSpan="8" className="px-5 py-20 text-center">
                      <div className="mx-auto h-10 w-10 animate-spin rounded-full border-4 border-blue-100 border-t-blue-600" />
                      <p className="mt-4 text-sm font-medium text-slate-500">
                        Loading company cards...
                      </p>
                    </td>
                  </tr>
                ) : displayedRows.length === 0 ? (
                  <tr>
                    <td colSpan="8" className="px-5 py-20 text-center">
                      <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-slate-100 text-slate-400">
                        <MdCreditCard size={32} />
                      </div>
                      <p className="mt-4 font-semibold text-slate-700">No cards found</p>
                      <p className="mt-1 text-sm text-slate-400">
                        Add a company credit or debit card to get started.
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
                      <td className="overflow-hidden px-3 py-4 sm:px-4">
                        <div className="flex min-w-0 items-center gap-3">
                          <CardVisual card={row} />
                          <div className="min-w-0">
                            <p className="truncate text-xs font-bold text-[#0d1b3e] group-hover:text-blue-700 sm:text-sm">
                              {row.card_name || "—"}
                            </p>
                            <p className="truncate text-[10px] text-slate-400 sm:text-xs">
                              {row.expiry_month && row.expiry_year
                                ? `Exp ${String(row.expiry_month).padStart(2, "0")}/${row.expiry_year}`
                                : "No expiry set"}
                            </p>
                          </div>
                        </div>
                      </td>
                      <td className="px-3 py-4 sm:px-4">
                        <span
                          className={`inline-flex rounded-full border px-2.5 py-1 text-[11px] font-semibold ${typeClass(
                            row.card_type
                          )}`}
                        >
                          {formatCardType(row.card_type)}
                        </span>
                      </td>
                      <td className="truncate px-3 py-4 text-sm text-slate-700 sm:px-4">
                        {row.bank_name || "—"}
                      </td>
                      <td className="truncate px-3 py-4 text-sm text-slate-600 sm:px-4">
                        {row.card_network || "—"}
                      </td>
                      <td className="truncate px-3 py-4 text-sm font-semibold tracking-wide text-slate-700 sm:px-4">
                        {maskCard(row.last_four)}
                      </td>
                      <td className="truncate px-3 py-4 text-sm text-slate-600 sm:px-4">
                        {row.card_holder_name || "—"}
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
        title="View Company Card"
        description="Card details"
        entityName="Company Card"
        entity={selected || {}}
        avatar={selected ? <CardVisual card={selected} size="lg" /> : null}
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
        title="Add Company Card"
        description="Add a company credit or debit card"
        entityName="Company Card"
        initialData={form}
        loading={saving}
        avatar={<MdCreditCard size={25} />}
        fields={getFormFields()}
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
        title="Edit Company Card"
        description="Update company card details"
        entityName="Company Card"
        initialData={form}
        loading={saving}
        avatar={selected ? <CardVisual card={selected} size="lg" /> : null}
        fields={getFormFields()}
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
        entityName="Company Card"
        title="Delete Company Card"
        description="This will permanently remove the company card from master data."
        entity={selected || {}}
        loading={saving}
        avatar={selected ? <CardVisual card={selected} size="lg" /> : null}
      />

      <CommonFilterForm
        isOpen={showFilterPopup}
        onClose={() => setShowFilterPopup(false)}
        onApply={(values) => {
          setTypeFilter(values.type || "all");
          setStatusFilter(values.status || "all");
          setNetworkFilter(values.network || "all");
          setShowFilterPopup(false);
        }}
        onClear={() => {
          clearFilters();
          setShowFilterPopup(false);
        }}
        moduleLabel="COMPANY CARDS"
        title="Filter Company Cards"
        fields={getFilterFields()}
        initialValues={{
          type: typeFilter === "all" ? "" : typeFilter,
          status: statusFilter === "all" ? "" : statusFilter,
          network: networkFilter === "all" ? "" : networkFilter,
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

export default CompanyCards;
