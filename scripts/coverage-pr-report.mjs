import { appendFile, readFile, writeFile } from "node:fs/promises";

const coverageSummaryPath = "coverage/coverage-summary.json";
const jestResultsPath = "jest-results.json";
const reportPath = "coverage-comment.md";

async function readJson(path) {
  try {
    return JSON.parse(await readFile(path, "utf8"));
  } catch {
    return undefined;
  }
}

function formatPercentage(value) {
  return typeof value === "number" ? `${value.toFixed(2).replace(/\.00$/, "")} %` : "N/D";
}

const coverageSummary = await readJson(coverageSummaryPath);
const jestResults = await readJson(jestResultsPath);
const coverageMetrics = [
  ["Instructions", "statements"],
  ["Branches", "branches"],
  ["Fonctions", "functions"],
  ["Lignes", "lines"],
];
const coverageAvailable = coverageMetrics.every(
  ([, key]) => coverageSummary?.total?.[key]?.pct !== undefined,
);
const coverageComplete =
  coverageAvailable &&
  coverageMetrics.every(([, key]) => coverageSummary.total[key].pct === 100);
const jestCommandPassed = process.env.JEST_COMMAND_PASSED === "true";
const testsPassed = Boolean(
  jestResults &&
    jestResults.numTotalTests > 0 &&
    jestResults.numFailedTests === 0 &&
    jestResults.numFailedTestSuites === 0 &&
    jestResults.numRuntimeErrorTestSuites === 0,
);
const qualityPassed = testsPassed && coverageComplete && jestCommandPassed;

const coverageRows = coverageMetrics
  .map(([label, key]) => {
    const metric = coverageSummary?.total?.[key];
    return `| ${label} | ${metric?.covered ?? "N/D"} | ${metric?.total ?? "N/D"} | ${formatPercentage(metric?.pct)} | 100 % |`;
  })
  .join("\n");
const baseRef = process.env.BASE_REF ?? "inconnue";
const commit = (process.env.COMMIT_SHA ?? "inconnu").slice(0, 7);
const coverageUrl = process.env.COVERAGE_URL;
const testsStatus = testsPassed ? "✅ Réussis" : "❌ Échoués ou incomplets";
const coverageStatus = coverageComplete
  ? jestCommandPassed
    ? "✅ 100 %"
    : "❌ Seuil par fichier non atteint"
  : "❌ Inférieure à 100 %";
const gateStatus =
  baseRef === "main"
    ? qualityPassed
      ? "✅ Contrôle bloquant validé"
      : "❌ Contrôle bloquant refusé"
    : qualityPassed
      ? "✅ Contrôle informatif validé"
      : "⚠️ Contrôle informatif uniquement sur `develop`";
const pageLink = coverageAvailable && coverageUrl
  ? `\n[Ouvrir le rapport HTML détaillé](${coverageUrl})\n`
  : "";

const report = `<!-- mapper-coverage-report -->
## Couverture Jest

| Métrique | Couvert | Total | Couverture | Objectif |
|---|---:|---:|---:|---:|
${coverageRows}

- Tests : ${testsStatus} (${jestResults?.numPassedTests ?? 0}/${jestResults?.numTotalTests ?? 0})
- Couverture : ${coverageStatus}
- Cible : \`${baseRef}\` — ${gateStatus}
${pageLink}
<sub>Commit \`${commit}\` · commentaire mis à jour automatiquement</sub>
`;

await writeFile(reportPath, report, "utf8");

if (process.env.GITHUB_STEP_SUMMARY) {
  await appendFile(process.env.GITHUB_STEP_SUMMARY, report.replace("<!-- mapper-coverage-report -->\n", ""));
}

if (process.env.GITHUB_OUTPUT) {
  await appendFile(
    process.env.GITHUB_OUTPUT,
    [
      `report_available=${coverageAvailable}`,
      `tests_passed=${testsPassed}`,
      `coverage_complete=${coverageComplete}`,
      `quality_passed=${qualityPassed}`,
      "",
    ].join("\n"),
  );
}
