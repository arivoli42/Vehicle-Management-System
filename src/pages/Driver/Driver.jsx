import React, { useEffect, useMemo, useState } from "react";

import {
  MdFilterList,
  MdPerson,
  MdEdit,
  MdDelete,
  MdVisibility,
  MdAdd,
  MdCheckCircle,
  MdWarning,
  MdPhone,
  MdCalendarToday,
  MdError,
  MdClear,
  MdViewList,
} from "react-icons/md";

import { supabase } from "../../lib/supabase";

/* =========================================================
   COMMON COMPONENTS
========================================================= */

import ModuleHeader from "../../components/common/ModuleHeader";
import ModuleToolbar from "../../components/common/ModuleToolbar";
import ModuleTableCard from "../../components/common/ModuleTableCard";

import DriverAvatar from "../../components/common/DriverAvatar";

import CommonAddForm from "../../components/forms/CommonAddForm";
import CommonEditForm from "../../components/forms/CommonEditForm";
import CommonFilterForm from "../../components/forms/CommonFilterForm";

import CommonViewModel from "../../components/modals/CommonViewModel";
import CommonDeleteModel from "../../components/modals/CommonDeleteModel";

/* =========================================================
   DATABASE STRUCTURE

   public.drivers

   id
   driver_name
   phone
   license_number
   license_expiry
   joining_date
   adress
   status
   photo_url
   photo_path

   IMPORTANT:
   Database column is "adress".
========================================================= */

const DRIVER_PHOTO_BUCKET = "driver-photos";

const emptyForm = {
  driver_name: "",
  phone: "",
  license_number: "",
  license_expiry: "",
  joining_date: "",
  adress: "",
  status: "active",
  photo_url: "",
  photo_path: "",
};

const statusOptions = [
  "active",
  "inactive",
  "on_leave",
  "suspended",
];

const emptyDriverFilters = {
  driver_name: "",
  phone: "",
  license_number: "",
  status: "",
  license_expiry_from: "",
  license_expiry_to: "",
  joining_date_from: "",
  joining_date_to: "",
};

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

  if (!normalized) {
    return "—";
  }

  return normalized
    .split("_")
    .map(
      (word) =>
        word.charAt(0).toUpperCase() + word.slice(1)
    )
    .join(" ");
};

/* =========================================================
   DATE HELPERS
========================================================= */

const getDateOnly = (value) => {
  if (!value) {
    return null;
  }

  const stringValue = String(value);

  const match = stringValue.match(
    /^(\d{4})-(\d{2})-(\d{2})/
  );

  if (!match) {
    return null;
  }

  return new Date(
    Number(match[1]),
    Number(match[2]) - 1,
    Number(match[3])
  );
};

const formatInputDate = (value) => {
  if (!value) {
    return "";
  }

  const match = String(value).match(
    /^(\d{4}-\d{2}-\d{2})/
  );

  return match ? match[1] : "";
};

