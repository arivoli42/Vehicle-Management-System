import React, { useState } from "react";

/**
 * Driver profile avatar from Drivers module.
 * Supports:
 *   <DriverAvatar name="..." photoUrl="..." />
 *   <DriverAvatar driver={row.driver} />
 *   <DriverAvatar driver={row.driver} large />
 */
const DriverAvatar = ({
  name,
  photoUrl,
  driver = null,
  size = "md",
  large = false,
  className = "",
}) => {
  const [imageError, setImageError] = useState(false);

  const resolvedName =
    name || driver?.driver_name || driver?.name || "";

  const resolvedPhoto =
    photoUrl || driver?.photo_url || driver?.photoUrl || null;

  const resolvedSize = large ? "lg" : size;

  const getInitials = (value) => {
    const cleanName = String(value || "").trim();
    if (!cleanName) return "DR";
    const words = cleanName.split(/\s+/).filter(Boolean);
    if (words.length === 1) return words[0].slice(0, 2).toUpperCase();
    return `${words[0].charAt(0)}${words[1].charAt(0)}`.toUpperCase();
  };

  const sizeClasses = {
    sm: "h-10 w-10",
    md: "h-12 w-12",
    lg: "h-14 w-14",
    xl: "h-16 w-16",
  };

  const textSizeClasses = {
    sm: "text-sm",
    md: "text-base",
    lg: "text-lg",
    xl: "text-xl",
  };

  const initials = getInitials(resolvedName);
  const showPhoto = Boolean(resolvedPhoto) && !imageError;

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
        border-blue-100
        bg-gradient-to-br
        from-blue-50
        to-slate-100
        text-blue-600
        shadow-sm
        transition-all
        duration-200
        hover:scale-[1.02]
        hover:shadow-md
        ${className}
      `}
      title={resolvedName || "Driver"}
    >
      {showPhoto ? (
        <img
          src={resolvedPhoto}
          alt={resolvedName || "Driver"}
          className="h-full w-full object-cover"
          onError={() => setImageError(true)}
        />
      ) : (
        <span
          className={`
            ${textSizeClasses[resolvedSize] || textSizeClasses.md}
            font-extrabold
            tracking-tight
          `}
        >
          {initials}
        </span>
      )}
    </div>
  );
};

export default DriverAvatar;
