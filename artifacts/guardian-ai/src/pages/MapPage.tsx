import { useEffect, useRef, useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import {
  useGetCurrentLocations, getGetCurrentLocationsQueryKey,
  useListGeofences, getListGeofencesQueryKey,
  useListLocations,
} from "@workspace/api-client-react";
import type { LiveLocation, Geofence } from "@workspace/api-client-react";
import { MapPin, RefreshCw, ZoomIn, ZoomOut, Crosshair } from "lucide-react";

// SVG map that plots children + geofences by lat/lng
function LiveMap({ locations, geofences, trails }: {
  locations: LiveLocation[] | undefined;
  geofences: Geofence[] | undefined;
  trails: Record<number, { lat: number; lng: number }[]>;
}) {
  const containerRef = useRef<HTMLDivElement>(null);
  const [zoom, setZoom] = useState(1);

  if (!locations?.length) return (
    <div className="flex-1 flex items-center justify-center text-muted-foreground text-sm">
      <div className="text-center">
        <MapPin className="w-10 h-10 mx-auto mb-3 opacity-30" />
        <p>Aucune position GPS disponible</p>
        <p className="text-xs mt-1">Les positions apparaîtront dès que les bracelets transmettront des données</p>
      </div>
    </div>
  );

  // Compute bounding box
  const allLats = locations.map((l) => l.latitude).concat(geofences?.map((g) => g.latitude) ?? []);
  const allLngs = locations.map((l) => l.longitude).concat(geofences?.map((g) => g.longitude) ?? []);
  const minLat = Math.min(...allLats) - 0.002;
  const maxLat = Math.max(...allLats) + 0.002;
  const minLng = Math.min(...allLngs) - 0.003;
  const maxLng = Math.max(...allLngs) + 0.003;
  const latRange = maxLat - minLat;
  const lngRange = maxLng - minLng;

  const W = 800;
  const H = 500;

  function toXY(lat: number, lng: number) {
    const x = ((lng - minLng) / lngRange) * W;
    const y = H - ((lat - minLat) / latRange) * H;
    return { x, y };
  }

  // Approximate meters to SVG units for radius
  function meterToSvgUnits(meters: number) {
    const lngPerMeter = 1 / (111320 * Math.cos((((maxLat + minLat) / 2) * Math.PI) / 180));
    return (meters * lngPerMeter / lngRange) * W;
  }

  return (
    <div className="relative flex-1 overflow-hidden bg-[hsl(222,47%,9%)] dark:bg-[hsl(222,47%,6%)] rounded-b-xl" ref={containerRef}>
      {/* Map background grid */}
      <svg
        width="100%"
        height="100%"
        viewBox={`0 0 ${W} ${H}`}
        className="w-full h-full"
        style={{ transform: `scale(${zoom})`, transformOrigin: "center", transition: "transform 0.2s" }}
      >
        {/* Grid lines */}
        {Array.from({ length: 10 }).map((_, i) => (
          <line key={`h${i}`} x1={0} y1={(i * H) / 10} x2={W} y2={(i * H) / 10} stroke="rgba(255,255,255,0.03)" strokeWidth={1} />
        ))}
        {Array.from({ length: 16 }).map((_, i) => (
          <line key={`v${i}`} x1={(i * W) / 16} y1={0} x2={(i * W) / 16} y2={H} stroke="rgba(255,255,255,0.03)" strokeWidth={1} />
        ))}

        {/* Geofence circles */}
        {geofences?.filter((g) => g.isActive).map((g) => {
          const pos = toXY(g.latitude, g.longitude);
          const r = meterToSvgUnits(g.radiusMeters);
          return (
            <g key={g.id}>
              <circle cx={pos.x} cy={pos.y} r={r} fill={g.color + "18"} stroke={g.color} strokeWidth={1.5} strokeDasharray="5 3" />
              <text x={pos.x} y={pos.y - r - 4} textAnchor="middle" fill={g.color} fontSize={10} fontWeight={600}>{g.name}</text>
            </g>
          );
        })}

        {/* Location trails */}
        {Object.entries(trails).map(([childId, points]) => {
          if (points.length < 2) return null;
          const loc = locations?.find((l) => l.childId === Number(childId));
          const color = loc?.avatarColor ?? "#3B82F6";
          const pathD = points.map((p, i) => {
            const { x, y } = toXY(p.lat, p.lng);
            return `${i === 0 ? "M" : "L"} ${x} ${y}`;
          }).join(" ");
          return (
            <path key={childId} d={pathD} fill="none" stroke={color} strokeWidth={1.5} strokeOpacity={0.35} strokeLinecap="round" strokeLinejoin="round" />
          );
        })}

        {/* Child position markers */}
        {locations?.map((loc) => {
          const pos = toXY(loc.latitude, loc.longitude);
          const color = loc.avatarColor ?? "#3B82F6";
          return (
            <g key={loc.childId}>
              {/* Accuracy circle */}
              <circle cx={pos.x} cy={pos.y} r={meterToSvgUnits(loc.accuracy ?? 5)} fill={color + "15"} />
              {/* Pulse ring */}
              <circle cx={pos.x} cy={pos.y} r={16} fill={color + "20"} />
              {/* Main dot */}
              <circle cx={pos.x} cy={pos.y} r={10} fill={color} stroke="white" strokeWidth={2} />
              {/* Label */}
              <text x={pos.x} y={pos.y + 24} textAnchor="middle" fill={color} fontSize={11} fontWeight={700}>{loc.childName}</text>
              {/* Battery indicator */}
              <text x={pos.x} y={pos.y + 36} textAnchor="middle" fill="rgba(255,255,255,0.5)" fontSize={9}>{loc.batteryLevel}%</text>
            </g>
          );
        })}
      </svg>

      {/* Zoom controls */}
      <div className="absolute top-4 right-4 flex flex-col gap-1">
        <button onClick={() => setZoom((z) => Math.min(3, z + 0.25))} className="w-8 h-8 bg-card border border-border rounded-lg flex items-center justify-center text-foreground hover:bg-accent transition-colors" data-testid="button-zoom-in">
          <ZoomIn className="w-4 h-4" />
        </button>
        <button onClick={() => setZoom((z) => Math.max(0.5, z - 0.25))} className="w-8 h-8 bg-card border border-border rounded-lg flex items-center justify-center text-foreground hover:bg-accent transition-colors" data-testid="button-zoom-out">
          <ZoomOut className="w-4 h-4" />
        </button>
        <button onClick={() => setZoom(1)} className="w-8 h-8 bg-card border border-border rounded-lg flex items-center justify-center text-foreground hover:bg-accent transition-colors" data-testid="button-zoom-reset">
          <Crosshair className="w-4 h-4" />
        </button>
      </div>

      {/* Legend */}
      <div className="absolute bottom-4 left-4 bg-card/90 backdrop-blur-sm border border-border rounded-lg p-3 text-xs space-y-1.5">
        <div className="text-muted-foreground font-medium mb-1">Légende</div>
        {locations?.map((loc) => (
          <div key={loc.childId} className="flex items-center gap-2">
            <div className="w-3 h-3 rounded-full" style={{ background: loc.avatarColor }} />
            <span className="text-foreground">{loc.childName}</span>
            <span className={`text-[10px] px-1 rounded ${loc.isInsideGeofence ? "text-emerald-400 bg-emerald-400/10" : "text-orange-400 bg-orange-400/10"}`}>
              {loc.isInsideGeofence ? "Zone sûre" : "Hors zone"}
            </span>
          </div>
        ))}
      </div>
    </div>
  );
}

export default function MapPage() {
  const queryClient = useQueryClient();
  const [selectedChild, setSelectedChild] = useState<number | null>(null);
  const { data: locations, isFetching } = useGetCurrentLocations();
  const { data: geofences } = useListGeofences({});
  const { data: trail1 } = useListLocations({ childId: 1, limit: 20 });
  const { data: trail2 } = useListLocations({ childId: 2, limit: 20 });
  const { data: trail3 } = useListLocations({ childId: 3, limit: 20 });

  const trails: Record<number, { lat: number; lng: number }[]> = {
    1: (trail1 ?? []).map((l) => ({ lat: l.latitude, lng: l.longitude })).reverse(),
    2: (trail2 ?? []).map((l) => ({ lat: l.latitude, lng: l.longitude })).reverse(),
    3: (trail3 ?? []).map((l) => ({ lat: l.latitude, lng: l.longitude })).reverse(),
  };

  useEffect(() => {
    const id = setInterval(() => {
      queryClient.invalidateQueries({ queryKey: getGetCurrentLocationsQueryKey() });
      queryClient.invalidateQueries({ queryKey: getListGeofencesQueryKey() });
    }, 5000);
    return () => clearInterval(id);
  }, [queryClient]);

  return (
    <div className="h-full flex flex-col p-6 gap-4 fade-in-up">
      <div className="flex items-center justify-between flex-shrink-0">
        <div>
          <h1 className="text-2xl font-bold text-foreground">Carte en temps réel</h1>
          <p className="text-sm text-muted-foreground mt-0.5">Positions GPS et zones sécurisées</p>
        </div>
        <button
          onClick={() => queryClient.invalidateQueries({ queryKey: getGetCurrentLocationsQueryKey() })}
          className="flex items-center gap-2 px-3 py-2 bg-card border border-border rounded-lg text-sm hover:bg-accent transition-colors"
          data-testid="button-refresh-map"
        >
          <RefreshCw className={`w-4 h-4 ${isFetching ? "animate-spin" : ""}`} />
          Actualiser
        </button>
      </div>

      {/* Child selector */}
      <div className="flex gap-2 flex-shrink-0">
        <button
          onClick={() => setSelectedChild(null)}
          className={`px-3 py-1.5 rounded-lg text-xs font-medium border transition-colors ${selectedChild === null ? "bg-primary text-primary-foreground border-primary" : "bg-card border-border text-muted-foreground hover:bg-accent"}`}
          data-testid="button-filter-all"
        >
          Tous
        </button>
        {locations?.map((loc) => (
          <button
            key={loc.childId}
            onClick={() => setSelectedChild(loc.childId)}
            className={`px-3 py-1.5 rounded-lg text-xs font-medium border transition-colors flex items-center gap-1.5 ${selectedChild === loc.childId ? "text-white border-transparent" : "bg-card border-border text-muted-foreground hover:bg-accent"}`}
            style={selectedChild === loc.childId ? { background: loc.avatarColor, borderColor: loc.avatarColor } : {}}
            data-testid={`button-filter-child-${loc.childId}`}
          >
            <div className="w-3 h-3 rounded-full" style={{ background: selectedChild === loc.childId ? "rgba(255,255,255,0.6)" : loc.avatarColor }} />
            {loc.childName}
          </button>
        ))}
      </div>

      {/* Map */}
      <div className="flex-1 bg-card border border-card-border rounded-xl overflow-hidden flex flex-col min-h-0" data-testid="container-map">
        <LiveMap
          locations={selectedChild ? locations?.filter((l) => l.childId === selectedChild) : locations}
          geofences={selectedChild ? geofences?.filter((g) => g.childId === selectedChild) : geofences}
          trails={selectedChild ? { [selectedChild]: trails[selectedChild] ?? [] } : trails}
        />
      </div>

      {/* Position cards */}
      <div className="grid grid-cols-3 gap-3 flex-shrink-0">
        {locations?.map((loc) => (
          <div key={loc.childId} className="bg-card border border-card-border rounded-xl p-3" data-testid={`card-position-${loc.childId}`}>
            <div className="flex items-center gap-2 mb-2">
              <div className="w-6 h-6 rounded-full text-xs font-bold text-white flex items-center justify-center" style={{ background: loc.avatarColor }}>
                {loc.childName[0]}
              </div>
              <span className="font-medium text-sm">{loc.childName}</span>
            </div>
            <div className="text-[11px] text-muted-foreground space-y-0.5">
              <div>GPS: {loc.latitude.toFixed(5)}, {loc.longitude.toFixed(5)}</div>
              <div className={loc.isInsideGeofence ? "text-emerald-400" : "text-orange-400"}>
                {loc.isInsideGeofence ? `Zone: ${loc.geofenceName}` : "Hors zone securisée"}
              </div>
              <div>Batterie: {loc.batteryLevel}%</div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
