import { useQueryClient } from "@tanstack/react-query";
import {
  useGetDashboardSummary, getGetDashboardSummaryQueryKey,
  useGetAiScores, getGetAiScoresQueryKey,
  useGetActivityFeed, getGetActivityFeedQueryKey,
  useGetCurrentLocations, getGetCurrentLocationsQueryKey,
  useListDevices, getListDevicesQueryKey,
} from "@workspace/api-client-react";
import { useEffect } from "react";
import {
  Shield, Users, Bell, Wifi, Battery, AlertTriangle,
  CheckCircle2, Brain, MapPin, Clock, Activity
} from "lucide-react";
import { formatDistanceToNow } from "date-fns";
import { fr } from "date-fns/locale";

function DangerGauge({ score, size = 80 }: { score: number; size?: number }) {
  const r = size / 2 - 8;
  const circumference = 2 * Math.PI * r;
  const progress = (score / 100) * circumference;
  const color = score >= 80 ? "#ef4444" : score >= 60 ? "#f97316" : score >= 40 ? "#eab308" : score >= 20 ? "#3b82f6" : "#10b981";

  return (
    <div className="relative flex items-center justify-center" style={{ width: size, height: size }}>
      <svg width={size} height={size} className="-rotate-90">
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke="currentColor" strokeWidth="6" className="text-muted/30" />
        <circle
          cx={size / 2} cy={size / 2} r={r} fill="none"
          stroke={color} strokeWidth="6" strokeLinecap="round"
          strokeDasharray={`${progress} ${circumference}`}
          style={{ transition: "stroke-dasharray 0.6s ease" }}
        />
      </svg>
      <div className="absolute flex flex-col items-center">
        <span className="text-xs font-bold" style={{ color }}>{Math.round(score)}</span>
        <span className="text-[9px] text-muted-foreground leading-none">/ 100</span>
      </div>
    </div>
  );
}

const riskConfig = {
  safe: { label: "Sûr", color: "text-emerald-400", bg: "bg-emerald-400/10 border-emerald-400/20" },
  low: { label: "Faible", color: "text-blue-400", bg: "bg-blue-400/10 border-blue-400/20" },
  medium: { label: "Modéré", color: "text-yellow-400", bg: "bg-yellow-400/10 border-yellow-400/20" },
  high: { label: "Élevé", color: "text-orange-400", bg: "bg-orange-400/10 border-orange-400/20" },
  critical: { label: "Critique", color: "text-red-400", bg: "bg-red-400/10 border-red-400/20" },
};

const alertTypeLabels: Record<string, string> = {
  sos_manual: "SOS Manuel",
  fall_detected: "Chute détectée",
  geofence_exit: "Sortie zone",
  heart_rate_anomaly: "Rythme cardiaque",
  tamper_detected: "Retrait bracelet",
  immobility: "Immobilité",
  cry_detected: "Cris",
  missing_child: "Enfant manquant",
  low_battery: "Batterie faible",
};

const eventTypeIcon: Record<string, React.ReactNode> = {
  location_update: <MapPin className="w-3.5 h-3.5 text-blue-400" />,
  alert_triggered: <AlertTriangle className="w-3.5 h-3.5 text-red-400" />,
  alert_resolved: <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" />,
  geofence_enter: <Shield className="w-3.5 h-3.5 text-emerald-400" />,
  geofence_exit: <Shield className="w-3.5 h-3.5 text-orange-400" />,
  device_online: <Wifi className="w-3.5 h-3.5 text-blue-400" />,
  device_offline: <Wifi className="w-3.5 h-3.5 text-muted-foreground" />,
  sos_triggered: <AlertTriangle className="w-3.5 h-3.5 text-red-400" />,
  battery_low: <Battery className="w-3.5 h-3.5 text-orange-400" />,
};

