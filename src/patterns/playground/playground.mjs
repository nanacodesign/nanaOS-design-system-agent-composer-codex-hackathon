import {
  renderConfiguration,
  renderConfigurationFieldSet,
} from "../configuration/configuration.mjs";

const SIDES = new Set(["bottom", "left", "right"]);
const RADII = new Set(["0", "8", "16", "24"]);
const CONFIGURATION_KINDS = new Set([
  "controls",
  "radio-group",
  "input-button",
  "select",
  "checkbox",
  "control-list",
  "composition-builder",
]);

function escapeHtml(value) {
  return String(value ?? "")
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
}

function renderAttributes(attributes = {}) {
  return Object.entries(attributes)
    .filter(([, value]) => value !== false && value != null)
    .map(([name, value]) =>
      value === true || value === ""
        ? name
        : `${name}="${escapeHtml(value)}"`,
    )
    .join(" ");
}

function cleanMarkup(markup) {
  return markup.replace(/[ \t]+$/gm, "");
}

export function renderPlaygroundOutput({
  title,
  content,
  attributes = {},
}) {
  const attrs = renderAttributes(attributes);
  return cleanMarkup(`<section class="playground__output"${attrs ? ` ${attrs}` : ""}>
  <h3 class="playground__output-title">${escapeHtml(title)}</h3>
  ${content}
</section>`);
}

// Playground modes that can each show their own groups (data-mode-only).
const PLAYGROUND_MODES = ["single", "group"];
// A group shows something when it holds a public Field, Field Set, or list
// editor (its Add action stays while the list is empty); hidden state inputs
// alone never make a section.
const VISIBLE_GROUP_CONTENT = /<n-(?:field(?:-set)?|list)\b/;

/**
 * Render explicitly authored groups, subject first, as section Field Sets in
 * one Field Set Group (Configuration Pattern). Grouping is decided per mode:
 * a mode that shows two or more groups shows them as titled sections, and a
 * group that is alone in a mode reads flat there (data-flat-modes), so a
 * region is never wrapped in one section. A Playground without modes and a
 * single group renders flat.
 */
export function renderPlaygroundPropGroups(groups = []) {
  const modeOf = (group) => String(group.attributes?.["data-mode-only"] ?? "");
  const visible = groups.filter((group) => VISIBLE_GROUP_CONTENT.test(group.content ?? ""));
  const modes = groups.some(modeOf) ? PLAYGROUND_MODES : [""];
  const shownIn = (mode) => visible.filter((group) => !modeOf(group) || !mode || modeOf(group) === mode).length;
  const flat = [];
  const sections = [];
  groups.forEach((group) => {
    const { title = "", content = "", attributes = {} } = group;
    const groupModes = modeOf(group) ? [modeOf(group)] : modes;
    const flatModes = groupModes.filter((mode) => shownIn(mode) < 2);
    // Alone in every mode it shows in: its Fields join the region directly.
    if (!visible.includes(group) || flatModes.length === groupModes.length) {
      const attrs = renderAttributes(attributes);
      flat.push(cleanMarkup(`<div class="configuration__fields field-group"${attrs ? ` ${attrs}` : ""}>
${content}
</div>`));
      return;
    }
    // A host's props end and the content it holds begins: the section opens
    // with a Divider (the Pane sections on a Drawer or Sidebar page).
    const divider = group.dividerBefore === true
      ? `<n-divider class="configuration__divider"></n-divider>\n`
      : "";
    sections.push({
      mode: modeOf(group),
      markup: divider + renderConfigurationFieldSet({
        legend: title,
        content,
        layout: "stack",
        kind: "section",
        attributes: {
          ...attributes,
          ...(flatModes.length ? { "data-flat-modes": flatModes.join(" ") } : {}),
        },
      }),
    });
  });
  if (!sections.length) return flat.join("\n");
  // A size-14 section spaces its Fields 24 apart; sections sit twice that.
  // A group whose sections all belong to one mode leaves the other modes.
  const sharedMode = sections.every(({ mode }) => mode && mode === sections[0].mode) ? sections[0].mode : "";
  const groupAttributes = renderAttributes({
    class: "configuration__field-set-group",
    "data-field-gap": "24",
    ...(sharedMode ? { "data-mode-only": sharedMode } : {}),
  });
  return [
    ...flat,
    `<div ${groupAttributes}>\n${sections.map(({ markup }) => markup).join("\n")}\n</div>`,
  ].join("\n");
}

const PANEL_SIDES = new Set(["left", "right"]);
const PANEL_TRIGGER_LABEL = "Toggle configuration";
// The Sidebar places the panel's one toggle in the Pane's pane-trigger region; the
// Playground marks it with its published trigger hooks.
const PANEL_TRIGGER = "n-sidebar.playground__sidebar > .sidebar-shell > aside.sidebar n-pane > n-pane-trigger.sidebar__trigger";

