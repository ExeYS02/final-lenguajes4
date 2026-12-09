import { useState } from 'react';

function SafeImage({ src, alt, className = '', fallbackClassName = '' }) {
  const [hasError, setHasError] = useState(false);

  if (hasError) {
    return (
      <div
        role="img"
        aria-label={alt}
        className={`w-full h-full bg-gradient-to-br from-stone-800 via-stone-700 to-brand-bronze/70 ${fallbackClassName}`}
      />
    );
  }

  return (
    <img
      src={src}
      alt={alt}
      className={className}
      onError={() => setHasError(true)}
    />
  );
}

export default SafeImage;
