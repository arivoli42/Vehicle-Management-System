import React, {
  useEffect,
  useMemo,
  useState,
} from "react";

import {
  MdFilterList,
  MdViewList,
  MdDirectionsCar,
  MdTwoWheeler,
  MdElectricScooter,
  MdAgriculture,
  MdLocalShipping,
  MdDirectionsBus,
  MdConstruction,
  MdClose,
  MdEdit,
  MdDelete,
  MdVisibility,
  MdAdd,
  MdCheckCircle,
  MdWarning,
  MdLocalGasStation,
  MdBuild,
  MdLocalTaxi,
  MdInventory2,
  MdExpandMore,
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
   FORM OPTIONS
========================================================= */

const emptyForm = {
  vehicle_number: "",
  vehicle_name: "",
  brand: "",
  model: "",
  vehicle_type: "",
  fuel_type: "",
  current_odometer: "",
  year_of_manufacturing: "",
  status: "active",
};

const statusOptions = [
  "active",
  "inactive",
  "maintenance",
];

const vehicleTypeOptions = [
  "Car",
  "SUV",
  "Sedan",
  "Hatchback",
  "MUV / MPV",
  "Pickup",
  "Van",
  "Bus",
  "Truck",
  "Lorry",
  "Bike",
  "Motorcycle",
  "Scooty",
  "Scooter",
  "Electric Scooter",
  "Tractor",
  "Excavator",
  "JCB / Backhoe Loader",
  "Construction Equipment",
  "Other",
];

const fuelTypeOptions = [
  "Petrol",
  "Diesel",
  "CNG",
  "LPG",
  "Electric",
  "Hybrid",
  "Petrol + CNG",
  "Hydrogen",
  "Other",
];

const emptyVehicleFilters = {
  vehicle_name: "",
  brand: "",
  vehicle_number: "",
  status: "",
};

/* =========================================================
   NORMALIZATION
========================================================= */

const normalize = (value) =>
  String(value || "")
    .trim()
    .toLowerCase()
    .replace(/\s+/g, " ");

const compact = (value) =>
  normalize(value).replace(
    /[^a-z0-9]/g,
    ""
  );

/* =========================================================
   VEHICLE TYPE ICON
========================================================= */

const getVehicleTypeIcon = (type) => {
  const value = normalize(type);

  if (
    value.includes("bike") ||
    value.includes("motorcycle")
  ) {
    return MdTwoWheeler;
  }

  if (
    value.includes("scooty") ||
    value.includes("scooter")
  ) {
    return MdElectricScooter;
  }

  if (
    value.includes("tractor") ||
    value.includes("agriculture")
  ) {
    return MdAgriculture;
  }

  if (
    value.includes("jcb") ||
    value.includes("excavator") ||
    value.includes("construction") ||
    value.includes("backhoe")
  ) {
    return MdConstruction;
  }

  if (
    value.includes("truck") ||
    value.includes("lorry") ||
    value.includes("pickup")
  ) {
    return MdLocalShipping;
  }

  if (
    value.includes("bus") ||
    value.includes("van")
  ) {
    return MdDirectionsBus;
  }

  if (value.includes("taxi")) {
    return MdLocalTaxi;
  }

  return MdDirectionsCar;
};

/* =========================================================
   DATABASE LOGO MATCH
========================================================= */

const getDatabaseVehicleLogo = (
  brand,
  vehicleType,
  brandLogos
) => {
  if (
    !brand ||
    !Array.isArray(brandLogos)
  ) {
    return null;
  }

  const normalizedBrand = normalize(brand);
  const compactBrand = compact(brand);
  const normalizedType = normalize(
    vehicleType
  );

  /*
   * First try:
   * Brand + vehicle type
   */
  const exactMatch = brandLogos.find(
    (item) => {
      const itemBrand = normalize(
        item.brand_name
      );

      const itemType = normalize(
        item.vehicle_type
      );

      const brandMatches =
        itemBrand === normalizedBrand ||
        compact(item.brand_name) ===
          compactBrand;

      const typeMatches =
        !normalizedType ||
        !itemType ||
        itemType === normalizedType;

      return (
        brandMatches &&
        typeMatches &&
        Boolean(item.logo_url)
      );
    }
  );

  if (exactMatch?.logo_url) {
    return exactMatch.logo_url;
  }

  /*
   * Second try:
   * Brand only
   *
   * This is important for TVS.
   *
   * Example:
   * Database:
   * TVS | Motorcycle | logo
   *
   * Vehicle:
   * TVS | Bike
   *
   * It will still find the TVS logo.
   */
  const brandOnlyMatch =
    brandLogos.find((item) => {
      const itemBrand = normalize(
        item.brand_name
      );

      return (
        (
          itemBrand === normalizedBrand ||
          compact(item.brand_name) ===
            compactBrand
        ) &&
        Boolean(item.logo_url)
      );
    });

  return brandOnlyMatch?.logo_url || null;
};

/* =========================================================
   DATABASE VEHICLE LOGO
========================================================= */

const VehicleLogo = ({
  brand,
  vehicleType,
  logoUrl,
  size = "normal",
}) => {
  const [imageFailed, setImageFailed] =
    useState(false);

  useEffect(() => {
    setImageFailed(false);
  }, [logoUrl, brand, vehicleType]);

  const TypeIcon =
    getVehicleTypeIcon(vehicleType);

  const isLarge =
    size === "lg" ||
    size === "large";

  return (
    <div
      title={brand || "Vehicle"}
      className={`
        group/logo
        relative
        flex
        shrink-0
        items-center
        justify-center
        overflow-hidden
        border
        border-slate-200
        bg-gradient-to-br
        from-white
        via-slate-50
        to-blue-50
        shadow-sm
        transition-all
        duration-300
        hover:-translate-y-1
        hover:shadow-md
        ${
          isLarge
            ? "h-24 w-24 rounded-3xl"
            : "h-12 w-12 rounded-2xl"
        }
      `}
    >
      {logoUrl && !imageFailed ? (
        <img
          src={logoUrl}
          alt={`${brand || "Vehicle"} logo`}
          className="
            h-[68%]
            w-[68%]
            object-contain
            transition-transform
            duration-300
            group-hover/logo:scale-110
          "
          onError={() =>
            setImageFailed(true)
          }
        />
      ) : (
        <TypeIcon
          size={isLarge ? 45 : 25}
          className="text-[#1769ff]"
        />
      )}

      <div className="pointer-events-none absolute inset-0 rounded-[inherit] bg-blue-400/0 transition-all duration-300 group-hover/logo:bg-blue-400/5" />
    </div>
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
}) => (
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
    <div className="absolute -right-8 -top-8 h-24 w-24 rounded-full bg-blue-50 transition-transform duration-500 group-hover:scale-150" />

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

/* =========================================================
   VEHICLE
========================================================= */

const Vehicle = () => {
  const [vehicles, setVehicles] =
    useState([]);

  const [vehicleBrandLogos, setVehicleBrandLogos] =
    useState([]);

  const [loading, setLoading] =
    useState(true);

  const [saving, setSaving] =
    useState(false);

  const [search, setSearch] =
    useState("");

  const [statusFilter, setStatusFilter] =
    useState("all");

  const [showFilterForm, setShowFilterForm] =
    useState(false);

  const [vehicleFilters, setVehicleFilters] =
    useState(emptyVehicleFilters);

  const [rowsPerPage, setRowsPerPage] =
    useState(10);

  const [currentPage, setCurrentPage] =
    useState(1);

  const [selectedVehicle, setSelectedVehicle] =
    useState(null);

  const [showViewModal, setShowViewModal] =
    useState(false);

  const [showEditModal, setShowEditModal] =
    useState(false);

  const [showDeleteModal, setShowDeleteModal] =
    useState(false);

  const [showAddModal, setShowAddModal] =
    useState(false);

  const [editForm, setEditForm] =
    useState(emptyForm);

  const [errorMessage, setErrorMessage] =
    useState("");

  const [successMessage, setSuccessMessage] =
    useState("");

  /* =======================================================
     FETCH BRAND LOGOS
  ======================================================= */

  const fetchVehicleBrandLogos =
    async () => {
      try {
        const {
          data,
          error,
        } = await supabase
          .from("vehicle_brands")
          .select(
            "brand_name, vehicle_type, logo_path, logo_url, is_active"
          )
          .eq("is_active", true);

        if (error) {
          throw error;
        }

        const logos = (data || [])
          .map((item) => {
            let logoUrl =
              item.logo_url || null;

            /*
             * If logo_url is empty,
             * use Supabase Storage.
             */
            if (
              !logoUrl &&
              item.logo_path
            ) {
              const {
                data: publicUrlData,
              } = supabase.storage
                .from(
                  "vehicle-brand-logos"
                )
                .getPublicUrl(
                  item.logo_path
                );

              logoUrl =
                publicUrlData?.publicUrl ||
                null;
            }

            return {
              ...item,
              logo_url: logoUrl,
            };
          })
          .filter(
            (item) =>
              Boolean(item.logo_url)
          );

        setVehicleBrandLogos(logos);

        console.log(
          "VEHICLE BRAND LOGOS:",
          logos
        );
      } catch (error) {
        console.error(
          "SUPABASE VEHICLE BRAND LOGO ERROR:",
          error
        );

        setVehicleBrandLogos([]);
      }
    };

  /* =======================================================
     FETCH VEHICLES
  ======================================================= */

  const fetchVehicles = async () => {
    try {
      setLoading(true);
      setErrorMessage("");

      const {
        data,
        error,
      } = await supabase
        .from("vehicle")
        .select("*")
        .order("vehicle_number", {
          ascending: true,
        });

      if (error) {
        throw error;
      }

      setVehicles(data || []);
    } catch (error) {
      console.error(
        "SUPABASE VEHICLE ERROR:",
        error
      );

      setErrorMessage(
        error?.message ||
          "Unable to load vehicles."
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchVehicles();
    fetchVehicleBrandLogos();
  }, []);

  /* =======================================================
     BRAND OPTIONS FROM DATABASE
  ======================================================= */

  const brandOptions = useMemo(() => {
    const uniqueBrands = new Map();

    vehicleBrandLogos.forEach((item) => {
      const name = String(
        item.brand_name || ""
      ).trim();

      if (!name) return;

      const key = compact(name);

      if (!uniqueBrands.has(key)) {
        uniqueBrands.set(key, name);
      }
    });

    /*
     * Also include brands already
     * present in vehicle table.
     */
    vehicles.forEach((vehicle) => {
      const name = String(
        vehicle.brand || ""
      ).trim();

      if (!name) return;

      const key = compact(name);

      if (!uniqueBrands.has(key)) {
        uniqueBrands.set(key, name);
      }
    });

    return Array.from(
      uniqueBrands.values()
    )
      .sort((a, b) =>
        a.localeCompare(b)
      )
      .map((brand) => ({
        label: brand,
        value: brand,
      }));
  }, [
    vehicleBrandLogos,
    vehicles,
  ]);

  /* =======================================================
     COUNTS
  ======================================================= */

  const dashboardCounts = useMemo(() => {
    const active =
      vehicles.filter(
        (vehicle) =>
          normalize(vehicle.status) ===
          "active"
      ).length;

    const maintenance =
      vehicles.filter(
        (vehicle) =>
          normalize(vehicle.status) ===
          "maintenance"
      ).length;

    const inactive =
      vehicles.filter(
        (vehicle) =>
          normalize(vehicle.status) ===
          "inactive"
      ).length;

    return {
      total: vehicles.length,
      active,
      maintenance,
      inactive,
    };
  }, [vehicles]);

  /* =======================================================
     FILTERED VEHICLES
  ======================================================= */

  const filteredVehicles = useMemo(() => {
    const searchValue =
      normalize(search);

    const filterVehicleName =
      normalize(
        vehicleFilters.vehicle_name
      );

    const filterBrand =
      normalize(
        vehicleFilters.brand
      );

    const filterVehicleNumber =
      normalize(
        vehicleFilters.vehicle_number
      );

    const filterStatus =
      normalize(
        vehicleFilters.status
      );

    return vehicles.filter(
      (vehicle) => {
        const searchable = [
          vehicle.vehicle_number,
          vehicle.vehicle_name,
          vehicle.brand,
          vehicle.model,
          vehicle.vehicle_type,
          vehicle.fuel_type,
        ]
          .filter(Boolean)
          .join(" ")
          .toLowerCase();

        const matchesSearch =
          !searchValue ||
          searchable.includes(
            searchValue
          );

        const matchesStatus =
          !filterStatus ||
          filterStatus === "all" ||
          normalize(
            vehicle.status
          ) === filterStatus;

        const matchesVehicleName =
          !filterVehicleName ||
          normalize(
            vehicle.vehicle_name
          ).includes(
            filterVehicleName
          );

        const matchesBrand =
          !filterBrand ||
          normalize(
            vehicle.brand
          ).includes(filterBrand);

        const matchesVehicleNumber =
          !filterVehicleNumber ||
          normalize(
            vehicle.vehicle_number
          ).includes(
            filterVehicleNumber
          );

        return (
          matchesSearch &&
          matchesStatus &&
          matchesVehicleName &&
          matchesBrand &&
          matchesVehicleNumber
        );
      }
    );
  }, [
    vehicles,
    search,
    vehicleFilters,
  ]);

  /* =======================================================
     FILTER OPTIONS FROM DATABASE
  ======================================================= */

  const vehicleFilterFields = useMemo(() => {
    const brands = [
      ...new Set(
        vehicles
          .map((vehicle) =>
            String(
              vehicle.brand || ""
            ).trim()
          )
          .filter(Boolean)
      ),
    ].sort((a, b) =>
      a.localeCompare(b)
    );

    const vehicleNames = [
      ...new Set(
        vehicles
          .map((vehicle) =>
            String(
              vehicle.vehicle_name ||
                ""
            ).trim()
          )
          .filter(Boolean)
      ),
    ].sort((a, b) =>
      a.localeCompare(b)
    );

    const vehicleNumbers = [
      ...new Set(
        vehicles
          .map((vehicle) =>
            String(
              vehicle.vehicle_number ||
                ""
            ).trim()
          )
          .filter(Boolean)
      ),
    ].sort((a, b) =>
      a.localeCompare(b)
    );

    return [
      {
        name: "vehicle_name",
        label: "Vehicle Name",
        type: "searchable-select",
        placeholder:
          "Type vehicle name...",
        options: [
          {
            label:
              "All vehicle names",
            value: "",
          },
          ...vehicleNames.map(
            (name) => ({
              label: name,
              value: name,
            })
          ),
        ],
      },

      {
        name: "brand",
        label: "Brand",
        type: "searchable-select",
        placeholder:
          "Type brand...",
        options: [
          {
            label: "All brands",
            value: "",
          },
          ...brands.map(
            (brand) => ({
              label: brand,
              value: brand,
            })
          ),
        ],
      },

      {
        name: "vehicle_number",
        label: "Vehicle Number",
        type: "searchable-select",
        placeholder:
          "Type vehicle number...",
        options: [
          {
            label:
              "All vehicle numbers",
            value: "",
          },
          ...vehicleNumbers.map(
            (number) => ({
              label: number,
              value: number,
            })
          ),
        ],
      },

      {
        name: "status",
        label: "Status",
        type: "select",
        options: [
          {
            label: "All statuses",
            value: "",
          },
          {
            label: "Active",
            value: "active",
          },
          {
            label: "Inactive",
            value: "inactive",
          },
          {
            label: "Maintenance",
            value: "maintenance",
          },
        ],
      },
    ];
  }, [vehicles]);

  const activeFilterCount =
    Object.values(
      vehicleFilters
    ).filter(
      (value) =>
        String(value || "").trim() !== ""
    ).length;

  const handleApplyVehicleFilters =
    (values) => {
      const nextFilters = {
        ...emptyVehicleFilters,
        ...(values || {}),
      };

      setVehicleFilters(
        nextFilters
      );

      setStatusFilter(
        nextFilters.status ||
          "all"
      );

      setCurrentPage(1);
      setShowFilterForm(false);
    };

  const handleClearVehicleFilters =
    () => {
      setVehicleFilters(
        emptyVehicleFilters
      );

      setStatusFilter("all");
      setCurrentPage(1);
    };

  /* =======================================================
     PAGINATION
  ======================================================= */

  const totalPages = Math.max(
    1,
    Math.ceil(
      filteredVehicles.length /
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

  const displayedVehicles =
    filteredVehicles.slice(
      startIndex,
      startIndex +
        rowsPerPage
    );

  useEffect(() => {
    setCurrentPage(1);
  }, [
    search,
    statusFilter,
    vehicleFilters,
    rowsPerPage,
  ]);

  /* =======================================================
     MESSAGES
  ======================================================= */

  const showSuccess = (
    message
  ) => {
    setSuccessMessage(message);

    window.setTimeout(() => {
      setSuccessMessage("");
    }, 3000);
  };

  /* =======================================================
     STATUS
  ======================================================= */

  const getStatusClass = (
    status
  ) => {
    const value =
      normalize(status);

    if (value === "active") {
      return "bg-green-100 text-green-700 border border-green-200";
    }

    if (
      value === "inactive"
    ) {
      return "bg-red-100 text-red-700 border border-red-200";
    }

    if (
      value === "maintenance"
    ) {
      return "bg-yellow-100 text-yellow-700 border border-yellow-200";
    }

    return "bg-gray-100 text-gray-700 border border-gray-200";
  };

  const getStatusDotClass = (
    status
  ) => {
    const value =
      normalize(status);

    if (value === "active")
      return "bg-green-500";

    if (
      value === "maintenance"
    )
      return "bg-yellow-500";

    return "bg-red-500";
  };

  /* =======================================================
     VIEW
  ======================================================= */

  const handleView = (
    vehicle
  ) => {
    setSelectedVehicle(vehicle);
    setShowViewModal(true);
  };

  /* =======================================================
     EDIT
  ======================================================= */

  const handleEdit = (
    vehicle
  ) => {
    setSelectedVehicle(vehicle);

    setEditForm({
      vehicle_number:
        vehicle.vehicle_number ||
        "",

      vehicle_name:
        vehicle.vehicle_name ||
        "",

      brand:
        vehicle.brand || "",

      model:
        vehicle.model || "",

      vehicle_type:
        vehicle.vehicle_type ||
        "",

      fuel_type:
        vehicle.fuel_type ||
        "",

      current_odometer:
        vehicle.current_odometer ??
        "",

      year_of_manufacturing:
        vehicle.year_of_manufacturing ??
        "",

      status:
        vehicle.status ||
        "active",
    });

    setErrorMessage("");
    setShowViewModal(false);
    setShowEditModal(true);
  };

  /* =======================================================
     PAYLOAD
  ======================================================= */



  const buildPayload = (
    formData
  ) => ({
    vehicle_number:
      String(
        formData?.vehicle_number ||
          ""
      ).trim(),

    vehicle_name:
      String(
        formData?.vehicle_name ||
          ""
      ).trim() || null,

    brand:
      String(
        formData?.brand || ""
      ).trim() || null,

    model:
      String(
        formData?.model || ""
      ).trim() || null,

    vehicle_type:
      String(
        formData?.vehicle_type ||
          ""
      ).trim() || null,

    fuel_type:
      String(
        formData?.fuel_type ||
          ""
      ).trim() || null,

    current_odometer:
      formData?.current_odometer ===
        "" ||
      formData?.current_odometer ===
        null ||
      formData?.current_odometer ===
        undefined
        ? null
        : Number(
            formData.current_odometer
          ),

    year_of_manufacturing:
      formData?.year_of_manufacturing ===
        "" ||
      formData?.year_of_manufacturing ===
        null ||
      formData?.year_of_manufacturing ===
        undefined
        ? null
        : Number(
            formData.year_of_manufacturing
          ),

    status:
      formData?.status ||
      "active",
  });

  /* =======================================================
     ADD
  ======================================================= */

  const handleAddVehicle =
    async (formData) => {
      if (
        !String(
          formData?.vehicle_number ||
            ""
        ).trim()
      ) {
        setErrorMessage(
          "Vehicle number is required."
        );
        return;
      }

      try {
        setSaving(true);
        setErrorMessage("");

        const payload =
          buildPayload(formData);

        const { error } =
          await supabase
            .from("vehicle")
            .insert([
              payload,
            ]);

        if (error) {
          throw error;
        }

        setShowAddModal(false);
        setEditForm(emptyForm);

        await fetchVehicles();

        showSuccess(
          "Vehicle added successfully."
        );
      } catch (error) {
        console.error(
          "ADD VEHICLE ERROR:",
          error,
          error?.details,
          error?.hint,
          error?.code
        );

        setErrorMessage(
          error?.message ||
            error?.details ||
            "Unable to add vehicle."
        );
      } finally {
        setSaving(false);
      }
    };

  /* =======================================================
     UPDATE
  ======================================================= */

  const handleUpdateVehicle =
    async (formData) => {
      if (
        !selectedVehicle?.id
      ) {
        setErrorMessage(
          "Vehicle ID is missing."
        );
        return;
      }

      if (
        !String(
          formData?.vehicle_number ||
            ""
        ).trim()
      ) {
        setErrorMessage(
          "Vehicle number is required."
        );
        return;
      }

      try {
        setSaving(true);
        setErrorMessage("");

        const payload =
          buildPayload(formData);

        const { error } =
          await supabase
            .from("vehicle")
            .update(payload)
            .eq(
              "id",
              selectedVehicle.id
            );

        if (error) {
          throw error;
        }
setShowEditModal(false);
        setSelectedVehicle(null);

        await fetchVehicles();

        showSuccess(
          "Vehicle updated successfully."
        );
      } catch (error) {
        console.error(
          "UPDATE VEHICLE ERROR:",
          error
        );

        setErrorMessage(
          error?.message ||
            "Unable to update vehicle."
        );
      } finally {
        setSaving(false);
      }
    };

  /* =======================================================
     DELETE
  ======================================================= */

  const handleDeleteVehicle =
    async () => {
      if (
        !selectedVehicle?.id
      ) {
        setErrorMessage(
          "Vehicle ID is missing."
        );
        return;
      }

      try {
        setSaving(true);
        setErrorMessage("");

        const { error } =
          await supabase
            .from("vehicle")
            .delete()
            .eq(
              "id",
              selectedVehicle.id
            );

        if (error) {
          throw error;
        }

        setVehicles(
          (previous) =>
            previous.filter(
              (vehicle) =>
                vehicle.id !==
                selectedVehicle.id
            )
        );
setShowDeleteModal(false);
        setSelectedVehicle(null);

        showSuccess(
          "Vehicle permanently deleted."
        );
      } catch (error) {
        console.error(
          "DELETE VEHICLE ERROR:",
          error
        );

        setErrorMessage(
          error?.message ||
            "Unable to delete vehicle."
        );
      } finally {
        setSaving(false);
      }
    };

  /* =======================================================
     ADD MODAL
  ======================================================= */

  const openAddModal = () => {
    setEditForm(emptyForm);
    setSelectedVehicle(null);
    setErrorMessage("");
    setShowAddModal(true);
  };

  /* =======================================================
     DISPLAY
  ======================================================= */

  const displayValue = (
    value
  ) => {
    if (
      value === null ||
      value === undefined ||
      value === ""
    ) {
      return "—";
    }

    return value;
  };

  /* =======================================================
     BRAND PREVIEW
  ======================================================= */

  const renderBrandPreview = (
    formData
  ) => {
    const brand =
      formData?.brand || "";

    const vehicleType =
      formData?.vehicle_type ||
      "";

    const logoUrl =
      getDatabaseVehicleLogo(
        brand,
        vehicleType,
        vehicleBrandLogos
      );

    return (
      <div
        className="
          overflow-hidden
          rounded-2xl
          border
          border-blue-100
          bg-gradient-to-r
          from-blue-50
          to-indigo-50
          p-4
        "
      >
        <div className="flex items-center gap-4">
          <VehicleLogo
            brand={brand}
            vehicleType={vehicleType}
            logoUrl={logoUrl}
          />

          <div className="min-w-0 flex-1">
            <p className="text-[11px] font-bold uppercase tracking-wider text-blue-500">
              Logo Preview
            </p>

            <p className="mt-1 truncate font-bold text-slate-800">
              {brand ||
                "Enter a brand"}
            </p>

            <p className="mt-1 text-xs text-slate-500">
              Logo automatically changes
              with the brand.
            </p>
          </div>
        </div>
      </div>
    );
  };

  /* =======================================================
     RENDER
  ======================================================= */

  return (
    <div className="min-h-full bg-[#eef3f8] p-4 sm:p-5 lg:p-6">

      {/* HEADER */}

      <ModuleHeader
        icon={
          <MdDirectionsCar size={27} />
        }
        title="Vehicles"
        description="Manage and monitor all company vehicles"
        actionLabel="Add Vehicle"
        actionIcon={
          <MdAdd
            size={22}
            className="transition-transform duration-300 group-hover:rotate-90"
          />
        }
        onAction={openAddModal}
      />

      {/* SUCCESS */}

      {successMessage && (
        <div className="fixed right-4 top-4 z-[200] flex max-w-[calc(100vw-2rem)] items-center gap-3 rounded-2xl border border-green-200 bg-white px-5 py-4 text-sm font-semibold text-green-700 shadow-2xl sm:right-6 sm:top-6">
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
              <MdClose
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
              className="shrink-0 text-lg font-bold text-red-400 hover:text-red-700"
            >
              <MdClose />
            </button>
          </div>
        </div>
      )}

      {/* DASHBOARD */}

      <div className="mb-6 grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <DashboardCard
          title="Total Vehicles"
          value={
            dashboardCounts.total
          }
          subtitle="All registered vehicles"
          icon={MdInventory2}
          iconClass="bg-blue-100 text-blue-600"
          onClick={() => {
            setStatusFilter("all");
            setSearch("");
            setVehicleFilters(
              emptyVehicleFilters
            );
          }}
        />

        <DashboardCard
          title="Active Vehicles"
          value={
            dashboardCounts.active
          }
          subtitle="Currently available"
          icon={MdCheckCircle}
          iconClass="bg-green-100 text-green-600"
          onClick={() => {
            setStatusFilter(
              "active"
            );

            setVehicleFilters({
              ...emptyVehicleFilters,
              status: "active",
            });
          }}
        />

        <DashboardCard
          title="Maintenance"
          value={
            dashboardCounts.maintenance
          }
          subtitle="Vehicles under service"
          icon={MdBuild}
          iconClass="bg-yellow-100 text-yellow-600"
          onClick={() => {
            setStatusFilter(
              "maintenance"
            );

            setVehicleFilters({
              ...emptyVehicleFilters,
              status:
                "maintenance",
            });
          }}
        />

        <DashboardCard
          title="Inactive Vehicles"
          value={
            dashboardCounts.inactive
          }
          subtitle="Currently inactive"
          icon={MdWarning}
          iconClass="bg-red-100 text-red-600"
          onClick={() => {
            setStatusFilter(
              "inactive"
            );

            setVehicleFilters({
              ...emptyVehicleFilters,
              status: "inactive",
            });
          }}
        />
      </div>

      {/* TOOLBAR */}

      <div className="mt-6">
        <ModuleToolbar
          searchValue={search}
          onSearchChange={setSearch}
          searchPlaceholder="Search by vehicle number, name, brand, model..."
          showFilter={false}
          onRefresh={fetchVehicles}
        >
          <div className="flex items-center gap-2 text-sm text-slate-500">
            <span>Showing</span>

            <span className="font-semibold text-slate-700">
              {
                filteredVehicles.length
              }
            </span>

            <span>vehicles</span>
          </div>

          <button
            type="button"
            onClick={() =>
              setShowFilterForm(true)
            }
            className="
              group
              relative
              flex
              h-11
              min-w-[165px]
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
              transition-all
              hover:border-blue-200
              hover:bg-white
              hover:text-blue-600
              hover:shadow-md
            "
          >
            <MdFilterList
              size={20}
            />

            Filter

            {activeFilterCount >
              0 && (
              <span className="flex h-5 min-w-5 items-center justify-center rounded-full bg-blue-600 px-1.5 text-[11px] font-bold text-white">
                {
                  activeFilterCount
                }
              </span>
            )}
          </button>

          <div className="relative min-w-[140px]">
            <MdViewList
              size={20}
              className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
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

            <MdExpandMore
              className="pointer-events-none absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400"
              size={20}
            />
          </div>
        </ModuleToolbar>
      </div>

      {/* TABLE */}

      <div className="mt-6">
        <ModuleTableCard>
          <table className="w-full min-w-[1100px]">
            <thead>
              <tr className="bg-gradient-to-r from-[#0d162d] via-[#12244a] to-[#173c80] text-left text-sm text-white">
                <th className="px-5 py-4 font-semibold">
                  Vehicle No
                </th>

                <th className="px-5 py-4 font-semibold">
                  Vehicle Name
                </th>

                <th className="px-5 py-4 font-semibold">
                  Brand
                </th>

                <th className="px-5 py-4 font-semibold">
                  Model
                </th>

                <th className="px-5 py-4 font-semibold">
                  Type
                </th>

                <th className="px-5 py-4 font-semibold">
                  Fuel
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
                    colSpan="8"
                    className="px-5 py-20 text-center"
                  >
                    <div className="flex flex-col items-center">
                      <div className="relative h-14 w-14">
                        <div className="absolute inset-0 rounded-full border-4 border-blue-100" />

                        <div className="absolute inset-0 animate-spin rounded-full border-4 border-transparent border-t-blue-600" />
                      </div>

                      <p className="mt-5 text-sm text-slate-500">
                        Loading vehicles...
                      </p>
                    </div>
                  </td>
                </tr>
              ) : displayedVehicles.length === 0 ? (
                <tr>
                  <td
                    colSpan="8"
                    className="px-5 py-20 text-center"
                  >
                    <div className="mx-auto flex h-20 w-20 items-center justify-center rounded-3xl bg-blue-50 text-blue-500">
                      <MdDirectionsCar size={42} />
                    </div>

                    <p className="mt-4 font-semibold text-slate-700">
                      No vehicles found
                    </p>

                    <p className="mt-1 text-sm text-slate-500">
                      Try changing your search or filter.
                    </p>
                  </td>
                </tr>
              ) : (
                displayedVehicles.map(
                  (
                    vehicle,
                    index
                  ) => {
                    const logoUrl =
                      getDatabaseVehicleLogo(
                        vehicle.brand,
                        vehicle.vehicle_type,
                        vehicleBrandLogos
                      );

                    return (
                      <tr
                        key={
                          vehicle.id
                        }
                        className="group border-t border-slate-100 transition-all duration-300 hover:bg-blue-50/40"
                        style={{
                          animation:
                            "fadeUp 0.35s ease-out both",
                          animationDelay: `${
                            index * 45
                          }ms`,
                        }}
                      >
                        <td className="px-5 py-4">
                          <div className="flex items-center gap-3">
                            <VehicleLogo
                              brand={
                                vehicle.brand
                              }
                              vehicleType={
                                vehicle.vehicle_type
                              }
                              logoUrl={
                                logoUrl
                              }
                            />

                            <div className="min-w-0">
                              <div className="font-semibold text-[#17233f] group-hover:text-blue-700">
                                {displayValue(
                                  vehicle.vehicle_number
                                )}
                              </div>

                              <div className="text-xs text-slate-400">
                                ID:{" "}
                                {vehicle.id
                                  ? String(
                                      vehicle.id
                                    ).slice(
                                      0,
                                      8
                                    )
                                  : "—"}
                              </div>
                            </div>
                          </div>
                        </td>

                        <td className="px-5 py-4 text-sm text-slate-700">
                          {displayValue(
                            vehicle.vehicle_name
                          )}
                        </td>

                        <td className="px-5 py-4 text-sm font-medium text-slate-700">
                          {displayValue(
                            vehicle.brand
                          )}
                        </td>

                        <td className="px-5 py-4 text-sm text-slate-700">
                          {displayValue(
                            vehicle.model
                          )}
                        </td>

                        <td className="px-5 py-4 text-sm text-slate-700">
                          <div className="flex items-center gap-2">
                            {React.createElement(
                              getVehicleTypeIcon(
                                vehicle.vehicle_type
                              ),
                              {
                                size: 19,
                                className:
                                  "text-blue-500",
                              }
                            )}

                            {displayValue(
                              vehicle.vehicle_type
                            )}
                          </div>
                        </td>

                        <td className="px-5 py-4 text-sm text-slate-700">
                          <div className="flex items-center gap-2">
                            <MdLocalGasStation
                              size={18}
                              className="text-slate-400"
                            />

                            {displayValue(
                              vehicle.fuel_type
                            )}
                          </div>
                        </td>

                        <td className="px-5 py-4">
                          <span
                            className={`
                              inline-flex
                              items-center
                              gap-1.5
                              rounded-full
                              px-3
                              py-1
                              text-xs
                              font-semibold
                              capitalize
                              ${getStatusClass(
                                vehicle.status
                              )}
                            `}
                          >
                            <span
                              className={`
                                h-1.5
                                w-1.5
                                rounded-full
                                ${getStatusDotClass(
                                  vehicle.status
                                )}
                              `}
                            />

                            {displayValue(
                              vehicle.status
                            )}
                          </span>
                        </td>

                        <td className="px-5 py-4">
                          <div className="flex items-center justify-center gap-2">
                            <button
                              type="button"
                              title="View vehicle"
                              onClick={() =>
                                handleView(
                                  vehicle
                                )
                              }
                              className="flex h-10 w-10 items-center justify-center rounded-xl bg-blue-50 text-blue-600 transition-all hover:-translate-y-1 hover:bg-blue-100 hover:shadow-md"
                            >
                              <MdVisibility size={20} />
                            </button>

                            <button
                              type="button"
                              title="Edit vehicle"
                              onClick={() =>
                                handleEdit(
                                  vehicle
                                )
                              }
                              className="flex h-10 w-10 items-center justify-center rounded-xl bg-yellow-50 text-yellow-600 transition-all hover:-translate-y-1 hover:bg-yellow-100 hover:shadow-md"
                            >
                              <MdEdit size={19} />
                            </button>

                            <button
                              type="button"
                              title="Delete vehicle"
                              onClick={() => {
                                setSelectedVehicle(
                                  vehicle
                                );
                                setShowDeleteModal(
                                  true
                                );
                              }}
                              className="flex h-10 w-10 items-center justify-center rounded-xl bg-red-50 text-red-600 transition-all hover:-translate-y-1 hover:bg-red-100 hover:shadow-md"
                            >
                              <MdDelete size={19} />
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  }
                )
              )}
            </tbody>
          </table>

          {!loading &&
            filteredVehicles.length >
              0 && (
              <div className="flex flex-col gap-3 border-t border-slate-100 px-5 py-4 sm:flex-row sm:items-center sm:justify-between">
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
                      filteredVehicles.length
                    )}
                  </span>{" "}
                  of{" "}
                  <span className="font-semibold text-slate-700">
                    {
                      filteredVehicles.length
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
                    className="rounded-xl border border-slate-200 px-4 py-2 text-sm font-medium text-slate-600 hover:bg-slate-50 disabled:opacity-40"
                  >
                    Previous
                  </button>

                  <div className="rounded-xl bg-blue-600 px-4 py-2 text-sm font-semibold text-white shadow-md">
                    {
                      safeCurrentPage
                    }{" "}
                    / {totalPages}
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
                    className="rounded-xl border border-slate-200 px-4 py-2 text-sm font-medium text-slate-600 hover:bg-slate-50 disabled:opacity-40"
                  >
                    Next
                  </button>
                </div>
              </div>
            )}
        </ModuleTableCard>
      </div>

      {/* VIEW */}

      <CommonViewModel
        open={
          showViewModal &&
          Boolean(selectedVehicle)
        }
        onClose={() => {
          setShowViewModal(false);
          setSelectedVehicle(null);
        }}
        onEdit={
          selectedVehicle
            ? () =>
                handleEdit(
                  selectedVehicle
                )
            : undefined
        }
        title="View Vehicle"
        description="View complete vehicle information"
        entityName="Vehicle"
        entity={
          selectedVehicle || {}
        }
        avatar={
          selectedVehicle ? (
            <VehicleLogo
              brand={
                selectedVehicle.brand
              }
              vehicleType={
                selectedVehicle.vehicle_type
              }
              logoUrl={getDatabaseVehicleLogo(
                selectedVehicle.brand,
                selectedVehicle.vehicle_type,
                vehicleBrandLogos
              )}
              size="lg"
            />
          ) : null
        }
        fields={[
          {
            name: "vehicle_name",
            label: "Vehicle Name",
          },
          {
            name: "vehicle_number",
            label: "Vehicle Number",
          },
          {
            name: "brand",
            label: "Brand",
          },
          {
            name: "model",
            label: "Model",
          },
          {
            name: "vehicle_type",
            label: "Vehicle Type",
          },
          {
            name: "fuel_type",
            label: "Fuel Type",
          },
          {
            name: "current_odometer",
            label: "Current Odometer",
            format: (value) =>
              value === null ||
              value === undefined ||
              value === ""
                ? "—"
                : `${value} km`,
          },
          {
            name: "year_of_manufacturing",
            label:
              "Year of Manufacturing",
          },
          {
            name: "status",
            label: "Status",
            format: (value) =>
              value
                ? String(
                    value
                  )
                    .charAt(0)
                    .toUpperCase() +
                  String(
                    value
                  ).slice(1)
                : "—",
          },
          {
            name: "driver_id",
            label: "Driver ID",
          },
          {
            name: "id",
            label: "Vehicle ID",
          },
        ]}
      />

      {/* EDIT */}

      <CommonEditForm
        open={
          showEditModal &&
          Boolean(selectedVehicle)
        }
        onClose={() => {
          if (!saving) {
            setShowEditModal(
              false
            );
          }
        }}
        onSubmit={
          handleUpdateVehicle
        }
        title="Edit Vehicle"
        description="Update vehicle information"
        entityName="Vehicle"
        initialData={editForm}
        loading={saving}
        avatar={
          selectedVehicle ? (
            <VehicleLogo
              brand={
                selectedVehicle.brand
              }
              vehicleType={
                selectedVehicle.vehicle_type
              }
              logoUrl={getDatabaseVehicleLogo(
                selectedVehicle.brand,
                selectedVehicle.vehicle_type,
                vehicleBrandLogos
              )}
            />
          ) : null
        }
        fields={[
          {
            name: "vehicle_number",
            label: "Vehicle Number",
            placeholder:
              "TN59TF1234",
            required: true,
          },
          {
            name: "vehicle_name",
            label: "Vehicle Name",
            placeholder:
              "Mahindra XUV700",
          },
          {
            name: "brand",
            label: "Brand",
            type: "searchable-select",
            options:
              brandOptions,
            placeholder:
              "Type or select brand",
          },
          {
            name: "model",
            label: "Model",
            placeholder:
              "XUV700 / S-Cross / Innova",
          },
          {
            name: "vehicle_type",
            label: "Vehicle Type",
            type: "select",
            options:
              vehicleTypeOptions,
            placeholder:
              "Select vehicle type",
            required: true,
          },
          {
            name: "fuel_type",
            label: "Fuel Type",
            type: "select",
            options:
              fuelTypeOptions,
            placeholder:
              "Select fuel type",
            required: true,
          },
          {
            name: "current_odometer",
            label:
              "Current Odometer (km)",
            type: "number",
            placeholder:
              "25000",
          },
          {
            name:
              "year_of_manufacturing",
            label:
              "Year of Manufacturing",
            type: "number",
            placeholder:
              "2025",
          },
          {
            name: "status",
            label: "Status",
            type: "select",
            options:
              statusOptions.map(
                (status) => ({
                  label:
                    status
                      .charAt(0)
                      .toUpperCase() +
                    status.slice(
                      1
                    ),
                  value: status,
                })
              ),
            placeholder:
              "Select status",
            required: true,
          },
        ]}
      />

      {/* ADD */}

      <CommonAddForm
        open={showAddModal}
        onClose={() => {
          if (!saving) {
            setShowAddModal(false);
          }
        }}
        onSubmit={
          handleAddVehicle
        }
        title="Add Vehicle"
        description="Create a new company vehicle"
        entityName="Vehicle"
        initialData={emptyForm}
        loading={saving}
        avatar={
          <MdDirectionsCar
            size={25}
          />
        }
        renderPreview={
          renderBrandPreview
        }
        fields={[
          {
            name: "vehicle_number",
            label: "Vehicle Number",
            placeholder:
              "TN59TF1234",
            required: true,
          },
          {
            name: "vehicle_name",
            label: "Vehicle Name",
            placeholder:
              "Mahindra XUV700",
          },
          {
            name: "brand",
            label: "Brand",
            type: "searchable-select",
            options:
              brandOptions,
            placeholder:
              "Type or select brand",
          },
          {
            name: "model",
            label: "Model",
            placeholder:
              "XUV700 / S-Cross / Innova",
          },
          {
            name: "vehicle_type",
            label: "Vehicle Type",
            type: "select",
            options:
              vehicleTypeOptions,
            placeholder:
              "Select vehicle type",
            required: true,
          },
          {
            name: "fuel_type",
            label: "Fuel Type",
            type: "select",
            options:
              fuelTypeOptions,
            placeholder:
              "Select fuel type",
            required: true,
          },
          {
            name: "current_odometer",
            label:
              "Current Odometer (km)",
            type: "number",
            placeholder:
              "25000",
          },
          {
            name:
              "year_of_manufacturing",
            label:
              "Year of Manufacturing",
            type: "number",
            placeholder:
              "2025",
          },
          {
            name: "status",
            label: "Status",
            type: "select",
            options:
              statusOptions.map(
                (status) => ({
                  label:
                    status
                      .charAt(0)
                      .toUpperCase() +
                    status.slice(
                      1
                    ),
                  value: status,
                })
              ),
            placeholder:
              "Select status",
            required: true,
          },
        ]}
      />

      {/* DELETE */}

      <CommonDeleteModel
        open={
          showDeleteModal &&
          Boolean(selectedVehicle)
        }
        onClose={() => {
          if (!saving) {
            setShowDeleteModal(
              false
            );
          }
        }}
        onConfirm={
          handleDeleteVehicle
        }
        entityName="Vehicle"
        title="Delete Vehicle"
        description="Are you sure you want to permanently delete this vehicle? This will remove the record from the Supabase vehicle table."
        entity={
          selectedVehicle || {}
        }
        loading={saving}
        avatar={
          selectedVehicle ? (
            <VehicleLogo
              brand={
                selectedVehicle.brand
              }
              vehicleType={
                selectedVehicle.vehicle_type
              }
              logoUrl={getDatabaseVehicleLogo(
                selectedVehicle.brand,
                selectedVehicle.vehicle_type,
                vehicleBrandLogos
              )}
            />
          ) : null
        }
      />

      {/* FILTER */}

      <CommonFilterForm
        isOpen={showFilterForm}
        onClose={() =>
          setShowFilterForm(false)
        }
        onApply={
          handleApplyVehicleFilters
        }
        onClear={
          handleClearVehicleFilters
        }
        moduleLabel="VEHICLES"
        title="Filter Vehicles"
        fields={
          vehicleFilterFields
        }
        initialValues={
          vehicleFilters
        }
        clearLabel="Clear"
        applyLabel="Apply Filters"
      />

      {/* ANIMATIONS */}

      <style>
        {`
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
        `}
      </style>
    </div>
  );
};

export default Vehicle;