/**
 * Panel header: the subject title, title-adjacent actions, and an optional
 * description. A collapsible left or right panel is n-sidebar around a configuration
 * Pane: the title, actions, and description fill the Pane's heading,
 * heading-actions, and description regions, and the Sidebar places its one
 * toggle in the Pane's pane-trigger region, which stays in the panel's toggle strip when
 * the panel collapses.
 */
function renderPlaygroundPanel({
  id,
  side,
  title = "",
  description = "",
  headingLevel = 3,
  triggerLabel = PANEL_TRIGGER_LABEL,
  collapsible: canCollapse = true,
  actions = "",
}) {
  const level = [2, 3, 4, 5, 6].includes(Number(headingLevel)) ? Number(headingLevel) : 3;
  const headerId = `${id}-panel-header`;
  const configurationId = `${id}-configuration`;
  const outputsId = `${id}-outputs`;
  const collapsible = canCollapse !== false && PANEL_SIDES.has(side);
  if (collapsible) {
    // A region with nothing in it stays out of slots, so the Pane renders
    // nothing there.
    const slots = [title && "heading", String(actions).trim() && "heading-actions", description && "description", "pane-trigger"]
      .filter(Boolean)
      .join(" ");
    return {
      sidebar: `<n-sidebar class="playground__sidebar" label="Configuration" collapsible="offcanvas" side="${side === "right" ? "end" : "start"}" trigger-label="${escapeHtml(triggerLabel)}" resize-label="Resize configuration" open>`,
      pane: `<n-pane kind="configuration" slots="${slots}">`,
      header: [
        title ? `<h${level} slot="heading" class="playground__panel-title">${escapeHtml(title)}</h${level}>` : "",
        description ? `<p slot="description" class="playground__panel-description">${escapeHtml(description)}</p>` : "",
        // The published panel-actions target stays one wrapper in the
        // Pane's heading-actions region, right beside the title.
        `<div slot="heading-actions" class="playground__panel-actions">${actions}</div>`,
      ].filter(Boolean).map((line) => `    ${line}`).join("\n"),
      configurationId,
      outputsId,
    };
  }
  const titleMarkup = title ? `<h${level} class="playground__panel-title">${escapeHtml(title)}</h${level}>` : "";
  const actionsMarkup = `<div class="playground__panel-actions">${actions}</div>`;
  return {
    header: `  <header class="playground__panel-header" id="${escapeHtml(headerId)}">
    <div class="playground__panel-title-row">
      ${titleMarkup}
      ${actionsMarkup}
    </div>${description ? `
    <p class="playground__panel-description">${escapeHtml(description)}</p>` : ""}
  </header>`,
    configurationId,
    outputsId,
  };
}

/**
 * Connect the panels of the Playgrounds under root. A collapsible side panel is an n-sidebar, which owns
 * the open state, its one header toggle with aria-expanded and aria-controls,
 * focus, the inset toggle of its mobile drawer, and the sidebar-change event.
 * The Playground marks that header toggle with its
 * published hooks, .playground__panel-trigger and
 * [data-playground-panel-trigger], whenever the Sidebar renders it. Listening
 * on the root also covers Playgrounds rendered later. Returns a disconnect
 * function.
 */
export function connectPlaygroundPanels(root = globalThis.document) {
  if (!root?.addEventListener) return () => {};
  const view = root.ownerDocument?.defaultView ?? root.defaultView;
  const markTriggers = () => root.querySelectorAll?.(`${PANEL_TRIGGER}:not([data-playground-panel-trigger])`).forEach((trigger) => {
    const sidebar = trigger.closest("n-sidebar");
    const playground = sidebar?.parentElement;
    if (!sidebar?.matches(".playground__sidebar") || !playground?.matches(".playground")) return;
    // Nested public Playgrounds own their own panels.
    if (root.matches?.(".playground") && playground !== root) return;
    trigger.classList.add("playground__panel-trigger");
    trigger.setAttribute("data-playground-panel-trigger", "");
  });
  const rendersTrigger = (node) => node.nodeType === 1 && (node.matches(".sidebar__trigger") || Boolean(node.querySelector(".sidebar__trigger")));
  const observer = view?.MutationObserver
    ? new view.MutationObserver((records) => {
      if (records.some(({ addedNodes }) => Array.from(addedNodes).some(rendersTrigger))) markTriggers();
    })
    : null;
  observer?.observe(root, { subtree: true, childList: true });
  markTriggers();
  return () => {
    observer?.disconnect();
  };
}

