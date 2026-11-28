import React, { useEffect, useState } from "react";
import { supabase } from "../../lib/supabase";

const vehicleLogoCache = new Map();
const vehicleLogoPromiseCache = new Map();

/** Normalize brand names: "Mercedes Benz" === "mercedes-benz" */
const normalize = (value) =>
  String(value || "")
    .trim()
    .toLowerCase()
    .replace(/[-_]+/g, " ")
    .replace(/\s+/g, " ");

const compact = (value) => normalize(value).replace(/\s+/g, "");

const VehicleAvatar = ({
  brand,
  vehicleType,
  vehicle = null,
  size = "md",
  large = false,
  className = "",
  showFallback = true,
}) => {
  const [logoUrl, setLogoUrl] = useState(null);
  const [loading, setLoading] = useState(true);

  // Support both:
  //   <VehicleAvatar brand="..." vehicleType="..." />
  //   <VehicleAvatar vehicle={row.vehicle} />
  const resolvedBrand = brand || vehicle?.brand || vehicle?.brand_name || "";
  const resolvedType =
    vehicleType || vehicle?.vehicle_type || vehicle?.vehicleType || "";

  const brandKey = normalize(resolvedBrand);
  const typeKey = normalize(resolvedType);
  const resolvedSize = large ? "lg" : size;

  useEffect(() => {
    let cancelled = false;

    const fetchLogo = async () => {
      if (!brandKey) {
        setLogoUrl(null);
        setLoading(false);
        return;
      }

      const cacheKey = `${brandKey}|${typeKey}`;

      if (vehicleLogoCache.has(cacheKey)) {
        if (!cancelled) {
          setLogoUrl(vehicleLogoCache.get(cacheKey));
          setLoading(false);
        }
        return;
      }

      setLoading(true);

      try {
        let request;

        if (vehicleLogoPromiseCache.has(cacheKey)) {
          request = vehicleLogoPromiseCache.get(cacheKey);
        } else {
          // Fetch active brands once per cache key, match in JS
          // so space/hyphen and type mismatches still resolve.
          request = (async () => {
            let query = supabase
              .from("vehicle_brands")
              .select(
                "brand_name, vehicle_type, logo_path, logo_url, is_active, updated_at"
              )
              .eq("is_active", true);

            // Prefer filtering by brand when possible (ilike soft match)
            const brandToken = brandKey.split(" ")[0];
            if (brandToken) {
              query = query.ilike("brand_name", `%${brandToken}%`);
            }

            const { data, error } = await query.limit(40);
            if (error) throw error;

            const rows = data || [];

            const score = (row) => {
              const rowBrand = normalize(row.brand_name);
              const rowType = normalize(row.vehicle_type);
              let points = 0;

              if (rowBrand === brandKey) points += 100;
              else if (compact(rowBrand) === compact(brandKey)) points += 90;
              else if (rowBrand.includes(brandKey) || brandKey.includes(rowBrand))
                points += 70;

              if (typeKey) {
                if (rowType === typeKey) points += 20;
                else if (compact(rowType) === compact(typeKey)) points += 15;
              } else {
                points += 5; // no type requested — still usable
              }

              return points;
            };

            const best = rows
              .map((row) => ({ row, points: score(row) }))
              .filter((item) => item.points >= 70)
              .sort((a, b) => b.points - a.points)[0];

            return { data: best?.row || null, error: null };
          })();

          vehicleLogoPromiseCache.set(cacheKey, request);
        }

        const { data, error } = await request;
        vehicleLogoPromiseCache.delete(cacheKey);

        if (error) throw error;

        if (!data) {
          vehicleLogoCache.set(cacheKey, null);
          if (!cancelled) {
            setLogoUrl(null);
            setLoading(false);
          }
          return;
        }

        let finalLogoUrl = data.logo_url || null;

        if (finalLogoUrl && data.updated_at) {
          const separator = finalLogoUrl.includes("?") ? "&" : "?";
          finalLogoUrl = `${finalLogoUrl}${separator}v=${encodeURIComponent(
            String(data.updated_at)
          )}`;
        }

        // Optional: build public URL from logo_path if logo_url empty
        if (!finalLogoUrl && data.logo_path) {
          const { data: pub } = supabase.storage
            .from("vehicle-brand-logos")
            .getPublicUrl(data.logo_path);
          finalLogoUrl = pub?.publicUrl || null;
        }

        vehicleLogoCache.set(cacheKey, finalLogoUrl);

        if (!cancelled) {
          setLogoUrl(finalLogoUrl);
          setLoading(false);
        }
      } catch (error) {
        console.error("Vehicle logo fetch error:", error);
        vehicleLogoCache.set(cacheKey, null);
        if (!cancelled) {
          setLogoUrl(null);
          setLoading(false);
        }
      }
    };

    fetchLogo();

    return () => {
      cancelled = true;
    };
  }, [brandKey, typeKey]);

  const sizeClasses = {
    sm: "h-9 w-9",
    md: "h-12 w-12",
    lg: "h-14 w-14",
    xl: "h-16 w-16",
  };

  const imageSizeClasses = {
    sm: "h-7 w-7",
    md: "h-9 w-9",
    lg: "h-11 w-11",
    xl: "h-12 w-12",
  };

  return (
    <div
      className={`
        ${sizeClasses[resolvedSize] || sizeClasses.md}
        flex
        shrink-0
        items-center
        justify-center
        overflow-hidden
        rounded-2xl
        border
        border-slate-200
        bg-white
        shadow-sm
        transition-all
        duration-200
        hover:shadow-md
        ${className}
      `}
    >
      {loading ? (
        <div
          className={`
            ${imageSizeClasses[resolvedSize] || imageSizeClasses.md}
            animate-pulse
            rounded-xl
            bg-slate-100
          `}
        />
      ) : logoUrl ? (
        <img
          src={logoUrl}
          alt={`${resolvedBrand || "Vehicle"} logo`}
          className={`
            ${imageSizeClasses[resolvedSize] || imageSizeClasses.md}
            object-contain
          `}
          onError={(e) => {
            e.currentTarget.style.display = "none";
          }}
        />
      ) : showFallback ? (
        <div className="flex h-full w-full items-center justify-center rounded-2xl bg-blue-50 text-blue-600">
          <span className="text-lg font-bold">
            {String(resolvedBrand || "V").trim().charAt(0).toUpperCase()}
          </span>
        </div>
      ) : null}
    </div>
  );
};

export default VehicleAvatar;