export default function Dashboard() {
  const queryClient = useQueryClient();

  const { data: summary } = useGetDashboardSummary();
  const { data: aiScores } = useGetAiScores();
  const { data: activity } = useGetActivityFeed({ limit: 12 });
  const { data: locations } = useGetCurrentLocations();
  const { data: devices } = useListDevices();

  useEffect(() => {
    const id = setInterval(() => {
      queryClient.invalidateQueries({ queryKey: getGetDashboardSummaryQueryKey() });
      queryClient.invalidateQueries({ queryKey: getGetAiScoresQueryKey() });
      queryClient.invalidateQueries({ queryKey: getGetActivityFeedQueryKey() });
      queryClient.invalidateQueries({ queryKey: getGetCurrentLocationsQueryKey() });
      queryClient.invalidateQueries({ queryKey: getListDevicesQueryKey() });
    }, 5000);
    return () => clearInterval(id);
  }, [queryClient]);

  const statCards = [
    {
      label: "Enfants surveillés",
      value: summary?.totalChildren ?? 0,
      icon: Users,
      color: "text-blue-400",
      bg: "bg-blue-400/10",
    },
    {
      label: "Bracelets en ligne",
      value: summary?.onlineDevices ?? 0,
      icon: Wifi,
      color: "text-emerald-400",
      bg: "bg-emerald-400/10",
    },
    {
      label: "Alertes actives",
      value: summary?.activeAlerts ?? 0,
      icon: Bell,
      color: summary?.activeAlerts ? "text-red-400" : "text-muted-foreground",
      bg: summary?.activeAlerts ? "bg-red-400/10" : "bg-muted/30",
    },
    {
      label: "Batterie faible",
      value: summary?.batteryLow ?? 0,
      icon: Battery,
      color: summary?.batteryLow ? "text-orange-400" : "text-muted-foreground",
      bg: summary?.batteryLow ? "bg-orange-400/10" : "bg-muted/30",
    },
  ];

  return (
    <div className="p-6 space-y-6 fade-in-up">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-foreground">Tableau de bord</h1>
          <p className="text-sm text-muted-foreground mt-0.5">Vue d'ensemble de la sécurité familiale</p>
        </div>
        <div className={`flex items-center gap-2 px-3 py-2 rounded-lg text-sm font-medium border ${summary?.allSafe ? "bg-emerald-400/10 text-emerald-400 border-emerald-400/20" : "bg-red-400/10 text-red-400 border-red-400/20"}`} data-testid="status-family-safety">
          {summary?.allSafe ? <CheckCircle2 className="w-4 h-4" /> : <AlertTriangle className="w-4 h-4" />}
          {summary?.allSafe ? "Tout est sûr" : "Attention requise"}
        </div>
      </div>

      {/* Stat cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {statCards.map((card) => (
          <div key={card.label} className="bg-card border border-card-border rounded-xl p-4 shadow-sm" data-testid={`card-stat-${card.label}`}>
            <div className="flex items-center justify-between mb-3">
              <span className="text-xs font-medium text-muted-foreground uppercase tracking-wider">{card.label}</span>
              <div className={`w-8 h-8 rounded-lg ${card.bg} flex items-center justify-center`}>
                <card.icon className={`w-4 h-4 ${card.color}`} />
              </div>
            </div>
            <div className={`text-3xl font-bold ${card.color}`}>{card.value}</div>
          </div>
        ))}
      </div>

      {/* AI Scores + Live positions */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* AI Danger Scores */}
        <div className="bg-card border border-card-border rounded-xl p-5 shadow-sm">
          <div className="flex items-center gap-2 mb-4">
            <Brain className="w-4 h-4 text-primary" />
            <h2 className="text-sm font-semibold text-foreground">Scores IA — Niveau de danger</h2>
          </div>
          <div className="space-y-3">
            {aiScores?.length === 0 && (
              <div className="text-center py-6 text-muted-foreground text-sm">Aucun enfant enregistré</div>
            )}
            {aiScores?.map((score) => {
              const risk = riskConfig[score.riskLevel] ?? riskConfig.safe;
              return (
                <div key={score.childId} className="flex items-center gap-4 p-3 rounded-lg bg-muted/30 border border-border/40" data-testid={`card-ai-score-${score.childId}`}>
                  <DangerGauge score={score.dangerScore} size={72} />
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 mb-1">
                      <div className="w-6 h-6 rounded-full flex items-center justify-center text-xs font-bold text-white flex-shrink-0" style={{ background: score.avatarColor }}>
                        {score.childName[0]}
                      </div>
                      <span className="font-semibold text-sm text-foreground truncate">{score.childName}</span>
                      <span className={`ml-auto text-xs px-2 py-0.5 rounded-full border font-medium ${risk.bg} ${risk.color}`}>{risk.label}</span>
                    </div>
                    {score.factors.length > 0 ? (
                      <div className="flex flex-wrap gap-1 mt-1.5">
                        {score.factors.slice(0, 2).map((f) => (
                          <span key={f} className="text-[10px] px-1.5 py-0.5 bg-muted rounded text-muted-foreground truncate max-w-[160px]">{f}</span>
                        ))}
                      </div>
                    ) : (
                      <span className="text-xs text-muted-foreground">Aucune anomalie détectée</span>
                    )}
                    <div className="flex gap-3 mt-1.5 text-[10px] text-muted-foreground">
                      {score.heartRate && <span><Activity className="w-2.5 h-2.5 inline mr-0.5" />{score.heartRate} bpm</span>}
                      {score.temperature && <span>{score.temperature.toFixed(1)}°C</span>}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Live positions mini-map */}
        <div className="bg-card border border-card-border rounded-xl p-5 shadow-sm">
          <div className="flex items-center gap-2 mb-4">
            <MapPin className="w-4 h-4 text-primary" />
            <h2 className="text-sm font-semibold text-foreground">Positions en temps réel</h2>
          </div>
          <div className="space-y-2.5">
            {locations?.length === 0 && (
              <div className="text-center py-6 text-muted-foreground text-sm">Aucune position disponible</div>
            )}
            {locations?.map((loc) => (
              <div key={loc.childId} className="flex items-center gap-3 p-3 rounded-lg bg-muted/30 border border-border/40" data-testid={`card-location-${loc.childId}`}>
                <div className="w-8 h-8 rounded-full flex items-center justify-center text-sm font-bold text-white flex-shrink-0" style={{ background: loc.avatarColor }}>
                  {loc.childName[0]}
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center justify-between">
                    <span className="font-medium text-sm text-foreground">{loc.childName}</span>
                    <span className={`text-xs px-1.5 py-0.5 rounded border ${loc.isInsideGeofence ? "text-emerald-400 bg-emerald-400/10 border-emerald-400/20" : "text-orange-400 bg-orange-400/10 border-orange-400/20"}`}>
                      {loc.isInsideGeofence ? loc.geofenceName ?? "Zone sûre" : "Hors zone"}
                    </span>
                  </div>
                  <div className="text-[11px] text-muted-foreground mt-0.5">
                    {loc.latitude.toFixed(4)}, {loc.longitude.toFixed(4)} — Batterie {loc.batteryLevel}%
                  </div>
                </div>
                <Battery className={`w-4 h-4 flex-shrink-0 ${(loc.batteryLevel ?? 100) < 20 ? "text-red-400" : (loc.batteryLevel ?? 100) < 40 ? "text-orange-400" : "text-emerald-400"}`} />
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Alert distribution + Activity feed */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Alert breakdown */}
        <div className="bg-card border border-card-border rounded-xl p-5 shadow-sm">
          <div className="flex items-center gap-2 mb-4">
            <Bell className="w-4 h-4 text-primary" />
            <h2 className="text-sm font-semibold text-foreground">Alertes par type</h2>
          </div>
          <div className="space-y-2">
            {summary && Object.entries(summary.alertsByType ?? {}).length === 0 && (
              <div className="text-center py-4 text-muted-foreground text-sm">Aucune alerte enregistrée</div>
            )}
            {summary && Object.entries(summary.alertsByType ?? {}).map(([type, count]) => (
              <div key={type} className="flex items-center justify-between" data-testid={`row-alert-type-${type}`}>
                <span className="text-xs text-muted-foreground">{alertTypeLabels[type] ?? type}</span>
                <div className="flex items-center gap-2">
                  <div className="w-24 h-1.5 bg-muted rounded-full overflow-hidden">
                    <div className="h-full bg-primary rounded-full" style={{ width: `${Math.min(100, (count / (summary.totalAlerts || 1)) * 100)}%` }} />
                  </div>
                  <span className="text-xs font-semibold text-foreground w-4 text-right">{count}</span>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Activity feed */}
        <div className="lg:col-span-2 bg-card border border-card-border rounded-xl p-5 shadow-sm">
          <div className="flex items-center gap-2 mb-4">
            <Clock className="w-4 h-4 text-primary" />
            <h2 className="text-sm font-semibold text-foreground">Activité récente</h2>
          </div>
          <div className="space-y-2">
            {activity?.length === 0 && (
              <div className="text-center py-6 text-muted-foreground text-sm">Aucune activité récente</div>
            )}
            {activity?.map((event) => (
              <div key={event.id} className="flex items-start gap-3 py-2 border-b border-border/30 last:border-0" data-testid={`row-activity-${event.id}`}>
                <div className="flex-shrink-0 mt-0.5">
                  {eventTypeIcon[event.eventType] ?? <Clock className="w-3.5 h-3.5 text-muted-foreground" />}
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-1.5">
                    <div className="w-5 h-5 rounded-full flex items-center justify-center text-[10px] font-bold text-white flex-shrink-0" style={{ background: event.avatarColor ?? "#3B82F6" }}>
                      {event.childName?.[0]}
                    </div>
                    <span className="text-xs font-medium text-foreground">{event.childName}</span>
                  </div>
                  <p className="text-xs text-muted-foreground mt-0.5 truncate">{event.description}</p>
                </div>
                <span className="text-[10px] text-muted-foreground flex-shrink-0 whitespace-nowrap">
                  {formatDistanceToNow(new Date(event.createdAt), { addSuffix: true, locale: fr })}
                </span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
