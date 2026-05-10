import { useEffect } from "react";
import { MapContainer, TileLayer, Marker, Popup, useMap } from "react-leaflet";
import L from "leaflet";

const icon = L.divIcon({
  className: "",
  html: `<div style="
    width: 28px; height: 28px;
    background: oklch(0.78 0.16 75);
    border: 3px solid oklch(0.18 0.02 250);
    border-radius: 50% 50% 50% 0;
    transform: rotate(-45deg);
    box-shadow: 0 4px 12px rgba(0,0,0,0.4);
  "></div>`,
  iconSize: [28, 28],
  iconAnchor: [14, 28],
});

function Recenter({ lat, lng }: { lat: number; lng: number }) {
  const map = useMap();
  useEffect(() => {
    map.setView([lat, lng], map.getZoom());
  }, [lat, lng, map]);
  return null;
}

interface Props {
  latitude: number;
  longitude: number;
  address?: string | null;
  height?: string;
}

export function LocationMapInner({ latitude, longitude, address, height = "320px" }: Props) {
  return (
    <div
      className="overflow-hidden rounded-xl border border-border shadow-elegant"
      style={{ height }}
    >
      <MapContainer
        center={[latitude, longitude]}
        zoom={16}
        scrollWheelZoom={false}
        style={{ height: "100%", width: "100%", background: "oklch(0.22 0.025 250)" }}
      >
        <TileLayer
          attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
          url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
        />
        <Marker position={[latitude, longitude]} icon={icon}>
          {address && <Popup>{address}</Popup>}
        </Marker>
        <Recenter lat={latitude} lng={longitude} />
      </MapContainer>
    </div>
  );
}
