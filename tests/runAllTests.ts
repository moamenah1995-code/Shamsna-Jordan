import { runEngineeringValidationSuite } from '../src/validation/engineeringValidationFramework';

const summary = runEngineeringValidationSuite();

console.log('\n=======================================================================');
console.log('SHAMSNA JORDAN (engpvjo.com) — ENGINEERING & MATHEMATICAL VALIDATION');
console.log('=======================================================================');
console.log(`Executed At : ${summary.executedAtIso}`);
console.log(
  `Summary     : ${summary.passedCount}/${summary.totalTests} PASSED (${summary.passRatePct}%) | Warnings: ${summary.warningCount} | Failed: ${summary.failedCount}`
);
console.log(
  `Gov Max Dev : ${summary.maxGovernorateDeviationPct}% (Threshold <= 3.00%) | Confidence: ${summary.confidencePct}%`
);
console.log('-----------------------------------------------------------------------');

for (const c of summary.cases) {
  const diffStr = c.relativeDiffPct !== null ? `${c.relativeDiffPct}%` : 'N/A';
  const tolStr = c.tolerancePct !== null ? `<=${c.tolerancePct}%` : 'Exact';
  console.log(
    `[${c.status.padEnd(4)}] ${c.id.padEnd(36)} | Diff: ${diffStr.padEnd(9)} (${tolStr}) | ${c.equationNameEn}`
  );
  if (c.status !== 'PASS') {
    console.log(`       Expected: ${c.expectedDisplay}`);
    console.log(`       Actual  : ${c.actualDisplay}`);
  }
}

console.log('\n-----------------------------------------------------------------------');
console.log('ALL 12 JORDANIAN GOVERNORATES — PVGIS 5.3 & GLOBAL SOLAR ATLAS BENCHMARK');
console.log('-----------------------------------------------------------------------');
for (const g of summary.governorateBenchmarks) {
  console.log(
    `[${g.status.padEnd(4)}] ${g.governorateId.padEnd(8)} (${g.utilityId.padEnd(5)}) | POA=${g.annualPoaKwhM2} | PR=${g.purePrPct}% | Calc=${g.calculatedYieldKwhPerKwp} | PVGIS=${g.pvgisBenchmarkKwhPerKwp} (${g.pvgisDeviationPct}%) | GSA=${g.gsaBenchmarkKwhPerKwp} (${g.gsaDeviationPct}%)`
  );
}
console.log('\n-----------------------------------------------------------------------');
console.log('GOVERNORATE DATA INDEPENDENCE & 66-PAIR NON-IDENTITY CHECKS');
console.log('-----------------------------------------------------------------------');
const ind = summary.governorateIndependence;
const distinct13Count = Object.values(ind.distinctCounts).filter((v) => v === 12).length;
const totalDims = Object.keys(ind.distinctCounts).length;
console.log(
  `Governorates: ${ind.passedGovernorates}/${ind.totalGovernorates} PASS | Pairwise: ${ind.totalPairsChecked - ind.collidingPairsCount}/${ind.totalPairsChecked} distinct (Collisions: ${ind.collidingPairsCount}) | Metrics 12/12: ${distinct13Count}/${totalDims}`
);
console.log('=======================================================================\n');

const anyGovFail = summary.governorateBenchmarks.some(
  (g) => g.pvgisDeviationPct > 3.0 || g.gsaDeviationPct > 3.0
);

if (summary.failedCount > 0 || summary.passRatePct < 100 || anyGovFail || !ind.overallPassed) {
  console.error('VALIDATION FAILED: One or more engineering/mathematical checks did not pass.');
  process.exit(1);
}

console.log('ALL ENGINEERING, MATHEMATICAL, FINANCIAL & GOVERNORATE CHECKS PASSED (100%).');
