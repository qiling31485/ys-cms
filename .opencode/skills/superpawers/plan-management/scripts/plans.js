#!/usr/bin/env node

const path = require("path");
const {
  loadWorkspaceState,
  getPlanState,
  getSpecState,
} = require("./plan-state");

const COMMANDS = new Set(["status", "graph", "check", "spec", "plan"]);

function usage() {
  return [
    "Usage: plans.js <status|graph|check|spec|plan> <path> [--json]",
    "",
    "Examples:",
    "  plans.js status .superpawers",
    "  plans.js graph .superpawers",
    "  plans.js check .superpawers --json",
    "  plans.js spec .superpawers/specs/feature.md",
    "  plans.js plan .superpawers/plans/feature.md",
  ].join("\n");
}

function workspaceRootFor(inputPath) {
  const resolved = path.resolve(inputPath);
  const parts = resolved.split(path.sep);
  const workspaceIndex = parts.lastIndexOf(".superpawers");

  if (workspaceIndex !== -1) {
    return parts.slice(0, workspaceIndex + 1).join(path.sep) || path.sep;
  }

  return path.join(resolved, ".superpawers");
}

function relativeToWorkspaceParent(workspaceRoot, inputPath) {
  const resolvedRoot = path.resolve(workspaceRoot);
  const resolvedInput = path.resolve(inputPath);
  const baseRoot = path.basename(resolvedRoot) === ".superpawers"
    ? path.dirname(resolvedRoot)
    : resolvedRoot;
  return path.relative(baseRoot, resolvedInput).split(path.sep).join("/");
}

function formatDiagnostics(diagnostics) {
  if (diagnostics.length === 0) {
    return "No diagnostics.";
  }

  return diagnostics
    .map((item) => `- [${item.severity}] ${item.message}`)
    .join("\n");
}

function formatStatus(state) {
  return [
    "# Planning State",
    "",
    `Specs: ${state.summary.specs}`,
    `Plans: ${state.summary.plans}`,
    `Chunks: ${state.summary.chunks}`,
    `Diagnostics: ${state.summary.diagnostics}`,
    "",
    "## Diagnostics",
    "",
    formatDiagnostics(state.diagnostics),
  ].join("\n");
}

function formatGraph(state) {
  const lines = ["# Planning Graph", ""];

  for (const spec of state.specs) {
    lines.push(`## ${spec.path}`);
    lines.push(`Status: ${spec.status || "missing"}`);
    lines.push("");

    for (const chunk of spec.chunks) {
      lines.push(`- ${chunk.id} (${chunk.status || "missing"})`);
      if (chunk.coveringPlans.length === 0) {
        lines.push("  - Covering plans: none");
      } else {
        lines.push(`  - Covering plans: ${chunk.coveringPlans.join(", ")}`);
      }
    }

    lines.push("");
  }

  return lines.join("\n").trimEnd() + "\n";
}

function formatSpec(state, specPath) {
  const spec = getSpecState(state, specPath);
  if (!spec) {
    return `Spec not found: ${specPath}`;
  }

  const lines = [
    `# Spec: ${spec.path}`,
    "",
    `Status: ${spec.status || "missing"}`,
    `Chunks: ${spec.chunks.length}`,
    "",
  ];

  for (const chunk of spec.chunks) {
    lines.push(`- ${chunk.id}: ${chunk.status || "missing"}`);
    lines.push(`  Covering plans: ${chunk.coveringPlans.join(", ") || "none"}`);
  }

  return lines.join("\n");
}

function formatPlan(state, planPath) {
  const plan = getPlanState(state, planPath);
  if (!plan) {
    return `Plan not found: ${planPath}`;
  }

  return [
    `# Plan: ${plan.path}`,
    "",
    `Status: ${plan.status || "missing"}`,
    `Base branch: ${plan.baseBranch || "missing"}`,
    `Parent spec: ${plan.parentSpec || "none"}`,
    `Covers chunks: ${plan.coversChunks.join(", ") || "none"}`,
    `Next action: ${plan.nextAction || "none"}`,
    `Tasks: ${plan.taskCounts.done}/${plan.taskCounts.total} done`,
  ].join("\n");
}

function main(argv) {
  const json = argv.includes("--json");
  const args = argv.filter((arg) => arg !== "--json");
  const [command, inputPath = ".superpawers"] = args;

  if (!command || !COMMANDS.has(command)) {
    console.error(usage());
    return 1;
  }

  const workspaceRoot = workspaceRootFor(inputPath);
  const state = loadWorkspaceState(workspaceRoot);
  const requestedPath = relativeToWorkspaceParent(workspaceRoot, inputPath);

  if (json) {
    if (command === "spec") {
      const spec = getSpecState(state, requestedPath);
      if (!spec) {
        console.error(`Spec not found: ${requestedPath}`);
        return 1;
      }
      console.log(JSON.stringify(spec, null, 2));
      return 0;
    }
    if (command === "plan") {
      const plan = getPlanState(state, requestedPath);
      if (!plan) {
        console.error(`Plan not found: ${requestedPath}`);
        return 1;
      }
      console.log(JSON.stringify(plan, null, 2));
      return 0;
    }
    console.log(JSON.stringify(state, null, 2));
    return (state.diagnostics.some((item) => item.severity === "error") && command === "check") ? 1 : 0;
  }

  if (command === "status") {
    console.log(formatStatus(state));
    return 0;
  }
  if (command === "graph") {
    console.log(formatGraph(state));
    return 0;
  }
  if (command === "check") {
    console.log(formatDiagnostics(state.diagnostics));
    return state.diagnostics.some((item) => item.severity === "error") ? 1 : 0;
  }
  if (command === "spec") {
    const output = formatSpec(state, requestedPath);
    console.log(output);
    return output.startsWith("Spec not found:") ? 1 : 0;
  }
  if (command === "plan") {
    const output = formatPlan(state, requestedPath);
    console.log(output);
    return output.startsWith("Plan not found:") ? 1 : 0;
  }

  console.error(usage());
  return 1;
}

if (require.main === module) {
  process.exit(main(process.argv.slice(2)));
}

module.exports = {
  main,
  formatStatus,
  formatGraph,
  formatSpec,
  formatPlan,
  formatDiagnostics,
};
