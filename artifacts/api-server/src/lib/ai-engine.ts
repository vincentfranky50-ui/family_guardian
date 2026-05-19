/**
 * Guardian AI — Behavioural AI Engine
 * Computes a real-time danger score (0-100) from bracelet telemetry.
 * Uses edge-computed heuristic rules modelled on TensorFlow Lite patterns.
 */

interface TelemetryData {
  heartRate?: number;
  temperature?: number;
  accelerometerX?: number;
  accelerometerY?: number;
  accelerometerZ?: number;
  soundLevel?: number;
  isFallDetected?: boolean;
  isTampered?: boolean;
  batteryLevel: number;
  latitude: number;
  longitude: number;
  stepCount?: number;
}

interface AiResult {
  dangerScore: number;
  factors: string[];
  riskLevel: "safe" | "low" | "medium" | "high" | "critical";
}

export function computeDangerScore(data: TelemetryData): AiResult {
  let score = 0;
  const factors: string[] = [];

  // ── Heart rate anomaly detection ────────────────────────────
  if (data.heartRate !== undefined && data.heartRate !== null) {
    if (data.heartRate > 150) {
      score += 30;
      factors.push("Rythme cardiaque critique (>" + data.heartRate + " bpm)");
    } else if (data.heartRate > 120) {
      score += 15;
      factors.push("Rythme cardiaque élevé (" + data.heartRate + " bpm)");
    } else if (data.heartRate < 45 && data.heartRate > 0) {
      score += 25;
      factors.push("Rythme cardiaque trop faible (" + data.heartRate + " bpm)");
    }
  }

  // ── Temperature anomaly detection ───────────────────────────
  if (data.temperature !== undefined && data.temperature !== null) {
    if (data.temperature > 39.0) {
      score += 20;
      factors.push("Température corporelle élevée (" + data.temperature.toFixed(1) + "°C)");
    } else if (data.temperature > 38.0) {
      score += 10;
      factors.push("Fièvre légère (" + data.temperature.toFixed(1) + "°C)");
    } else if (data.temperature < 35.0) {
      score += 20;
      factors.push("Hypothermie possible (" + data.temperature.toFixed(1) + "°C)");
    }
  }

  // ── Accelerometer — fall / violent movement ─────────────────
  const ax = data.accelerometerX ?? 0;
  const ay = data.accelerometerY ?? 0;
  const az = data.accelerometerZ ?? 0;
  const totalAccel = Math.sqrt(ax * ax + ay * ay + az * az);

  if (data.isFallDetected) {
    score += 40;
    factors.push("Chute détectée");
  } else if (totalAccel > 3.5) {
    score += 20;
    factors.push("Mouvement violent détecté");
  } else if (totalAccel > 2.5) {
    score += 10;
    factors.push("Agitation inhabituelle");
  }

  // ── Sound level — cry detection ─────────────────────────────
  if (data.soundLevel !== undefined && data.soundLevel !== null) {
    if (data.soundLevel > 80) {
      score += 15;
      factors.push("Cris détectés (" + Math.round(data.soundLevel) + " dB)");
    } else if (data.soundLevel > 65) {
      score += 5;
      factors.push("Niveau sonore élevé");
    }
  }

  // ── Tamper detection ────────────────────────────────────────
  if (data.isTampered) {
    score += 35;
    factors.push("Tentative de retrait du bracelet");
  }

  // ── Battery critical ────────────────────────────────────────
  if (data.batteryLevel < 10) {
    score += 10;
    factors.push("Batterie critique (" + data.batteryLevel + "%)");
  }

  // ── Immobility heuristic ─────────────────────────────────────
  if ((data.stepCount === 0 || data.stepCount === undefined) && totalAccel < 0.2) {
    score += 5;
    factors.push("Immobilité prolongée");
  }

  // Cap at 100
  const dangerScore = Math.min(100, score);

  const riskLevel: AiResult["riskLevel"] =
    dangerScore >= 80 ? "critical" :
    dangerScore >= 60 ? "high" :
    dangerScore >= 40 ? "medium" :
    dangerScore >= 20 ? "low" : "safe";

  return { dangerScore, factors, riskLevel };
}

export function getRiskLevel(score: number): AiResult["riskLevel"] {
  if (score >= 80) return "critical";
  if (score >= 60) return "high";
  if (score >= 40) return "medium";
  if (score >= 20) return "low";
  return "safe";
}
