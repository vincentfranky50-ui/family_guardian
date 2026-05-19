import { useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import {
  useListAlerts, getListAlertsQueryKey,
  useUpdateAlert,
} from "@workspace/api-client-react";
import { AlertTriangle, CheckCircle2, Clock, Filter, Shield } from "lucide-react";
import { formatDistanceToNow, format } from "date-fns";
import { fr } from "date-fns/locale";

const severityConfig = {
  critical: { label: "Critique", color: "text-red-400", bg: "bg-red-400/10 border-red-400/30", dot: "bg-red-400" },
  high: { label: "Élevé", color: "text-orange-400", bg: "bg-orange-400/10 border-orange-400/30", dot: "bg-orange-400" },
  medium: { label: "Moyen", color: "text-yellow-400", bg: "bg-yellow-400/10 border-yellow-400/30", dot: "bg-yellow-400" },
  low: { label: "Faible", color: "text-blue-400", bg: "bg-blue-400/10 border-blue-400/30", dot: "bg-blue-400" },
} as const;

const typeLabels: Record<string, string> = {
  sos_manual: "SOS Manuel",
  fall_detected: "Chute détectée",
  geofence_exit: "Sortie zone sécurisée",
  heart_rate_anomaly: "Anomalie rythme cardiaque",
  tamper_detected: "Tentative retrait bracelet",
  immobility: "Immobilité prolongée",
  cry_detected: "Cris détectés",
  missing_child: "Enfant manquant",
  low_battery: "Batterie faible",
};

const statusLabels = {
  active: { label: "Active", color: "text-red-400", bg: "bg-red-400/10 border-red-400/20" },
  acknowledged: { label: "Prise en compte", color: "text-yellow-400", bg: "bg-yellow-400/10 border-yellow-400/20" },
  resolved: { label: "Résolue", color: "text-emerald-400", bg: "bg-emerald-400/10 border-emerald-400/20" },
} as const;

export default function Alerts() {
  const queryClient = useQueryClient();
  const [filterStatus, setFilterStatus] = useState<"" | "active" | "acknowledged" | "resolved">("");
  const [filterSeverity, setFilterSeverity] = useState("");

  const { data: alerts, isLoading } = useListAlerts({
    status: filterStatus as "active" | "acknowledged" | "resolved" | null | undefined || undefined,
    limit: 100,
  });

  const updateAlert = useUpdateAlert({
    mutation: {
      onSuccess: () => {
        queryClient.invalidateQueries({ queryKey: getListAlertsQueryKey() });
      },
    },
  });

  const filtered = filterSeverity ? alerts?.filter((a) => a.severity === filterSeverity) : alerts;

  const counts = {
    active: alerts?.filter((a) => a.status === "active").length ?? 0,
    acknowledged: alerts?.filter((a) => a.status === "acknowledged").length ?? 0,
    resolved: alerts?.filter((a) => a.status === "resolved").length ?? 0,
  };

  function handleAcknowledge(id: number) {
    updateAlert.mutate({ id, data: { status: "acknowledged" } });
  }

  function handleResolve(id: number) {
    updateAlert.mutate({ id, data: { status: "resolved" } });
  }

  return (
    <div className="p-6 space-y-5 fade-in-up">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-foreground">Centre d'alertes</h1>
          <p className="text-sm text-muted-foreground mt-0.5">Historique des événements de sécurité</p>
        </div>
        <div className="flex gap-3 text-sm">
          <div className="flex items-center gap-1.5 px-3 py-1.5 bg-red-400/10 border border-red-400/20 rounded-lg">
            <div className="w-2 h-2 rounded-full bg-red-400 pulse-ring" />
            <span className="text-red-400 font-medium">{counts.active} active{counts.active > 1 ? "s" : ""}</span>
          </div>
          <div className="flex items-center gap-1.5 px-3 py-1.5 bg-emerald-400/10 border border-emerald-400/20 rounded-lg">
            <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" />
            <span className="text-emerald-400 font-medium">{counts.resolved} résolue{counts.resolved > 1 ? "s" : ""}</span>
          </div>
        </div>
      </div>

      {/* Filters */}
      <div className="flex gap-2 flex-wrap" data-testid="container-filters">
        <div className="flex items-center gap-1.5 mr-2 text-xs text-muted-foreground">
          <Filter className="w-3.5 h-3.5" />
          Filtres:
        </div>
        {(["", "active", "acknowledged", "resolved"] as const).map((s) => (
          <button
            key={s}
            onClick={() => setFilterStatus(s)}
            className={`px-3 py-1.5 rounded-lg text-xs font-medium border transition-colors ${filterStatus === s ? "bg-primary text-primary-foreground border-primary" : "bg-card border-border text-muted-foreground hover:bg-accent"}`}
            data-testid={`button-filter-status-${s || "all"}`}
          >
            {s === "" ? "Toutes" : statusLabels[s]?.label ?? s}
          </button>
        ))}
        <div className="w-px bg-border mx-1" />
        {(["", "critical", "high", "medium", "low"] as const).map((sv) => (
          <button
            key={sv}
            onClick={() => setFilterSeverity(sv)}
            className={`px-3 py-1.5 rounded-lg text-xs font-medium border transition-colors ${filterSeverity === sv ? "bg-primary text-primary-foreground border-primary" : "bg-card border-border text-muted-foreground hover:bg-accent"}`}
            data-testid={`button-filter-severity-${sv || "all"}`}
          >
            {sv === "" ? "Toutes sévérités" : severityConfig[sv]?.label ?? sv}
          </button>
        ))}
      </div>

      {/* Alert list */}
      {isLoading ? (
        <div className="space-y-3">
          {Array.from({ length: 5 }).map((_, i) => (
            <div key={i} className="h-20 bg-card border border-card-border rounded-xl animate-pulse" />
          ))}
        </div>
      ) : filtered?.length === 0 ? (
        <div className="text-center py-16 bg-card border border-card-border rounded-xl">
          <Shield className="w-12 h-12 mx-auto mb-3 text-muted-foreground/40" />
          <p className="text-muted-foreground">Aucune alerte trouvée</p>
          <p className="text-xs text-muted-foreground/60 mt-1">Modifiez les filtres ou revenez plus tard</p>
        </div>
      ) : (
        <div className="space-y-3">
          {filtered?.map((alert) => {
            const sev = severityConfig[alert.severity as keyof typeof severityConfig] ?? severityConfig.low;
            const status = statusLabels[alert.status as keyof typeof statusLabels] ?? statusLabels.active;
            return (
              <div
                key={alert.id}
                className={`bg-card border rounded-xl p-4 transition-all ${alert.status === "active" ? "border-red-400/30 shadow-sm shadow-red-400/10" : "border-card-border"}`}
                data-testid={`card-alert-${alert.id}`}
              >
                <div className="flex items-start gap-4">
                  <div className={`flex-shrink-0 w-10 h-10 rounded-xl ${sev.bg} flex items-center justify-center border`}>
                    <AlertTriangle className={`w-5 h-5 ${sev.color}`} />
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 flex-wrap mb-1">
                      <span className={`text-xs px-2 py-0.5 rounded-full border font-medium ${sev.bg} ${sev.color}`}>
                        <span className={`inline-block w-1.5 h-1.5 rounded-full ${sev.dot} mr-1`} />
                        {sev.label}
                      </span>
                      <span className="text-xs font-semibold text-foreground">{typeLabels[alert.type] ?? alert.type}</span>
                      {alert.childName && (
                        <span className="text-xs text-muted-foreground">— {alert.childName}</span>
                      )}
                      <span className={`ml-auto text-xs px-2 py-0.5 rounded-full border ${status.bg} ${status.color}`}>{status.label}</span>
                    </div>
                    <p className="text-sm text-foreground mb-2">{alert.message}</p>
                    <div className="flex items-center gap-4 text-[11px] text-muted-foreground">
                      <span className="flex items-center gap-1"><Clock className="w-3 h-3" />{formatDistanceToNow(new Date(alert.createdAt), { addSuffix: true, locale: fr })}</span>
                      <span>GPS: {alert.latitude.toFixed(4)}, {alert.longitude.toFixed(4)}</span>
                      {alert.dangerScore != null && <span>Score: {Math.round(alert.dangerScore)}/100</span>}
                    </div>
                  </div>
                  <div className="flex flex-col gap-1.5 flex-shrink-0">
                    {alert.status === "active" && (
                      <button
                        onClick={() => handleAcknowledge(alert.id)}
                        className="px-2.5 py-1.5 bg-yellow-400/10 border border-yellow-400/20 text-yellow-400 rounded-lg text-xs font-medium hover:bg-yellow-400/20 transition-colors"
                        data-testid={`button-acknowledge-${alert.id}`}
                      >
                        Prendre en compte
                      </button>
                    )}
                    {alert.status !== "resolved" && (
                      <button
                        onClick={() => handleResolve(alert.id)}
                        className="px-2.5 py-1.5 bg-emerald-400/10 border border-emerald-400/20 text-emerald-400 rounded-lg text-xs font-medium hover:bg-emerald-400/20 transition-colors"
                        data-testid={`button-resolve-${alert.id}`}
                      >
                        Résoudre
                      </button>
                    )}
                    {alert.status === "resolved" && alert.resolvedAt && (
                      <span className="text-[10px] text-muted-foreground text-right">
                        Résolu {format(new Date(alert.resolvedAt), "dd/MM HH:mm", { locale: fr })}
                      </span>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
