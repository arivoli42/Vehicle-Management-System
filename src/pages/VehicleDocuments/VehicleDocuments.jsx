import React, {
  useEffect,
  useMemo,
  useState,
} from "react";

import {
  MdSearch,
  MdFilterList,
  MdViewList,
  MdFolder,
  MdClose,
  MdEdit,
  MdDelete,
  MdVisibility,
  MdAdd,
  MdCheckCircle,
  MdError,
  MdWarning,
  MdCalendarToday,
  MdDescription,
  MdExpandMore,
  MdUploadFile,
  MdOpenInNew,
  MdFileDownload,
  MdEventBusy,
  MdEventAvailable,
  MdAllInbox,
  MdArrowBack,
  MdChevronRight,
  MdDirectionsCar,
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


/* =========================================================
   FORM OPTIONS
========================================================= */

const emptyDocumentForm = {
  vehicle_id: "",
  document_type: "",
  document_name: "",
  issue_date: "",
  expiry_date: "",
  remarks: "",
};

const documentTypeOptions = [
  { value: "registration certificate", label: "Registration Certificate (RC)" },
  { value: "insurance copy", label: "Insurance Copy" },
  { value: "fitness certificate", label: "Fitness Certificate" },
  { value: "pollution certificate", label: "Pollution Certificate (PUC)" },
  { value: "permit", label: "Permit" },
  { value: "national permit", label: "National Permit" },
  { value: "road tax receipt", label: "Road Tax Receipt" },
  { value: "others", label: "Others" },
];

const documentStatusOptions = [
  "expired",
  "expiring_soon",
  "valid",
  "no_expiry",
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


const normalizeDateOnly = (date) => {
  const year = date.getFullYear();

  const month = String(date.getMonth() + 1).padStart(2, "0");

  const day = String(date.getDate()).padStart(2, "0");

  return `${year}-${month}-${day}`;
};


const getToday = () => normalizeDateOnly(new Date());


/* =========================================================
   DOCUMENT EXPIRY STATUS
   (derived from expiry_date — documents get a longer,
   30-day "expiring soon" runway since renewals like
   RC/insurance/permit take longer to process than a
   routine vehicle service)
========================================================= */

const getDocumentStatus = (document) => {
  if (!document?.expiry_date) {
    return "no_expiry";
  }

  const today = new Date(getToday());
  const expiryDate = new Date(document.expiry_date);

  if (Number.isNaN(expiryDate.getTime())) {
    return "no_expiry";
  }

  const diffDays = Math.round(
    (expiryDate.getTime() - today.getTime()) / (1000 * 60 * 60 * 24)
  );

  if (diffDays < 0) return "expired";
  if (diffDays <= 30) return "expiring_soon";
  return "valid";
};


const getDocumentStatusClass = (status) => {
  switch (status) {
    case "expired":
      return "bg-red-50 text-red-700 border border-red-200";

    case "expiring_soon":
      return "bg-yellow-50 text-yellow-700 border border-yellow-200";

    case "valid":
      return "bg-green-50 text-green-700 border border-green-200";

    default:
      return "bg-slate-100 text-slate-600 border border-slate-200";
  }
};


const getDocumentStatusDot = (status) => {
  switch (status) {
    case "expired":
      return "bg-red-500";

    case "expiring_soon":
      return "bg-yellow-500";

    case "valid":
      return "bg-green-500";

    default:
      return "bg-slate-400";
  }
};


/* =========================================================
   FILE UPLOAD HELPERS
========================================================= */

const BUCKET = "vehicle-documents";


const validateDocumentFile = (file) => {
  if (!file) {
    return "";
  }

  const allowedTypes = [
    "image/jpeg",
    "image/png",
    "image/webp",
    "image/gif",
    "application/pdf",
  ];

  if (!allowedTypes.includes(file.type)) {
    return "Document must be JPG, PNG, WEBP, GIF or PDF.";
  }

  const maxSize = 10 * 1024 * 1024;

  if (file.size > maxSize) {
    return "Document file must be 10 MB or smaller.";
  }

  return "";
};


const getStorageFileName = (file, documentId) => {
  const originalName = file?.name || "document";

  const extension = originalName.includes(".")
    ? originalName.split(".").pop().toLowerCase()
    : "jpg";

  const cleanName = originalName
    .replace(/\.[^/.]+$/, "")
    .replace(/[^a-zA-Z0-9_-]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 60);

  return `vehicle-document/${documentId}-${Date.now()}-${cleanName || "document"}.${extension}`;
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
        <p className="text-sm font-medium text-slate-500">{title}</p>

        <p className="mt-2 text-3xl font-bold tracking-tight text-[#0d1b3e]">
          {value}
        </p>

        <p className="mt-1 text-xs text-slate-400">{subtitle}</p>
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
   DOCUMENT FILE UPLOAD (used inside the Add form via
   renderPreview, and inside the dedicated Edit File panel —
   CommonEditForm does not support renderPreview, so Edit
   uses its own floating panel instead)
========================================================= */

const DocumentFileUpload = ({
  documentFile,
  existingFileUrl,
  onFileChange,
  onRemoveFile,
  saving = false,
}) => (
  <div className="space-y-4">
    <div>
      <p className="mb-2 text-sm font-semibold text-slate-700">
        Document file (scan / photo / PDF)
      </p>

      <div className="rounded-2xl border border-dashed border-slate-300 bg-slate-50 p-4">
        {documentFile || existingFileUrl ? (
          <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex min-w-0 items-center gap-3">
              <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-blue-50 text-blue-600">
                <MdDescription size={25} />
              </div>

              <div className="min-w-0">
                <p className="truncate text-sm font-semibold text-slate-700">
                  {documentFile?.name || "Existing document"}
                </p>
                <p className="text-xs text-slate-400">
                  {documentFile
                    ? `${(documentFile.size / 1024 / 1024).toFixed(2)} MB`
                    : "Stored in Supabase Storage"}
                </p>
              </div>
            </div>

            <div className="flex shrink-0 gap-2">
              {existingFileUrl && !documentFile && (
                <a
                  href={existingFileUrl}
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
                <input
                  type="file"
                  accept="image/*,.pdf"
                  onChange={onFileChange}
                  className="hidden"
                />
              </label>

              <button
                type="button"
                onClick={onRemoveFile}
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
            <p className="text-sm font-semibold text-slate-700">
              Upload vehicle document
            </p>
            <p className="mt-1 text-xs text-slate-400">
              JPG, PNG, WEBP, GIF or PDF • maximum 10 MB
            </p>
            <input
              type="file"
              accept="image/*,.pdf"
              onChange={onFileChange}
              className="hidden"
            />
          </label>
        )}
      </div>
    </div>
  </div>
);


/* =========================================================
   VEHICLE DOCUMENTS PAGE
========================================================= */

const VehicleDocuments = () => {
  const [documents, setDocuments] = useState([]);
  const [vehicles, setVehicles] = useState([]);

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  /* -------- STEP 1: VEHICLE PICKER -------- */

  const [selectedVehicle, setSelectedVehicle] = useState(null);
  const [vehicleSearch, setVehicleSearch] = useState("");

  /* -------- STEP 2: DOCUMENTS FOR SELECTED VEHICLE -------- */

  const [search, setSearch] = useState("");

  const [typeFilter, setTypeFilter] = useState("all");
  const [statusFilter, setStatusFilter] = useState("all");

  const [showFilterForm, setShowFilterForm] = useState(false);

  const [rowsPerPage, setRowsPerPage] = useState(10);
  const [currentPage, setCurrentPage] = useState(1);

  const [selectedDocument, setSelectedDocument] = useState(null);

  const [showViewModal, setShowViewModal] = useState(false);
  const [showEditModal, setShowEditModal] = useState(false);
  const [showAddModal, setShowAddModal] = useState(false);
  const [showDeleteModal, setShowDeleteModal] = useState(false);

  const [documentForm, setDocumentForm] = useState(emptyDocumentForm);

  const [documentFile, setDocumentFile] = useState(null);
  const [fileRemoved, setFileRemoved] = useState(false);
  const [showFileViewModal, setShowFileViewModal] = useState(false);
  const [showEditFilePanel, setShowEditFilePanel] = useState(false);
  const [downloadingDocumentId, setDownloadingDocumentId] = useState(null);

  const [errorMessage, setErrorMessage] = useState("");
  const [successMessage, setSuccessMessage] = useState("");


  /* =======================================================
     FETCH ALL DATA
  ======================================================= */

  const fetchAll = async () => {
    try {
      setLoading(true);
      setErrorMessage("");

      const [documentsResponse, vehiclesResponse] = await Promise.all([
        supabase
          .from("vehicle_documents")
          .select(`
            *,
            vehicle:vehicle_id (
              id,
              vehicle_number,
              vehicle_name,
              brand,
              vehicle_type,
              status
            )
          `)
          .order("expiry_date", { ascending: true }),

        supabase
          .from("vehicle")
          .select("*")
          .order("vehicle_number", { ascending: true }),
      ]);

      if (documentsResponse.error) {
        throw documentsResponse.error;
      }

      if (vehiclesResponse.error) {
        throw vehiclesResponse.error;
      }

      setDocuments(documentsResponse.data || []);
      setVehicles(vehiclesResponse.data || []);
    } catch (error) {
      console.error("SUPABASE VEHICLE DOCUMENTS ERROR:", error);

      setErrorMessage(
        error?.message || "Unable to load vehicle documents."
      );
    } finally {
      setLoading(false);
    }
  };


  useEffect(() => {
    fetchAll();
  }, []);


  /* =======================================================
     PER-VEHICLE DOCUMENT STATS (for the vehicle picker cards)
  ======================================================= */

  const vehicleStatsById = useMemo(() => {
    const stats = {};

    documents.forEach((document) => {
      const id = String(document.vehicle_id || "");
      if (!id) return;

      if (!stats[id]) {
        stats[id] = { total: 0, expired: 0, expiringSoon: 0 };
      }

      stats[id].total += 1;

      const status = getDocumentStatus(document);

      if (status === "expired") stats[id].expired += 1;
      else if (status === "expiring_soon") stats[id].expiringSoon += 1;
    });

    return stats;
  }, [documents]);


  const filteredVehicles = useMemo(() => {
    const searchValue = vehicleSearch.toLowerCase().trim();

    if (!searchValue) return vehicles;

    return vehicles.filter((vehicle) =>
      String(vehicle.vehicle_number || "").toLowerCase().includes(searchValue) ||
      String(vehicle.vehicle_name || "").toLowerCase().includes(searchValue) ||
      String(vehicle.brand || "").toLowerCase().includes(searchValue) ||
      String(vehicle.vehicle_type || "").toLowerCase().includes(searchValue)
    );
  }, [vehicles, vehicleSearch]);


  /* =======================================================
     DOCUMENTS SCOPED TO THE SELECTED VEHICLE
  ======================================================= */

  const vehicleDocuments = useMemo(() => {
    if (!selectedVehicle) return [];

    return documents.filter(
      (document) => String(document.vehicle_id) === String(selectedVehicle.id)
    );
  }, [documents, selectedVehicle]);


  const dashboardCounts = useMemo(() => {
    let expired = 0;
    let expiringSoon = 0;
    let valid = 0;

    vehicleDocuments.forEach((document) => {
      const status = getDocumentStatus(document);

      if (status === "expired") expired += 1;
      else if (status === "expiring_soon") expiringSoon += 1;
      else if (status === "valid") valid += 1;
    });

    return {
      total: vehicleDocuments.length,
      expired,
      expiringSoon,
      valid,
    };
  }, [vehicleDocuments]);


  /* =======================================================
     SEARCH + FILTER (within the selected vehicle)
  ======================================================= */

  const filteredDocuments = useMemo(() => {
    const searchValue = search.toLowerCase().trim();

    return vehicleDocuments.filter((document) => {
      const matchesSearch =
        !searchValue ||
        String(document.document_type || "").toLowerCase().includes(searchValue) ||
        String(document.document_name || "").toLowerCase().includes(searchValue) ||
        String(document.remarks || "").toLowerCase().includes(searchValue);

      const matchesType =
        typeFilter === "all" ||
        normalizeStatus(document.document_type) === normalizeStatus(typeFilter);

      const matchesStatus =
        statusFilter === "all" ||
        getDocumentStatus(document) === statusFilter;

      return matchesSearch && matchesType && matchesStatus;
    });
  }, [vehicleDocuments, search, typeFilter, statusFilter]);


  const totalPages = Math.max(
    1,
    Math.ceil(filteredDocuments.length / rowsPerPage)
  );

  const safeCurrentPage = Math.min(currentPage, totalPages);

  const startIndex = (safeCurrentPage - 1) * rowsPerPage;

  const displayedDocuments = filteredDocuments.slice(
    startIndex,
    startIndex + rowsPerPage
  );


  useEffect(() => {
    setCurrentPage(1);
  }, [search, typeFilter, statusFilter, rowsPerPage, selectedVehicle]);


  /* =======================================================
     SUCCESS MESSAGE
  ======================================================= */

  const showSuccess = (message) => {
    setSuccessMessage(message);

    window.setTimeout(() => {
      setSuccessMessage("");
    }, 3000);
  };


  /* =======================================================
     VEHICLE SELECTION
  ======================================================= */

  const openVehicleDocuments = (vehicle) => {
    setSelectedVehicle(vehicle);
    setSearch("");
    setTypeFilter("all");
    setStatusFilter("all");
    setCurrentPage(1);
    setErrorMessage("");
  };


  const backToVehicles = () => {
    setSelectedVehicle(null);
    setSearch("");
    setTypeFilter("all");
    setStatusFilter("all");
    setErrorMessage("");
  };


  /* =======================================================
     FILE CHANGE / REMOVE
  ======================================================= */

  const handleFileChange = (event) => {
    const file = event.target.files?.[0] || null;

    event.target.value = "";

    const validationError = validateDocumentFile(file);

    if (validationError) {
      setErrorMessage(validationError);
      return;
    }

    setDocumentFile(file);
    setFileRemoved(false);
    setErrorMessage("");
  };


  const handleRemoveFile = () => {
    setDocumentFile(null);
    setFileRemoved(true);
  };


  /* =======================================================
     STORAGE UPLOAD / DELETE
  ======================================================= */

  const uploadDocumentFile = async (documentId, file) => {
    if (!file) {
      return null;
    }

    const path = getStorageFileName(file, documentId);

    const { error: uploadError } = await supabase.storage
      .from(BUCKET)
      .upload(path, file, {
        cacheControl: "3600",
        upsert: false,
        contentType: file.type || undefined,
      });

    if (uploadError) {
      throw uploadError;
    }

    const { data: publicData } = supabase.storage
      .from(BUCKET)
      .getPublicUrl(path);

    if (!publicData?.publicUrl) {
      await supabase.storage.from(BUCKET).remove([path]);
      throw new Error("Unable to generate document URL.");
    }

    return {
      path,
      url: publicData.publicUrl,
    };
  };


  const removeStorageFile = async (path) => {
    if (!path) {
      return;
    }

    const { error } = await supabase.storage.from(BUCKET).remove([path]);

    if (error) {
      throw error;
    }
  };


  /* =======================================================
     FILE VIEW
  ======================================================= */

  const handleFileView = (document) => {
    setSelectedDocument(document);
    setShowFileViewModal(true);
  };


  const handleFileDownload = async (document) => {
    if (!document?.file_url) {
      return;
    }

    try {
      setDownloadingDocumentId(document.id);
      setErrorMessage("");

      const response = await fetch(document.file_url);

      if (!response.ok) {
        throw new Error("Unable to fetch the document file.");
      }

      const blob = await response.blob();

      const extensionMatch = document.file_url.split("?")[0].match(/\.([a-zA-Z0-9]+)$/);
      const extension = extensionMatch ? extensionMatch[1] : "jpg";

      const vehicleNumber = document.vehicle?.vehicle_number || selectedVehicle?.vehicle_number || "vehicle";
      const documentTypeSlug = String(document.document_type || "document")
        .trim()
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, "-")
        .replace(/^-+|-+$/g, "");

      const fileName = `${vehicleNumber}-${documentTypeSlug || "document"}.${extension}`;

      const blobUrl = window.URL.createObjectURL(blob);

      const link = window.document.createElement("a");
      link.href = blobUrl;
      link.download = fileName;
      window.document.body.appendChild(link);
      link.click();
      window.document.body.removeChild(link);

      window.URL.revokeObjectURL(blobUrl);
    } catch (error) {
      console.error("DOCUMENT FILE DOWNLOAD ERROR:", error);
      setErrorMessage(error?.message || "Unable to download the document file.");
    } finally {
      setDownloadingDocumentId(null);
    }
  };


  /* =======================================================
     OPEN ADD (vehicle is already known — no picker needed)
  ======================================================= */

  const openAddModal = () => {
    if (!selectedVehicle) return;

    setDocumentForm({
      ...emptyDocumentForm,
      vehicle_id: selectedVehicle.id,
      issue_date: getToday(),
    });

    setSelectedDocument(null);
    setDocumentFile(null);
    setFileRemoved(false);
    setErrorMessage("");
    setShowAddModal(true);
  };


  /* =======================================================
     EDIT
  ======================================================= */

  const handleEdit = (document) => {
    setSelectedDocument(document);

    setDocumentForm({
      vehicle_id: document.vehicle_id || "",
      document_type: document.document_type || "",
      document_name: document.document_name || "",
      issue_date: document.issue_date || "",
      expiry_date: document.expiry_date || "",
      remarks: document.remarks || "",
    });

    setDocumentFile(null);
    setFileRemoved(false);
    setShowEditFilePanel(false);

    setErrorMessage("");
    setShowEditModal(true);
  };


  /* =======================================================
     ADD VEHICLE DOCUMENT
  ======================================================= */

  const handleAddDocument = async (currentForm) => {
    if (!currentForm.vehicle_id) {
      setErrorMessage("Please select a vehicle.");
      return;
    }

    if (!currentForm.document_type) {
      setErrorMessage("Please select a document type.");
      return;
    }

    let createdId = null;
    let uploadedPath = null;

    try {
      setSaving(true);
      setErrorMessage("");

      const payload = {
        vehicle_id: currentForm.vehicle_id,

        document_type: String(currentForm.document_type || "").trim() || null,

        document_name: currentForm.document_name.trim() || null,

        issue_date: currentForm.issue_date || null,

        expiry_date: currentForm.expiry_date || null,

        remarks: currentForm.remarks.trim() || null,
      };

      const { data, error } = await supabase
        .from("vehicle_documents")
        .insert([payload])
        .select(`
          *,
          vehicle:vehicle_id (
            id,
            vehicle_number,
            vehicle_name,
            brand,
            vehicle_type,
            status
          )
        `)
        .single();

      if (error) {
        throw error;
      }

      createdId = data.id;
      let finalRecord = data;

      if (documentFile) {
        const uploaded = await uploadDocumentFile(createdId, documentFile);
        uploadedPath = uploaded.path;

        const { data: updated, error: fileUpdateError } = await supabase
          .from("vehicle_documents")
          .update({
            file_url: uploaded.url,
            file_path: uploaded.path,
          })
          .eq("id", createdId)
          .select(`
            *,
            vehicle:vehicle_id (
              id,
              vehicle_number,
              vehicle_name,
              brand,
              vehicle_type,
              status
            )
          `)
          .single();

        if (fileUpdateError) {
          throw fileUpdateError;
        }

        finalRecord = updated;
      }

      setDocuments((previous) => [finalRecord, ...previous]);

      setShowAddModal(false);
      setDocumentForm(emptyDocumentForm);
      setDocumentFile(null);
      setFileRemoved(false);

      showSuccess("Vehicle document added successfully.");
    } catch (error) {
      console.error("ADD VEHICLE DOCUMENT ERROR:", error);

      if (uploadedPath) {
        try {
          await removeStorageFile(uploadedPath);
        } catch (cleanupError) {
          console.error("DOCUMENT FILE CLEANUP ERROR:", cleanupError);
        }
      }

      if (createdId) {
        try {
          await supabase.from("vehicle_documents").delete().eq("id", createdId);
        } catch (rollbackError) {
          console.error("VEHICLE DOCUMENT ROLLBACK ERROR:", rollbackError);
        }
      }

      setErrorMessage(
        error?.message || "Unable to add vehicle document."
      );
    } finally {
      setSaving(false);
    }
  };


  /* =======================================================
     UPDATE VEHICLE DOCUMENT
  ======================================================= */

  const handleUpdateDocument = async (currentForm) => {
    if (!selectedDocument?.id) {
      setErrorMessage("Document ID is missing.");
      return;
    }

    if (!currentForm.vehicle_id) {
      setErrorMessage("Please select a vehicle.");
      return;
    }

    if (!currentForm.document_type) {
      setErrorMessage("Please select a document type.");
      return;
    }

    let newUploaded = null;

    const oldPath = selectedDocument.file_path || null;

    try {
      setSaving(true);
      setErrorMessage("");

      if (documentFile) {
        newUploaded = await uploadDocumentFile(selectedDocument.id, documentFile);
      }

      const fileFields = documentFile
        ? {
            file_url: newUploaded.url,
            file_path: newUploaded.path,
          }
        : fileRemoved
        ? {
            file_url: null,
            file_path: null,
          }
        : {};

      const payload = {
        vehicle_id: currentForm.vehicle_id,

        document_type: String(currentForm.document_type || "").trim() || null,

        document_name: currentForm.document_name.trim() || null,

        issue_date: currentForm.issue_date || null,

        expiry_date: currentForm.expiry_date || null,

        remarks: currentForm.remarks.trim() || null,

        ...fileFields,
      };

      const { data, error } = await supabase
        .from("vehicle_documents")
        .update(payload)
        .eq("id", selectedDocument.id)
        .select(`
          *,
          vehicle:vehicle_id (
            id,
            vehicle_number,
            vehicle_name,
            brand,
            vehicle_type,
            status
          )
        `)
        .single();

      if (error) {
        throw error;
      }

      if (
        (documentFile || fileRemoved) &&
        oldPath &&
        oldPath !== newUploaded?.path
      ) {
        try {
          await removeStorageFile(oldPath);
        } catch (storageError) {
          console.error("OLD DOCUMENT FILE DELETE ERROR:", storageError);
        }
      }

      setDocuments((previous) =>
        previous.map((document) =>
          document.id === selectedDocument.id ? data : document
        )
      );

      setShowEditModal(false);
      setSelectedDocument(null);
      setDocumentFile(null);
      setFileRemoved(false);
      setShowEditFilePanel(false);

      showSuccess("Vehicle document updated successfully.");
    } catch (error) {
      console.error("UPDATE VEHICLE DOCUMENT ERROR:", error);

      if (newUploaded?.path) {
        try {
          await removeStorageFile(newUploaded.path);
        } catch (cleanupError) {
          console.error("NEW DOCUMENT FILE CLEANUP ERROR:", cleanupError);
        }
      }

      setErrorMessage(
        error?.message || "Unable to update vehicle document."
      );
    } finally {
      setSaving(false);
    }
  };


  /* =======================================================
     DELETE VEHICLE DOCUMENT
  ======================================================= */

  const handleDeleteDocument = async () => {
    if (!selectedDocument?.id) {
      setErrorMessage("Document ID is missing.");
      return;
    }

    try {
      setSaving(true);
      setErrorMessage("");

      if (selectedDocument.file_path) {
        try {
          await removeStorageFile(selectedDocument.file_path);
        } catch (storageError) {
          console.error("DOCUMENT FILE DELETE ERROR:", storageError);
        }
      }

      const { error } = await supabase
        .from("vehicle_documents")
        .delete()
        .eq("id", selectedDocument.id);

      if (error) {
        throw error;
      }

      setDocuments((previous) =>
        previous.filter((document) => document.id !== selectedDocument.id)
      );

      setShowDeleteModal(false);
      setSelectedDocument(null);

      showSuccess("Vehicle document permanently deleted.");
    } catch (error) {
      console.error("DELETE VEHICLE DOCUMENT ERROR:", error);

      setErrorMessage(
        error?.message || "Unable to delete vehicle document."
      );
    } finally {
      setSaving(false);
    }
  };


  /* =======================================================
     FORM FIELDS
  ======================================================= */

  const vehicleSelectOptions = vehicles.map((vehicle) => ({
    value: vehicle.id,
    label: `${vehicle.vehicle_number || vehicle.vehicle_name || "Vehicle"}${
      vehicle.brand ? ` — ${vehicle.brand}` : ""
    }`,
  }));

  const getDocumentFormFields = (forAdd = false) => [
    ...(forAdd
      ? []
      : [
          {
            name: "vehicle_id",
            label: "Vehicle",
            type: "select",
            options: vehicleSelectOptions,
            placeholder: "Select vehicle",
            required: true,
            description: "Change this only if the document belongs to a different vehicle.",
          },
        ]),
    forAdd
      ? {
          name: "document_type",
          label: "Document Type",
          type: "searchable-select",
          options: documentTypeOptions,
          placeholder: "Search, select, or type a document type",
          allowCustomValue: true,
          required: true,
          description: "Pick a document type, or type your own.",
        }
      : {
          name: "document_type",
          label: "Document Type",
          placeholder: "Enter document type",
          required: true,
        },
    {
      name: "document_name",
      label: "Document Name / Reference",
      placeholder: "e.g. Comprehensive Insurance — HDFC Ergo",
    },
    {
      name: "issue_date",
      label: "Issue Date",
      type: "date",
    },
    {
      name: "expiry_date",
      label: "Expiry Date",
      type: "date",
      description: "Leave blank for documents that never expire.",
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


  const getDocumentViewFields = (selectedDocumentValue) => [
    {
      name: "vehicle_id",
      label: "Vehicle",
      format: () => {
        const vehicle = selectedDocumentValue?.vehicle;
        return vehicle
          ? `${vehicle.vehicle_number || "Vehicle"}${
              vehicle.vehicle_name ? ` — ${vehicle.vehicle_name}` : ""
            }`
          : "—";
      },
    },
    {
      name: "document_type",
      label: "Document Type",
      format: (value) => formatStatus(value),
    },
    { name: "document_name", label: "Document Name / Reference" },
    {
      name: "issue_date",
      label: "Issue Date",
      format: (value) => formatDate(value),
    },
    {
      name: "expiry_date",
      label: "Expiry Date",
      format: (value) => formatDate(value),
    },
    {
      name: "status",
      label: "Status",
      format: () => formatStatus(getDocumentStatus(selectedDocumentValue)),
    },
    { name: "remarks", label: "Remarks" },
  ];


  const getDocumentFilterFields = () => [
    {
      name: "type",
      label: "Document Type",
      type: "searchable-select",
      placeholder: "Type or select a document type",
      options: [
        { label: "All types", value: "" },
        ...documentTypeOptions,
      ],
    },
    {
      name: "status",
      label: "Status",
      type: "select",
      placeholder: "All statuses",
      options: [
        { label: "All statuses", value: "" },
        ...documentStatusOptions.map((status) => ({
          label: formatStatus(status),
          value: status,
        })),
      ],
    },
  ];


  const renderDocumentFileSection = () => (
    <DocumentFileUpload
      documentFile={documentFile}
      existingFileUrl={
        showEditModal && selectedDocument && !fileRemoved
          ? selectedDocument.file_url
          : null
      }
      onFileChange={handleFileChange}
      onRemoveFile={handleRemoveFile}
      saving={saving}
    />
  );


  /* =======================================================
     STEP 1 — VEHICLE PICKER VIEW
  ======================================================= */

  if (!selectedVehicle) {
    return (
      <div className="min-h-full bg-[#eef3f8] p-4 sm:p-5 lg:p-6">
        <ModuleHeader
          icon={<MdFolder size={27} />}
          title="Vehicle Documents"
          description="Select a vehicle to view and manage its documents"
        />

        {errorMessage && (
          <div className="mb-5 rounded-2xl border border-red-200 bg-red-50 px-5 py-4 text-sm text-red-700">
            <div className="flex items-start justify-between gap-4">
              <div className="flex gap-3">
                <MdError size={22} className="mt-0.5 shrink-0" />
                <div>
                  <strong className="font-semibold">Something went wrong</strong>
                  <p className="mt-1 break-words">{errorMessage}</p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setErrorMessage("")}
                className="shrink-0 text-lg font-bold text-red-400 transition hover:text-red-700"
              >
                <MdClose />
              </button>
            </div>
          </div>
        )}

        <div className="mt-6 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="relative w-full sm:max-w-sm">
            <MdSearch
              size={20}
              className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400"
            />
            <input
              type="text"
              value={vehicleSearch}
              onChange={(event) => setVehicleSearch(event.target.value)}
              placeholder="Search vehicles by number, name, brand..."
              className="h-11 w-full rounded-xl border border-slate-200 bg-white pl-10 pr-4 text-sm text-slate-700 outline-none transition-all focus:border-blue-400 focus:ring-2 focus:ring-blue-100"
            />
          </div>

          <p className="text-sm text-slate-500">
            <span className="font-semibold text-slate-700">
              {filteredVehicles.length}
            </span>{" "}
            vehicles
          </p>
        </div>

        <div className="mt-5">
          {loading ? (
            <div className="flex flex-col items-center py-24">
              <div className="relative h-14 w-14">
                <div className="absolute inset-0 rounded-full border-4 border-blue-100" />
                <div className="absolute inset-0 animate-spin rounded-full border-4 border-transparent border-t-blue-600" />
              </div>
              <p className="mt-5 text-sm text-slate-500">Loading vehicles...</p>
            </div>
          ) : filteredVehicles.length === 0 ? (
            <div className="rounded-2xl border border-slate-200 bg-white py-24 text-center shadow-sm">
              <div className="mx-auto flex h-20 w-20 items-center justify-center rounded-3xl bg-blue-50 text-blue-500">
                <MdDirectionsCar size={42} />
              </div>
              <p className="mt-4 font-semibold text-slate-700">No vehicles found</p>
              <p className="mt-1 text-sm text-slate-500">
                Try a different search term.
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
              {filteredVehicles.map((vehicle, index) => {
                const stats = vehicleStatsById[String(vehicle.id)] || {
                  total: 0,
                  expired: 0,
                  expiringSoon: 0,
                };

                return (
                  <button
                    key={vehicle.id}
                    type="button"
                    onClick={() => openVehicleDocuments(vehicle)}
                    style={{
                      animation: "fadeUp 0.35s ease-out both",
                      animationDelay: `${index * 40}ms`,
                    }}
                    className="group relative flex flex-col rounded-2xl border border-slate-200 bg-white p-5 text-left shadow-sm transition-all duration-300 hover:-translate-y-1 hover:border-blue-200 hover:shadow-xl"
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex items-center gap-3">
                        <CommonVehicleAvatar
                          brand={vehicle.brand}
                          vehicleType={vehicle.vehicle_type}
                          size="lg"
                        />

                        <div className="min-w-0">
                          <p className="truncate font-bold text-[#0d1b3e]">
                            {displayValue(vehicle.vehicle_number)}
                          </p>
                          <p className="truncate text-xs text-slate-400">
                            {displayValue(vehicle.vehicle_name)}
                          </p>
                        </div>
                      </div>

                      <MdChevronRight
                        size={22}
                        className="mt-1 shrink-0 text-slate-300 transition-all duration-300 group-hover:translate-x-1 group-hover:text-blue-500"
                      />
                    </div>

                    <div className="mt-4 flex items-center justify-between border-t border-slate-100 pt-4">
                      <span className="text-xs font-medium text-slate-500">
                        {stats.total}{" "}
                        {stats.total === 1 ? "document" : "documents"}
                      </span>

                      {stats.expired > 0 ? (
                        <span className="inline-flex items-center gap-1 rounded-full border border-red-200 bg-red-50 px-2.5 py-1 text-[11px] font-semibold text-red-700">
                          {stats.expired} Expired
                        </span>
                      ) : stats.expiringSoon > 0 ? (
                        <span className="inline-flex items-center gap-1 rounded-full border border-yellow-200 bg-yellow-50 px-2.5 py-1 text-[11px] font-semibold text-yellow-700">
                          {stats.expiringSoon} Expiring
                        </span>
                      ) : stats.total > 0 ? (
                        <span className="inline-flex items-center gap-1 rounded-full border border-green-200 bg-green-50 px-2.5 py-1 text-[11px] font-semibold text-green-700">
                          All Valid
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 rounded-full border border-slate-200 bg-slate-50 px-2.5 py-1 text-[11px] font-semibold text-slate-500">
                          No Documents
                        </span>
                      )}
                    </div>
                  </button>
                );
              })}
            </div>
          )}
        </div>

        <style>{`
          @keyframes fadeUp {
            from { opacity: 0; transform: translateY(8px); }
            to { opacity: 1; transform: translateY(0); }
          }
        `}</style>
      </div>
    );
  }


  /* =======================================================
     STEP 2 — DOCUMENTS FOR THE SELECTED VEHICLE
  ======================================================= */

  return (
    <div className="min-h-full bg-[#eef3f8] p-4 sm:p-5 lg:p-6">
      {/* BACK + VEHICLE BANNER */}

      <button
        type="button"
        onClick={backToVehicles}
        className="mb-4 flex items-center gap-2 text-sm font-semibold text-slate-500 transition-colors hover:text-blue-600"
      >
        <MdArrowBack size={18} />
        Back to Vehicles
      </button>

      <div className="mb-6 flex flex-col gap-4 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-4">
          <CommonVehicleAvatar
            brand={selectedVehicle.brand}
            vehicleType={selectedVehicle.vehicle_type}
            size="lg"
          />

          <div>
            <h1 className="text-xl font-bold text-[#0d1830]">
              {displayValue(selectedVehicle.vehicle_number)}
            </h1>
            <p className="text-sm text-slate-500">
              {displayValue(selectedVehicle.vehicle_name)}
              {selectedVehicle.brand ? ` — ${selectedVehicle.brand}` : ""}
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={openAddModal}
          className="group flex h-11 items-center justify-center gap-2 rounded-xl bg-[#1769ff] px-5 text-sm font-semibold text-white shadow-lg shadow-blue-100 transition-all hover:-translate-y-0.5 hover:bg-[#0757e8] active:scale-95"
        >
          <MdAdd size={20} className="transition-transform duration-300 group-hover:rotate-90" />
          Add Document
        </button>
      </div>

      {/* SUCCESS */}

      {successMessage && (
        <div className="fixed right-4 top-4 z-[100] flex max-w-[calc(100vw-2rem)] items-center gap-3 rounded-2xl border border-green-200 bg-white px-5 py-4 text-sm font-semibold text-green-700 shadow-2xl sm:right-6 sm:top-6">
          <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-green-100">
            <MdCheckCircle size={20} />
          </div>

          {successMessage}
        </div>
      )}

      {/* ERROR */}

      {errorMessage && (
        <div className="mb-5 rounded-2xl border border-red-200 bg-red-50 px-5 py-4 text-sm text-red-700">
          <div className="flex items-start justify-between gap-4">
            <div className="flex gap-3">
              <MdError size={22} className="mt-0.5 shrink-0" />

              <div>
                <strong className="font-semibold">Something went wrong</strong>

                <p className="mt-1 break-words">{errorMessage}</p>
              </div>
            </div>

            <button
              type="button"
              onClick={() => setErrorMessage("")}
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
          title="Total Documents"
          value={dashboardCounts.total}
          subtitle="For this vehicle"
          icon={MdAllInbox}
          iconClass="bg-blue-100 text-blue-600"
          onClick={() => {
            setStatusFilter("all");
            setTypeFilter("all");
            setSearch("");
          }}
        />

        <DashboardCard
          title="Expired"
          value={dashboardCounts.expired}
          subtitle="Past their expiry date"
          icon={MdEventBusy}
          iconClass="bg-red-100 text-red-600"
          onClick={() => setStatusFilter("expired")}
        />

        <DashboardCard
          title="Expiring Soon"
          value={dashboardCounts.expiringSoon}
          subtitle="Due within 30 days"
          icon={MdWarning}
          iconClass="bg-yellow-100 text-yellow-600"
          onClick={() => setStatusFilter("expiring_soon")}
        />

        <DashboardCard
          title="Valid"
          value={dashboardCounts.valid}
          subtitle="Not due for renewal soon"
          icon={MdEventAvailable}
          iconClass="bg-green-100 text-green-600"
          onClick={() => setStatusFilter("valid")}
        />
      </div>

      {/* COMMON MODULE TOOLBAR */}

      <div className="mt-6">
        <ModuleToolbar
          searchValue={search}
          onSearchChange={setSearch}
          searchPlaceholder="Search by document type, reference..."
          showFilter={false}
          onRefresh={fetchAll}
        >
          <div className="flex items-center gap-2 text-sm text-slate-500">
            <span>Showing</span>
            <span className="font-semibold text-slate-700">
              {filteredDocuments.length}
            </span>
            <span>documents</span>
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
              onChange={(event) => setRowsPerPage(Number(event.target.value))}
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
            <table className="w-full min-w-[1100px]">
              <thead>
                <tr className="bg-gradient-to-r from-[#0d162d] via-[#12244a] to-[#173c80] text-left text-sm text-white">
                  <th className="whitespace-nowrap px-5 py-4 font-semibold">
                    Document
                  </th>

                  <th className="whitespace-nowrap px-5 py-4 font-semibold">
                    Issue Date
                  </th>

                  <th className="whitespace-nowrap px-5 py-4 font-semibold">
                    Expiry Date
                  </th>

                  <th className="whitespace-nowrap px-5 py-4 font-semibold">
                    Status
                  </th>

                  <th className="whitespace-nowrap px-5 py-4 text-center font-semibold">
                    File
                  </th>

                  <th className="whitespace-nowrap px-5 py-4 text-center font-semibold">
                    Actions
                  </th>
                </tr>
              </thead>

              <tbody>
                {loading ? (
                  <tr>
                    <td colSpan="6" className="px-5 py-20 text-center">
                      <div className="flex flex-col items-center">
                        <div className="relative h-14 w-14">
                          <div className="absolute inset-0 rounded-full border-4 border-blue-100" />

                          <div className="absolute inset-0 animate-spin rounded-full border-4 border-transparent border-t-blue-600" />
                        </div>

                        <p className="mt-5 text-sm text-slate-500">
                          Loading vehicle documents...
                        </p>
                      </div>
                    </td>
                  </tr>
                ) : displayedDocuments.length === 0 ? (
                  <tr>
                    <td colSpan="6" className="px-5 py-20 text-center">
                      <div className="mx-auto flex h-20 w-20 items-center justify-center rounded-3xl bg-blue-50 text-blue-500">
                        <MdFolder size={42} />
                      </div>

                      <p className="mt-4 font-semibold text-slate-700">
                        No documents found for this vehicle
                      </p>

                      <p className="mt-1 text-sm text-slate-500">
                        Click "Add Document" to store its first document.
                      </p>
                    </td>
                  </tr>
                ) : (
                  displayedDocuments.map((document, index) => {
                    const status = getDocumentStatus(document);

                    return (
                      <tr
                        key={document.id}
                        className="group border-t border-slate-100 transition-all duration-300 hover:bg-blue-50/40 hover:shadow-[inset_4px_0_0_#1769ff]"
                        style={{
                          animation: "fadeUp 0.35s ease-out both",
                          animationDelay: `${index * 45}ms`,
                        }}
                      >
                        {/* DOCUMENT */}

                        <td className="px-5 py-4">
                          <div className="flex items-center gap-3">
                            <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-blue-50 text-blue-600">
                              <MdDescription size={22} />
                            </div>

                            <div className="min-w-0">
                              <div className="font-semibold text-[#17233f] transition-colors group-hover:text-blue-700">
                                {formatStatus(document.document_type)}
                              </div>

                              <div className="truncate text-xs text-slate-400">
                                {displayValue(document.document_name)}
                              </div>
                            </div>
                          </div>
                        </td>

                        {/* ISSUE DATE */}

                        <td className="whitespace-nowrap px-5 py-4 text-sm text-slate-700">
                          <div className="flex items-center gap-2">
                            <MdCalendarToday size={18} className="text-blue-500" />
                            {formatDate(document.issue_date)}
                          </div>
                        </td>

                        {/* EXPIRY DATE */}

                        <td className="whitespace-nowrap px-5 py-4 text-sm text-slate-700">
                          <div className="flex items-center gap-2">
                            <MdEventAvailable size={18} className="text-blue-500" />
                            {formatDate(document.expiry_date)}
                          </div>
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
                              ${getDocumentStatusClass(status)}
                            `}
                          >
                            <span
                              className={`h-1.5 w-1.5 rounded-full ${getDocumentStatusDot(status)}`}
                            />

                            {formatStatus(status)}
                          </span>
                        </td>

                        {/* FILE */}

                        <td className="px-2 py-4 sm:px-4">
                          {document.file_url ? (
                            <div className="flex items-center justify-center gap-2">
                              <button
                                type="button"
                                title="View document"
                                aria-label="View document"
                                onClick={() => handleFileView(document)}
                                className="flex h-9 w-9 items-center justify-center rounded-xl bg-blue-50 text-blue-600 transition-all duration-200 hover:-translate-y-1 hover:bg-blue-100 hover:shadow-md active:scale-90"
                              >
                                <MdDescription size={20} />
                              </button>

                              <button
                                type="button"
                                title="Download document"
                                aria-label="Download document"
                                disabled={downloadingDocumentId === document.id}
                                onClick={() => handleFileDownload(document)}
                                className="flex h-9 w-9 items-center justify-center rounded-xl bg-green-50 text-green-600 transition-all duration-200 hover:-translate-y-1 hover:bg-green-100 hover:shadow-md active:scale-90 disabled:cursor-not-allowed disabled:opacity-50"
                              >
                                {downloadingDocumentId === document.id ? (
                                  <div className="h-4 w-4 animate-spin rounded-full border-2 border-green-200 border-t-green-600" />
                                ) : (
                                  <MdFileDownload size={20} />
                                )}
                              </button>
                            </div>
                          ) : (
                            <span className="text-xs font-semibold text-slate-300">
                              —
                            </span>
                          )}
                        </td>

                        {/* ACTIONS */}

                        <td className="px-5 py-4">
                          <div className="flex items-center justify-center gap-2">
                            <button
                              type="button"
                              title="View document record"
                              onClick={() => {
                                setSelectedDocument(document);
                                setShowViewModal(true);
                              }}
                              className="flex h-10 w-10 items-center justify-center rounded-xl bg-blue-50 text-blue-600 transition-all duration-200 hover:-translate-y-1 hover:bg-blue-100 hover:shadow-md active:scale-90"
                            >
                              <MdVisibility size={20} />
                            </button>

                            <button
                              type="button"
                              title="Edit document record"
                              onClick={() => handleEdit(document)}
                              className="flex h-10 w-10 items-center justify-center rounded-xl bg-yellow-50 text-yellow-600 transition-all duration-200 hover:-translate-y-1 hover:bg-yellow-100 hover:shadow-md active:scale-90"
                            >
                              <MdEdit size={19} />
                            </button>

                            <button
                              type="button"
                              title="Permanently delete document record"
                              onClick={() => {
                                setSelectedDocument(document);
                                setShowDeleteModal(true);
                              }}
                              className="flex h-10 w-10 items-center justify-center rounded-xl bg-red-50 text-red-600 transition-all duration-200 hover:-translate-y-1 hover:bg-red-100 hover:shadow-md active:scale-90"
                            >
                              <MdDelete size={19} />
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

          {/* PAGINATION */}

          {!loading && filteredDocuments.length > 0 && (
            <div className="flex flex-col gap-3 border-t border-slate-100 px-5 py-4 sm:flex-row sm:items-center sm:justify-between">
              <p className="text-sm text-slate-500">
                Showing{" "}
                <span className="font-semibold text-slate-700">
                  {startIndex + 1}
                </span>{" "}
                to{" "}
                <span className="font-semibold text-slate-700">
                  {Math.min(startIndex + rowsPerPage, filteredDocuments.length)}
                </span>{" "}
                of{" "}
                <span className="font-semibold text-slate-700">
                  {filteredDocuments.length}
                </span>
              </p>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  disabled={safeCurrentPage === 1}
                  onClick={() =>
                    setCurrentPage((page) => Math.max(1, page - 1))
                  }
                  className="rounded-xl border border-slate-200 px-4 py-2 text-sm font-medium text-slate-600 transition-all hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-40"
                >
                  Previous
                </button>

                <div className="rounded-xl bg-blue-600 px-4 py-2 text-sm font-semibold text-white shadow-md">
                  {safeCurrentPage} / {totalPages}
                </div>

                <button
                  type="button"
                  disabled={safeCurrentPage === totalPages}
                  onClick={() =>
                    setCurrentPage((page) => Math.min(totalPages, page + 1))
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
        open={showViewModal && Boolean(selectedDocument)}
        onClose={() => {
          setShowViewModal(false);
          setSelectedDocument(null);
        }}
        onEdit={
          selectedDocument
            ? () => {
                setShowViewModal(false);
                handleEdit(selectedDocument);
              }
            : undefined
        }
        title="View Vehicle Document"
        description="View complete document information"
        entityName="Vehicle Document"
        entity={selectedDocument || {}}
        avatar={
          <CommonVehicleAvatar
            brand={selectedVehicle.brand}
            vehicleType={selectedVehicle.vehicle_type}
            size="lg"
          />
        }
        fields={getDocumentViewFields(selectedDocument)}
      />

      {/* COMMON ADD FORM */}

      <CommonAddForm
        open={showAddModal}
        onClose={() => {
          if (!saving) {
            setShowAddModal(false);
            setErrorMessage("");
            setDocumentFile(null);
            setFileRemoved(false);
          }
        }}
        onSubmit={handleAddDocument}
        title="Add Vehicle Document"
        description={`For ${selectedVehicle.vehicle_number || "this vehicle"}`}
        entityName="Vehicle Document"
        initialData={documentForm}
        loading={saving}
        avatar={
          <CommonVehicleAvatar
            brand={selectedVehicle.brand}
            vehicleType={selectedVehicle.vehicle_type}
            size="lg"
          />
        }
        fields={getDocumentFormFields(true)}
        renderPreview={renderDocumentFileSection}
      />

      {/* COMMON EDIT FORM */}

      <CommonEditForm
        open={showEditModal && Boolean(selectedDocument)}
        onClose={() => {
          if (!saving) {
            setShowEditModal(false);
            setSelectedDocument(null);
            setErrorMessage("");
            setDocumentFile(null);
            setFileRemoved(false);
            setShowEditFilePanel(false);
          }
        }}
        onSubmit={handleUpdateDocument}
        title="Edit Vehicle Document"
        description="Update document information"
        entityName="Vehicle Document"
        initialData={documentForm}
        loading={saving}
        avatar={
          <CommonVehicleAvatar
            brand={selectedVehicle.brand}
            vehicleType={selectedVehicle.vehicle_type}
            size="lg"
          />
        }
        fields={getDocumentFormFields(false)}
      />

      {/* EDIT FILE TRIGGER (EDIT MODE ONLY — CommonEditForm has no
          renderPreview slot, so the file is managed here and folded
          into the same Save Changes update in handleUpdateDocument) */}

      {showEditModal && selectedDocument && (
        <button
          type="button"
          onClick={() => setShowEditFilePanel(true)}
          className="fixed bottom-6 right-6 z-[200] flex items-center gap-2 rounded-2xl bg-[#0d1830] px-5 py-3 text-sm font-bold text-white shadow-2xl transition-all hover:-translate-y-1 hover:bg-[#16224a] active:scale-95"
        >
          <MdUploadFile size={20} />
          {documentFile
            ? "File Selected"
            : fileRemoved
            ? "File Removed"
            : selectedDocument.file_url
            ? "Replace File"
            : "Add File"}
        </button>
      )}

      {/* EDIT FILE PANEL (EDIT MODE ONLY) */}

      {showEditFilePanel && showEditModal && selectedDocument && (
        <div
          className="fixed inset-0 z-[210] flex items-center justify-center bg-slate-950/60 px-4 py-6 backdrop-blur-[6px]"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) {
              setShowEditFilePanel(false);
            }
          }}
        >
          <div
            className="relative flex max-h-[calc(100vh-48px)] w-full max-w-[560px] flex-col overflow-hidden rounded-[28px] bg-white shadow-2xl"
            onMouseDown={(event) => event.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-slate-100 px-7 py-5">
              <div>
                <h2 className="text-lg font-bold text-[#0d1830]">Document File</h2>
                <p className="mt-1 text-xs text-slate-500">
                  Upload, replace, or remove the file for this document.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowEditFilePanel(false)}
                aria-label="Close"
                className="flex h-10 w-10 items-center justify-center rounded-full text-slate-500 transition-all hover:bg-slate-100"
              >
                <MdClose size={22} />
              </button>
            </div>

            <div className="min-h-0 flex-1 overflow-y-auto px-7 py-6">
              {renderDocumentFileSection()}

              <p className="mt-4 text-xs text-slate-400">
                This change is saved together with the rest of the record when you
                click <strong>Save Changes</strong> on the edit form.
              </p>
            </div>

            <div className="flex shrink-0 justify-end gap-3 border-t border-slate-100 px-7 py-5">
              <button
                type="button"
                onClick={() => setShowEditFilePanel(false)}
                className="flex items-center justify-center gap-2 rounded-xl bg-[#1769ff] px-6 py-3 text-sm font-semibold text-white shadow-lg shadow-blue-100 transition-all hover:-translate-y-0.5 hover:bg-[#0757e8]"
              >
                <MdCheckCircle size={18} />
                Done
              </button>
            </div>
          </div>
        </div>
      )}

      {/* COMMON DOCUMENT FILE MODEL */}

      <CommonBillModel
        isOpen={showFileViewModal && Boolean(selectedDocument)}
        onClose={() => setShowFileViewModal(false)}
        title="Vehicle Document"
        subtitle={formatStatus(selectedDocument?.document_type) || ""}
        icon={<MdDescription size={25} />}
        billUrl={selectedDocument?.file_url || ""}
        billDate={formatDate(selectedDocument?.expiry_date)}
        openLabel="Open full size"
      />

      {/* COMMON DELETE MODEL */}

      <CommonDeleteModel
        open={showDeleteModal && Boolean(selectedDocument)}
        onClose={() => {
          if (!saving) {
            setShowDeleteModal(false);
            setSelectedDocument(null);
          }
        }}
        onConfirm={handleDeleteDocument}
        entityName="Vehicle Document"
        title="Delete Vehicle Document"
        description="Are you sure you want to permanently delete this document? This will remove the record from the Supabase vehicle_documents table."
        entity={selectedDocument || {}}
        loading={saving}
        avatar={
          <CommonVehicleAvatar
            brand={selectedVehicle.brand}
            vehicleType={selectedVehicle.vehicle_type}
            size="lg"
          />
        }
      />

      {/* COMMON FILTER FORM */}

      <CommonFilterForm
        isOpen={showFilterForm}
        onClose={() => setShowFilterForm(false)}
        onApply={(values) => {
          setTypeFilter(values.type || "all");
          setStatusFilter(values.status || "all");
          setShowFilterForm(false);
        }}
        onClear={() => {
          setSearch("");
          setTypeFilter("all");
          setStatusFilter("all");
          setShowFilterForm(false);
        }}
        moduleLabel="VEHICLE DOCUMENTS"
        title="Filter Documents"
        fields={getDocumentFilterFields()}
        initialValues={{
          type: typeFilter === "all" ? "" : typeFilter,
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


export default VehicleDocuments;