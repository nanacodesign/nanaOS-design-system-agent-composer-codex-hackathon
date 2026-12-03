import { property } from "lit/decorators.js";
import { defineRecipe } from "../../capabilities/recipe";
import { PatternHost, authoredPatternRoot, renderPatternMarkup, patternOptions, type PatternElementDefinition } from "../pattern-element";

const worksheetRecipe = defineRecipe({
  "name": "Worksheet",
  "slug": "worksheet",
  "owner": "pattern",
  "guideSource": "src/patterns/worksheet/worksheet.guide.json",
  "tag": "n-worksheet",
  "description": "The registered Web Component interface for the Worksheet pattern.",
  "version": "1.0.0",
  "summary": "Compose the existing public controls through a registered pattern host.",
  "source": "src/patterns/worksheet/worksheet.recipe.ts",
  "props": [
    {
      "name": "label",
      "type": "string",
      "description": "label",
      "default": "Worksheet"
    },
    {
      "name": "layout",
      "type": [
        "stacked",
        "columns"
      ],
      "description": "layout",
      "default": "stacked"
    },
    {
      "name": "dividerStyle",
      "type": [
        "solid",
        "dashed",
        "none"
      ],
      "description": "dividerStyle",
      "default": "solid"
    },
    {
      "name": "rule",
      "type": [
        "rows",
        "grid"
      ],
      "description": "rule",
      "default": "rows"
    }
  ],
  "variants": {},
  "defaults": {},
  "slots": [
    {
      "name": "default",
      "description": "Existing public components and product-owned content.",
      "element": "div", "className": "worksheet__content"
    }
  ],
  "tokens": {},
  "states": [
    "default"
  ],
  "capabilities": {},
  "accessibility": {
    "ariaRequirements": [
      "Preserve labels, keyboard access, and child component semantics."
    ]
  },
  "semantics": {
    "root": {
      "element": "n-worksheet"
    }
  },
  "reconciliation": { "signals": ["worksheet"], "supported": [] },
  "constraints": [
    "Pattern classification is independent of its registered Web Component interface."
  ],
  "examples": [
    {
      "id": "composition", "group": "Pattern",
      "title": "Worksheet",
      "html": "<div aria-label=\"Worksheet\"></div>",
      "webComponentHtml": "<n-worksheet></n-worksheet>"
    },
    {
      // Omitted Textarea and Checkbox sizes read the worksheet's size.
      "id": "sections", "group": "Pattern",
      "title": "Worksheet sections",
      "html": "<n-worksheet size=\"16\" label=\"Daily planning\"><section class=\"worksheet-section\" data-kind=\"checklist\" aria-labelledby=\"worksheet-example-checklist\"><div class=\"worksheet-section__title\"><h3 class=\"worksheet-section__heading\" id=\"worksheet-example-checklist\">Brain Dump</h3></div><div class=\"worksheet-section__body\"><div class=\"worksheet-row\"><div class=\"worksheet-row__content\"><n-checkbox label=\"Brain dump 1 complete\" show-label=\"false\" name=\"brain-dump-1-done\"></n-checkbox><n-textarea label=\"Brain dump 1\" show-label=\"false\" bare rows=\"1\" resize-handle=\"none\" name=\"brain-dump-1\" value=\"Capture release note\"></n-textarea></div></div></div></section><section class=\"worksheet-section\" data-kind=\"note\" aria-labelledby=\"worksheet-example-note\"><div class=\"worksheet-section__title\"><h3 class=\"worksheet-section__heading\" id=\"worksheet-example-note\">Daily Review</h3></div><div class=\"worksheet-section__body\"><div class=\"worksheet-row\"><span class=\"worksheet-row__slot worksheet-row__slot--note\">Keep.</span><div class=\"worksheet-row__content\"><n-textarea label=\"Keep, what to keep doing\" show-label=\"false\" bare rows=\"1\" resize-handle=\"none\" name=\"review-keep\" value=\"Short daily notes\"></n-textarea></div></div></div></section></n-worksheet>",
      "webComponentHtml": "<n-worksheet size=\"16\" label=\"Daily planning\"><section class=\"worksheet-section\" data-kind=\"checklist\" aria-labelledby=\"worksheet-example-checklist\"><div class=\"worksheet-section__title\"><h3 class=\"worksheet-section__heading\" id=\"worksheet-example-checklist\">Brain Dump</h3></div><div class=\"worksheet-section__body\"><div class=\"worksheet-row\"><div class=\"worksheet-row__content\"><n-checkbox label=\"Brain dump 1 complete\" show-label=\"false\" name=\"brain-dump-1-done\"></n-checkbox><n-textarea label=\"Brain dump 1\" show-label=\"false\" bare rows=\"1\" resize-handle=\"none\" name=\"brain-dump-1\" value=\"Capture release note\"></n-textarea></div></div></div></section><section class=\"worksheet-section\" data-kind=\"note\" aria-labelledby=\"worksheet-example-note\"><div class=\"worksheet-section__title\"><h3 class=\"worksheet-section__heading\" id=\"worksheet-example-note\">Daily Review</h3></div><div class=\"worksheet-section__body\"><div class=\"worksheet-row\"><span class=\"worksheet-row__slot worksheet-row__slot--note\">Keep.</span><div class=\"worksheet-row__content\"><n-textarea label=\"Keep, what to keep doing\" show-label=\"false\" bare rows=\"1\" resize-handle=\"none\" name=\"review-keep\" value=\"Short daily notes\"></n-textarea></div></div></div></section></n-worksheet>"
    }
  ],
  "omitProps": [
    "kind",
    "sections",
    "rows",
    "labels",
    "startTime / endTime / step",
    "reorderHandle",
    "reorderStyle",
    "dropDot",
    "slots"
  ]
});

