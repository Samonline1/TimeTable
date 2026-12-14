import React, { useState } from "react";
import { MdImageNotSupported } from "react-icons/md";

const SafeImage = ({ src, alt = "Image", className = "", fallbackClassName = "" }) => {
  const [failed, setFailed] = useState(false);

  if (!src || failed) {
    return (
      <div
        className={`flex flex-col items-center justify-center gap-1.5 bg-gray-900 text-gray-500 select-none ${fallbackClassName || className}`}
      >
        <MdImageNotSupported className="text-3xl sm:text-4xl text-gray-600" />
        <span className="text-[11px] font-medium text-gray-500">No Image Available</span>
      </div>
    );
  }

  return (
    <img
      src={src}
      alt={alt}
      onError={() => setFailed(true)}
      className={className}
    />
  );
};

export default SafeImage;
