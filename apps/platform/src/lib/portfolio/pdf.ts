type PortfolioPdfData = {
  display_name: string;
  experience: string | null;
  stats: Record<string, number | string[]>;
  skills: string[];
  featured_bug_reports: Array<Record<string, string | number>>;
  featured_test_cases: Array<Record<string, string | number>>;
};

function ascii(value: unknown) {
  return String(value ?? "").normalize("NFKD").replace(/[\u0300-\u036f]/g, "").replace(/[^\x20-\x7e]/g, "?");
}

function escapePdf(value: string) {
  return ascii(value).replaceAll("\\", "\\\\").replaceAll("(", "\\(").replaceAll(")", "\\)");
}

function wrap(value: string, width = 88) {
  const words = ascii(value).split(/\s+/);
  const lines: string[] = [];
  let line = "";
  for (const word of words) {
    if (line && `${line} ${word}`.length > width) { lines.push(line); line = word; }
    else line = line ? `${line} ${word}` : word;
  }
  if (line) lines.push(line);
  return lines.length ? lines : [""];
}

export function createPortfolioPdf(data: PortfolioPdfData, applications: Record<string, string>) {
  const stats = data.stats;
  const lines = [
    "BUGFORGE - QA PORTFOLIO",
    `Learner: ${data.display_name}`,
    `Experience: ${data.experience || "Not specified"}`,
    "",
    "PERFORMANCE SUMMARY",
    `Verified defects: ${stats.verified_defects ?? 0}`,
    `Points: ${stats.points ?? 0}`,
    `Leaderboard rank: ${Number(stats.leaderboard_rank) > 0 ? `#${stats.leaderboard_rank}` : "Not ranked"}`,
    `Test cases written: ${stats.test_cases_written ?? 0}`,
    `Test cases executed: ${stats.test_cases_executed ?? 0}`,
    `Execution runs: ${stats.test_execution_runs ?? 0} (passed ${stats.passed_executions ?? 0}, failed ${stats.failed_executions ?? 0}, blocked ${stats.blocked_executions ?? 0})`,
    `Retest runs: ${stats.retest_runs ?? 0} (passed ${stats.retests_passed ?? 0}, failed ${stats.retests_failed ?? 0}, blocked ${stats.retests_blocked ?? 0})`,
    `Regression runs: ${stats.regression_runs ?? 0} (passed ${stats.regressions_passed ?? 0}, failed ${stats.regressions_failed ?? 0}, blocked ${stats.regressions_blocked ?? 0})`,
    `Completed QA assignments: ${stats.completed_assignments ?? 0}`,
    `Applications tested: ${(Array.isArray(stats.applications_tested) ? stats.applications_tested : []).map((code) => applications[String(code)] ?? code).join(", ") || "None yet"}`,
    "",
    "DEMONSTRATED QA SKILLS",
    ...(data.skills.length ? data.skills.map((skill) => `- ${skill}`) : ["No skills demonstrated in recorded activity yet."]),
    "",
    "FEATURED VERIFIED BUG REPORTS",
    ...(data.featured_bug_reports.length ? data.featured_bug_reports.map((item) => `- ${item.title} | ${applications[String(item.app_code)] ?? item.app_code} | ${item.module} | ${item.severity} | ${item.points} points`) : ["No bug reports selected."]),
    "",
    "FEATURED TEST CASES",
    ...(data.featured_test_cases.length ? data.featured_test_cases.map((item) => `- ${item.case_key}: ${item.title} | ${applications[String(item.app_code)] ?? item.app_code} | ${item.module} | ${item.test_type}`) : ["No test cases selected."]),
    "",
    "Generated from BugForge activity records. Private report details and account email are excluded.",
  ].flatMap(wrap);

  const pageLines = 52;
  const chunks = Array.from({ length: Math.max(1, Math.ceil(lines.length / pageLines)) }, (_, index) => lines.slice(index * pageLines, (index + 1) * pageLines));
  const objects: string[] = [];
  objects[1] = "<< /Type /Catalog /Pages 2 0 R >>";
  objects[3] = "<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>";
  const pageRefs: string[] = [];
  chunks.forEach((chunk, index) => {
    const pageId = 4 + index * 2;
    const contentId = pageId + 1;
    pageRefs.push(`${pageId} 0 R`);
    const content = ["BT", "/F1 10 Tf", "50 790 Td", ...chunk.flatMap((line, lineIndex) => [lineIndex ? "0 -14 Td" : "", `(${escapePdf(line)}) Tj`]).filter(Boolean), "ET"].join("\n");
    objects[pageId] = `<< /Type /Page /Parent 2 0 R /MediaBox [0 0 612 842] /Resources << /Font << /F1 3 0 R >> >> /Contents ${contentId} 0 R >>`;
    objects[contentId] = `<< /Length ${content.length} >>\nstream\n${content}\nendstream`;
  });
  objects[2] = `<< /Type /Pages /Kids [${pageRefs.join(" ")}] /Count ${chunks.length} >>`;
  const encoder = new TextEncoder();
  let document = "%PDF-1.4\n";
  const offsets = [0];
  for (let id = 1; id < objects.length; id += 1) {
    offsets[id] = encoder.encode(document).length;
    document += `${id} 0 obj\n${objects[id]}\nendobj\n`;
  }
  const xrefOffset = encoder.encode(document).length;
  document += `xref\n0 ${objects.length}\n0000000000 65535 f \n`;
  for (let id = 1; id < objects.length; id += 1) document += `${String(offsets[id]).padStart(10, "0")} 00000 n \n`;
  document += `trailer\n<< /Size ${objects.length} /Root 1 0 R >>\nstartxref\n${xrefOffset}\n%%EOF`;
  return encoder.encode(document);
}
