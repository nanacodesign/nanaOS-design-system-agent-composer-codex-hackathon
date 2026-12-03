// Picks each recipe's Playground controls and templates by slug.

import {
  CUSTOM_PLAYGROUND_SOURCE_CONTRACTS,
  DEFAULT_PLAYGROUND_SOURCE_CONTRACT,
} from "../playground-source-contracts.mjs";
import { propDefinitions } from "../../lib/recipe-shared.mjs";
import {
  renderControlFieldset,
  renderRadioControl,
  renderPlaygroundModeControl,
  renderTextControl,
  renderNumberControl,
  renderNumberInputComponentControl,
  renderHiddenTextControl,
  renderBooleanControl,
  renderHiddenValueControl,
  playgroundDefaultProps,
  playgroundPropGroup,
  recipePropDefault,
} from "./controls.mjs";
import { renderPlaygroundPropGroups } from "../../../src/patterns/playground/playground.mjs";
import {
  buttonPlaygroundControls,
  buttonPlaygroundHtmlTemplate,
  buttonPlaygroundScssTemplate,
  buttonPlaygroundContractTemplate,
  chipPlaygroundControls,
  chipPlaygroundHtmlTemplate,
  chipPlaygroundScssTemplate,
  chipPlaygroundContractTemplate,
  tagPlaygroundControls,
  tagPlaygroundHtmlTemplate,
  tagPlaygroundContractTemplate,
} from "./buttons.mjs";
import {
  radioPlaygroundControls,
  radioPlaygroundHtmlTemplate,
  radioPlaygroundScssTemplate,
  radioPlaygroundContractTemplate,
  checkboxPlaygroundControls,
  checkboxPlaygroundHtmlTemplate,
  checkboxPlaygroundContractTemplate,
  switchPlaygroundControls,
  switchPlaygroundScssTemplate,
  switchPlaygroundContractTemplate,
  inputPlaygroundControls,
  inputPlaygroundHtmlTemplate,
  inputPlaygroundContractTemplate,
  comboboxPlaygroundControls,
  comboboxPlaygroundHtmlTemplate,
  comboboxPlaygroundContractTemplate,
  togglePlaygroundControls,
  togglePlaygroundHtmlTemplate,
  togglePlaygroundScssTemplate,
  togglePlaygroundContractTemplate,
  fieldFamilyPlaygroundConfig,
} from "./form-controls.mjs";
import {
  accordionPlaygroundControls,
  accordionPlaygroundHtmlTemplate,
  cardPlaygroundControls,
  cardPlaygroundHtmlTemplate,
  breadcrumbPlaygroundControls,
  breadcrumbPlaygroundHtmlTemplate,
  breadcrumbPlaygroundContractTemplate,
  listPlaygroundControls,
  tableOfContentsPlaygroundControls,
  tablePlaygroundControls,
  tablePlaygroundHtmlTemplate,
  tablePlaygroundContractTemplate,
  listPlaygroundHtmlTemplate,
} from "./collections.mjs";
import {
  drawerPlaygroundControls,
  drawerPlaygroundHtmlTemplate,
  tooltipPlaygroundControls,
  tooltipPlaygroundHtmlTemplate,
  tooltipPlaygroundContractTemplate,
  hoverCardPlaygroundControls,
  hoverCardPlaygroundHtmlTemplate,
  hoverCardPlaygroundContractTemplate,
} from "./overlays.mjs";
import {
  genericPlaygroundControls,
  genericPlaygroundHtmlTemplate,
  playgroundScssTemplate,
  playgroundContractTemplate,
} from "./generic.mjs";

