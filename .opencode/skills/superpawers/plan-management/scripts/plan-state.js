const fs = require("fs");
const path = require("path");

const SPEC_STATUSES = new Set(["active", "completed", "done"]);
const CHUNK_STATUSES = new Set(["planned", "active", "completed", "done"]);
const PLAN_STATUSES = new Set(["active", "completed", "done"]);

function isTerminalStatus(status) {
  return status === "completed" || status === "done";
}

function toPosix(filePath) {
  return filePath.split(path.sep).join("/");
}

function stripQuotes(value) {
  const trimmed = value.trim();
  if (
    (trimmed.startsWith('"') && trimmed.endsWith('"')) ||
    (trimmed.startsWith("'") && trimmed.endsWith("'"))
  ) {
    return trimmed.slice(1, -1);
  }
  return trimmed;
}

function parseFrontmatter(markdown) {
  const normalized = markdown.replace(/\r\n/g, "\n");
  if (!normalized.startsWith("---\n")) {
    return { data: {}, body: markdown };
  }

  const endIndex = normalized.indexOf("\n---\n", 4);
  if (endIndex === -1) {
    return { data: {}, body: markdown };
  }

  const raw = normalized.slice(4, endIndex);
  const body = normalized.slice(endIndex + 5);
  const data = {};
  let currentListKey = null;

  for (const line of raw.split("\n")) {
    if (!line.trim()) {
      continue;
    }

    const listMatch = line.match(/^\s*-\s+(.+)$/);
    if (listMatch && currentListKey) {
      data[currentListKey].push(stripQuotes(listMatch[1]));
      continue;
    }

    const keyMatch = line.match(/^([A-Za-z0-9_-]+):\s*(.*)$/);
    if (!keyMatch) {
      currentListKey = null;
      continue;
    }

    const [, key, rawValue] = keyMatch;
    if (rawValue === "") {
      data[key] = [];
      currentListKey = key;
      continue;
    }

    data[key] = stripQuotes(rawValue);
    currentListKey = null;
  }

  return { data, body };
}

function listMarkdownFiles(directory) {
  if (!fs.existsSync(directory)) {
    return [];
  }

  const entries = fs.readdirSync(directory, { withFileTypes: true });
  const files = [];

  for (const entry of entries) {
    const entryPath = path.join(directory, entry.name);
    if (entry.isDirectory()) {
      files.push(...listMarkdownFiles(entryPath));
    } else if (entry.isFile() && entry.name.endsWith(".md")) {
      files.push(entryPath);
    }
  }

  return files.sort();
}

function relativePlanPath(workspaceRoot, filePath) {
  const baseRoot = path.basename(workspaceRoot) === ".superpawers"
    ? path.dirname(workspaceRoot)
    : workspaceRoot;
  return toPosix(path.relative(baseRoot, filePath));
}

