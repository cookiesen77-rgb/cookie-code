export type CookieMcpToolLogo = "cookie-code";

export interface CookieMcpToolPresentation {
  readonly displayName: string;
  readonly logo: CookieMcpToolLogo;
}

export type CookieMcpToolSummaryAction =
  | "capabilities"
  | "delegate"
  | "task-status"
  | "task-cancel"
  | "schedule-run"
  | "schedule-create"
  | "schedule-list"
  | "schedule-update"
  | "schedule-delete"
  | "thread-create"
  | "thread-list"
  | "thread-read"
  | "thread-send"
  | "thread-wait"
  | "thread-interrupt"
  | "workflow-stop"
  | "background-wait"
  | "thread-configuration"
  | "thread-configure"
  | "thread-fork"
  | "thread-merge"
  | "thread-search"
  | "thread-transfers"
  | "thread-organize"
  | "thread-update"
  | "queue-list"
  | "queue-read"
  | "queue-edit"
  | "queue-cancel"
  | "queue-reorder"
  | "queue-steer"
  | "question-list"
  | "question-read"
  | "question-respond"
  | "secret-request"
  | "worktree-handoff"
  | "worktree-list"
  | "worktree-status"
  | "project-list"
  | "project-read"
  | "project-create"
  | "project-update"
  | "project-delete"
  | "project-clone"
  | "environment-read"
  | "environment-links"
  | "environment-link"
  | "environment-unlink"
  | "environment-update"
  | "theme-read"
  | "theme-set"
  | "widget-set"
  | "widget-list"
  | "widget-delete"
  | "mcp-server-list"
  | "mcp-server-update"
  | "mcp-server-remove"
  | "attachment-prepare"
  | "attachment-discard"
  | "attachment-send"
  | "link-pr"
  | "unlink-pr"
  | "list-prs"
  | "watch-pr"
  | "unwatch-pr"
  | "write-pr-guides"
  | "read-pr-guide"
  | "list-issues"
  | "read-issue"
  | "create-issue"
  | "comment-issue"
  | "set-issue-state"
  | "link-issue"
  | "unlink-issue"
  | "list-thread-issues"
  | "read-pr"
  | "list-repo-prs"
  | "search-repo-prs"
  | "create-pr"
  | "update-pr"
  | "respond-pr"
  | "merge-pr"
  | "review-pr"
  | "ci-logs"
  | "ci-rerun"
  | "browser"
  | "device"
  | "html-preview"
  | "html-render"
  | "send-to-user"
  | "feedback"
  | "tool-search";

export interface CookieMcpToolDefinition {
  readonly displayName: string;
  readonly labels: readonly [action: string, running: string, completed: string, detail: string];
  readonly icon: "cookie-code" | "browser" | "device" | "pull-request";
  readonly summaryAction: CookieMcpToolSummaryAction;
}

function tool(
  labels: CookieMcpToolDefinition["labels"],
  summaryAction: CookieMcpToolSummaryAction,
  icon: CookieMcpToolDefinition["icon"] = "cookie-code",
  displayName = `${labels[0]} ${labels[3]}`,
): CookieMcpToolDefinition {
  return { displayName, labels, icon, summaryAction };
}

// Codex registers "cookie-code-direct" for Cookie tools kept out of Code Mode.
const COOKIE_CODE_MCP_SERVER_ALIASES = new Set([
  "cookie-code",
  "cookie_code",
  "cookie-code",
  "cookie-code-direct",
  "cookie_code_direct",
]);

// `server: null` removes the server, so that call reads as a removal.
const MCP_SERVER_REMOVE = tool(
  ["Remove", "Removing", "Removed", "an MCP server"],
  "mcp-server-remove",
);

const PULL_REQUEST_SEARCH = tool(
  ["Search", "Searching", "Searched", "pull requests"],
  "search-repo-prs",
  "pull-request",
);