function basePlaygroundConfig(recipe, defaultExample, recipes = []) {
  if (["field", "field-set"].includes(recipe.slug)) {
    return fieldFamilyPlaygroundConfig(recipe, defaultExample, recipes);
  }
  if (recipe.slug === "progress") {
    const defaults = recipe.playgroundDefaults;
    return {
      controls: [
        renderPlaygroundModeControl(recipe.playgroundModes, defaults.mode),
        renderControlFieldset("appearance", renderRadioControl("appearance", recipe.variants.appearance ?? ["neutral", "brand"], recipe.defaults.appearance ?? "neutral")),
        renderControlFieldset("value", renderNumberControl("value", defaults.value, { min: 0, max: 100, step: 1, ariaLabel: "Progress value" }), {
          infoNote: "Choose a percentage from 0 to 100.",
        }),
        renderHiddenTextControl(renderTextControl("label", defaults.label)),
        renderControlFieldset("show-value", renderBooleanControl("showValue", "show-value", true)),
        renderControlFieldset("circular", renderBooleanControl("circular", "circular", defaults.circular)),
        // The ring ignores width, so the choice shows only for the bar.
        renderControlFieldset(
          "width",
          renderRadioControl("width", recipe.variants.width, defaults.width ?? recipePropDefault(recipe, "width"), {
            defaultValue: recipePropDefault(recipe, "width"),
          }),
          { extraAttrs: `data-playground-visible-when="circular:false"${defaults.circular === true || defaults.circular === "true" ? " hidden" : ""}` },
        ),
        // The ring's diameter shows only for the ring.
        renderControlFieldset(
          "ring-size",
          renderRadioControl("ringSize", recipe.variants.ringSize, recipePropDefault(recipe, "ringSize"), {
            defaultValue: recipePropDefault(recipe, "ringSize"),
          }),
          { extraAttrs: `data-playground-visible-when="circular:true"${defaults.circular === true || defaults.circular === "true" ? "" : " hidden"}`, infoNote: "16 sits in a toolbar row with the value beside it; 40 stands over a picture being uploaded, with the value inside the ring." },
        ),
      ].join("\n\n"),
      html: recipe.playgroundStage.web,
      scss: `@use "src/components/progress/progress";\n${recipe.previewCss}`,
      json: '{ "component": "Progress", "example": "{{mode}}", "properties": { "appearance": "{{appearance}}", "value": "{{value}}", "label": "{{label}}", "show-value": "{{showValue}}", "circular": "{{circular}}"{{#circular}}, "ring-size": "{{ringSize}}"{{/circular}}{{#width}}, "width": "{{width}}"{{/width}} } }',
    };
  }

  if (recipe.slug === "pagination") {
    // pageSizeChoice (the recipe's capability key) adds the page-size Select:
    // on, the stage and the code carry page-size and page-sizes from the
    // Server paging example; off, its hidden values leave the state.
    const sample = recipe.examples.find((example) => example.id === "range-and-page-size")?.props ?? {};
    const capabilityProps = new Set(["pageSize", "pageSizes"]);
    const propsRecipe = {
      ...recipe,
      props: propDefinitions(recipe).map((prop) => (capabilityProps.has(prop.name) ? { ...prop, playgroundControl: false } : prop)),
    };
    return {
      controls: renderPlaygroundPropGroups([
        playgroundPropGroup("Pagination Props", "pagination-props", genericPlaygroundControls(propsRecipe, defaultExample)),
        playgroundPropGroup("Capabilities", "pagination-capabilities", [
          renderControlFieldset("pageSizeChoice", renderBooleanControl("pageSizeChoice", "pageSizeChoice", false), {
            infoNote: `Adds the page-size Select after the page links: page-sizes="${sample.pageSizes}" lists the choices and page-size="${sample.pageSize}" is the one shown. A choice fires pagination-change; the product loads the rows and sets page-size.`,
          }),
          `<div data-playground-visible-when="pageSizeChoice:true" hidden>${renderHiddenValueControl("pageSize", sample.pageSize)}${renderHiddenValueControl("pageSizes", sample.pageSizes)}</div>`,
        ]),
      ]),
      html: genericPlaygroundHtmlTemplate(recipe),
      scss: playgroundScssTemplate(recipe),
      json: playgroundContractTemplate(recipe),
    };
  }

  if (recipe.slug === "card-grid") {
    const defaults = playgroundDefaultProps(recipe, defaultExample);
    const items = recipe.playgroundStage.samples.match(/<n-card(?=[\s>])[\s\S]*?<\/n-card>/g);
    const cards = Array.from({ length: 100 }, (_, index) => {
      const flag = `cardCountAtLeast${index + 1}`;
      const item = items[index % items.length];
      return `{{#${flag}}}${item}{{/${flag}}}`;
    }).join("\n");
    return {
      controls: [
        renderControlFieldset(
          "Composition layout",
          renderRadioControl("compositionLayout", ["720", "1200", "1600", "2000", "full"], defaults.compositionLayout),
        ),
        renderControlFieldset(
          "Card count example",
          renderNumberInputComponentControl("cardCount", defaults.cardCount, {
            label: "Card count", min: 1, max: 100, step: 1, inputMode: "numeric", showLabel: false,
          }),
        ),
        genericPlaygroundControls(recipe, defaultExample),
      ].join("\n\n"),
    html: recipe.playgroundStage.web.replace("{{cards}}", cards),
      scss: playgroundScssTemplate(recipe),
      json: playgroundContractTemplate(recipe),
    };
  }
  if (recipe.slug === "button") {
    return {
      controls: buttonPlaygroundControls(recipe, defaultExample, recipes),
      html: buttonPlaygroundHtmlTemplate(),
      scss: buttonPlaygroundScssTemplate(),
      json: buttonPlaygroundContractTemplate(),
    };
  }

  if (recipe.slug === "drawer") {
    return {
      controls: drawerPlaygroundControls(recipe, defaultExample),
      html: drawerPlaygroundHtmlTemplate(),
      scss: playgroundScssTemplate(recipe),
      json: playgroundContractTemplate(recipe),
    };
  }

  if (recipe.slug === "hover-card") {
    return {
      controls: hoverCardPlaygroundControls(recipe, defaultExample),
      html: hoverCardPlaygroundHtmlTemplate(),
      scss: playgroundScssTemplate(recipe),
      json: hoverCardPlaygroundContractTemplate(),
    };
  }

  if (recipe.slug === "chip") {
    return {
      controls: chipPlaygroundControls(recipe, defaultExample, recipes),
      html: chipPlaygroundHtmlTemplate(),
      scss: chipPlaygroundScssTemplate(),
      json: chipPlaygroundContractTemplate(),
    };
  }

  if (recipe.slug === "accordion") {
    return {
      controls: accordionPlaygroundControls(recipe, defaultExample),
      html: accordionPlaygroundHtmlTemplate(),
      scss: playgroundScssTemplate(recipe),
      json: playgroundContractTemplate(recipe),
    };
  }

  if (recipe.slug === "switch") {
    return {
      controls: switchPlaygroundControls(),
      html: recipe.playgroundStage.web,
      scss: switchPlaygroundScssTemplate(),
      json: switchPlaygroundContractTemplate(),
    };
  }

  if (recipe.slug === "radio") {
    return {
      controls: radioPlaygroundControls(),
      html: radioPlaygroundHtmlTemplate(),
      scss: radioPlaygroundScssTemplate(),
      json: radioPlaygroundContractTemplate(),
    };
  }

  if (recipe.slug === "checkbox") {
    return {
      controls: checkboxPlaygroundControls(),
      html: checkboxPlaygroundHtmlTemplate(),
      scss: playgroundScssTemplate(recipe),
      json: checkboxPlaygroundContractTemplate(),
    };
  }

  if (recipe.slug === "input") {
    return {
      controls: inputPlaygroundControls(recipe, defaultExample),
      html: inputPlaygroundHtmlTemplate(),
      scss: playgroundScssTemplate(recipe),
      json: inputPlaygroundContractTemplate(),
    };
  }

  if (recipe.slug === "combobox") {
    return {
      controls: comboboxPlaygroundControls(recipe, defaultExample),
      html: comboboxPlaygroundHtmlTemplate(),
      scss: playgroundScssTemplate(recipe),
      json: comboboxPlaygroundContractTemplate(),
    };
  }

  if (recipe.slug === "card") {
    return {
      controls: cardPlaygroundControls(recipe),
      html: cardPlaygroundHtmlTemplate(),
      scss: playgroundScssTemplate(recipe),
      json: `{
  "component": "Card",
  "interactive": {{interactive}},
  "surface": "{{surface}}",
  "borderRadius": "{{borderRadius}}",
  "hoverEffects": "{{hoverEffects}}",
  "size": "{{size}}",
  "mediaPlacement": "{{mediaPlacement}}",
  "mediaRatio": "{{mediaRatio}}",
  "mediaBorder": "{{mediaBorder}}",
  "mediaSize": "{{mediaSize}}",
  "mediaTone": "{{mediaTone}}",
  "mediaPlayback": "{{mediaPlayback}}",
  "clickArea": "{{clickArea}}",
  "selected": {{selected}},
  "selectPlacement": "{{selectPlacement}}",
  "selectVisibility": "{{selectVisibility}}",
  "truncate": "{{truncate}}",
  "mediaLoading": {{mediaLoading}},
  "composition": { "slots": "{{slots}}" }
}`,
    };
  }

  if (recipe.slug === "breadcrumb") {
    return {
      controls: breadcrumbPlaygroundControls(recipe, defaultExample),
      html: breadcrumbPlaygroundHtmlTemplate(),
      scss: playgroundScssTemplate(recipe),
      json: breadcrumbPlaygroundContractTemplate(),
    };
  }

  if (recipe.slug === "table-of-contents") {
    return {
      controls: tableOfContentsPlaygroundControls(recipe, defaultExample),
      html: genericPlaygroundHtmlTemplate(recipe),
      scss: playgroundScssTemplate(recipe),
      json: `{
  "component": "Table of Contents",
  "properties": {
    "label": "{{label}}",
    "mode": "{{mode}}",
    "panel": "{{panel}}",
    "position": "{{position}}",
    "slots": "{{slots}}",
    "surface": "{{surface}}",
    "list-item-surface": "{{listItemSurface}}",
    "appearance": "{{appearance}}",
    "border-radius": "{{borderRadius}}",
    "size": "{{size}}",
    "animation": "{{animation}}"
  }
}`,
    };
  }

  if (recipe.slug === "table") {
    return {
      controls: tablePlaygroundControls(recipe, defaultExample),
      html: tablePlaygroundHtmlTemplate(),
      scss: playgroundScssTemplate(recipe),
      json: tablePlaygroundContractTemplate(),
    };
  }

  if (recipe.slug === "toggle") {
    return {
      controls: togglePlaygroundControls(recipe, defaultExample, recipes),
      html: togglePlaygroundHtmlTemplate(),
      scss: togglePlaygroundScssTemplate(),
      json: togglePlaygroundContractTemplate(),
    };
  }

  if (recipe.slug === "tag") {
    return {
      controls: tagPlaygroundControls(recipe, defaultExample),
      html: tagPlaygroundHtmlTemplate(),
      scss: playgroundScssTemplate(recipe),
      json: tagPlaygroundContractTemplate(),
    };
  }

  if (recipe.slug === "tooltip") {
    return {
      controls: tooltipPlaygroundControls(recipe, defaultExample),
      html: tooltipPlaygroundHtmlTemplate(),
      scss: playgroundScssTemplate(recipe),
      json: tooltipPlaygroundContractTemplate(),
    };
  }

  if (recipe.slug === "list") {
    return {
      controls: listPlaygroundControls(recipe, defaultExample),
      html: listPlaygroundHtmlTemplate(recipe),
      scss: playgroundScssTemplate(recipe),
      json: playgroundContractTemplate(recipe),
    };
  }

  return {
    controls: genericPlaygroundControls(recipe, defaultExample),
    html: genericPlaygroundHtmlTemplate(recipe),
    scss: playgroundScssTemplate(recipe),
    json: playgroundContractTemplate(recipe),
  };
}