function parseChunks(body) {
  const normalized = body.replace(/\r\n/g, "\n");
  const sectionMatch = normalized.match(/^## Implementation Chunks\s*$/m);
  if (!sectionMatch) {
    return [];
  }

  const section = normalized.slice(sectionMatch.index + sectionMatch[0].length);
  const chunkHeading = /^### Chunk:\s*([A-Za-z0-9_.-]+)\s*$/gm;
  const matches = [...section.matchAll(chunkHeading)];

  return matches.map((match, index) => {
    const start = match.index + match[0].length;
    const end = index + 1 < matches.length ? matches[index + 1].index : section.length;
    const content = section.slice(start, end).trim();
    const status = content.match(/^Status:[ \t]*(.*)$/m)?.[1]?.trim() ?? "";
    const goal = content.match(/^Goal:[ \t]*(.+)$/m)?.[1]?.trim() ?? "";
    const acceptance = /^Acceptance:[ \t]*.*$/m.test(content);

    return {
      id: match[1],
      status,
      goal,
      acceptance,
      coveringPlans: [],
    };
  });
}

function countTasks(markdown) {
  const matches = markdown.match(/^\s*-\s+\[[ xX]\]/gm) ?? [];
  const done = matches.filter((line) => /^\s*-\s+\[[xX]\]/.test(line)).length;

  return {
    total: matches.length,
    done,
    open: matches.length - done,
  };
}

function normalizeArray(value) {
  if (Array.isArray(value)) {
    return value;
  }
  if (typeof value === "string" && value.trim() === "[]") {
    return [];
  }
  if (typeof value === "string" && value.trim()) {
    return [value.trim()];
  }
  return [];
}

function normalizeScalar(value) {
  if (typeof value === "string" && value.trim() === "[]") {
    return "";
  }
  return typeof value === "string" ? value : "";
}

function loadSpecs(workspaceRoot) {
  const specsRoot = path.join(workspaceRoot, "specs");
  return listMarkdownFiles(specsRoot).map((filePath) => {
    const markdown = fs.readFileSync(filePath, "utf-8");
    const { data, body } = parseFrontmatter(markdown);
    return {
      path: relativePlanPath(workspaceRoot, filePath),
      kind: normalizeScalar(data.kind) || "spec",
      status: normalizeScalar(data.status),
      id: normalizeScalar(data.id),
      created: normalizeScalar(data.created),
      updated: normalizeScalar(data.updated),
      closed: normalizeScalar(data.closed),
      chunks: parseChunks(body),
    };
  });
}

function loadPlans(workspaceRoot) {
  const plansRoot = path.join(workspaceRoot, "plans");
  return listMarkdownFiles(plansRoot).map((filePath) => {
    const markdown = fs.readFileSync(filePath, "utf-8");
    const { data } = parseFrontmatter(markdown);
    return {
      path: relativePlanPath(workspaceRoot, filePath),
      kind: normalizeScalar(data.kind) || "plan",
      status: normalizeScalar(data.status),
      parentSpec: normalizeScalar(data.parent_spec),
      baseBranch: normalizeScalar(data.base_branch),
      coversChunks: normalizeArray(data.covers_chunks),
      created: normalizeScalar(data.created),
      updated: normalizeScalar(data.updated),
      closed: normalizeScalar(data.closed),
      nextAction: normalizeScalar(data.next_action),
      verification: normalizeArray(data.verification),
      taskCounts: countTasks(markdown),
    };
  });
}

function diagnostic(severity, message, file) {
  return { severity, message, file };
}

function validateState(state) {
  const diagnostics = [];
  const specsByPath = new Map(state.specs.map((spec) => [spec.path, spec]));

  for (const spec of state.specs) {
    for (const chunk of spec.chunks) {
      chunk.coveringPlans = [];
    }
  }

  for (const spec of state.specs) {
    if (!spec.status) {
      diagnostics.push(diagnostic("error", `${spec.path} is missing status`, spec.path));
    } else if (!SPEC_STATUSES.has(spec.status)) {
      diagnostics.push(diagnostic("error", `${spec.path} has invalid status ${spec.status}`, spec.path));
    }
    if (!spec.id) {
      diagnostics.push(diagnostic("error", `${spec.path} is missing id`, spec.path));
    }
    if (!spec.created) {
      diagnostics.push(diagnostic("error", `${spec.path} is missing created`, spec.path));
    }
    if (!spec.updated) {
      diagnostics.push(diagnostic("error", `${spec.path} is missing updated`, spec.path));
    }
    if (spec.chunks.length === 0) {
      diagnostics.push(
        diagnostic("warning", `${spec.path} has no implementation chunks`, spec.path)
      );
    }
    for (const chunk of spec.chunks) {
      if (!chunk.status) {
        diagnostics.push(
          diagnostic(
            "error",
            `${spec.path} chunk ${chunk.id} is missing status`,
            spec.path
          )
        );
      } else if (!CHUNK_STATUSES.has(chunk.status)) {
        diagnostics.push(
          diagnostic(
            "error",
            `${spec.path} chunk ${chunk.id} has invalid status ${chunk.status}`,
            spec.path
          )
        );
      }
      if (!chunk.goal) {
        diagnostics.push(
          diagnostic("error", `${spec.path} chunk ${chunk.id} is missing goal`, spec.path)
        );
      }
      if (!chunk.acceptance) {
        diagnostics.push(
          diagnostic("error", `${spec.path} chunk ${chunk.id} is missing acceptance`, spec.path)
        );
      }
      if (isTerminalStatus(spec.status) && !isTerminalStatus(chunk.status)) {
        diagnostics.push(
          diagnostic(
            "error",
            `${spec.path} is terminal but has non-terminal chunk ${chunk.id}`,
            spec.path
          )
        );
      }
    }
  }

  for (const plan of state.plans) {
    if (!plan.baseBranch.trim()) {
      diagnostics.push(
        diagnostic("error", `${plan.path} is missing base_branch`, plan.path)
      );
    }
    if (!plan.status) {
      diagnostics.push(diagnostic("error", `${plan.path} is missing status`, plan.path));
    } else if (!PLAN_STATUSES.has(plan.status)) {
      diagnostics.push(diagnostic("error", `${plan.path} has invalid status ${plan.status}`, plan.path));
    }
    if (!plan.created) {
      diagnostics.push(diagnostic("error", `${plan.path} is missing created`, plan.path));
    }
    if (!plan.updated) {
      diagnostics.push(diagnostic("error", `${plan.path} is missing updated`, plan.path));
    }
    if (plan.status === "active" && !plan.nextAction) {
      diagnostics.push(
        diagnostic("error", `${plan.path} is active but has no next_action`, plan.path)
      );
    }
    if (isTerminalStatus(plan.status) && plan.taskCounts.open > 0) {
      diagnostics.push(
        diagnostic(
          "error",
          `${plan.path} is terminal but has ${plan.taskCounts.open} open task${plan.taskCounts.open === 1 ? "" : "s"}`,
          plan.path
        )
      );
    }
    if (isTerminalStatus(plan.status) && plan.verification.length === 0) {
      diagnostics.push(
        diagnostic("error", `${plan.path} is terminal but has no verification evidence`, plan.path)
      );
    }
    if (isTerminalStatus(plan.status) && plan.nextAction) {
      diagnostics.push(
        diagnostic("error", `${plan.path} is terminal but has next_action`, plan.path)
      );
    }

    if (!plan.parentSpec) {
      continue;
    }

    const parentSpec = specsByPath.get(plan.parentSpec);
    if (!parentSpec) {
      diagnostics.push(
        diagnostic(
          "error",
          `${plan.path} references missing parent_spec ${plan.parentSpec}`,
          plan.path
        )
      );
      continue;
    }

    if (isTerminalStatus(parentSpec.status) && !isTerminalStatus(plan.status)) {
      diagnostics.push(
        diagnostic(
          "error",
          `${plan.path} is non-terminal but parent_spec ${parentSpec.path} is terminal`,
          plan.path
        )
      );
    }

    const chunksById = new Map(parentSpec.chunks.map((chunk) => [chunk.id, chunk]));
    if (plan.coversChunks.length === 0) {
      diagnostics.push(
        diagnostic(
          "error",
          `${plan.path} references parent_spec ${parentSpec.path} but covers no chunks`,
          plan.path
        )
      );
    }
    for (const chunkId of plan.coversChunks) {
      const chunk = chunksById.get(chunkId);
      if (!chunk) {
        diagnostics.push(
          diagnostic(
            "error",
            `${plan.path} covers unknown chunk ${chunkId} from ${parentSpec.path}`,
            plan.path
          )
        );
        continue;
      }
      chunk.coveringPlans.push(plan.path);
    }
  }

  for (const spec of state.specs) {
    for (const chunk of spec.chunks) {
      if (chunk.coveringPlans.length === 0) {
        const message = isTerminalStatus(spec.status)
          ? `${spec.path} is terminal but has uncovered chunk ${chunk.id}`
          : `${spec.path} has uncovered chunk ${chunk.id}`;
        diagnostics.push(diagnostic("warning", message, spec.path));
      }
    }
  }

  return diagnostics;
}

function summarize(state) {
  const chunks = state.specs.reduce((count, spec) => count + spec.chunks.length, 0);
  const byStatus = (items) => items.reduce((counts, item) => {
    const status = item.status || "missing";
    counts[status] = (counts[status] || 0) + 1;
    return counts;
  }, {});

  return {
    specs: state.specs.length,
    plans: state.plans.length,
    chunks,
    diagnostics: state.diagnostics.length,
    specStatuses: byStatus(state.specs),
    planStatuses: byStatus(state.plans),
  };
}

function loadWorkspaceState(inputRoot) {
  const workspaceRoot = path.basename(inputRoot) === ".superpawers"
    ? inputRoot
    : path.join(inputRoot, ".superpawers");
  const state = {
    root: workspaceRoot,
    specs: loadSpecs(workspaceRoot),
    plans: loadPlans(workspaceRoot),
    diagnostics: [],
  };
  state.diagnostics = validateState(state);
  state.summary = summarize(state);
  return state;
}

function getSpecState(state, specPath) {
  return state.specs.find((spec) => spec.path === toPosix(specPath));
}

function getPlanState(state, planPath) {
  return state.plans.find((plan) => plan.path === toPosix(planPath));
}

module.exports = {
  loadWorkspaceState,
  getSpecState,
  getPlanState,
  parseFrontmatter,
  parseChunks,
  countTasks,
  isTerminalStatus,
  validateState,
};
