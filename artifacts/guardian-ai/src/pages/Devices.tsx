import { useEffect } from "react";
import { useQueryClient } from "@tanstack/react-query";
import {
  useListDevices, getListDevicesQueryKey,
  useListChildren,
} from "@workspace/api-client-react";
import { Watch, Battery, Wifi, WifiOff, Heart, Thermometer, Activity, Signal } from "lucide-react";
import { formatDistanceToNow } from "date-fns";
import { fr } from "date-fns/locale";

const statusConfig = {
  active: { label: "Actif", color: "text-emerald-400", bg: "bg-emerald-400/10 border-emerald-400/20" },
  inactive: { label: "Inactif", color: "text-muted-foreground", bg: "bg-muted/30 border-border" },
  tampered: { label: "Retrait détecté", color: "text-red-400", bg: "bg-red-400/10 border-red-400/20" },
  charging: { label: "En charge", color: "text-blue-400", bg: "bg-blue-400/10 border-blue-400/20" },
} as const;

const networkConfig: Record<string, { color: string; label: string }> = {
  "BLE": { color: "text-blue-400", label: "BLE 5.0" },
  "LTE-M": { color: "text-purple-400", label: "LTE-M" },
  "NB-IoT": { color: "text-cyan-400", label: "NB-IoT" },
  "WiFi": { color: "text-emerald-400", label: "WiFi" },
};

function BatteryBar({ level }: { level: number }) {
  const color = level < 20 ? "bg-red-400" : level < 40 ? "bg-orange-400" : "bg-emerald-400";
  return (
    <div className="flex items-center gap-2">
      <Battery className={`w-4 h-4 ${level < 20 ? "text-red-400" : level < 40 ? "text-orange-400" : "text-emerald-400"}`} />
      <div className="flex-1 h-2 bg-muted rounded-full overflow-hidden">
        <div className={`h-full rounded-full transition-all ${color}`} style={{ width: `${level}%` }} />
      </div>
      <span className="text-xs font-medium text-foreground w-9 text-right">{level}%</span>
    </div>
  );
}

