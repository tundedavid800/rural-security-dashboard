import React from 'react';
import { Circle, CircleMarker, Popup } from 'react-leaflet';

// Renders expanding alert radius rings on the map for a given incident
export default function CascadeRings({ attackLat, attackLon, visible }) {
  if (!visible || !attackLat || !attackLon) return null;

  const rings = [
    { radius: 15000, color: '#ef4444', label: 'IMMEDIATE (0-15km)', level: 3, fillOpacity: 0.04 },
    { radius: 40000, color: '#f97316', label: 'WARNING (15-40km)', level: 2, fillOpacity: 0.03 },
    { radius: 80000, color: '#eab308', label: 'AWARENESS (40-80km)', level: 1, fillOpacity: 0.02 },
  ];

  return (
    <>
      {rings.map((ring) => (
        <Circle
          key={ring.radius}
          center={[attackLat, attackLon]}
          radius={ring.radius}
          pathOptions={{
            color: ring.color,
            fillColor: ring.color,
            fillOpacity: ring.fillOpacity,
            weight: 1.5,
            opacity: 0.7,
            dashArray: '6,4',
          }}
        >
          <Popup>
            <div className="text-sm">
              <div className="font-bold mb-1" style={{ color: ring.color }}>
                Level {ring.level} — {ring.label}
              </div>
              <div className="text-xs">
                All communities within this ring received<br />
                an automatic cascade alert.
              </div>
            </div>
          </Popup>
        </Circle>
      ))}
      {/* Attack epicentre marker */}
      <CircleMarker
        center={[attackLat, attackLon]}
        radius={8}
        pathOptions={{ color: '#ef4444', fillColor: '#ef4444', fillOpacity: 1, weight: 3 }}
      >
        <Popup>
          <div className="font-bold text-red-400 text-sm">🎯 Attack Epicentre</div>
          <div className="text-xs">{parseFloat(attackLat).toFixed(5)}, {parseFloat(attackLon).toFixed(5)}</div>
        </Popup>
      </CircleMarker>
    </>
  );
}
