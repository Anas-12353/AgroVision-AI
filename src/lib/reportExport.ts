/**
 * Generates and downloads AgroVision analytics reports as HTML files.
 * Users can open the file in a browser and print/save as PDF (Ctrl+P).
 */

import { CANONICAL_METRICS, CROP_ACCURACY, REGION_REPORT, CLIMATE_SCENARIOS } from "./metrics";

export type ReportExportId = "model" | "seasonal" | "region" | "climate";

function r2Rating(r2: number) {
  if (r2 >= 0.85) return "Excellent";
  if (r2 >= 0.80) return "Good";
  return "Needs Improvement";
}

function baseHtml(title: string, body: string) {
  const date = new Date().toLocaleDateString("en-PK", { year: "numeric", month: "long", day: "numeric" });
  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8"/>
  <title>${title} — AgroVision AI</title>
  <style>
    * { box-sizing: border-box; margin: 0; padding: 0; }
    body { font-family: 'Segoe UI', Arial, sans-serif; color: #1a2e1a; background: #fff; padding: 40px; max-width: 900px; margin: 0 auto; }
    .header { background: linear-gradient(135deg, #1a2e1a, #2d4a1e); color: #fff; padding: 28px 32px; border-radius: 12px; margin-bottom: 32px; }
    .header h1 { font-size: 22px; font-weight: 800; margin-bottom: 4px; }
    .header p  { font-size: 13px; opacity: 0.8; }
    .badge { display: inline-block; background: #639922; color: #fff; font-size: 11px; font-weight: 700; padding: 3px 10px; border-radius: 20px; margin-top: 10px; }
    h2 { font-size: 16px; font-weight: 700; color: #639922; border-bottom: 2px solid #e8f0e0; padding-bottom: 8px; margin: 28px 0 16px; }
    table { width: 100%; border-collapse: collapse; font-size: 13px; margin-bottom: 8px; }
    th { background: #f4f9ee; color: #1a2e1a; font-weight: 700; padding: 10px 12px; text-align: left; border: 1px solid #dde8d0; }
    td { padding: 9px 12px; border: 1px solid #e8f0e0; }
    tr:nth-child(even) td { background: #fafdf7; }
    .metric-grid { display: grid; grid-template-columns: repeat(3, 1fr); gap: 12px; margin-bottom: 8px; }
    .metric-card { background: #f4f9ee; border: 1px solid #dde8d0; border-radius: 8px; padding: 14px; }
    .metric-card .label { font-size: 11px; color: #607060; font-weight: 600; text-transform: uppercase; }
    .metric-card .value { font-size: 22px; font-weight: 800; color: #639922; margin-top: 4px; }
    .metric-card .sub   { font-size: 11px; color: #888; margin-top: 2px; }
    .season-card { background: #f4f9ee; border: 1px solid #dde8d0; border-radius: 8px; padding: 16px; margin-bottom: 12px; }
    .season-card h3 { font-size: 14px; font-weight: 700; margin-bottom: 8px; }
    .season-card .row { display: flex; justify-content: space-between; font-size: 12px; padding: 4px 0; border-bottom: 1px solid #e8f0e0; }
    .risk-low    { color: #2e7d32; font-weight: 700; }
    .risk-medium { color: #f57f17; font-weight: 700; }
    .risk-high   { color: #c62828; font-weight: 700; }
    .footer { margin-top: 40px; padding-top: 16px; border-top: 1px solid #e8f0e0; font-size: 11px; color: #888; text-align: center; }
    @media print { body { padding: 20px; } .header { -webkit-print-color-adjust: exact; print-color-adjust: exact; } }
  </style>
</head>
<body>
  <div class="header">
    <h1>🌾 AgroVision AI</h1>
    <p>${title}</p>
    <p>Generated: ${date}</p>
    <span class="badge">CNN-LSTM · Pakistan Crop Yield Forecasting</span>
  </div>
  ${body}
  <div class="footer">AgroVision AI — Final Year Project · Pakistan Agricultural Analytics Platform</div>
</body>
</html>`;
}

function buildModelReport() {
  const metrics = `
    <div class="metric-grid">
      <div class="metric-card"><div class="label">Overall Accuracy</div><div class="value">${CANONICAL_METRICS.accuracy}%</div><div class="sub">Prediction accuracy</div></div>
      <div class="metric-card"><div class="label">RMSE</div><div class="value">${CANONICAL_METRICS.rmse}</div><div class="sub">Lower is better</div></div>
      <div class="metric-card"><div class="label">R² Score</div><div class="value">${CANONICAL_METRICS.r2}</div><div class="sub">Closer to 1</div></div>
      <div class="metric-card"><div class="label">MAE</div><div class="value">${CANONICAL_METRICS.mae}</div><div class="sub">Mean Abs Error</div></div>
      <div class="metric-card"><div class="label">MAPE</div><div class="value">${CANONICAL_METRICS.mape}%</div><div class="sub">% Error</div></div>
    </div>`;

  const rows = CROP_ACCURACY.map((r) =>
    `<tr>
      <td><strong>${r.crop}</strong></td>
      <td>${r.rmse.toFixed(2)}</td>
      <td>${r.r2.toFixed(2)}</td>
      <td>${r.confidence}%</td>
      <td>${r2Rating(r.r2)}</td>
    </tr>`
  ).join("");

  const body = `
    <h2>Overall Model Metrics</h2>${metrics}
    <h2>Per-Crop Accuracy</h2>
    <table>
      <thead><tr><th>Crop</th><th>RMSE</th><th>R²</th><th>Confidence</th><th>Rating</th></tr></thead>
      <tbody>${rows}</tbody>
    </table>`;

  return baseHtml("CNN-LSTM Model Performance Report", body);
}

function buildSeasonalReport() {
  const SEASONS = [
    { name: "Rabi Season (Oct – Mar)",   crops: "Wheat, Pulses, Sunflower",       yield: "2.1 t/ha", rainfall: "156 mm", temp: "16.4°C", status: "Normal Season" },
    { name: "Kharif Season (Apr – Sep)", crops: "Rice, Maize, Cotton, Sorghum",   yield: "2.8 t/ha", rainfall: "186 mm", temp: "29.8°C", status: "High Risk — Heat Stress" },
  ];
  const cards = SEASONS.map((s) => `
    <div class="season-card">
      <h3>${s.name} — <span style="color:#639922">${s.status}</span></h3>
      <div class="row"><span>Main Crops</span><span>${s.crops}</span></div>
      <div class="row"><span>Avg Yield</span><span>${s.yield}</span></div>
      <div class="row"><span>Avg Rainfall</span><span>${s.rainfall}</span></div>
      <div class="row"><span>Avg Temperature</span><span>${s.temp}</span></div>
    </div>`).join("");

  return baseHtml("Seasonal Analysis Report", `<h2>Seasonal Crop Performance</h2>${cards}`);
}

function buildRegionReport() {
  const rows = REGION_REPORT.map((r) => {
    const riskClass = r.risk === "Low" ? "risk-low" : r.risk === "Medium" ? "risk-medium" : "risk-high";
    return `<tr>
      <td><strong>${r.region}</strong></td>
      <td>${r.crop}</td>
      <td>${r.yield} t/ha</td>
      <td>${r.ndvi.toFixed(2)}</td>
      <td class="${riskClass}">${r.risk}</td>
    </tr>`;
  }).join("");

  const body = `
    <h2>Province-Level Yield & Risk Summary</h2>
    <table>
      <thead><tr><th>Region</th><th>Main Crop</th><th>Yield</th><th>NDVI</th><th>Risk</th></tr></thead>
      <tbody>${rows}</tbody>
    </table>`;

  return baseHtml("Region-Wise Yield Report", body);
}

function buildClimateReport() {
  const body = `
    <h2>Current Climate (Baseline)</h2>
    <div class="metric-grid">
      <div class="metric-card"><div class="label">Avg Temperature</div><div class="value">27.8°C</div></div>
      <div class="metric-card"><div class="label">Annual Rainfall</div><div class="value">342 mm</div></div>
      <div class="metric-card"><div class="label">Yield Impact</div><div class="value">0%</div></div>
    </div>
    <h2>Future Projections by 2050</h2>
    <table>
      <thead><tr><th>Scenario</th><th>Temp Rise</th><th>Rainfall Change</th><th>Yield Loss</th><th>Risk Level</th></tr></thead>
      <tbody>
        <tr><td><strong>Baseline</strong></td><td>—</td><td>—</td><td>0%</td><td class="risk-low">None</td></tr>
        <tr><td><strong>RCP 4.5</strong></td><td>+1.5°C</td><td>-10%</td><td>-11%</td><td class="risk-medium">Medium</td></tr>
        <tr><td><strong>RCP 8.5</strong></td><td>+3.2°C</td><td>-22%</td><td>-24%</td><td class="risk-high">High</td></tr>
      </tbody>
    </table>
    <h2>Yield Retention Comparison</h2>
    <table>
      <thead><tr><th>Scenario</th><th>Yield Retained</th></tr></thead>
      <tbody>
        <tr><td>Baseline</td><td>100%</td></tr>
        <tr><td>RCP 4.5 by 2050</td><td>89%</td></tr>
        <tr><td>RCP 8.5 by 2050</td><td>76%</td></tr>
      </tbody>
    </table>`;

  return baseHtml("Climate Impact Report", body);
}

const REPORT_BUILDERS: Record<ReportExportId, () => string> = {
  model:    buildModelReport,
  seasonal: buildSeasonalReport,
  region:   buildRegionReport,
  climate:  buildClimateReport,
};

const REPORT_FILENAMES: Record<ReportExportId, string> = {
  model:    "agrovision-model-performance-report.html",
  seasonal: "agrovision-seasonal-analysis-report.html",
  region:   "agrovision-region-yield-report.html",
  climate:  "agrovision-climate-impact-report.html",
};

/** Trigger a browser file download */
function triggerDownload(content: string, filename: string) {
  const blob = new Blob([content], { type: "text/html;charset=utf-8" });
  const url  = URL.createObjectURL(blob);
  const a    = document.createElement("a");
  a.href     = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

/** Generate and download a report file. Returns the filename on success. */
export function downloadReport(id: ReportExportId): string {
  const html     = REPORT_BUILDERS[id]();
  const filename = REPORT_FILENAMES[id];
  triggerDownload(html, filename);
  return filename;
}

export const REPORT_LABELS: Record<ReportExportId, string> = {
  model:    "Model Performance Report",
  seasonal: "Seasonal Analysis Report",
  region:   "Region Yield Report",
  climate:  "Climate Impact Report",
};
