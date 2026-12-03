import { property } from "lit/decorators.js";
import { defineRecipe } from "../../capabilities/recipe";
import { PatternHost, authoredPatternRoot, renderPatternMarkup, patternOptions, type PatternElementDefinition } from "../pattern-element";
import { bindFormPattern } from "./form.runtime.mjs";
import { mountPatternAppearance } from "../pattern-appearance.mjs";
import type { FormPatternOptions as FormOptions } from "./form.runtime.mjs";

type FormPatternOptions = FormOptions & { appearance?: "neutral" | "brand"; layout?: "stacked" | "paired"; gap?: "32" | "40" | "48"; dividerStyle?: "none" | "solid" | "dashed" };

const formRecipe = defineRecipe({
  "name": "Form",
  "slug": "form",
  "owner": "pattern",
  "guideSource": "src/patterns/form/form.guide.json",
  "omitProps": [
    "fieldsets",
    "description"
  ],
  "tag": "n-form",
  "description": "The official Web Component interface for the Form pattern.",
  "version": "1.0.0",
  "source": "src/patterns/form/form.recipe.ts",
  "summary": "Compose public components through the shared Form runtime.",
  "reconciliation": {
    "signals": [
      "form"
    ],
    "supported": [
      "form"
    ]
  },
  "props": [
    {
      "name": "options",
      "type": "Record<string, unknown> | string",
      "default": "",
      "description": "Runtime options as an object property or a JSON object attribute. Explicit scalar properties take precedence."
    }
  ],
  "variants": {},
  "defaults": {},
  "slots": [
    {
      "name": "default",
      "description": "Product-owned content or existing pattern anatomy. Authored nodes retain their identity.",
      "className": "form",
      "element": "div"
    }
  ],
  "tokens": {},
  "states": [
    "default"
  ],
  "capabilities": {},
  "accessibility": {
    "ariaRequirements": [
      "Composed public controls retain their accessible names and keyboard behavior."
    ]
  },
  "semantics": {
    "root": {
      "element": "n-form",
      "class": "form"
    }
  },
  "constraints": [
    "The host remains a pattern and delegates behavior to its existing runtime.",
    "Object properties carry product data and callbacks; no product data is invented."
  ],
  "examples": [
    {
      "id": "host",
      "title": "Form",
      "group": "Form",
      "html": "<div class=\"form\"></div>",
      "webComponentHtml": "<n-form></n-form>"
    }
  ]
});

export class NForm extends PatternHost<FormPatternOptions, ReturnType<typeof bindFormPattern>> {
  static readonly tag = "n-form";
  @property() options?: FormPatternOptions | string;
  @property({ reflect: true }) appearance?: "neutral" | "brand";
  @property({ reflect: true }) layout?: "stacked" | "paired";
  @property({ reflect: true }) gap?: "32" | "40" | "48";
  @property({ reflect: true }) dividerStyle?: "none" | "solid" | "dashed";

  protected configuration(): FormPatternOptions {
    return patternOptions(this.options, { appearance: this.appearance, layout: this.layout, gap: this.gap, dividerStyle: this.dividerStyle });
  }
  protected definition(): PatternElementDefinition<FormPatternOptions, ReturnType<typeof bindFormPattern>> {
    return {
      render: (options, authoredNodes) => {
        let form = authoredPatternRoot(authoredNodes, "form") as HTMLFormElement | undefined;
        if (!form) {
          form = this.host.ownerDocument.createElement("form");
          form.className = "form-pattern";
          form.append(...authoredNodes);
          this.host.replaceChildren(form);
        }
        form.classList.add("form-pattern");
        for (const [key, value] of Object.entries({ appearance: options.appearance, layout: options.layout, gap: options.gap, dividerStyle: options.dividerStyle })) {
          if (value !== undefined) form.setAttribute(`data-${key.replace(/[A-Z]/g, letter => `-${letter.toLowerCase()}`)}`, String(value));
        }
        return form;
      },
      mount: (root, options) => {
        const disposeAppearance = mountPatternAppearance(root, { appearance: options.appearance });
        const disposeForm = bindFormPattern(root as HTMLFormElement, options);
        return () => { disposeForm(); disposeAppearance(); };
      },
    };
  }
  async requestSubmit(submitter?: HTMLElement) {
    await this.getController();
    (this.runtime?.root as HTMLFormElement | undefined)?.requestSubmit(submitter);
  }
  async reset() { await this.getController(); (this.runtime?.root as HTMLFormElement | undefined)?.reset(); }
}
