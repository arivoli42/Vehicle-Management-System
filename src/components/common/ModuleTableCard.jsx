import React from "react";

const ModuleTableCard = ({
  children,
  className = "",
}) => {
  return (
    <div
      className={`
        overflow-hidden
        rounded-2xl
        border border-slate-200
        bg-white
        shadow-sm

        transition-all duration-300
        hover:shadow-md

        ${className}
      `}
    >
      {/* =====================================================
          TABLE SCROLL CONTAINER
      ===================================================== */}
      <div className="overflow-x-auto">
        {children}
      </div>
    </div>
  );
};

export default ModuleTableCard;