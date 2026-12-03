// The Pane's Playground on component pages: the Pane page itself and the hosts
// that hold a Pane (Drawer). The descriptors and the stage live with the
// component in src/components/pane/pane-playground.mjs; this file renders them
// with the component-page control helpers. A pattern page (Sidebar) renders
// the same descriptors through the pattern adapter.
import { escapeHtml } from "../page-renderer.mjs";
import {
  panePlaygroundControls,
} from "../../../src/components/pane/pane-playground.mjs";
import {
  renderBooleanControl,
  renderCheckboxListControl,
  renderControlFieldset,
  renderRadioControl,
} from "./controls.mjs";

function renderPaneControl(control) {
  const label = control.label ?? control.name;
  const options = {
    infoNote: control.infoNote ?? "",
    hideLegend: control.hideLabel === true,
    extraAttrs: control.visibleWhen
      ? `data-playground-visible-when="${escapeHtml(control.visibleWhen)}"`
      : "",
  };
  if (control.type === "checkbox") {
    return renderControlFieldset(
      label,
      renderCheckboxListControl(
        control.name,
        control.options.map((entry) => entry.value),
        control.default,
        { separator: control.separator ?? "," },
      ),
      options,
    );
  }
  if (control.type === "boolean") {
    return renderControlFieldset(label, renderBooleanControl(control.name, label, control.default === true), options);
  }
  return renderControlFieldset(
    label,
    renderRadioControl(control.name, control.options.map((entry) => entry.value), control.default, { defaultValue: control.default }),
    options,
  );
}

/**
 * The Pane's Configuration sections, for renderPlaygroundPropGroups. A region
 * section carries its note on its legend and is disabled while its region is
 * off (data-playground-enabled-when, read by the shared Playground runtime).
 */
export function panePlaygroundSections(settings = {}) {
  const groups = new Map();
  for (const control of panePlaygroundControls(settings)) {
    if (!groups.has(control.group)) groups.set(control.group, { title: control.group, content: [], dividerBefore: false, attributes: {} });
    const group = groups.get(control.group);
    group.content.push(renderPaneControl(control));
    if (control.dividerBefore) group.dividerBefore = true;
    if (control.enabledWhen) group.attributes["data-playground-enabled-when"] = control.enabledWhen;
    if (control.sectionNote) group.attributes["data-playground-info"] = control.sectionNote;
  }
  return [...groups.values()].map(({ title, content, dividerBefore, attributes }) => ({
    title,
    content: content.join("\n\n"),
    ...(Object.keys(attributes).length ? { attributes } : {}),
    ...(dividerBefore ? { dividerBefore: true } : {}),
  }));
}
