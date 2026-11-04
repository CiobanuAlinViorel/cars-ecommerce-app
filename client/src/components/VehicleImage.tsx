'use client';

import { useCallback, useState } from 'react';
import { CarFront } from 'lucide-react';

export default function VehicleImage({ children, className = '' }: {
  children: React.ReactNode;
  className?: string;
}) {
  const [failed, setFailed] = useState(false);
  const checkImage = useCallback((element: HTMLDivElement | null) => {
    const image = element?.querySelector('img');
    if (image?.complete && !image.naturalWidth) setFailed(true);
  }, []);

  return (
    <div ref={checkImage} className={`vehicle-image ${className}`} onErrorCapture={() => setFailed(true)}>
      {failed ? (
        <div className="image-unavailable" role="img" aria-label="Vehicle photo unavailable">
          <CarFront size={40} strokeWidth={1.25} aria-hidden="true" />
          <span>Photo unavailable</span>
        </div>
      ) : children}
    </div>
  );
}
