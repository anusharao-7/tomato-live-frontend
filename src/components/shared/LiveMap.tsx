import { useEffect, useRef } from 'react';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import 'leaflet/dist/images/marker-icon.png';
import 'leaflet/dist/images/marker-icon-2x.png';
import 'leaflet/dist/images/marker-shadow.png';

export interface MapMarker {
  id: string;
  lat: number;
  lng: number;
  label?: string;
  kind?: 'rider' | 'restaurant' | 'destination' | 'generic';
}

interface LiveMapProps {
  markers: MapMarker[];
  polyline?: { lat: number; lng: number }[];
  className?: string;
  fitAll?: boolean;
  zoom?: number;
}

const riderIcon = L.divIcon({
  className: '',
  html: `<div style="position:relative;width:36px;height:36px;">
    <div style="position:absolute;inset:0;border-radius:9999px;background:rgb(239 68 68 / 0.35);"></div>
    <div style="position:absolute;inset:0;display:flex;align-items:center;justify-content:center;">
      <div style="width:22px;height:22px;border-radius:9999px;background:#ea3f1f;border:3px solid white;box-shadow:0 2px 6px rgba(0,0,0,.35);"></div>
    </div>
  </div>`,
  iconSize: [36, 36],
  iconAnchor: [18, 18],
});

const restaurantIcon = L.divIcon({
  className: '',
  html: `<div style="width:26px;height:26px;border-radius:8px;background:#1f2937;border:3px solid white;box-shadow:0 2px 6px rgba(0,0,0,.35);display:flex;align-items:center;justify-content:center;color:white;font-size:11px;font-weight:700;">R</div>`,
  iconSize: [26, 26],
  iconAnchor: [13, 13],
});

const destinationIcon = L.divIcon({
  className: '',
  html: `<div style="width:26px;height:26px;border-radius:9999px;background:#15803d;border:3px solid white;box-shadow:0 2px 6px rgba(0,0,0,.35);"></div>`,
  iconSize: [26, 26],
  iconAnchor: [13, 13],
});

const genericIcon = L.divIcon({
  className: '',
  html: `<div style="width:22px;height:22px;border-radius:9999px;background:#ea3f1f;border:3px solid white;box-shadow:0 2px 6px rgba(0,0,0,.3);"></div>`,
  iconSize: [22, 22],
  iconAnchor: [11, 11],
});

function iconFor(kind: MapMarker['kind']): L.DivIcon {
  switch (kind) {
    case 'rider':
      return riderIcon;
    case 'restaurant':
      return restaurantIcon;
    case 'destination':
      return destinationIcon;
    default:
      return genericIcon;
  }
}

const TILE_URL = 'https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png';
const TILE_ATTRIBUTION = '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors';

export function LiveMap({ markers, polyline, className, fitAll = true, zoom = 14 }: LiveMapProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<L.Map | null>(null);
  const layerRef = useRef<L.LayerGroup | null>(null);

  useEffect(() => {
    if (!containerRef.current || mapRef.current) return;
    const map = L.map(containerRef.current, {
      center: [41.0082, 28.9784],
      zoom,
      zoomControl: true,
      attributionControl: true,
    });
    L.tileLayer(TILE_URL, { attribution: TILE_ATTRIBUTION, maxZoom: 19 }).addTo(map);
    layerRef.current = L.layerGroup().addTo(map);
    mapRef.current = map;
    return () => {
      map.remove();
      mapRef.current = null;
      layerRef.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    const map = mapRef.current;
    const layer = layerRef.current;
    if (!map || !layer) return;

    layer.clearLayers();
    const bounds = L.latLngBounds([]);

    for (const marker of markers) {
      if (!Number.isFinite(marker.lat) || !Number.isFinite(marker.lng)) continue;
      const position = L.latLng(marker.lat, marker.lng);
      bounds.extend(position);
      L.marker([marker.lat, marker.lng], {
        icon: iconFor(marker.kind),
        title: marker.label ?? '',
      })
        .bindPopup(marker.label ? `<strong>${escapeHtml(marker.label)}</strong>` : '')
        .addTo(layer);
    }

    if (polyline && polyline.length >= 2) {
      const route = polyline.filter(
        (point) => Number.isFinite(point.lat) && Number.isFinite(point.lng)
      );
      if (route.length >= 2) {
        L.polyline(
          route.map((point) => [point.lat, point.lng] as [number, number]),
          { color: '#ea3f1f', weight: 4, opacity: 0.85, lineCap: 'round' }
        ).addTo(layer);
        for (const point of route) bounds.extend(L.latLng(point.lat, point.lng));
      }
    }

    if (fitAll && bounds.isValid()) {
      map.fitBounds(bounds, { padding: [36, 36], maxZoom: zoom });
    }
  }, [markers, polyline, fitAll, zoom]);

  return <div ref={containerRef} className={className ?? 'h-full w-full'} />;
}

function escapeHtml(text: string): string {
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}