const COOKIE_CODE_MCP_TOOL_DEFINITIONS = {
  link_pull_request: tool(
    ["Link", "Linking", "Linked", "a pull request"],
    "link-pr",
    "pull-request",
  ),
  link_pull_requests: tool(
    ["Link", "Linking", "Linked", "pull requests"],
    "link-pr",
    "pull-request",
  ),
  unlink_pull_request: tool(
    ["Unlink", "Unlinking", "Unlinked", "a pull request"],
    "unlink-pr",
    "pull-request",
  ),
  unlink_pull_requests: tool(
    ["Unlink", "Unlinking", "Unlinked", "pull requests by state"],
    "unlink-pr",
    "pull-request",
  ),
  list_thread_pull_requests: tool(
    ["Check", "Checking", "Checked", "linked pull requests"],
    "list-prs",
    "pull-request",
  ),
  watch_pull_request: tool(
    ["Watch", "Watching", "Watching", "a pull request"],
    "watch-pr",
    "pull-request",
  ),
  unwatch_pull_request: tool(
    ["Stop watching", "Unwatching", "Stopped watching", "a pull request"],
    "unwatch-pr",
    "pull-request",
  ),
  write_pull_request_guides: tool(
    ["Write", "Writing", "Started writing", "review guides"],
    "write-pr-guides",
    "pull-request",
  ),
  read_pull_request_guide: tool(
    ["Read", "Reading", "Read", "a review guide"],
    "read-pr-guide",
    "pull-request",
  ),
  list_issues: tool(["List", "Listing", "Listed", "issues"], "list-issues"),
  read_issue: tool(["Read", "Reading", "Read", "an issue"], "read-issue"),
  create_issue: tool(["File", "Filing", "Filed", "an issue"], "create-issue"),
  comment_on_issue: tool(
    ["Comment on", "Commenting on", "Commented on", "an issue"],
    "comment-issue",
  ),
  set_issue_state: tool(["Change", "Changing", "Changed", "an issue's state"], "set-issue-state"),
  link_issue: tool(["Link", "Linking", "Linked", "an issue"], "link-issue"),
  unlink_issue: tool(["Unlink", "Unlinking", "Unlinked", "an issue"], "unlink-issue"),
  list_thread_issues: tool(["Check", "Checking", "Checked", "linked issues"], "list-thread-issues"),
  pull_request_read: tool(["Read", "Reading", "Read", "a pull request"], "read-pr", "pull-request"),
  pull_request_list: tool(
    ["List", "Listing", "Listed", "pull requests"],
    "list-repo-prs",
    "pull-request",
  ),
  pull_request_create: tool(
    ["Open", "Opening", "Opened", "a pull request"],
    "create-pr",
    "pull-request",
  ),
  pull_request_update: tool(
    ["Update", "Updating", "Updated", "a pull request"],
    "update-pr",
    "pull-request",
  ),
  pull_request_respond: tool(
    ["Respond", "Responding", "Responded", "on a pull request"],
    "respond-pr",
    "pull-request",
  ),
  pull_request_review: tool(
    ["Review", "Reviewing", "Reviewed", "a pull request"],
    "review-pr",
    "pull-request",
  ),
  ci_logs: tool(["Read", "Reading", "Read", "CI logs"], "ci-logs", "pull-request"),
  ci_rerun: tool(["Re-run", "Re-running", "Re-ran", "CI"], "ci-rerun", "pull-request"),
  pull_request_merge: tool(
    ["Merge", "Merging", "Merged", "a pull request"],
    "merge-pr",
    "pull-request",
  ),
  orchestrator_capabilities: tool(
    ["Get", "Getting", "Got", "orchestration capabilities"],
    "capabilities",
  ),
  delegate_task: tool(["Delegate", "Delegating", "Delegated", "a child task"], "delegate"),
  task_status: tool(["Get", "Getting", "Got", "delegated task status"], "task-status"),
  task_cancel: tool(
    ["Cancel", "Canceling", "Requested cancellation of", "a delegated task"],
    "task-cancel",
  ),
  schedule_task: tool(["Schedule", "Scheduling", "Scheduled", "a task"], "schedule-create"),
  list_scheduled_tasks: tool(["List", "Listing", "Listed", "scheduled tasks"], "schedule-list"),
  update_scheduled_task: tool(
    ["Update", "Updating", "Updated", "a scheduled task"],
    "schedule-update",
  ),
  delete_scheduled_task: tool(
    ["Delete", "Deleting", "Requested deletion of", "a scheduled task"],
    "schedule-delete",
  ),
  request_secret: tool(["Ask for", "Asking for", "Asked for", "a secret"], "secret-request"),
  create_threads: tool(["Create", "Creating", "Created", "Cookie threads"], "thread-create"),
  cookie__thread_start: tool(["Start", "Starting", "Started", "a Cookie thread"], "thread-create"),
  cookie__thread_list: tool(["List", "Listing", "Listed", "Cookie threads"], "thread-list"),
  cookie__thread_read: tool(["Read", "Reading", "Read", "a Cookie thread"], "thread-read"),
  cookie__thread_send: tool(["Send", "Sending", "Sent", "to a Cookie thread"], "thread-send"),
  cookie__thread_wait: tool(["Wait", "Waiting", "Waited", "for a Cookie thread"], "thread-wait"),
  cookie__workflow_stop: tool(
    ["Stop", "Stopping", "Requested a stop for", "a workflow"],
    "workflow-stop",
  ),
  cookie__background_wait: tool(
    ["Update", "Updating", "Updated", "background waits"],
    "background-wait",
  ),
  cookie__thread_interrupt: tool(
    ["Interrupt", "Interrupting", "Requested an interrupt of", "a Cookie thread"],
    "thread-interrupt",
  ),
  cookie__thread_force_stop: tool(
    ["Interrupt", "Interrupting", "Requested an interrupt of", "a Cookie thread"],
    "thread-interrupt",
  ),
  cookie__worktree_handoff: tool(
    ["Hand off", "Handing off", "Handed off", "thread to a git worktree"],
    "worktree-handoff",
  ),
  cookie__worktree_status: tool(
    ["Get", "Getting", "Got", "thread worktree status"],
    "worktree-status",
  ),
  preview_status: tool(["Get", "Getting", "Got", "preview browser status"], "browser", "browser"),
  preview_open: tool(
    ["Open", "Opening", "Opened", "a page in the preview browser"],
    "browser",
    "browser",
  ),
  preview_navigate: tool(
    ["Navigate", "Navigating", "Navigated", "the preview browser"],
    "browser",
    "browser",
  ),
  preview_dialog: tool(
    ["Respond", "Responding", "Responded", "to a preview browser dialog"],
    "browser",
    "browser",
  ),
  preview_snapshot: tool(
    ["Take a snapshot of", "Taking a snapshot of", "Took a snapshot of", "the preview page"],
    "browser",
    "browser",
    "Snapshot the preview page",
  ),
  preview_act: tool(["Use", "Using", "Used", "the preview browser"], "browser", "browser"),
  preview_click: tool(
    ["Click", "Clicking", "Clicked", "in the preview browser"],
    "browser",
    "browser",
  ),
  preview_press: tool(
    ["Press", "Pressing", "Pressed", "a key in the preview browser"],
    "browser",
    "browser",
  ),
  preview_type: tool(["Type", "Typing", "Typed", "in the preview browser"], "browser", "browser"),
  preview_hover: tool(
    ["Hover", "Hovering", "Hovered", "in the preview browser"],
    "browser",
    "browser",
  ),
  preview_select: tool(
    ["Choose", "Choosing", "Chose", "an option in the preview browser"],
    "browser",
    "browser",
  ),
  preview_drag: tool(
    ["Drag", "Dragging", "Dragged", "in the preview browser"],
    "browser",
    "browser",
  ),
  preview_upload: tool(
    ["Upload", "Uploading", "Uploaded", "files to the preview browser"],
    "browser",
    "browser",
  ),
  preview_scroll: tool(
    ["Scroll", "Scrolling", "Scrolled", "the preview browser"],
    "browser",
    "browser",
  ),
  preview_resize: tool(
    ["Resize", "Resizing", "Resized", "the preview browser"],
    "browser",
    "browser",
  ),
  preview_evaluate: tool(
    ["Evaluate", "Evaluating", "Evaluated", "script in the preview browser"],
    "browser",
    "browser",
  ),
  preview_wait_for: tool(
    ["Wait", "Waiting", "Waited", "for the preview page"],
    "browser",
    "browser",
  ),
  preview_set_appearance: tool(
    ["Set", "Setting", "Set", "preview browser appearance"],
    "browser",
    "browser",
  ),
  preview_recording_start: tool(
    ["Start", "Starting", "Started", "recording the preview browser"],
    "browser",
    "browser",
  ),
  preview_recording_stop: tool(
    ["Stop", "Stopping", "Stopped", "recording the preview browser"],
    "browser",
    "browser",
  ),
  device_list: tool(["List", "Listing", "Listed", "simulators and emulators"], "device", "device"),
  device_open: tool(
    ["Open", "Opening", "Opened", "a device in the Device panel"],
    "device",
    "device",
  ),
  device_screenshot: tool(
    ["Take a screenshot of", "Taking a screenshot of", "Took a screenshot of", "the device"],
    "device",
    "device",
  ),
  device_close: tool(["Close", "Closing", "Closed", "a device"], "device", "device"),
  run_scheduled_task_now: tool(
    ["Run", "Running", "Requested a run of", "a scheduled task"],
    "schedule-run",
  ),
  cookie__queue: tool(["Manage", "Managing", "Managed", "queued messages"], "queue-edit"),
  cookie__pending_request: tool(
    ["Handle", "Handling", "Handled", "pending questions"],
    "question-respond",
  ),
  cookie__workflow: tool(["Use", "Using", "Used", "workflow runs"], "thread-send"),
  cookie__submit_output: tool(["Submit", "Submitting", "Submitted", "the result"], "thread-send"),
  cookie__queue_list: tool(["List", "Listing", "Listed", "queued messages"], "queue-list"),
  cookie__queue_read: tool(["Read", "Reading", "Read", "a queued message"], "queue-read"),
  cookie__queue_edit: tool(["Edit", "Editing", "Edited", "a queued message"], "queue-edit"),
  cookie__queue_cancel: tool(
    ["Cancel", "Canceling", "Requested cancellation of", "a queued run"],
    "queue-cancel",
  ),
  cookie__queue_reorder: tool(
    ["Reorder", "Reordering", "Reordered", "a queued run"],
    "queue-reorder",
  ),
  cookie__queue_promote_to_steer: tool(
    ["Steer with", "Steering with", "Requested steering with", "a queued message"],
    "queue-steer",
  ),
  cookie__pending_request_list: tool(
    ["List", "Listing", "Listed", "pending questions"],
    "question-list",
  ),
  cookie__pending_request_read: tool(
    ["Read", "Reading", "Read", "pending questions"],
    "question-read",
  ),
  cookie__pending_request_respond: tool(
    ["Answer", "Answering", "Answered", "pending questions"],
    "question-respond",
  ),
  cookie__thread_configuration: tool(
    ["Read", "Reading", "Read", "thread configuration"],
    "thread-configuration",
  ),
  cookie__thread_configure: tool(
    ["Use", "Using", "Used", "thread model settings"],
    "thread-configure",
  ),
  cookie__thread_transfer: tool(["Use", "Using", "Used", "thread transfers"], "thread-fork"),
  cookie__thread_fork: tool(
    ["Fork", "Forking", "Requested a fork of", "this thread"],
    "thread-fork",
  ),
  cookie__thread_merge_back: tool(
    ["Merge", "Merging", "Requested a merge of", "thread context"],
    "thread-merge",
  ),
  cookie__thread_search: tool(
    ["Search", "Searching", "Searched", "thread content"],
    "thread-search",
  ),
  cookie__thread_transfers: tool(
    ["Read", "Reading", "Read", "thread transfers"],
    "thread-transfers",
  ),
  cookie__thread_organize: tool(
    ["Organize", "Organizing", "Organized", "a thread"],
    "thread-organize",
  ),
  cookie__thread_group: tool(
    ["Organize", "Organizing", "Organized", "a thread"],
    "thread-organize",
  ),
  cookie__thread_update: tool(
    ["Update", "Updating", "Updated", "Cookie thread metadata"],
    "thread-update",
  ),
  cookie__worktree_list: tool(["List", "Listing", "Listed", "workspace branches"], "worktree-list"),
  cookie__preview_list: tool(["List", "Listing", "Listed", "preview tabs"], "browser", "browser"),
  cookie__preview_close: tool(
    ["Close", "Closing", "Closed", "a preview tab"],
    "browser",
    "browser",
  ),
  cookie__environment_read: tool(
    ["Read", "Reading", "Read", "environment preferences"],
    "environment-read",
  ),
  cookie__thread_handoff: tool(
    ["Ask", "Asking", "Asked", "to move this thread to another environment"],
    "thread-update",
  ),
  cookie__environment_links: tool(
    ["List", "Listing", "Listed", "linked environments"],
    "environment-links",
  ),
  cookie__environment_link: tool(
    ["Ask to link", "Asking to link", "Asked to link", "an environment"],
    "environment-link",
  ),
  cookie__environment_unlink: tool(
    ["Forget", "Forgetting", "Forgot", "a linked environment"],
    "environment-unlink",
  ),
  cookie__environment_preferences_update: tool(
    ["Update", "Updating", "Updated", "environment preferences"],
    "environment-update",
  ),
  cookie__theme_read: tool(["Read", "Reading", "Read", "themes"], "theme-read"),
  cookie__theme_set: tool(["Set", "Setting", "Set", "the theme"], "theme-set"),
  cookie__widget_set: tool(["Set", "Setting", "Set", "a Home Screen widget"], "widget-set"),
  cookie__widget_list: tool(["List", "Listing", "Listed", "Home Screen widgets"], "widget-list"),
  cookie__widget_delete: tool(
    ["Delete", "Deleting", "Deleted", "a Home Screen widget"],
    "widget-delete",
  ),
  cookie__mcp_servers_read: tool(["List", "Listing", "Listed", "MCP servers"], "mcp-server-list"),
  cookie__mcp_server_update: tool(
    ["Set up", "Setting up", "Set up", "an MCP server"],
    "mcp-server-update",
  ),
  cookie__thread_launch: tool(
    ["Launch", "Launching", "Launched", "a project thread"],
    "thread-create",
  ),
  cookie__thread_import: tool(
    ["Import", "Importing", "Imported", "a thread from another environment"],
    "thread-create",
  ),
  cookie__project_list: tool(["List", "Listing", "Listed", "projects"], "project-list"),
  cookie__project_read: tool(["Read", "Reading", "Read", "a project"], "project-read"),
  cookie__project_create: tool(
    ["Register", "Registering", "Registered", "a project"],
    "project-create",
  ),
  cookie__project_update: tool(["Update", "Updating", "Updated", "a project"], "project-update"),
  cookie__project_delete: tool(["Delete", "Deleting", "Deleted", "a project"], "project-delete"),
  cookie__project_clone: tool(["Clone", "Cloning", "Cloned", "a repository"], "project-clone"),
  cookie__attachment_prepare_upload: tool(
    ["Prepare", "Preparing", "Prepared", "an attachment upload"],
    "attachment-prepare",
  ),
  cookie__attachment_discard: tool(
    ["Discard", "Discarding", "Discarded", "a pending attachment"],
    "attachment-discard",
  ),
  cookie__thread_send_attachments: tool(
    ["Send", "Sending", "Sent", "attachments"],
    "attachment-send",
  ),
  html_preview: tool(["Preview", "Previewing", "Previewed", "an HTML page"], "html-preview"),
  html_render: tool(["Render", "Rendering", "Rendered", "an HTML page"], "html-render"),
  send_to_user: tool(["Send", "Sending", "Sent", "a message"], "send-to-user"),
  cookie__feedback: tool(["Write", "Writing", "Wrote", "Cookie feedback"], "feedback"),
  tool_search: tool(["Search", "Searching", "Searched", "Cookie tools"], "tool-search"),
} satisfies Record<string, CookieMcpToolDefinition>;