export function renderPlaygroundPattern({
  label = "Playground",
  playgroundId = "",
  side = "bottom",
  borderRadius,
  configurationKind = "controls",
  configurationLegend = "Configuration",
  stageContent = "",
  stageBefore = "",
  stageClass = "",
  stageAttributes = {},
  viewportAttributes = {},
  handoff = "",
  configuration = "",
  outputs = "",
  templates = "",
  panel,
  panelTitle,
  panelDescription,
  panelCollapsible,
  attributes = {},
}) {
  const normalizedSide = SIDES.has(side)
    ? side
    : "bottom";
  const requestedRadius = borderRadius
    ?? attributes["data-border-radius"]
    ?? "16";
  const normalizedRadius = RADII.has(requestedRadius)
    ? requestedRadius
    : "16";
  const {
    "data-border-radius": _authoredBorderRadius,
    ...otherAttributes
  } = attributes;
  const normalizedConfigurationKind = CONFIGURATION_KINDS.has(
    configurationKind,
  )
    ? configurationKind
    : "controls";
  const hasPanel = panel || panelTitle !== undefined || panelDescription !== undefined || panelCollapsible !== undefined;
  const panelMarkup = hasPanel ? renderPlaygroundPanel({
    ...panel,
    ...(panelTitle !== undefined ? { title: panelTitle } : {}),
    ...(panelDescription !== undefined ? { description: panelDescription } : {}),
    ...(panelCollapsible !== undefined ? { collapsible: panelCollapsible } : {}),
    id: playgroundId || "playground",
    side: normalizedSide,
  }) : null;
  const rootAttributes = renderAttributes({
    "data-playground": true,
    ...(playgroundId ? { "data-playground-id": playgroundId } : {}),
    ...(panelMarkup ? { "data-panel": true } : {}),
    "data-side": normalizedSide,
    "data-border-radius": normalizedRadius,
    "data-configuration-kind": normalizedConfigurationKind,
    ...otherAttributes,
  });
  const previewClasses = [
    "playground__preview",
    stageClass,
  ].filter(Boolean).join(" ");
  const previewAttributes = renderAttributes({
    "data-playground-stage": true,
    ...stageAttributes,
  });
  const sidebar = panelMarkup?.sidebar;
  const viewportAttrs = renderAttributes({
    // Beside a collapsible panel the Viewport is the Sidebar's inset, which
    // paints the stage continuously under the collapsed toggle strip.
    ...(sidebar ? { slot: "inset" } : {}),
    ...viewportAttributes,
  });
  // Configuration is the Configuration Pattern region; Playground places it at
  // its compact 14 on purpose, whatever size the page around it reads.
  const configurationMarkup = renderConfiguration({
    content: configuration,
    label: configurationLegend,
    size: "14",
    attributes: panelMarkup ? { id: panelMarkup.configurationId } : {},
  })
    .replace(/^<div /, "<n-configuration data-pattern-adopt ")
    .replace(/<\/div>$/, "</n-configuration>")
    .split("\n")
    .map((line) => `${sidebar ? "    " : "  "}${line}`)
    .join("\n");
  const indent = sidebar ? "  " : "";
  const viewportMarkup = `${indent}  <div class="playground__viewport" ${viewportAttrs} role="group" aria-label="Viewport">
${indent}    <div class="playground__stage">
${stageBefore ? `${stageBefore}\n` : ""}${indent}      <div class="${escapeHtml(previewClasses)}" ${previewAttributes}>${stageContent}</div>
${handoff ? `${handoff}\n` : ""}${indent}    </div>
${indent}  </div>`;
  const outputsMarkup = `${indent}  <div class="playground__outputs"${panelMarkup ? ` id="${escapeHtml(panelMarkup.outputsId)}"` : ""} role="group" aria-label="Outputs">${outputs ? `\n${outputs}\n${indent}  ` : ""}</div>`;

  // A collapsible side panel is an n-sidebar around a configuration Pane: the
  // head and the Configuration and Outputs regions fill the Pane, and the
  // Viewport is the Sidebar's inset. Every other layout keeps the Viewport first in reading order.
  const regions = sidebar
    ? `  ${sidebar}
  ${panelMarkup.pane}
${panelMarkup.header}
${configurationMarkup}
${outputsMarkup}
  </n-pane>
${viewportMarkup}
  </n-sidebar>`
    : `${viewportMarkup}
${panelMarkup ? `${panelMarkup.header}\n` : ""}${configurationMarkup}
${outputsMarkup}`;

  return cleanMarkup(`<section class="playground" ${rootAttributes} aria-label="${escapeHtml(label)}">
${regions}
${templates}
</section>`);
}
