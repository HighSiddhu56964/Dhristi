/**
 * Problem Detection Service
 * Rule-based engine that analyzes district data and detects governance problems
 */

import type { DistrictBaseline } from "../../data/kolhapur_seed.js";
import { NATIONAL_AVERAGES } from "../../data/kolhapur_seed.js";

export interface Problem {
  id: string;
  name: string;
  severity: number; // 1-5
  affected_talukas: string[];
  description: string;
  recommended_schemes: string[];
  causal_chain: string[];
  category: string;
}

export function detectProblems(data: DistrictBaseline): Problem[] {
  const problems: Problem[] = [];

  // WATER_SCARCITY
  const rainfallRatio = data.environment.avg_rainfall_mm / data.environment.historical_avg_rainfall;
  if (rainfallRatio < 0.85 || data.infrastructure.piped_water_pct < 50) {
    const severity = Math.min(5, Math.max(1, 1 + (1 - rainfallRatio) * 4));
    problems.push({
      id: "WATER_SCARCITY",
      name: "Water Scarcity",
      severity: Math.round(severity * 10) / 10,
      affected_talukas: data.environment.drought_prone_talukas,
      description: `Piped water coverage at ${data.infrastructure.piped_water_pct}% (national avg: ${NATIONAL_AVERAGES.piped_water_pct}%). Rainfall ${rainfallRatio < 0.85 ? "below" : "near"} historical average.`,
      recommended_schemes: ["Jal Jeevan Mission", "Atal Bhujal Yojana", "PMKSY"],
      causal_chain: ["Low Rainfall", "Groundwater Depletion", "Crop Failure", "Farmer Migration"],
      category: "water",
    });
  }

  // FLOOD_RISK
  if (data.environment.flood_prone_talukas.length > 0) {
    const floodRatio = data.environment.flood_prone_talukas.length / data.talukas.length;
    const severity = Math.min(5, floodRatio * 5 + (rainfallRatio > 1.2 ? 1.5 : 0));
    problems.push({
      id: "FLOOD_RISK",
      name: "Flood Risk",
      severity: Math.round(Math.max(1, severity) * 10) / 10,
      affected_talukas: data.environment.flood_prone_talukas,
      description: `${data.environment.flood_prone_talukas.length} of ${data.talukas.length} talukas are flood-prone (${data.environment.major_rivers.join(", ")} rivers). Historical flood damage in monsoon months.`,
      recommended_schemes: ["NDMA Flood Plan", "SDRF Assistance"],
      causal_chain: ["Heavy Monsoon", "River Overflow", "Crop Damage", "Infrastructure Loss", "Displacement"],
      category: "water",
    });
  }

  // FARMER_DEBT
  const monoculturePct = data.economy.primary_crop === "Sugarcane" ? 65 : 40;
  if (monoculturePct > 60) {
    const severity = Math.min(5, Math.max(1, (monoculturePct - 50) / 10 * 2.5));
    problems.push({
      id: "FARMER_DEBT",
      name: "Agricultural Debt Risk",
      severity: Math.round(severity * 10) / 10,
      affected_talukas: data.talukas.slice(0, 6),
      description: `Heavy monoculture dependency on ${data.economy.primary_crop} (~${monoculturePct}%). ${data.economy.sugar_mills} sugar mills create single-crop economy risk. ${data.economy.agri_workers_pct}% workforce in agriculture.`,
      recommended_schemes: ["PM-KISAN", "KCC", "PM Fasal Bima Yojana"],
      causal_chain: ["Monoculture", "Price Volatility", "Debt Accumulation", "Farmer Distress"],
      category: "agriculture",
    });
  }

  // HEALTHCARE_GAP
  if (data.health.beds_per_1000 < 2.0 || data.health.imr > NATIONAL_AVERAGES.imr) {
    const bedGap = Math.max(0, 2.0 - data.health.beds_per_1000);
    const imrGap = Math.max(0, data.health.imr - NATIONAL_AVERAGES.imr);
    const severity = Math.min(5, Math.max(1, bedGap * 2.5 + imrGap * 0.1));
    problems.push({
      id: "HEALTHCARE_GAP",
      name: "Healthcare Infrastructure Gap",
      severity: Math.round(severity * 10) / 10,
      affected_talukas: data.talukas.filter((_, i) => i % 3 === 0),
      description: `Only ${data.health.beds_per_1000} hospital beds per 1,000 population (need: 2.0). IMR: ${data.health.imr} (national: ${NATIONAL_AVERAGES.imr}). ${data.health.phcs} PHCs serving ${data.population.toLocaleString()} people.`,
      recommended_schemes: ["Ayushman Bharat PM-JAY", "NHM", "PM Dialysis Programme"],
      causal_chain: ["Low Bed Count", "Delayed Treatment", "Higher Mortality", "Productivity Loss"],
      category: "health",
    });
  }

  // EDUCATION_DEFICIT
  if (data.literacy_rate < 75 || data.education.dropout_rate_pct > 15) {
    const litGap = Math.max(0, 75 - data.literacy_rate);
    const severity = Math.min(5, Math.max(1, litGap / 75 * 5 + (data.education.dropout_rate_pct > 15 ? 1.5 : 0)));
    problems.push({
      id: "EDUCATION_DEFICIT",
      name: "Education Quality Gap",
      severity: Math.round(severity * 10) / 10,
      affected_talukas: data.talukas.slice(6),
      description: `Literacy rate: ${data.literacy_rate}% (national: ${NATIONAL_AVERAGES.literacy_rate}%). Dropout rate: ${data.education.dropout_rate_pct}%. Teacher-student ratio: 1:${data.education.teacher_student_ratio}.`,
      recommended_schemes: ["Samagra Shiksha", "PM SHRI Schools"],
      causal_chain: ["Low Quality Schools", "High Dropout", "Skill Deficit", "Unemployment"],
      category: "education",
    });
  }

  // INFRA_GAP
  if (data.infrastructure.road_density_per_km2 < 1.5 || data.infrastructure.electrified_villages_pct < 95) {
    const roadGap = Math.max(0, 1.5 - data.infrastructure.road_density_per_km2);
    const severity = Math.min(5, Math.max(1, roadGap * 3));
    problems.push({
      id: "INFRA_GAP",
      name: "Infrastructure Deficit",
      severity: Math.round(severity * 10) / 10,
      affected_talukas: data.talukas.slice(4, 10),
      description: `Road density: ${data.infrastructure.road_density_per_km2} km/km² (national: ${NATIONAL_AVERAGES.road_density_per_km2}). Internet penetration: ${data.infrastructure.internet_penetration_pct}%.`,
      recommended_schemes: ["PMGSY", "Saubhagya", "BharatNet"],
      causal_chain: ["Poor Roads", "Limited Market Access", "Low Economic Activity", "Migration"],
      category: "infrastructure",
    });
  }

  return problems.sort((a, b) => b.severity - a.severity);
}