/** Every Cookie MCP tool with row and summary copy; the server type-checks its toolkits against it. */
export type CookieMcpToolId = keyof typeof COOKIE_CODE_MCP_TOOL_DEFINITIONS;

const COOKIE_CODE_MCP_TOOLS: Readonly<Record<string, CookieMcpToolDefinition>> =
  COOKIE_CODE_MCP_TOOL_DEFINITIONS;

export const COOKIE_CODE_MCP_TOOL_NAMES: ReadonlySet<string> = new Set(
  Object.keys(COOKIE_CODE_MCP_TOOLS),
);

function normalizeCookieMcpToolLabel(value: string): string {
  return value.replace(/\s+(?:complete|completed)\s*$/i, "").trim();
}

// Timelines resolve every work row's tool name on each update; names repeat across updates.
// ACP titles can carry whole commands, so long labels are parsed but not kept.
const toolNameCache = new Map<string, string | null>();
const TOOL_NAME_CACHE_LIMIT = 10_000;
const TOOL_NAME_CACHE_MAX_KEY_LENGTH = 256;

function resolveCookieMcpToolName(value: string): string | null {
  if (value.length > TOOL_NAME_CACHE_MAX_KEY_LENGTH) return parseCookieMcpToolName(value);
  const cached = toolNameCache.get(value);
  if (cached !== undefined) return cached;
  const name = parseCookieMcpToolName(value);
  if (toolNameCache.size >= TOOL_NAME_CACHE_LIMIT) toolNameCache.clear();
  toolNameCache.set(value, name);
  return name;
}

