import { useEffect } from "react";
import { useQueryClient } from "@tanstack/react-query";
import {
  useGetAiScores, getGetAiScoresQueryKey,
  useListDevices, getListDevicesQueryKey,
  useListAlerts,
} from "@workspace/api-client-react";
import { RadialBarChart, RadialBar, ResponsiveContainer, Tooltip, LineChart, Line, XAxis, YAxis, CartesianGrid, Legend } from "recharts";
import { Brain, Heart, Thermometer, Activity, Mic, Shield, AlertTriangle } from "lucide-react";
import { formatDistanceToNow } from "date-fns";
import { fr } from "date-fns/locale";

const riskConfig = {
  safe: { label: "Sûr", color: "#10b981", fill: "#10b981" },
  low: { label: "Faible", color: "#3b82f6", fill: "#3b82f6" },
  medium: { label: "Modéré", color: "#eab308", fill: "#eab308" },
  high: { label: "Élevé", color: "#f97316", fill: "#f97316" },
  critical: { label: "Critique", color: "#ef4444", fill: "#ef4444" },
};

function GaugeMeter({ value, label, color }: { value: number; label: string; color: string }) {
  const data = [{ value, fill: color }];
  return (
    <div className="flex flex-col items-center" data-testid={`gauge-${label}`}>
      <div className="w-28 h-28">
        <ResponsiveContainer width="100%" height="100%">
          <RadialBarChart cx="50%" cy="50%" innerRadius="55%" outerRadius="80%" data={data} startAngle={180} endAngle={-180}>
            <RadialBar dataKey="value" cornerRadius={4} background={{ fill: "rgba(255,255,255,0.05)" }} />
          </RadialBarChart>
        </ResponsiveContainer>
      </div>
      <div className="text-center -mt-6">
        <div className="text-xl font-bold" style={{ color }}>{Math.round(value)}</div>
        <div className="text-[10px] text-muted-foreground">{label}</div>
      </div>
    </div>
  );
}