import { render } from "lit";
import { reorderDialogButton } from "../../components/dialog/reorder-dialog";
import { mountWorksheetBehavior } from './worksheet.mjs';
/** Each movable Worksheet section is an independent list, including fixed time/rank slots. */
function mountWorksheetReorderActions(root: HTMLElement) {
  const holders = new Map<HTMLElement, HTMLElement>();
  function sync() {
    const sections = new Set([...root.querySelectorAll<HTMLElement>(".worksheet-section[data-reorder-handle]")]
      .filter(section => section.closest("n-worksheet") === root.closest("n-worksheet")
        && ["auto-hide", "visible", "invisible"].includes(section.dataset.reorderHandle ?? "")));
    for (const [section, holder] of holders) {
      if (sections.has(section)) continue;
      holder.remove();
      holders.delete(section);
    }
    for (const section of sections) {
      if (holders.has(section)) continue;
      const holder = root.ownerDocument.createElement("div");
      holder.setAttribute("data-content-system", "");
      holders.set(section, holder);
      render(reorderDialogButton(section, () => [...section.querySelectorAll<HTMLElement>(":scope > .worksheet-row, :scope > .worksheet-section__body > .worksheet-row")]), holder);
      section.append(holder);
    }
  }
  sync();
  const observer = new MutationObserver(sync);
  observer.observe(root, { subtree: true, childList: true, attributes: true, attributeFilter: ["data-reorder-handle"] });
  return () => { observer.disconnect(); for (const holder of holders.values()) holder.remove(); };
}

export class NWorksheet extends PatternHost<Record<string, string | undefined>, { destroy(): void }> {
  static readonly tag = "n-worksheet";
  @property() label?: string;
  @property() layout?: 'stacked' | 'columns';
  /** Omitted follows the nearest size context, else the documented 16. */
  @property({ reflect: true }) size?: '14' | '16' | '18';
  @property() borderRadius?: '0' | '8' | '16' | '24';
  @property() dividerStyle?: 'solid' | 'dashed' | 'none';
  @property() rule?: 'rows' | 'grid';
  // The data-size an authored root carried before the host wrote its own.
  private authoredSize?: string | null;
  protected configuration() { return { label: this.label, layout: this.layout, size: this.size, borderRadius: this.borderRadius, dividerStyle: this.dividerStyle, rule: this.rule }; }
  protected definition(): PatternElementDefinition<Record<string, string | undefined>, { destroy(): void }> {
    return {
      // Updates reconnect without re-rendering: keep the root already in place.
      render: (_options, nodes) => this.runtime?.root ?? authoredPatternRoot(nodes, '.worksheet') ?? renderPatternMarkup(this.host, '<form class="worksheet" aria-label="Worksheet"></form>', nodes),
      mount: (root, options: ReturnType<NWorksheet['configuration']>) => {
        if (this.authoredSize === undefined) this.authoredSize = root.getAttribute('data-size');
        for (const [key, value] of Object.entries(options)) if (value !== undefined) root.setAttribute(key === 'label' ? 'aria-label' : `data-${key.replace(/[A-Z]/g, letter => `-${letter.toLowerCase()}`)}`, value);
        // Removing the host size restores the authored marker, else the context.
        if (options.size === undefined) {
          if (this.authoredSize === null) root.removeAttribute('data-size');
          else root.setAttribute('data-size', this.authoredSize);
        }
        const worksheet = mountWorksheetBehavior(root);
        const removeReorderActions = mountWorksheetReorderActions(root);
        return { destroy() { worksheet.destroy(); removeReorderActions(); } };
      },
    };
  }
}