// ACP tool prefixes vary; match loosely but require a known display-name entry.
function parseCookieMcpToolName(value: string): string | null {
  const label = normalizeCookieMcpToolLabel(value);
  const mcpMatch = /^mcp__(?<server>.+?)__(?<tool>.+)$/i.exec(label);
  if (mcpMatch?.groups) {
    const { server, tool } = mcpMatch.groups;
    return server !== undefined &&
      tool !== undefined &&
      COOKIE_CODE_MCP_SERVER_ALIASES.has(server.toLowerCase())
      ? tool
      : null;
  }

  const namespaceMatch =
    /^(?<server>cookie-code[-_]code[-_]direct|cookie-code|cookie_code|cookie-code)(?:[.:/]|\s*·\s*)(?<tool>.+)$/i.exec(
      label,
    );
  if (namespaceMatch?.groups) {
    return namespaceMatch.groups.tool ?? null;
  }

  const prefixed = /^(?:mcp[-_]{1,2})?cookie-code[-_ ]?code(?:__|[-_.:/ ])(?<tool>.+)$/i.exec(
    label,
  );
  const candidate = prefixed?.groups?.tool ?? label;
  if (Object.hasOwn(COOKIE_CODE_MCP_TOOLS, candidate)) return candidate;
  // OpenCode 2 thread prefixes can contain underscores; choose the longest known tool-name suffix.
  if (!/^cookie-code-/i.test(label)) return null;
  let longest: string | null = null;
  for (const tool of Object.keys(COOKIE_CODE_MCP_TOOLS)) {
    if (label.endsWith(`_${tool}`) && tool.length > (longest?.length ?? 0)) longest = tool;
  }
  return longest;
}

