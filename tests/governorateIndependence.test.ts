import { runGovernorateIndependenceTests } from '../src/validation/governorateIndependenceSuite';

const report = runGovernorateIndependenceTests();

console.log('\n================================================================================');
console.log('JORDAN 12 GOVERNORATES — IRRADIANCE, TEMPERATURE & SPECIFIC YIELD INDEPENDENCE');
console.log('================================================================================');
console.log(`Executed At : ${report.executedAtIso}`);
console.log(
  `Governorates: ${report.passedGovernorates}/${report.totalGovernorates} PASSED | Failed: ${report.failedGovernorates}`
);
console.log(
  `Pairwise Matrix: ${report.totalPairsChecked - report.collidingPairsCount}/${report.totalPairsChecked} distinct pairs (Collisions: ${report.collidingPairsCount})`
);

console.log('\n--- 13-Dimension Uniqueness Matrix (Expected 12/12 each) ---');
for (const [metric, count] of Object.entries(report.distinctCounts)) {
  const ok = count === 12 ? 'PASS' : 'FAIL';
  console.log(`[${ok}] ${metric.padEnd(28)}: ${count}/12 unique`);
}

console.log('\n--- Per-Governorate Physical Bounds & Independence Table ---');
console.log(
  'Status | Gov ID   | Util  | GHI  | POA  | AvgT | Sum/Win  | PVGIS | CalcFeas | Standaln | TiltFix | Name (AR)'
);
console.log(
  '-------+----------+-------+------+------+------+----------+-------+----------+----------+---------+----------'
);
for (const r of report.perGovernorateResults) {
  const s = r.snapshot;
  const tag = r.passed ? 'PASS  ' : 'FAIL  ';
  console.log(
    `${tag} | ${s.id.padEnd(8)} | ${s.utilityId.padEnd(5)} | ${String(s.annualGhiKwhM2).padEnd(4)} | ${String(s.annualPoaKwhM2).padEnd(4)} | ${s.avgAnnualAmbientTempC.toFixed(1).padEnd(4)} | ${`${s.summerDesignTempC}/${s.winterDesignTempC}`.padEnd(8)} | ${String(s.pvgisSpecificYield).padEnd(5)} | ${String(s.calculatedYieldFeasibility).padEnd(8)} | ${s.calculatedSpecificYieldStandalone.toFixed(2).padEnd(8)} | ${String(s.tiltOptimizerFixedYield).padEnd(7)} | ${s.nameAr}`
  );
  if (!r.passed) {
    for (const f of r.failures) {
      console.log(`       -> FAILURE: ${f}`);
    }
  }
}

console.log('\n--- Regional Climatic Sanity Assertions ---');
for (const check of report.regionalSanityChecks) {
  console.log(`[${check.passed ? 'PASS' : 'FAIL'}] ${check.id.padEnd(32)} | ${check.details}`);
}

const collidingPairs = report.pairComparisons.filter((p) => !p.passedAllDistinctChecks);
if (collidingPairs.length > 0) {
  console.log('\n--- Detected Pairwise Collisions ---');
  for (const p of collidingPairs) {
    console.log(`  - ${p.govA} <-> ${p.govB}: ${p.collisions.join(', ')}`);
  }
}

console.log('================================================================================\n');

if (!report.overallPassed) {
  console.error('GOVERNORATE INDEPENDENCE SUITE FAILED: Shared/duplicate constants or bound violation detected.');
  process.exit(1);
}

console.log(
  'ALL 12 JORDANIAN GOVERNORATES & ALL 66 PAIRWISE COMPARISONS PASSED INDEPENDENCE CHECKS (100%).'
);
