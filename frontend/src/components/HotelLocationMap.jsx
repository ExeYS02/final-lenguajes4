import { useEffect, useRef } from 'react';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import { Hotel } from 'lucide-react';

// Av. Corrientes entre Maipú y Esmeralda (San Nicolás, CABA)
const HOTEL_COORDS = [-34.6036, -58.3772];
// Obelisco de Buenos Aires (a ~4 cuadras)
const OBELISCO_COORDS = [-34.6037, -58.3816];
const MAP_CENTER = [-34.60365, -58.3792];

function HotelLocationMap() {
  const mapContainerRef = useRef(null);
  const mapInstanceRef = useRef(null);

  useEffect(() => {
    if (!mapContainerRef.current || mapInstanceRef.current) return undefined;

    const map = L.map(mapContainerRef.current, {
      center: MAP_CENTER,
      zoom: 16,
      scrollWheelZoom: false,
    });

    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      attribution: '&copy; OpenStreetMap contributors',
      maxZoom: 19,
    }).addTo(map);

    const hotelPin = L.divIcon({
      className: 'hotel-leaflet-pin',
      html: `
        <div style="display:flex;flex-direction:column;align-items:center;transform:translate(-50%,-100%);">
          <div style="background:#1A1817;color:#C5A880;border:2px solid #C5A880;border-radius:9999px;padding:6px 12px;font-family:'Plus Jakarta Sans',sans-serif;font-size:11px;font-weight:700;letter-spacing:0.08em;white-space:nowrap;box-shadow:0 8px 20px rgba(0,0,0,0.3);">
            HOTEL MORTADELA
          </div>
          <div style="width:12px;height:12px;background:#1A1817;border:2px solid #C5A880;border-radius:9999px;margin-top:4px;box-shadow:0 2px 6px rgba(0,0,0,0.35);"></div>
        </div>
      `,
      iconSize: [0, 0],
      iconAnchor: [0, 0],
    });

    const obeliscoPin = L.divIcon({
      className: 'obelisco-leaflet-pin',
      html: `
        <div style="display:flex;flex-direction:column;align-items:center;transform:translate(-50%,-100%);">
          <div style="background:#FDFBF7;color:#725B38;border:1.5px solid #C5A880;border-radius:9999px;padding:4px 10px;font-family:'Plus Jakarta Sans',sans-serif;font-size:10px;font-weight:600;letter-spacing:0.06em;white-space:nowrap;box-shadow:0 4px 12px rgba(0,0,0,0.18);">
            Obelisco (400 m)
          </div>
          <div style="width:9px;height:9px;background:#C5A880;border:2px solid #FFFFFF;border-radius:9999px;margin-top:3px;"></div>
        </div>
      `,
      iconSize: [0, 0],
      iconAnchor: [0, 0],
    });

    L.marker(HOTEL_COORDS, { icon: hotelPin })
      .addTo(map)
      .bindPopup(
        '<strong>Hotel Mortadela</strong><br/>Av. Corrientes entre Maipú y Esmeralda<br/>Ciudad Autónoma de Buenos Aires'
      );

    L.marker(OBELISCO_COORDS, { icon: obeliscoPin })
      .addTo(map)
      .bindPopup(
        '<strong>Obelisco de Buenos Aires</strong><br/>A solo 4 cuadras del hotel'
      );

    mapInstanceRef.current = map;

    return () => {
      map.remove();
      mapInstanceRef.current = null;
    };
  }, []);

  return (
    <div className="relative z-0 isolate rounded-2xl overflow-hidden shadow-lg border border-stone-200 h-[400px] bg-brand-warmgray">
      <div
        ref={mapContainerRef}
        className="w-full h-full"
        aria-label="Mapa interactivo de ubicación de Hotel Mortadela en Av. Corrientes entre Maipú y Esmeralda, Buenos Aires"
      />

      <div className="pointer-events-none absolute bottom-4 left-4 right-4 z-[450] bg-white/95 backdrop-blur-sm p-4 rounded-xl shadow-md border border-stone-200 flex items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 rounded-full bg-brand-charcoal text-brand-gold flex items-center justify-center shrink-0">
            <Hotel className="w-4 h-4" aria-hidden="true" />
          </div>
          <div>
            <p className="text-xs font-bold text-brand-charcoal">
              Hotel Mortadela Central
            </p>
            <p className="text-[11px] text-stone-500">
              Av. Corrientes entre Maipú y Esmeralda · A 4 cuadras del Obelisco
            </p>
          </div>
        </div>
        <span className="text-xs text-emerald-700 font-semibold bg-emerald-50 px-2.5 py-1 rounded shrink-0">
          Abierto Hoy
        </span>
      </div>
    </div>
  );
}

export default HotelLocationMap;