function playgroundSourceContract(recipe) {
  return (
    CUSTOM_PLAYGROUND_SOURCE_CONTRACTS[recipe.slug] ?? {
      ...DEFAULT_PLAYGROUND_SOURCE_CONTRACT,
      source: recipe.source,
    }
  );
}

const CONTAINER_CAPABILITY_SOURCE = "src/capabilities/surface/container-style/_index.scss";

// Recipes that include the shared container capability publish its `surface`
// prop. Recipes with their own `surface` axis (Button, Card, Tabs, …) do not.
function hasContainerCapability(recipe) {
  return Object.values(recipe.capabilities?.surface ?? {}).some(
    (capability) => capability?.source === CONTAINER_CAPABILITY_SOURCE
  );
}

export function playgroundConfig(recipe, defaultExample, recipes = []) {
  const config = basePlaygroundConfig(recipe, defaultExample, recipes);
  if (hasContainerCapability(recipe) && Array.isArray(recipe.variants?.surface)) {
    const value = recipe.defaults.surface;
    if (!config.controls.includes('name="surface"') && !config.controls.includes('data-prop="surface"')) {
      config.controls = renderControlFieldset("surface", renderRadioControl("surface", recipe.variants.surface, value)) + "\n" + config.controls;
    }
    const tag = new RegExp(`<${recipe.tag}(?=[\\s>])`, "g");
    config.html = config.html.replace(tag, (match, offset, html) => {
      const end = html.indexOf(">", offset);
      return /\ssurface=/.test(html.slice(offset, end)) ? match : `${match} surface="{{surface}}"`;
    });
    if (!config.json.includes("{{surface}}")) {
      config.json = config.json.replace("{", '{\n  "surface": "{{surface}}",');
    }
  }

  return {
    ...config,
    sourceContract: playgroundSourceContract(recipe),
  };
}