export function isCookieMcpServerName(server: string): boolean {
  return COOKIE_CODE_MCP_SERVER_ALIASES.has(server.toLowerCase());
}

export function resolveCookieMcpToolId(toolName: string | null | undefined): string | null {
  const name = toolName == null ? null : resolveCookieMcpToolName(toolName);
  return name !== null && Object.hasOwn(COOKIE_CODE_MCP_TOOLS, name) ? name : null;
}

type SummaryInput = Readonly<Record<string, unknown>>;

const asSummaryInput = (input: unknown): SummaryInput | undefined =>
  typeof input === "object" && input !== null ? (input as SummaryInput) : undefined;

/** Action tools present each call as the single-purpose tool its action replaced. */
const ACTION_TOOLS: Readonly<Record<string, (action: string) => string | undefined>> = {
  preview_act: (action) => `preview_${action}`,
  cookie__queue: (action) => `cookie__queue_${action}`,
  cookie__pending_request: (action) => `cookie__pending_request_${action}`,
  cookie__thread_transfer: (action) =>
    ({
      fork: "cookie__thread_fork",
      merge_back: "cookie__thread_merge_back",
      status: "cookie__thread_transfers",
    })[action],
};

/** Pass the call's input so an action tool resolves to the labels and summary of its action. */
export function resolveCookieMcpToolDefinition(
  toolName: string | null | undefined,
  input?: unknown,
): CookieMcpToolDefinition | null {
  const name = toolName == null ? null : resolveCookieMcpToolName(toolName);
  if (name === null || !Object.hasOwn(COOKIE_CODE_MCP_TOOLS, name)) return null;
  const fields = asSummaryInput(input);
  if (name === "pull_request_list") {
    const query = fields?.query ?? asSummaryInput(fields?.args)?.query;
    if (typeof query === "string" && query.trim() !== "") return PULL_REQUEST_SEARCH;
  }
  if (name === "cookie__mcp_server_update" && fields?.server === null) return MCP_SERVER_REMOVE;
  if (
    name === "cookie__thread_configure" &&
    fields &&
    (fields.modelSelection ?? asSummaryInput(fields.args)?.modelSelection) === undefined
  ) {
    return COOKIE_CODE_MCP_TOOLS.cookie__thread_configuration!;
  }
  if (
    name === "schedule_task" &&
    (fields?.scheduledTaskId ?? asSummaryInput(fields?.args)?.scheduledTaskId) != null
  ) {
    return COOKIE_CODE_MCP_TOOLS.update_scheduled_task!;
  }
  const action = fields?.action;
  const actionTool = typeof action === "string" ? ACTION_TOOLS[name]?.(action) : undefined;
  return actionTool !== undefined && Object.hasOwn(COOKIE_CODE_MCP_TOOLS, actionTool)
    ? COOKIE_CODE_MCP_TOOLS[actionTool]!
    : COOKIE_CODE_MCP_TOOLS[name]!;
}

export function resolveCookieMcpSummaryAction(
  toolName: string | null | undefined,
  input: unknown,
): CookieMcpToolSummaryAction | null {
  return resolveCookieMcpToolDefinition(toolName, input)?.summaryAction ?? null;
}

export function resolveCookieMcpToolPresentation(
  toolName: string | null | undefined,
  input?: unknown,
): CookieMcpToolPresentation | null {
  const definition = resolveCookieMcpToolDefinition(toolName, input);
  return definition === null ? null : { displayName: definition.displayName, logo: "cookie-code" };
}