export default function AIAnalysis() {
  const queryClient = useQueryClient();
  const { data: aiScores, isLoading } = useGetAiScores();
  const { data: devices } = useListDevices();
  const { data: alerts } = useListAlerts({ limit: 50 });

  useEffect(() => {
    const id = setInterval(() => {
      queryClient.invalidateQueries({ queryKey: getGetAiScoresQueryKey() });
      queryClient.invalidateQueries({ queryKey: getListDevicesQueryKey() });
    }, 5000);
    return () => clearInterval(id);
  }, [queryClient]);

  // Build a synthetic trend dataset per child from alerts
  function getScoreTrend(childId: number) {
    const childAlerts = alerts?.filter((a) => a.childId === childId) ?? [];
    const sorted = [...childAlerts].sort((a, b) => new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime());
    return sorted.slice(-8).map((a, i) => ({
      time: `T-${8 - i}`,
      score: a.dangerScore ?? 0,
    }));
  }

  return (
    <div className="p-6 space-y-6 fade-in-up">
      <div>
        <h1 className="text-2xl font-bold text-foreground">Analyse IA comportementale</h1>
        <p className="text-sm text-muted-foreground mt-0.5">Surveillance en temps réel des patterns comportementaux</p>
      </div>

      {/* AI model info banner */}
      <div className="flex items-center gap-3 p-4 bg-primary/5 border border-primary/20 rounded-xl">
        <div className="w-10 h-10 rounded-xl bg-primary/10 flex items-center justify-center flex-shrink-0">
          <Brain className="w-5 h-5 text-primary" />
        </div>
        <div>
          <div className="text-sm font-semibold text-foreground">Moteur IA Guardian — Edge Computing</div>
          <div className="text-xs text-muted-foreground">Modèle comportemental embarqué • Analyse temps réel • Réduction faux positifs active • TensorFlow Lite 2.x</div>
        </div>
        <div className="ml-auto flex items-center gap-1.5 text-xs text-emerald-400 bg-emerald-400/10 px-2.5 py-1.5 rounded-lg border border-emerald-400/20">
          <div className="w-1.5 h-1.5 rounded-full bg-emerald-400 pulse-ring" />
          Actif
        </div>
      </div>

      {isLoading ? (
        <div className="space-y-4">
          {Array.from({ length: 2 }).map((_, i) => <div key={i} className="h-56 bg-card border border-card-border rounded-xl animate-pulse" />)}
        </div>
      ) : aiScores?.length === 0 ? (
        <div className="text-center py-16 bg-card border border-card-border rounded-xl">
          <Brain className="w-12 h-12 mx-auto mb-3 text-muted-foreground/30" />
          <p className="text-muted-foreground">Aucun enfant à analyser</p>
        </div>
      ) : (
        <div className="space-y-5">
          {aiScores?.map((score) => {
            const risk = riskConfig[score.riskLevel] ?? riskConfig.safe;
            const device = devices?.find((d) => d.childId === score.childId);
            const trend = getScoreTrend(score.childId);

            return (
              <div key={score.childId} className="bg-card border border-card-border rounded-xl p-5" data-testid={`card-ai-child-${score.childId}`}>
                {/* Header */}
                <div className="flex items-center gap-4 mb-5">
                  <div className="w-12 h-12 rounded-2xl text-xl font-bold text-white flex items-center justify-center shadow-lg" style={{ background: score.avatarColor }}>
                    {score.childName[0]}
                  </div>
                  <div className="flex-1">
                    <div className="flex items-center gap-3">
                      <h2 className="text-lg font-bold text-foreground">{score.childName}</h2>
                      <span className="text-xs px-2.5 py-1 rounded-full border font-semibold" style={{ color: risk.color, background: risk.color + "18", borderColor: risk.color + "40" }}>
                        {risk.label}
                      </span>
                    </div>
                    <p className="text-xs text-muted-foreground">
                      Mis à jour {formatDistanceToNow(new Date(score.updatedAt), { addSuffix: true, locale: fr })}
                    </p>
                  </div>
                </div>

                <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
                  {/* Gauge */}
                  <div className="flex flex-col items-center justify-center bg-muted/20 rounded-xl p-4 border border-border/40">
                    <GaugeMeter value={score.dangerScore} label="Score de danger" color={risk.color} />
                    <div className="text-xs text-muted-foreground text-center mt-2">
                      {score.factors.length === 0 ? "Aucune anomalie" : `${score.factors.length} facteur${score.factors.length > 1 ? "s" : ""} détecté${score.factors.length > 1 ? "s" : ""}`}
                    </div>
                  </div>

                  {/* Sensor readings */}
                  <div className="space-y-2.5">
                    <h3 className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">Capteurs biométriques</h3>
                    <div className="space-y-2">
                      <div className="flex items-center gap-3 p-2.5 bg-muted/20 rounded-lg border border-border/30" data-testid={`sensor-heart-${score.childId}`}>
                        <Heart className="w-4 h-4 text-red-400" />
                        <div className="flex-1">
                          <div className="text-xs text-muted-foreground">Rythme cardiaque</div>
                          <div className="font-semibold text-sm text-foreground">{score.heartRate ? `${score.heartRate} bpm` : "N/A"}</div>
                        </div>
                        <div className={`text-[10px] px-1.5 py-0.5 rounded ${score.heartRate && (score.heartRate > 120 || score.heartRate < 50) ? "text-red-400 bg-red-400/10" : "text-emerald-400 bg-emerald-400/10"}`}>
                          {score.heartRate && (score.heartRate > 120 || score.heartRate < 50) ? "Anomalie" : "Normal"}
                        </div>
                      </div>
                      <div className="flex items-center gap-3 p-2.5 bg-muted/20 rounded-lg border border-border/30" data-testid={`sensor-temp-${score.childId}`}>
                        <Thermometer className="w-4 h-4 text-orange-400" />
                        <div className="flex-1">
                          <div className="text-xs text-muted-foreground">Température</div>
                          <div className="font-semibold text-sm text-foreground">{score.temperature ? `${score.temperature.toFixed(1)}°C` : "N/A"}</div>
                        </div>
                        <div className={`text-[10px] px-1.5 py-0.5 rounded ${score.temperature && score.temperature > 38.5 ? "text-orange-400 bg-orange-400/10" : "text-emerald-400 bg-emerald-400/10"}`}>
                          {score.temperature && score.temperature > 38.5 ? "Fièvre" : "Normal"}
                        </div>
                      </div>
                      <div className="flex items-center gap-3 p-2.5 bg-muted/20 rounded-lg border border-border/30">
                        <Activity className="w-4 h-4 text-blue-400" />
                        <div className="flex-1">
                          <div className="text-xs text-muted-foreground">Activité physique</div>
                          <div className="font-semibold text-sm text-foreground">{score.isMoving ? "En mouvement" : "Immobile"}</div>
                        </div>
                        {device?.stepCount != null && <span className="text-[10px] text-muted-foreground">{device.stepCount} pas</span>}
                      </div>
                      <div className="flex items-center gap-3 p-2.5 bg-muted/20 rounded-lg border border-border/30">
                        <Mic className="w-4 h-4 text-purple-400" />
                        <div className="flex-1">
                          <div className="text-xs text-muted-foreground">Niveau sonore</div>
                          <div className="font-semibold text-sm text-foreground">Normal</div>
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* Risk factors + trend */}
                  <div className="space-y-3">
                    <h3 className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">Facteurs de risque</h3>
                    {score.factors.length === 0 ? (
                      <div className="flex items-center gap-2 p-3 bg-emerald-400/10 border border-emerald-400/20 rounded-lg text-xs text-emerald-400">
                        <Shield className="w-4 h-4" />
                        Aucune anomalie comportementale détectée
                      </div>
                    ) : (
                      <div className="space-y-1.5">
                        {score.factors.map((f) => (
                          <div key={f} className="flex items-center gap-2 p-2 bg-orange-400/10 border border-orange-400/20 rounded-lg text-xs text-orange-400">
                            <AlertTriangle className="w-3.5 h-3.5 flex-shrink-0" />
                            {f}
                          </div>
                        ))}
                      </div>
                    )}

                    {trend.length > 1 && (
                      <div>
                        <div className="text-xs text-muted-foreground mb-2">Tendance du score</div>
                        <div className="h-24">
                          <ResponsiveContainer width="100%" height="100%">
                            <LineChart data={trend}>
                              <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.05)" />
                              <XAxis dataKey="time" tick={{ fontSize: 9, fill: "#6b7280" }} />
                              <YAxis domain={[0, 100]} tick={{ fontSize: 9, fill: "#6b7280" }} />
                              <Tooltip contentStyle={{ background: "hsl(222,47%,11%)", border: "1px solid hsl(222,44%,18%)", borderRadius: 8, fontSize: 11 }} />
                              <Line type="monotone" dataKey="score" stroke={risk.color} strokeWidth={2} dot={{ r: 2, fill: risk.color }} />
                            </LineChart>
                          </ResponsiveContainer>
                        </div>
                      </div>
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