const formatDate = (value) => {
  if (!value) {
    return "—";
  }

  const date = getDateOnly(value);

  if (!date || Number.isNaN(date.getTime())) {
    return String(value);
  }

  return new Intl.DateTimeFormat("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  }).format(date);
};

const dateOnlyString = (value) =>
  formatInputDate(value);

const isExpired = (value) => {
  const expiryDate = getDateOnly(value);

  if (!expiryDate) {
    return false;
  }

  const today = new Date();

  const todayOnly = new Date(
    today.getFullYear(),
    today.getMonth(),
    today.getDate()
  );

  return expiryDate < todayOnly;
};

/* =========================================================
   STATUS UI
========================================================= */

const getStatusClass = (status) => {
  switch (normalizeStatus(status)) {
    case "active":
      return "bg-green-50 text-green-700 border-green-200";

    case "on_leave":
      return "bg-yellow-50 text-yellow-700 border-yellow-200";

    case "suspended":
      return "bg-red-50 text-red-700 border-red-200";

    case "inactive":
      return "bg-slate-100 text-slate-600 border-slate-200";

    default:
      return "bg-blue-50 text-blue-700 border-blue-200";
  }
};

const getStatusDot = (status) => {
  switch (normalizeStatus(status)) {
    case "active":
      return "bg-green-500";

    case "on_leave":
      return "bg-yellow-500";

    case "suspended":
      return "bg-red-500";

    case "inactive":
      return "bg-slate-400";

    default:
      return "bg-blue-500";
  }
};

/* =========================================================
   LICENSE EXPIRY
========================================================= */

const LicenseExpiry = ({ value }) => {
  if (!value) {
    return (
      <span className="text-slate-400">
        —
      </span>
    );
  }

  if (isExpired(value)) {
    return (
      <span className="font-bold text-red-600">
        Expired
      </span>
    );
  }

  return (
    <span className="text-sm font-semibold text-slate-600">
      {formatDate(value)}
    </span>
  );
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
}) => {
  return (
    <button
      type="button"
      onClick={onClick}
      className="
        group
        relative
        overflow-hidden
        rounded-2xl
        border
        border-slate-200
        bg-white
        p-5
        text-left
        shadow-sm
        transition-all
        duration-300
        hover:-translate-y-1
        hover:border-blue-200
        hover:shadow-xl
      "
    >
      <div
        className="
          absolute
          -right-8
          -top-8
          h-24
          w-24
          rounded-full
          bg-blue-50
          transition-transform
          duration-500
          group-hover:scale-150
        "
      />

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
            flex
            h-12
            w-12
            shrink-0
            items-center
            justify-center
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
};

/* =========================================================
   MAIN DRIVER COMPONENT
========================================================= */

const Driver = () => {
  const [drivers, setDrivers] = useState([]);

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [photoFile, setPhotoFile] = useState(null);
  const [photoPreview, setPhotoPreview] = useState("");
  const [removeExistingPhoto, setRemoveExistingPhoto] = useState(false);

  const [search, setSearch] = useState("");

  const [statusFilter, setStatusFilter] =
    useState("all");

  const [showFilterForm, setShowFilterForm] =
    useState(false);

  const [driverFilters, setDriverFilters] =
    useState(emptyDriverFilters);

  const [rowsPerPage, setRowsPerPage] =
    useState(10);

  const [currentPage, setCurrentPage] =
    useState(1);

  const [selectedDriver, setSelectedDriver] =
    useState(null);

  const [showViewModal, setShowViewModal] =
    useState(false);

  const [showEditModal, setShowEditModal] =
    useState(false);

  const [showAddModal, setShowAddModal] =
    useState(false);

  const [showDeleteModal, setShowDeleteModal] =
    useState(false);

  const [errorMessage, setErrorMessage] =
    useState("");

  const [successMessage, setSuccessMessage] =
    useState("");

  /* =======================================================
     FETCH DRIVERS
  ======================================================= */

  const fetchDrivers = async () => {
    try {
      setLoading(true);
      setErrorMessage("");

      const { data, error } = await supabase
        .from("drivers")
        .select("*")
        .order("driver_name", {
          ascending: true,
        });

      if (error) {
        console.error(
          "SUPABASE DRIVER ERROR:",
          error
        );

        throw error;
      }

      setDrivers(data || []);
    } catch (error) {
      console.error(
        "SUPABASE DRIVER ERROR:",
        error
      );

      setErrorMessage(
        error?.message ||
          "Unable to load drivers."
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchDrivers();
  }, []);

  /* =======================================================
     DASHBOARD COUNTS
  ======================================================= */

  const counts = useMemo(() => {
    return {
      total: drivers.length,

      active: drivers.filter(
        (driver) =>
          normalizeStatus(driver.status) ===
          "active"
      ).length,

      inactive: drivers.filter(
        (driver) =>
          normalizeStatus(driver.status) ===
          "inactive"
      ).length,

      onLeave: drivers.filter(
        (driver) =>
          normalizeStatus(driver.status) ===
          "on_leave"
      ).length,

      suspended: drivers.filter(
        (driver) =>
          normalizeStatus(driver.status) ===
          "suspended"
      ).length,
    };
  }, [drivers]);

  /* =======================================================
     SEARCHABLE DRIVER FILTER OPTIONS

     These values come directly from the drivers
     currently loaded from Supabase.

     Driver Name -> searchable
     Phone       -> searchable
     License     -> searchable
  ======================================================= */

  const driverFilterFields = useMemo(() => {
    const names = [
      ...new Set(
        drivers
          .map((driver) =>
            String(
              driver.driver_name || ""
            ).trim()
          )
          .filter(Boolean)
      ),
    ].sort((a, b) =>
      a.localeCompare(b)
    );

    const phones = [
      ...new Set(
        drivers
          .map((driver) =>
            String(
              driver.phone || ""
            ).trim()
          )
          .filter(Boolean)
      ),
    ].sort((a, b) =>
      a.localeCompare(b)
    );

    const licenses = [
      ...new Set(
        drivers
          .map((driver) =>
            String(
              driver.license_number || ""
            ).trim()
          )
          .filter(Boolean)
      ),
    ].sort((a, b) =>
      a.localeCompare(b)
    );

    return [
      {
        name: "driver_name",
        label: "Driver Name",

        /*
         * IMPORTANT:
         * CommonFilterForm already supports
         * "searchable-select".
         */
        type: "searchable-select",

        placeholder:
          "Type driver name...",

        options: [
          {
            label: "All driver names",
            value: "",
          },

          ...names.map((name) => ({
            label: name,
            value: name,
          })),
        ],
      },

      {
        name: "phone",
        label: "Phone",

        type: "searchable-select",

        placeholder:
          "Type phone number...",

        options: [
          {
            label: "All phone numbers",
            value: "",
          },

          ...phones.map((phone) => ({
            label: phone,
            value: phone,
          })),
        ],
      },

      {
        name: "license_number",
        label: "License Number",

        type: "searchable-select",

        placeholder:
          "Type license number...",

        options: [
          {
            label: "All license numbers",
            value: "",
          },

          ...licenses.map((license) => ({
            label: license,
            value: license,
          })),
        ],
      },

      {
        name: "status",
        label: "Status",

        type: "select",

        placeholder:
          "All statuses",

        options: [
          {
            label: "All statuses",
            value: "",
          },

          ...statusOptions.map(
            (status) => ({
              label:
                formatStatus(status),

              value: status,
            })
          ),
        ],
      },

      {
        name: "license_expiry_from",
        label: "License Expiry From",
        type: "date",
      },

      {
        name: "license_expiry_to",
        label: "License Expiry To",
        type: "date",
      },

      {
        name: "joining_date_from",
        label: "Joining Date From",
        type: "date",
      },

      {
        name: "joining_date_to",
        label: "Joining Date To",
        type: "date",
      },
    ];
  }, [drivers]);

  /* =======================================================
     ACTIVE FILTER COUNT
  ======================================================= */

  const activeFilterCount =
    Object.values(driverFilters).filter(
      (value) =>
        String(value || "").trim() !== ""
    ).length;

  /* =======================================================
     FILTERED DRIVERS
  ======================================================= */

  const filteredDrivers = useMemo(() => {
    const query =
      search.trim().toLowerCase();

    const filterName =
      String(
        driverFilters.driver_name || ""
      )
        .trim()
        .toLowerCase();

    const filterPhone =
      String(
        driverFilters.phone || ""
      )
        .trim()
        .toLowerCase();

    const filterLicense =
      String(
        driverFilters.license_number || ""
      )
        .trim()
        .toLowerCase();

    const filterStatus =
      String(
        driverFilters.status || ""
      )
        .trim()
        .toLowerCase();

    const expiryFrom =
      dateOnlyString(
        driverFilters.license_expiry_from
      );

    const expiryTo =
      dateOnlyString(
        driverFilters.license_expiry_to
      );

    const joiningFrom =
      dateOnlyString(
        driverFilters.joining_date_from
      );

    const joiningTo =
      dateOnlyString(
        driverFilters.joining_date_to
      );

    return drivers.filter((driver) => {
      const searchable = [
        driver.id,
        driver.driver_name,
        driver.phone,
        driver.license_number,
        driver.license_expiry,
        driver.joining_date,
        driver.adress,
        driver.status,
      ]
        .filter(Boolean)
        .join(" ")
        .toLowerCase();

      const matchesSearch =
        !query ||
        searchable.includes(query);

      const matchesName =
        !filterName ||
        String(
          driver.driver_name || ""
        )
          .toLowerCase()
          .includes(filterName);

      const matchesPhone =
        !filterPhone ||
        String(driver.phone || "")
          .toLowerCase()
          .includes(filterPhone);

      const matchesLicense =
        !filterLicense ||
        String(
          driver.license_number || ""
        )
          .toLowerCase()
          .includes(filterLicense);

      const matchesStatus =
        !filterStatus ||
        normalizeStatus(
          driver.status
        ) === filterStatus;

      const expiry =
        dateOnlyString(
          driver.license_expiry
        );

      const joining =
        dateOnlyString(
          driver.joining_date
        );

      const matchesExpiryFrom =
        !expiryFrom ||
        (expiry &&
          expiry >= expiryFrom);

      const matchesExpiryTo =
        !expiryTo ||
        (expiry &&
          expiry <= expiryTo);

      const matchesJoiningFrom =
        !joiningFrom ||
        (joining &&
          joining >= joiningFrom);

      const matchesJoiningTo =
        !joiningTo ||
        (joining &&
          joining <= joiningTo);

      const matchesToolbarStatus =
        statusFilter === "all" ||
        normalizeStatus(
          driver.status
        ) ===
          normalizeStatus(
            statusFilter
          );

      return (
        matchesSearch &&
        matchesName &&
        matchesPhone &&
        matchesLicense &&
        matchesStatus &&
        matchesExpiryFrom &&
        matchesExpiryTo &&
        matchesJoiningFrom &&
        matchesJoiningTo &&
        matchesToolbarStatus
      );
    });
  }, [
    drivers,
    search,
    statusFilter,
    driverFilters,
  ]);

  /* =======================================================
     APPLY FILTERS
  ======================================================= */

  const handleApplyDriverFilters = (
    values
  ) => {
    const nextFilters = {
      ...emptyDriverFilters,
      ...(values || {}),
    };

    setDriverFilters(nextFilters);

    setStatusFilter(
      nextFilters.status || "all"
    );

    setCurrentPage(1);

    setShowFilterForm(false);
  };

  /* =======================================================
     CLEAR FILTERS
  ======================================================= */

  const handleClearDriverFilters = () => {
    setDriverFilters(
      emptyDriverFilters
    );

    setStatusFilter("all");

    setCurrentPage(1);

    setShowFilterForm(false);
  };

  /* =======================================================
     PAGINATION
  ======================================================= */

  const totalPages = Math.max(
    1,
    Math.ceil(
      filteredDrivers.length /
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

  const displayedDrivers =
    filteredDrivers.slice(
      startIndex,
      startIndex + rowsPerPage
    );

  useEffect(() => {
    setCurrentPage(1);
  }, [
    search,
    statusFilter,
    driverFilters,
    rowsPerPage,
  ]);

  /* =======================================================
     SUCCESS MESSAGE
  ======================================================= */

  const showSuccess = (message) => {
    setSuccessMessage(message);

    window.setTimeout(() => {
      setSuccessMessage("");
    }, 3500);
  };

  /* =======================================================
     VIEW
  ======================================================= */

  const handleView = (driver) => {
    setSelectedDriver(driver);

    setErrorMessage("");

    setShowViewModal(true);
  };

  /* =======================================================
     ADD
  ======================================================= */

  const handleOpenAdd = () => {
    setSelectedDriver(null);

    setErrorMessage("");

    resetPhotoState();
    setShowAddModal(true);
  };

  /* =======================================================
     EDIT
  ======================================================= */

  const handleEdit = (driver) => {
    setSelectedDriver(driver);

    setErrorMessage("");

    setShowViewModal(false);

    setShowEditModal(true);
  };

  /* =======================================================
     DELETE
  ======================================================= */

  const handleOpenDelete = (
    driver
  ) => {
    setSelectedDriver(driver);

    setErrorMessage("");

    setShowViewModal(false);

    setShowEditModal(false);

    setShowAddModal(false);

    setShowDeleteModal(true);
  };


  /* =======================================================
     DRIVER PHOTO UPLOAD
  ======================================================= */

  const resetPhotoState = () => {
    setPhotoFile(null);
    setPhotoPreview("");
    setRemoveExistingPhoto(false);
  };

  const handlePhotoPick = (event) => {
    const file = event.target.files?.[0];
    if (!file) return;

    if (!String(file.type || "").startsWith("image/")) {
      setErrorMessage("Please choose an image file for the driver photo.");
      return;
    }

    if (file.size > 5 * 1024 * 1024) {
      setErrorMessage("Driver photo must be under 5 MB.");
      return;
    }

    setErrorMessage("");
    setPhotoFile(file);
    setRemoveExistingPhoto(false);

    const reader = new FileReader();
    reader.onload = () => setPhotoPreview(String(reader.result || ""));
    reader.readAsDataURL(file);
  };

  const uploadDriverPhoto = async (driverId, file) => {
    const extension = String(file.name || "jpg").split(".").pop() || "jpg";
    const path = `${driverId}/${Date.now()}.${extension}`;

    const { error: uploadError } = await supabase.storage
      .from(DRIVER_PHOTO_BUCKET)
      .upload(path, file, {
        cacheControl: "3600",
        upsert: true,
        contentType: file.type || "image/jpeg",
      });

    if (uploadError) throw uploadError;

    const { data } = supabase.storage.from(DRIVER_PHOTO_BUCKET).getPublicUrl(path);

    return {
      photo_path: path,
      photo_url: data?.publicUrl || null,
    };
  };

  const deleteDriverPhoto = async (path) => {
    if (!path) return;
    const { error } = await supabase.storage.from(DRIVER_PHOTO_BUCKET).remove([path]);
    if (error) {
      console.warn("DRIVER PHOTO DELETE:", error.message);
    }
  };

  const renderPhotoPicker = (existingUrl = "") => {
    const preview = photoPreview || (!removeExistingPhoto ? existingUrl : "");

    return (
      <div className="rounded-2xl border border-slate-200 bg-slate-50 p-4 md:col-span-2">
        <p className="mb-3 text-sm font-semibold text-slate-700">Profile Photo</p>
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center">
          <div className="flex h-24 w-24 shrink-0 items-center justify-center overflow-hidden rounded-2xl border border-blue-100 bg-white shadow-sm">
            {preview ? (
              <img src={preview} alt="Driver preview" className="h-full w-full object-cover" />
            ) : (
              <span className="text-xs font-bold text-slate-400">No photo</span>
            )}
          </div>

          <div className="min-w-0 flex-1 space-y-2">
            <label className="inline-flex cursor-pointer items-center gap-2 rounded-xl bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-blue-700">
              <MdAdd size={18} />
              {preview ? "Change Photo" : "Upload Photo"}
              <input
                type="file"
                accept="image/*"
                className="hidden"
                onChange={handlePhotoPick}
              />
            </label>

            {(photoFile || (existingUrl && !removeExistingPhoto)) && (
              <button
                type="button"
                onClick={() => {
                  setPhotoFile(null);
                  setPhotoPreview("");
                  if (existingUrl) setRemoveExistingPhoto(true);
                }}
                className="ml-2 text-sm font-semibold text-red-500 hover:text-red-700"
              >
                Remove
              </button>
            )}

            <p className="text-xs text-slate-400">
              JPG, PNG or WEBP up to 5 MB. Used as the driver profile photo.
            </p>
          </div>
        </div>
      </div>
    );
  };

  /* =======================================================
     PAYLOAD
  ======================================================= */

  const buildPayload = (
    formData
  ) => ({
    driver_name: String(
      formData?.driver_name || ""
    ).trim(),

    phone:
      String(
        formData?.phone || ""
      ).trim() || null,

    license_number:
      String(
        formData?.license_number ||
          ""
      ).trim() || null,

    license_expiry:
      formData?.license_expiry ||
      null,

    joining_date:
      formData?.joining_date ||
      null,

    adress:
      String(
        formData?.adress || ""
      ).trim() || null,

    status:
      formData?.status ||
      "active",

    photo_url: formData?.photo_url || null,
    photo_path: formData?.photo_path || null,
  });

  /* =======================================================
     VALIDATION
  ======================================================= */

  const validateForm = (
    formData
  ) => {
    if (
      !String(
        formData?.driver_name || ""
      ).trim()
    ) {
      return "Driver name is required.";
    }

    if (
      !String(
        formData?.phone || ""
      ).trim()
    ) {
      return "Phone number is required.";
    }

    if (
      !String(
        formData?.license_number ||
          ""
      ).trim()
    ) {
      return "License number is required.";
    }

    return "";
  };

  /* =======================================================
     ADD DRIVER
  ======================================================= */

  const handleAddDriver = async (
    formData
  ) => {
    const validationError =
      validateForm(formData);

    if (validationError) {
      setErrorMessage(
        validationError
      );

      return;
    }

    try {
      setSaving(true);

      setErrorMessage("");

      const payload = buildPayload(formData);
      delete payload.photo_url;
      delete payload.photo_path;

      const { data: inserted, error } =
        await supabase
          .from("drivers")
          .insert([payload])
          .select("id")
          .single();

      if (error) {
        console.error(
          "ADD DRIVER ERROR:",
          error
        );

        throw error;
      }

      if (photoFile && inserted?.id) {
        try {
          const photo = await uploadDriverPhoto(
            inserted.id,
            photoFile
          );

          await supabase
            .from("drivers")
            .update(photo)
            .eq("id", inserted.id);
        } catch (photoError) {
          console.error(
            "DRIVER PHOTO UPLOAD ERROR:",
            photoError
          );
        }
      }

      setShowAddModal(false);
      resetPhotoState();

      await fetchDrivers();

      showSuccess(
        "Driver added successfully."
      );
    } catch (error) {
      console.error(
        "ADD DRIVER ERROR:",
        error
      );

      setErrorMessage(
        error?.message ||
          "Unable to add driver."
      );
    } finally {
      setSaving(false);
    }
  };

  /* =======================================================
     UPDATE DRIVER
  ======================================================= */

  const handleUpdateDriver =
    async (formData) => {
      const validationError =
        validateForm(formData);

      if (validationError) {
        setErrorMessage(
          validationError
        );

        return;
      }

      if (!selectedDriver?.id) {
        setErrorMessage(
          "Driver ID is missing."
        );

        return;
      }

      try {
        setSaving(true);

        setErrorMessage("");

        const payload = buildPayload(formData);

        if (photoFile) {
          try {
            if (selectedDriver.photo_path) {
              await deleteDriverPhoto(selectedDriver.photo_path);
            }
            const photo = await uploadDriverPhoto(
              selectedDriver.id,
              photoFile
            );
            payload.photo_url = photo.photo_url;
            payload.photo_path = photo.photo_path;
          } catch (photoError) {
            console.error(
              "DRIVER PHOTO UPLOAD ERROR:",
              photoError
            );
            throw photoError;
          }
        } else if (removeExistingPhoto) {
          if (selectedDriver.photo_path) {
            await deleteDriverPhoto(selectedDriver.photo_path);
          }
          payload.photo_url = null;
          payload.photo_path = null;
        } else {
          payload.photo_url = selectedDriver.photo_url || null;
          payload.photo_path = selectedDriver.photo_path || null;
        }

        const { error } =
          await supabase
            .from("drivers")
            .update(payload)
            .eq(
              "id",
              selectedDriver.id
            );

        if (error) {
          console.error(
            "UPDATE DRIVER ERROR:",
            error
          );

          throw error;
        }

        setShowEditModal(false);

        setSelectedDriver(null);
        resetPhotoState();

        await fetchDrivers();

        showSuccess(
          "Driver updated successfully."
        );
      } catch (error) {
        console.error(
          "UPDATE DRIVER ERROR:",
          error
        );

        setErrorMessage(
          error?.message ||
            "Unable to update driver."
        );
      } finally {
        setSaving(false);
      }
    };

  /* =======================================================
     DELETE DRIVER
  ======================================================= */

  const handleDeleteDriver =
    async () => {
      if (!selectedDriver?.id) {
        setErrorMessage(
          "Driver ID is missing."
        );

        return;
      }

      try {
        setSaving(true);

        setErrorMessage("");

        const {
          error: deleteError,
        } = await supabase
          .from("drivers")
          .delete()
          .eq(
            "id",
            selectedDriver.id
          );

        if (!deleteError) {
          setDrivers(
            (previous) =>
              previous.filter(
                (driver) =>
                  driver.id !==
                  selectedDriver.id
              )
          );

          setShowDeleteModal(
            false
          );

          setSelectedDriver(null);

          showSuccess(
            "Driver deleted successfully."
          );

          return;
        }

        console.error(
          "DELETE DRIVER ERROR:",
          deleteError
        );

        const isForeignKeyError =
          deleteError?.code ===
            "23503" ||
          deleteError?.status ===
            409 ||
          String(
            deleteError?.message ||
              ""
          )
            .toLowerCase()
            .includes(
              "foreign key"
            ) ||
          String(
            deleteError?.message ||
              ""
          )
            .toLowerCase()
            .includes(
              "violates"
            );

        if (!isForeignKeyError) {
          throw deleteError;
        }

        const {
          error:
            deactivateError,
        } = await supabase
          .from("drivers")
          .update({
            status: "inactive",
          })
          .eq(
            "id",
            selectedDriver.id
          );

        if (deactivateError) {
          console.error(
            "DEACTIVATE DRIVER FALLBACK ERROR:",
            deactivateError
          );

          throw deactivateError;
        }

        setDrivers(
          (previous) =>
            previous.map(
              (driver) =>
                driver.id ===
                selectedDriver.id
                  ? {
                      ...driver,
                      status:
                        "inactive",
                    }
                  : driver
            )
        );

        setShowDeleteModal(
          false
        );

        setSelectedDriver(null);

        showSuccess(
          "Driver has been marked inactive because it is referenced by other records."
        );
      } catch (error) {
        console.error(
          "DELETE DRIVER ERROR:",
          error
        );

        setErrorMessage(
          error?.message ||
            "Unable to delete driver."
        );
      } finally {
        setSaving(false);
      }
    };

  /* =======================================================
     ADD / EDIT FORM FIELDS
  ======================================================= */

  const driverFormFields = [
    {
      name: "driver_name",
      label: "Driver Name",
      placeholder:
        "Enter full name",
      required: true,
    },

    {
      name: "phone",
      label: "Phone",
      type: "tel",
      placeholder:
        "Enter phone number",
      required: true,
    },

    {
      name: "license_number",
      label: "License Number",
      placeholder:
        "Enter driving license number",
      required: true,
    },

    {
      name: "license_expiry",
      label: "License Expiry",
      type: "date",
    },

    {
      name: "joining_date",
      label: "Joining Date",
      type: "date",
    },

    {
      name: "status",
      label: "Status",
      type: "select",

      options:
        statusOptions.map(
          (status) => ({
            label:
              formatStatus(
                status
              ),
            value: status,
          })
        ),

      placeholder:
        "Select status",

      required: true,
    },

    {
      name: "adress",
      label: "Address",
      type: "textarea",
      placeholder:
        "Enter driver's address",
      rows: 4,
    },
  ];

  /* =======================================================
     EDIT INITIAL DATA
  ======================================================= */

  const editInitialData =
    useMemo(() => {
      if (!selectedDriver) {
        return emptyForm;
      }

      return {
        driver_name:
          selectedDriver.driver_name ||
          "",

        phone:
          selectedDriver.phone ||
          "",

        license_number:
          selectedDriver.license_number ||
          "",

        license_expiry:
          formatInputDate(
            selectedDriver.license_expiry
          ),

        joining_date:
          formatInputDate(
            selectedDriver.joining_date
          ),

        adress:
          selectedDriver.adress ||
          "",

        status:
          selectedDriver.status ||
          "active",

        photo_url: selectedDriver.photo_url || "",
        photo_path: selectedDriver.photo_path || "",
      };
    }, [selectedDriver]);

  /* =======================================================
     VIEW FIELDS

     IMPORTANT:
     Driver ID is intentionally NOT included.

     CommonViewModel header will show the
     selected driver's NAME.
  ======================================================= */

  const viewFields = [
    {
      name: "driver_name",
      label: "Driver Name",
    },

    {
      name: "phone",
      label: "Phone",
    },

    {
      name: "license_number",
      label: "License Number",
    },

    {
      name: "license_expiry",
      label: "License Expiry",

      format: (value) =>
        value
          ? isExpired(value)
            ? "Expired"
            : formatDate(value)
          : "—",
    },

    {
      name: "joining_date",
      label: "Joining Date",

      format: formatDate,
    },

    {
      name: "status",
      label: "Status",

      format: formatStatus,
    },

    {
      name: "adress",
      label: "Address",
    },
  ];

  /* =======================================================
     RENDER
  ======================================================= */

  return (
    <div className="min-h-full bg-[#eef3f8] p-4 sm:p-5 lg:p-6">

      {/* ===================================================
          HEADER
      =================================================== */}

      <ModuleHeader
        icon={
          <MdPerson size={27} />
        }
        title="Drivers"
        description="Manage and monitor all company drivers"
        actionLabel="Add Driver"
        actionIcon={
          <MdAdd
            size={22}
            className="
              transition-transform
              duration-300
              group-hover:rotate-90
            "
          />
        }
        onAction={handleOpenAdd}
      />

      {/* ===================================================
          SUCCESS MESSAGE
      =================================================== */}

      {successMessage && (
        <div
          className="
            fixed
            right-4
            top-4
            z-[100]
            flex
            max-w-[calc(100vw-2rem)]
            items-center
            gap-3
            rounded-2xl
            border
            border-green-200
            bg-white
            px-5
            py-4
            text-sm
            font-semibold
            text-green-700
            shadow-2xl
            sm:right-6
            sm:top-6
          "
        >
          <div
            className="
              flex
              h-8
              w-8
              shrink-0
              items-center
              justify-center
              rounded-full
              bg-green-100
            "
          >
            <MdCheckCircle
              size={20}
            />
          </div>

          {successMessage}
        </div>
      )}

      {/* ===================================================
          ERROR MESSAGE
      =================================================== */}

      {errorMessage && (
        <div
          className="
            mb-5
            rounded-2xl
            border
            border-red-200
            bg-red-50
            px-5
            py-4
            text-sm
            text-red-700
          "
        >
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
              className="
                shrink-0
                rounded-lg
                p-1
                text-red-400
                transition
                hover:bg-red-100
                hover:text-red-700
              "
              title="Close error"
            >
              <MdClear size={20} />
            </button>

          </div>
        </div>
      )}

      {/* ===================================================
          DASHBOARD CARDS
      =================================================== */}

      <div
        className="
          mb-6
          grid
          grid-cols-1
          gap-4
          sm:grid-cols-2
          xl:grid-cols-4
        "
      >

        <DashboardCard
          title="Total Drivers"
          value={counts.total}
          subtitle="All registered drivers"
          icon={MdPerson}
          iconClass="bg-blue-100 text-blue-600"
          onClick={() => {
            setSearch("");

            setStatusFilter(
              "all"
            );

            setDriverFilters(
              emptyDriverFilters
            );
          }}
        />

        <DashboardCard
          title="Active"
          value={counts.active}
          subtitle="Currently active"
          icon={MdCheckCircle}
          iconClass="bg-green-100 text-green-600"
          onClick={() => {
            setStatusFilter(
              "active"
            );

            setDriverFilters({
              ...emptyDriverFilters,
              status: "active",
            });
          }}
        />

        <DashboardCard
          title="On Leave"
          value={counts.onLeave}
          subtitle="Currently on leave"
          icon={MdCalendarToday}
          iconClass="bg-yellow-100 text-yellow-600"
          onClick={() => {
            setStatusFilter(
              "on_leave"
            );

            setDriverFilters({
              ...emptyDriverFilters,
              status: "on_leave",
            });
          }}
        />

        <DashboardCard
          title="Suspended"
          value={counts.suspended}
          subtitle="Currently suspended"
          icon={MdWarning}
          iconClass="bg-red-100 text-red-600"
          onClick={() => {
            setStatusFilter(
              "suspended"
            );

            setDriverFilters({
              ...emptyDriverFilters,
              status: "suspended",
            });
          }}
        />

      </div>

      {/* ===================================================
          TOOLBAR
      =================================================== */}

      <div className="mt-6">

        <ModuleToolbar
          searchValue={search}
          onSearchChange={setSearch}
          searchPlaceholder="Search driver name, phone, license..."
          showFilter={false}
          onRefresh={fetchDrivers}
        >

          <div
            className="
              flex
              items-center
              gap-2
              text-sm
              text-slate-500
            "
          >
            <span>
              Showing
            </span>

            <span className="font-semibold text-slate-700">
              {filteredDrivers.length}
            </span>

            <span>
              drivers
            </span>
          </div>

          {/* QUICK STATUS */}

          <div className="relative min-w-[165px]">

            <MdFilterList
              size={20}
              className="
                pointer-events-none
                absolute
                left-3
                top-1/2
                -translate-y-1/2
                text-slate-400
              "
            />

            <select
              value={
                statusFilter
              }
              onChange={(event) => {
                const value =
                  event.target.value;

                setStatusFilter(
                  value
                );

                setDriverFilters(
                  (previous) => ({
                    ...previous,

                    status:
                      value ===
                      "all"
                        ? ""
                        : value,
                  })
                );
              }}
              className="
                h-11
                w-full
                appearance-none
                rounded-xl
                border
                border-slate-200
                bg-slate-50
                pl-10
                pr-9
                text-sm
                text-slate-700
                outline-none
                transition-all
                focus:border-blue-400
                focus:bg-white
                focus:ring-2
                focus:ring-blue-100
              "
            >

              <option value="all">
                All Status
              </option>

              {statusOptions.map(
                (status) => (
                  <option
                    key={status}
                    value={status}
                  >
                    {formatStatus(
                      status
                    )}
                  </option>
                )
              )}

            </select>

            <span
              className="
                pointer-events-none
                absolute
                right-2.5
                top-1/2
                -translate-y-1/2
                text-slate-400
              "
            >
              ▾
            </span>

          </div>

          {/* FILTER BUTTON */}

          <button
            type="button"
            onClick={() =>
              setShowFilterForm(
                true
              )
            }
            className="
              group
              relative
              flex
              h-11
              min-w-[150px]
              items-center
              justify-center
              gap-2
              rounded-xl
              border
              border-slate-200
              bg-slate-50
              px-4
              text-sm
              font-semibold
              text-slate-600
              outline-none
              transition-all
              duration-200
              hover:-translate-y-0.5
              hover:border-blue-200
              hover:bg-white
              hover:text-blue-600
              hover:shadow-md
              active:scale-95
            "
          >

            <MdFilterList
              size={20}
              className="
                transition-transform
                duration-300
                group-hover:rotate-12
              "
            />

            Filter

            {activeFilterCount >
              0 && (
              <span
                className="
                  flex
                  h-5
                  min-w-5
                  items-center
                  justify-center
                  rounded-full
                  bg-blue-600
                  px-1.5
                  text-[11px]
                  font-bold
                  text-white
                  shadow-sm
                "
              >
                {
                  activeFilterCount
                }
              </span>
            )}

          </button>

          {/* ROWS */}

          <div className="relative min-w-[140px]">

            <MdViewList
              size={20}
              className="
                pointer-events-none
                absolute
                left-3
                top-1/2
                -translate-y-1/2
                text-slate-400
              "
            />

            <select
              value={rowsPerPage}
              onChange={(event) =>
                setRowsPerPage(
                  Number(
                    event.target.value
                  )
                )
              }
              className="
                h-11
                w-full
                appearance-none
                rounded-xl
                border
                border-blue-400
                bg-white
                pl-10
                pr-9
                text-sm
                text-slate-700
                outline-none
                transition-all
                focus:ring-2
                focus:ring-blue-100
              "
            >
              <option value={5}>
                5 Rows
              </option>

              <option value={10}>
                10 Rows
              </option>

              <option value={20}>
                20 Rows
              </option>

              <option value={50}>
                50 Rows
              </option>
            </select>

            <span
              className="
                pointer-events-none
                absolute
                right-2.5
                top-1/2
                -translate-y-1/2
                text-slate-400
              "
            >
              ▾
            </span>

          </div>

        </ModuleToolbar>

      </div>

      {/* ===================================================
          TABLE
      =================================================== */}

      <div className="mt-6">

        <ModuleTableCard>

          <table className="w-full min-w-[1100px]">

            <thead>

              <tr
                className="
                  bg-gradient-to-r
                  from-[#0d162d]
                  via-[#12244a]
                  to-[#173c80]
                  text-left
                  text-sm
                  text-white
                "
              >

                <th className="px-5 py-4 font-semibold">
                  Driver Name
                </th>

                <th className="px-5 py-4 font-semibold">
                  Phone
                </th>

                <th className="px-5 py-4 font-semibold">
                  License
                </th>

                <th className="px-5 py-4 font-semibold">
                  Expiry
                </th>

                <th className="px-5 py-4 font-semibold">
                  Joining Date
                </th>

                <th className="px-5 py-4 font-semibold">
                  Status
                </th>

                <th className="px-5 py-4 text-center font-semibold">
                  Actions
                </th>

              </tr>

            </thead>

            <tbody>

              {loading ? (
                <tr>

                  <td
                    colSpan={7}
                    className="px-5 py-24 text-center"
                  >

                    <div className="flex flex-col items-center">

                      <div className="relative h-14 w-14">

                        <div
                          className="
                            absolute
                            inset-0
                            rounded-full
                            border-4
                            border-blue-100
                          "
                        />

                        <div
                          className="
                            absolute
                            inset-0
                            animate-spin
                            rounded-full
                            border-4
                            border-transparent
                            border-t-blue-600
                          "
                        />

                      </div>

                      <p className="mt-5 text-sm font-medium text-slate-500">
                        Loading drivers...
                      </p>

                    </div>

                  </td>

                </tr>
              ) : displayedDrivers.length ===
                0 ? (

                <tr>

                  <td
                    colSpan={7}
                    className="px-5 py-24 text-center"
                  >

                    <div
                      className="
                        mx-auto
                        flex
                        h-20
                        w-20
                        items-center
                        justify-center
                        rounded-3xl
                        bg-blue-50
                        text-blue-500
                      "
                    >
                      <MdPerson size={42} />
                    </div>

                    <p className="mt-4 font-semibold text-slate-700">
                      No drivers found
                    </p>

                    <p className="mt-1 text-sm text-slate-400">
                      Try changing your search or filters.
                    </p>

                    {(search ||
                      activeFilterCount >
                        0) && (
                      <button
                        type="button"
                        onClick={() => {
                          setSearch("");

                          handleClearDriverFilters();
                        }}
                        className="
                          mt-4
                          rounded-xl
                          bg-blue-50
                          px-4
                          py-2
                          text-xs
                          font-bold
                          text-blue-600
                          hover:bg-blue-100
                        "
                      >
                        Clear Search & Filters
                      </button>
                    )}

                  </td>

                </tr>
              ) : (

                displayedDrivers.map(
                  (driver, index) => (

                    <tr
                      key={
                        driver.id ??
                        `${driver.driver_name}-${index}`
                      }
                      className="
                        group
                        border-t
                        border-slate-100
                        transition-all
                        duration-200
                        hover:bg-blue-50/40
                      "
                      style={{
                        animation:
                          "fadeUp 0.35s ease-out both",

                        animationDelay:
                          `${index * 35}ms`,
                      }}
                    >

                      {/* DRIVER */}

                      <td className="px-5 py-4">

                        <div className="flex items-center gap-3">

                          <DriverAvatar
                            name={
                              driver.driver_name
                            }
                            photoUrl={
                              driver.photo_url
                            }
                            size="md"
                          />

                          <div className="min-w-0">

                            <p className="truncate font-semibold text-slate-700">
                              {displayValue(
                                driver.driver_name
                              )}
                            </p>

                          </div>

                        </div>

                      </td>

                      {/* PHONE */}

                      <td className="px-5 py-4">

                        <div className="flex items-center gap-2 text-sm text-slate-600">

                          <MdPhone
                            className="text-slate-400"
                            size={18}
                          />

                          {displayValue(
                            driver.phone
                          )}

                        </div>

                      </td>

                      {/* LICENSE */}

                      <td className="px-5 py-4">

                        <span className="font-medium text-slate-700">
                          {displayValue(
                            driver.license_number
                          )}
                        </span>

                      </td>

                      {/* EXPIRY */}

                      <td className="px-5 py-4">

                        <div className="flex items-center gap-2">

                          {!isExpired(
                            driver.license_expiry
                          ) && (
                            <MdCalendarToday
                              className="text-slate-400"
                              size={17}
                            />
                          )}

                          <LicenseExpiry
                            value={
                              driver.license_expiry
                            }
                          />

                        </div>

                      </td>

                      {/* JOINING DATE */}

                      <td className="px-5 py-4">

                        <div className="flex items-center gap-2 text-sm text-slate-600">

                          <MdCalendarToday
                            className="text-slate-400"
                            size={17}
                          />

                          {formatDate(
                            driver.joining_date
                          )}

                        </div>

                      </td>

                      {/* STATUS */}

                      <td className="px-5 py-4">

                        <span
                          className={`
                            inline-flex
                            items-center
                            gap-2
                            rounded-full
                            border
                            px-3
                            py-1.5
                            text-xs
                            font-bold
                            ${getStatusClass(
                              driver.status
                            )}
                          `}
                        >

                          <span
                            className={`
                              h-2
                              w-2
                              rounded-full
                              ${getStatusDot(
                                driver.status
                              )}
                            `}
                          />

                          {formatStatus(
                            driver.status
                          )}

                        </span>

                      </td>

                      {/* ACTIONS */}

                      <td className="px-5 py-4">

                        <div className="flex items-center justify-center gap-2">

                          <button
                            type="button"
                            title="View driver"
                            onClick={() =>
                              handleView(
                                driver
                              )
                            }
                            className="
                              flex
                              h-10
                              w-10
                              items-center
                              justify-center
                              rounded-xl
                              bg-blue-50
                              text-blue-600
                              transition-all
                              duration-200
                              hover:-translate-y-1
                              hover:bg-blue-100
                              hover:shadow-md
                              active:scale-90
                            "
                          >
                            <MdVisibility
                              size={20}
                            />
                          </button>

                          <button
                            type="button"
                            title="Edit driver"
                            onClick={() =>
                              handleEdit(
                                driver
                              )
                            }
                            className="
                              flex
                              h-10
                              w-10
                              items-center
                              justify-center
                              rounded-xl
                              bg-yellow-50
                              text-yellow-600
                              transition-all
                              duration-200
                              hover:-translate-y-1
                              hover:bg-yellow-100
                              hover:shadow-md
                              active:scale-90
                            "
                          >
                            <MdEdit
                              size={19}
                            />
                          </button>

                          <button
                            type="button"
                            title="Delete driver"
                            onClick={() =>
                              handleOpenDelete(
                                driver
                              )
                            }
                            className="
                              flex
                              h-10
                              w-10
                              items-center
                              justify-center
                              rounded-xl
                              bg-red-50
                              text-red-600
                              transition-all
                              duration-200
                              hover:-translate-y-1
                              hover:bg-red-100
                              hover:shadow-md
                              active:scale-90
                            "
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

          {/* =================================================
              PAGINATION
          ================================================= */}

          {!loading &&
            filteredDrivers.length >
              0 && (
              <div
                className="
                  flex
                  flex-col
                  gap-3
                  border-t
                  border-slate-100
                  px-5
                  py-4
                  sm:flex-row
                  sm:items-center
                  sm:justify-between
                "
              >

                <p className="text-sm text-slate-500">

                  Showing{" "}

                  <span className="font-semibold text-slate-700">
                    {startIndex + 1}
                  </span>{" "}

                  to{" "}

                  <span className="font-semibold text-slate-700">
                    {Math.min(
                      startIndex +
                        rowsPerPage,
                      filteredDrivers.length
                    )}
                  </span>{" "}

                  of{" "}

                  <span className="font-semibold text-slate-700">
                    {
                      filteredDrivers.length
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
                    className="
                      rounded-xl
                      border
                      border-slate-200
                      px-4
                      py-2
                      text-sm
                      font-medium
                      text-slate-600
                      transition-all
                      hover:bg-slate-50
                      disabled:cursor-not-allowed
                      disabled:opacity-40
                    "
                  >
                    Previous
                  </button>

                  <div
                    className="
                      rounded-xl
                      bg-blue-600
                      px-4
                      py-2
                      text-sm
                      font-semibold
                      text-white
                      shadow-md
                    "
                  >
                    {safeCurrentPage} /{" "}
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
                    className="
                      rounded-xl
                      border
                      border-slate-200
                      px-4
                      py-2
                      text-sm
                      font-medium
                      text-slate-600
                      transition-all
                      hover:bg-slate-50
                      disabled:cursor-not-allowed
                      disabled:opacity-40
                    "
                  >
                    Next
                  </button>

                </div>

              </div>
            )}

        </ModuleTableCard>

      </div>

      {/* =====================================================
          VIEW DRIVER MODAL

          IMPORTANT:
          Header now uses driver name.

          Example:
          "Arun Kumar"
          instead of:
          "View Driver / Driver ID"
      ===================================================== */}

      <CommonViewModel
        open={
          showViewModal &&
          Boolean(selectedDriver)
        }

        onClose={() => {
          setShowViewModal(false);
          setSelectedDriver(null);
        }}

        onEdit={
          selectedDriver
            ? () =>
                handleEdit(
                  selectedDriver
                )
            : undefined
        }

        title={
          selectedDriver?.driver_name ||
          "View Driver"
        }

        description="View complete driver information"

        entityName="Driver"

        entity={
          selectedDriver || {}
        }

        avatar={
          selectedDriver ? (
            <DriverAvatar
              name={
                selectedDriver.driver_name
              }
              photoUrl={
                selectedDriver.photo_url
              }
              size="xl"
            />
          ) : null
        }

        fields={viewFields}
      />

      {/* =====================================================
          ADD DRIVER
      ===================================================== */}

      <CommonAddForm
        open={showAddModal}

        onClose={() => {
          if (!saving) {
            setShowAddModal(false);
            setErrorMessage("");
            resetPhotoState();
          }
        }}

        onSubmit={
          handleAddDriver
        }

        title="Add Driver"

        description="Create a new driver profile"

        entityName="Driver"

        initialData={
          emptyForm
        }

        loading={saving}

        avatar={
          <DriverAvatar
            name="Driver"
            photoUrl={photoPreview || null}
            size="md"
          />
        }

        fields={
          driverFormFields
        }

        renderPreview={() => renderPhotoPicker("")}
      />

      {/* =====================================================
          EDIT DRIVER
      ===================================================== */}

      <CommonEditForm
        open={
          showEditModal &&
          Boolean(selectedDriver)
        }

        onClose={() => {
          if (!saving) {
            setShowEditModal(
              false
            );

            setSelectedDriver(
              null
            );

            setErrorMessage("");
            resetPhotoState();
          }
        }}

        onSubmit={
          handleUpdateDriver
        }

        title="Edit Driver"

        description="Update driver information"

        entityName="Driver"

        initialData={
          editInitialData
        }

        loading={saving}

        avatar={
          selectedDriver ? (
            <DriverAvatar
              name={
                selectedDriver.driver_name
              }
              photoUrl={
                photoPreview ||
                (!removeExistingPhoto
                  ? selectedDriver.photo_url
                  : null)
              }
              size="md"
            />
          ) : null
        }

        fields={
          driverFormFields
        }

        renderPreview={() =>
          renderPhotoPicker(selectedDriver?.photo_url || "")
        }
      />

      {/* =====================================================
          DELETE DRIVER
      ===================================================== */}

      <CommonDeleteModel
        open={
          showDeleteModal &&
          Boolean(selectedDriver)
        }

        onClose={() => {
          if (!saving) {
            setShowDeleteModal(
              false
            );

            setSelectedDriver(
              null
            );
          }
        }}

        onConfirm={
          handleDeleteDriver
        }

        entityName="Driver"

        title="Delete Driver"

        description="
          Are you sure you want to permanently
          delete this driver? If another database
          record references this driver, the driver
          will be marked inactive instead.
        "

        entity={
          selectedDriver || {}
        }

        loading={saving}

        avatar={
          selectedDriver ? (
            <DriverAvatar
              name={
                selectedDriver.driver_name
              }
              photoUrl={
                selectedDriver.photo_url
              }
              size="md"
            />
          ) : null
        }
      />

      {/* =====================================================
          DRIVER FILTER FORM

          Driver Name / Phone / License:
          searchable-select

          Status:
          normal select

          Dates:
          date picker
      ===================================================== */}

      <CommonFilterForm
        isOpen={
          showFilterForm
        }

        onClose={() =>
          setShowFilterForm(
            false
          )
        }

        onApply={
          handleApplyDriverFilters
        }

        onClear={
          handleClearDriverFilters
        }

        moduleLabel="DRIVERS"

        title="Filter Drivers"

        fields={
          driverFilterFields
        }

        initialValues={
          driverFilters
        }

        clearLabel="Clear"

        applyLabel="Apply Filters"
      />

      {/* =====================================================
          ANIMATION
      ===================================================== */}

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
      `}</style>

    </div>
  );
};

export default Driver;