export default function Devices() {
  const queryClient = useQueryClient();
  const { data: devices, isLoading } = useListDevices();
  const { data: children } = useListChildren();

  useEffect(() => {
    const id = setInterval(() => {
      queryClient.invalidateQueries({ queryKey: getListDevicesQueryKey() });
    }, 5000);
    return () => clearInterval(id);
  }, [queryClient]);

  function getChildName(childId: number) {
    return children?.find((c) => c.id === childId)?.name ?? `Enfant #${childId}`;
  }

  function getChildColor(childId: number) {
    return children?.find((c) => c.id === childId)?.avatarColor ?? "#3B82F6";
  }

  const onlineCount = devices?.filter((d) => d.isOnline).length ?? 0;
  const tampered = devices?.filter((d) => d.status === "tampered").length ?? 0;
  const lowBattery = devices?.filter((d) => d.batteryLevel < 20).length ?? 0;

  return (
    <div className="p-6 space-y-5 fade-in-up">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-foreground">Bracelets IoT</h1>
          <p className="text-sm text-muted-foreground mt-0.5">Gestion et surveillance des appareils connectés</p>
        </div>
        <div className="flex gap-2">
          <div className="px-3 py-1.5 bg-emerald-400/10 border border-emerald-400/20 rounded-lg text-xs text-emerald-400 font-medium">
            {onlineCount} en ligne
          </div>
          {tampered > 0 && (
            <div className="px-3 py-1.5 bg-red-400/10 border border-red-400/20 rounded-lg text-xs text-red-400 font-medium">
              {tampered} retraits détectés
            </div>
          )}
          {lowBattery > 0 && (
            <div className="px-3 py-1.5 bg-orange-400/10 border border-orange-400/20 rounded-lg text-xs text-orange-400 font-medium">
              {lowBattery} batterie critique
            </div>
          )}
        </div>
      </div>

      {isLoading ? (
        <div className="space-y-3">
          {Array.from({ length: 3 }).map((_, i) => (
            <div key={i} className="h-40 bg-card border border-card-border rounded-xl animate-pulse" />
          ))}
        </div>
      ) : devices?.length === 0 ? (
        <div className="text-center py-20 bg-card border border-card-border rounded-xl">
          <Watch className="w-14 h-14 mx-auto mb-4 text-muted-foreground/30" />
          <h3 className="text-lg font-semibold text-foreground mb-2">Aucun bracelet enregistré</h3>
          <p className="text-sm text-muted-foreground">Les bracelets IoT apparaîtront ici une fois associés aux profils enfants</p>
        </div>
      ) : (
        <div className="space-y-4">
          {devices?.map((device) => {
            const status = statusConfig[device.status as keyof typeof statusConfig] ?? statusConfig.inactive;
            const net = device.networkType ? (networkConfig[device.networkType] ?? { color: "text-muted-foreground", label: device.networkType }) : null;

            return (
              <div
                key={device.id}
                className={`bg-card border rounded-xl p-5 ${device.status === "tampered" ? "border-red-400/30" : "border-card-border"}`}
                data-testid={`card-device-${device.id}`}
              >
                <div className="flex items-center gap-4">
                  {/* Child avatar + device info */}
                  <div className="flex-shrink-0">
                    <div className="w-14 h-14 rounded-2xl flex items-center justify-center text-xl font-bold text-white shadow-lg" style={{ background: getChildColor(device.childId) }}>
                      {getChildName(device.childId)[0]}
                    </div>
                  </div>

                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 mb-1">
                      <h3 className="font-semibold text-foreground">{getChildName(device.childId)}</h3>
                      <span className={`text-xs px-2 py-0.5 rounded-full border font-medium ${status.bg} ${status.color}`}>{status.label}</span>
                      {device.isOnline ? (
                        <div className="flex items-center gap-1 text-[10px] text-emerald-400 bg-emerald-400/10 px-1.5 py-0.5 rounded border border-emerald-400/20">
                          <div className="w-1.5 h-1.5 rounded-full bg-emerald-400 pulse-ring" />
                          En ligne
                        </div>
                      ) : (
                        <div className="flex items-center gap-1 text-[10px] text-muted-foreground">
                          <WifiOff className="w-3 h-3" />
                          Hors ligne
                        </div>
                      )}
                    </div>
                    <div className="flex items-center gap-3 text-[11px] text-muted-foreground mb-3">
                      <span className="font-mono">{device.serialNumber}</span>
                      {device.firmwareVersion && <span>FW v{device.firmwareVersion}</span>}
                      {net && <span className={net.color}>{net.label}</span>}
                      {device.signalStrength && (
                        <span className="flex items-center gap-1"><Signal className="w-3 h-3" />{device.signalStrength} dBm</span>
                      )}
                    </div>
                    <BatteryBar level={device.batteryLevel} />
                  </div>

                  {/* Sensor readings */}
                  <div className="flex-shrink-0 grid grid-cols-2 gap-2">
                    <div className="px-3 py-2 bg-muted/30 rounded-lg border border-border/40 text-center" data-testid={`sensor-hr-${device.id}`}>
                      <Heart className="w-3.5 h-3.5 text-red-400 mx-auto mb-0.5" />
                      <div className="text-sm font-bold text-foreground">{device.heartRate ?? "--"}</div>
                      <div className="text-[9px] text-muted-foreground">bpm</div>
                    </div>
                    <div className="px-3 py-2 bg-muted/30 rounded-lg border border-border/40 text-center">
                      <Thermometer className="w-3.5 h-3.5 text-orange-400 mx-auto mb-0.5" />
                      <div className="text-sm font-bold text-foreground">{device.temperature?.toFixed(1) ?? "--"}</div>
                      <div className="text-[9px] text-muted-foreground">°C</div>
                    </div>
                    <div className="px-3 py-2 bg-muted/30 rounded-lg border border-border/40 text-center">
                      <Activity className="w-3.5 h-3.5 text-blue-400 mx-auto mb-0.5" />
                      <div className="text-sm font-bold text-foreground">{device.stepCount ?? "--"}</div>
                      <div className="text-[9px] text-muted-foreground">pas</div>
                    </div>
                    <div className="px-3 py-2 bg-muted/30 rounded-lg border border-border/40 text-center">
                      <Wifi className="w-3.5 h-3.5 text-purple-400 mx-auto mb-0.5" />
                      <div className="text-[10px] font-bold text-foreground leading-tight">{device.networkType ?? "--"}</div>
                      <div className="text-[9px] text-muted-foreground">réseau</div>
                    </div>
                  </div>
                </div>
                {device.lastHeartbeat && (
                  <div className="mt-3 pt-3 border-t border-border/30 text-[11px] text-muted-foreground">
                    Dernière synchronisation: {formatDistanceToNow(new Date(device.lastHeartbeat), { addSuffix: true, locale: fr })}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
