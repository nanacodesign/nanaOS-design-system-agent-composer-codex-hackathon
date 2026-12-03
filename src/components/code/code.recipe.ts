import { html, nothing, type PropertyValues } from "lit";
import { property, state } from "lit/decorators.js";
import { ifDefined } from "lit/directives/if-defined.js";
import { live } from "lit/directives/live.js";
import { ref } from "lit/directives/ref.js";
import { unsafeHTML } from "lit/directives/unsafe-html.js";
import { NanaosElement } from "../../capabilities/element/nanaos-element";
import { defineRecipe } from "../../capabilities/recipe";
import {
  installDismiss,
  type DismissHandle,
} from "../../capabilities/overlay/dismiss";
import { syncPanelDimension } from "../../capabilities/motion/panel-dimension";
import { confettiTransition } from "../../capabilities/motion/transitions/index.mjs";
import { highlightCode } from "./code-highlighter";
import { CODE_LANGUAGES } from "./code-languages";

const DEFAULT_LANGUAGES = CODE_LANGUAGES;

let codeIdCounter = 0;

export type CodeLanguageChangeDetail = {
  value: string;
};

export type CodeCopyDetail = {
  text: string;
  success: boolean;
};

export type CodeMode = "read" | "edit";
export type CodeActions = "copy" | "language-copy";
export type CodeCopyFeedback = "check" | "confetti";

const CODE_MODES: CodeMode[] = ["read", "edit"];
const CODE_ACTIONS: CodeActions[] = ["copy", "language-copy"];
const EDIT_PREVIEW_SOURCE =
  'const block = {&#10;  kind: "code",&#10;  layer: "patterns",&#10;};';
const EDIT_PREVIEW_HIGHLIGHT =
  '<span class="hljs-keyword">const</span> block = {&#10;  <span class="hljs-attr">kind</span>: <span class="hljs-string">"code"</span>,&#10;  <span class="hljs-attr">layer</span>: <span class="hljs-string">"patterns"</span>,&#10;};';
const COLLAPSIBLE_PREVIEW_SOURCE =
  'const output = {&#10;  name: "Code",&#10;  mode: "read",&#10;  lines: 15,&#10;  collapsible: true,&#10;  language: "JavaScript",&#10;  copy: true,&#10;  fallback: "View code",&#10;  theme: "semantic",&#10;  status: "ready",&#10;  owner: "nanaOS",&#10;  source: "recipe",&#10;  expanded: false,&#10;};';

const codeRecipe = defineRecipe({
  name: "Code",
  slug: "code",
  reconciliation: {
    signals: ["code-block", "codeblock", "syntax-highlight", "snippet"],
  },
  tag: "n-code",
  description:
    "Notion-style code surface with independent read/edit, copy/language-copy, and optional disclosure behavior; grammar-aware syntax color, copy feedback, responsive read-mode wrapping, and keyboard-accessible editing overflow.",
  version: "3.0.0",
  source: "src/components/code/code.recipe.ts",
  summary:
    "Recipe-backed Code component with independent read/edit, copy/language-copy, and optional disclosure behavior. Read mode starts any collapsible source behind a native View code button; edit mode remains a syntax-colored native textarea. Code owns Mono Typography, surface, an always-on a10 hairline border, symmetric Notion-style content padding, an overlaid hover/focus action toolbar, an optional searchable language listbox, lazy grammar-aware syntax highlighting, clipboard action, and copy announcement.",
  props: [
    {
      name: "mode",
      type: ["read", "edit"],
      default: "read",
      description:
        "Surface behavior. read renders a semantic pre/code pair; edit renders a native textarea inside the same Code shell.",
    },
    {
      name: "actions",
      type: ["copy", "language-copy"],
      default: "copy",
      description:
        "Toolbar composition. copy renders only the icon-only copy action; language-copy prepends the language trigger and divider.",
    },
    {
      name: "copyFeedback",
      type: ["check", "confetti"],
      default: "check",
      description:
        "Copy success feedback. check turns the copy icon into a check; confetti also shows the copied label beside it and bursts spectrum confetti from the action through the shared transitions library.",
    },
    {
      name: "collapsible",
      type: "boolean",
      default: false,
      description:
        "When collapsible=true in read mode, source starts collapsed behind View code regardless of source line count; edit mode never collapses.",
    },
    {
      name: "label",
      type: "string",
      default: "Code block",
      description: "Accessible label for the active read or edit surface.",
    },
    {
      name: "language",
      type: "string",
      default: "JavaScript",
      description:
        "Selected language label. Reflected to the host and internal code element and updated by the language picker.",
    },
    {
      name: "open",
      type: "boolean",
      default: false,
      description: "Whether the language picker is open.",
    },
    {
      name: "placeholder",
      type: "string",
      default: "",
      description: "Placeholder for the language filter input.",
    },
    {
      name: "copyLabel",
      type: "string",
      default: "Copy code",
      description: "Accessible label for the copy action.",
    },
    {
      name: "copiedLabel",
      type: "string",
      default: "Copied",
      description: "Accessible copy-success announcement.",
    },
    {
      name: "expandLabel",
      type: "string",
      default: "View code",
      description: "Visible label for the collapsed source disclosure button.",
    },
    {
      name: "collapseLabel",
      type: "string",
      default: "Collapse code",
      description: "Visible label for the expanded long-code disclosure button.",
    },
  ],
  variants: {
    mode: ["read", "edit"],
    actions: ["copy", "language-copy"],
    copyFeedback: ["check", "confetti"],
  },
  defaults: {
    mode: "read",
    actions: "copy",
    copyFeedback: "check",
    collapsible: "false",
    label: "Code block",
    language: "JavaScript",
    open: "false",
    placeholder: "",
    copyLabel: "Copy code",
    copiedLabel: "Copied",
    expandLabel: "View code",
    collapseLabel: "Collapse code",
  },
  playgroundStage: {
    web: '<n-code mode="{{mode}}" actions="{{actions}}" copy-feedback="{{copyFeedback}}"{{#collapsible}} collapsible{{/collapsible}} language="{{language}}">const block = {&#10;  kind: "code",&#10;  layer: "patterns",&#10;  behavior: {&#10;    collapsible: true,&#10;    visibleLines: 5,&#10;  },&#10;};</n-code>',
  },
  previewGroupOrder: [
    "Combinations",
    "Collapsible",
    "States",
    "Wrapping",
    "Before its script",
  ],
  previewGroupNotes: {
    "Before its script":
      "The frames hold only nanaos.css and the n-code markup, so the element is never defined there: the source reads as Mono 14 in the block's frame, and the collapsible block keeps its collapsed height and scrolls. Below them the same two blocks wait through defer-hydration; Run the script renders them and prints each block's height before and after.",
    Collapsible:
      "In read mode, View code appears whenever collapsible=true; edit mode never collapses.",
  },
  previewCss: `
.preview-table {
  overflow: visible;
}

.playground__stage:has(> .recipe-playground-preview) {
  grid-template-columns: minmax(var(--dimension-0), 1fr);
}

.recipe-playground-preview {
  justify-self: stretch;
  width: auto;
  max-width: var(--container-full);
  min-width: var(--container-full);
  inline-size: auto;
  max-inline-size: var(--container-full);
  min-inline-size: var(--container-full);
}

.recipe-playground-preview > n-code {
  inline-size: var(--container-full);
  max-inline-size: var(--container-full);
}

.code-before-script {
  display: grid;
  gap: var(--spacing-16);
  justify-items: start;
  inline-size: var(--container-full);
}

.code-before-script > n-code {
  inline-size: var(--container-full);
}

.data-table__preview-items:has(.code[data-open]),
.data-table__preview-items:has(.code[data-open]) {
  align-items: flex-start;
  min-block-size: var(--container-520);
}
  `,
  slots: [
    {
      name: "default",
      description:
        "Plain source text that seeds both modes. read renders grammar-highlighted code; edit layers the same highlighting behind a native textarea and copy uses the textarea's current value.",
      className: "code__source",
      element: "span",
    },
  ],
  tokens: {
    "collapsed-block-size": "calc(5lh + var(--spacing-36))",
  },
  states: [
    "resting",
    "read",
    "edit",
    "highlighted",
    "hover",
    "focus-visible",
    "collapsible",
    "collapsed",
    "expanded",
    "open",
    "filtered",
    "copied",
  ],
  markup: {
    compositionTrees: [
      {
        name: "Read mode",
        description:
          "Semantic read surface with an overlaid toolbar that always includes copy.",
        lines: [
          "Code[data-surface][data-mode='read'][data-actions]",
          "├─ pre.code__scroll",
          "│  └─ code.code__content",
          "└─ div.code__toolbar",
          "   ├─ button.code__language-trigger (language-copy only)",
          "   └─ button.code__copy",
        ],
      },
      {
        name: "Edit mode",
        description:
          "Native textarea over an aria-hidden syntax mirror inside the same shell and toolbar composition.",
        lines: [
          "Code[data-surface][data-mode='edit'][data-actions]",
          "├─ div.code__edit-surface",
          "│  ├─ pre.code__edit-highlight[aria-hidden='true']",
          "│  └─ textarea.code__editor",
          "└─ div.code__toolbar",
          "   ├─ button.code__language-trigger (language-copy only)",
          "   └─ button.code__copy",
        ],
      },
      {
        name: "Collapsible read mode",
        description:
          "Read-mode source starts collapsed and can reveal its full content from a local disclosure button.",
        lines: [
          "Code[data-surface][data-mode='read'][data-collapsible]",
          "├─ div.code__collapse-panel[id]",
          "│  └─ pre.code__scroll",
          "│     └─ code.code__content",
          "├─ div.code__collapse-actions",
          "│  └─ button.code__collapse-trigger[aria-expanded][aria-controls]",
          "└─ div.code__toolbar",
        ],
      },
    ],
  },
  capabilities: {
    interaction: {
      nativeControl:
        "pre scroll container in read mode, textarea in edit mode, copy button, optional long-code disclosure button, and optional language trigger and search input",
      roles: ["combobox", "listbox", "option", "status"],
      keyboard: [
        "Enter",
        "Space",
        "ArrowDown",
        "ArrowUp",
        "Home",
        "End",
        "Escape",
      ],
      events: ["code-language-change", "code-copy"],
      stateSync: [
        "data-mode",
        "data-actions",
        "data-open",
        "data-copied",
        "data-copy-feedback",
        "data-highlighted",
        "data-collapsible",
        "data-expanded",
        "aria-expanded",
        "aria-activedescendant",
        "aria-selected",
      ],
    },
    motion: {
      enter: {
        hook: "panel-dimension",
        semantic: "panel-expand-500",
        dimension: "height",
      },
      exit: {
        hook: "panel-dimension",
        semantic: "panel-collapse-500",
        dimension: "height",
      },
      reducedMotion: "instant",
    },
    overlay: {
      portal: "self",
      positioning: {
        strategy: "absolute",
        anchor: "trigger",
        placement: "bottom-start",
        matchWidth: false,
      },
      initialFocus: "first-tabbable",
      returnFocus: true,
      dismiss: { escapeKey: true, outsidePress: true },
      modal: false,
    },
  },
  accessibility: {
    ariaRequirements: [
      "read mode renders a keyboard-reachable pre/code pair with tabindex='0'. The pre has role='group', so its label is announced when it takes the focus and the block adds no landmark to the page.",
      "edit mode renders a native textarea with the same accessible label and preserves authored whitespace; its syntax mirror is aria-hidden.",
      "The active read or edit surface always has an accessible label.",
      "When collapsible=true in read mode, the View code button exposes aria-expanded and aria-controls for the disclosure panel; the collapsed pre leaves tab order until expanded.",
      "The language trigger exists only when actions='language-copy' and exposes aria-haspopup='listbox', aria-expanded, and aria-controls while open.",
      "The search input uses role='combobox', aria-autocomplete='list', and aria-activedescendant for the highlighted option.",
      "Language rows use role='option' with aria-selected, while focus remains on the search input.",
      "Escape and outside press close the language picker and keyboard dismissal returns focus to the trigger.",
      "Copy success is announced through a polite status region and represented by a temporary check icon. copy-feedback='confetti' adds the visible copied label (aria-hidden; the status region carries the announcement) and a decorative confetti burst that reduced motion skips.",
      "Hover-only chrome remains reachable: focus-within and non-hover input devices reveal the action toolbar.",
      "The action toolbar has role='group' and the label 'Code actions', so its name is announced when the focus enters it. Its buttons stay separate Tab stops.",
    ],
    minTargetSize: "{target-size.semantic.32}",
    requiresFocusVisible: true,
    keyboard: {
      "pre.Arrow keys":
        "Scroll overflowing code in the corresponding direction.",
      "collapse trigger.Enter":
        "Expand or collapse long code instantly without spatial motion.",
      "collapse trigger.Space":
        "Expand or collapse long code instantly without spatial motion.",
      "language trigger.Enter":
        "Open the language picker and focus its search input.",
      "language trigger.Space":
        "Open the language picker and focus its search input.",
      "search.ArrowDown":
        "Move the active descendant to the next filtered language.",
      "search.ArrowUp":
        "Move the active descendant to the previous filtered language.",
      "search.Home": "Move to the first filtered language.",
      "search.End": "Move to the last filtered language.",
      "search.Enter": "Select the highlighted language and close the picker.",
      "search.Escape":
        "Close the picker and return focus to the language trigger.",
    },
  },
  semantics: {
    root: {
      element: "div",
      class: "code",
      requiredAttributes: ["data-mode", "data-actions"],
      requiredChildren: [".code__toolbar"],
    },
    readSurface: {
      element: "pre",
      class: "code__scroll",
      requiredAttributes: ["role='group'", "tabindex", "aria-label"],
      requiredChildren: [".code__content"],
    },
    collapsePanel: {
      element: "div",
      class: "code__collapse-panel",
      requiredAttributes: ["id"],
      requiredChildren: [".code__scroll"],
    },
    collapseTrigger: {
      element: "button",
      class: "code__collapse-trigger",
      requiredAttributes: ["type", "aria-expanded", "aria-controls"],
    },
    content: {
      element: "code",
      class: "code__content",
      requiredAttributes: ["data-language"],
    },
    editSurface: {
      element: "div",
      class: "code__edit-surface",
      requiredChildren: [".code__edit-highlight", ".code__editor"],
    },
    editMirror: {
      element: "pre",
      class: "code__edit-highlight",
      requiredAttributes: ["aria-hidden='true'", "data-language"],
      requiredChildren: [".code__content"],
    },
    editControl: {
      element: "textarea",
      class: "code__editor",
      requiredAttributes: ["aria-label", "data-language"],
    },
    toolbar: {
      element: "div",
      class: "code__toolbar",
      requiredAttributes: ["role='group'", "aria-label='Code actions'"],
    },
    languagePicker: {
      element: "div",
      class: "code__language-popup",
      requiredChildren: [".code__language-search", ".code__language-listbox"],
    },
  },
  constraints: [
    "Code owns its Mono Typography, surface, border, radius, padding, responsive read-mode wrapping, toolbar, picker, and focus treatment. Its neutral host counts once before and after rendering; the rendered data-surface root paints the same automatic rung in OS or explicit themes. Use inherited data-surface-levels=\"off|auto\" to choose opaque baseline paint or automatic levels. Composing patterns configure it only through public props and events.",
    "mode and actions are independent axes. Every read/edit × copy/language-copy combination is supported; read + copy is the default.",
    "read mode uses a native pre/code pair and wraps long or unbroken content at narrow inline sizes. edit mode keeps a native textarea as the only interactive control and layers an aria-hidden syntax mirror behind it.",
    "collapsible=false is the default. When collapsible=true, read-mode source starts collapsed regardless of source line count; a native disclosure button expands or collapses the measured panel. Edit mode is never collapsed.",
    "The toolbar remains an absolute overlay and never reserves content space. Read and edit surfaces keep equal block-start and block-end padding, matching Notion's symmetric code-block inset.",
    "The language trigger and divider render only for actions='language-copy'. Copy always renders as an icon-only Button action.",
    "copy-feedback='check' is the default. copy-feedback='confetti' is for a rare, celebrated copy, such as a generated prompt or a Playground's code: it fires only after a successful clipboard write, never on press.",
    "actions='copy' keeps its chrome-less copy icon visible at rest; actions='language-copy' retains a flat grouped toolbar surface without a shadow and follows hover/focus visibility.",
    "Code always draws the 1px --border-a10 hairline around its surface, so the block keeps its shape where its automatic rung matches the page tone. There is no border prop.",
    "Keep authored whitespace meaningful; do not use Code for prose or inline technical terms.",
    "Before the element renders (not defined yet, or waiting through defer-hydration), the authored source shows as the read surface would: the same 1px a10 frame, 36/24 padding, Mono 14 type and pre-wrap whitespace on the host's surface rung; an edit block keeps its lines unwrapped and a collapsible block takes its collapsed height and scrolls. Rendering changes no block's size.",
    "Code maps grammar token classes to the shared foreground syntax semantics; it never references primitive color tokens.",
    "The highlighter grammar registry loads on demand as one deferred module for both modes. Unsupported or failed grammars render safe plain text without guessing another language.",
    "Every default picker label resolves to an upstream or nanaOS grammar. Custom language labels without a registered mapping use the plain-text fallback.",
    "Clipboard output comes from the plain source in read mode and the textarea's current value in edit mode, never generated highlight markup.",
    "The language popup stays absolutely positioned inside the Code host so standalone and framed previews contain the interaction.",
    "Toolbar icon actions reuse Button classes and render registered Material Symbols through .icon.",
    "Code uses semantic tokens directly except for --code-collapsed-block-size, a component-specific composite that expresses five visible line boxes plus Code's block-start padding.",
  ],
  events: [
    {
      name: "code-language-change",
      detail: "{ value: string }",
      description: "Fires after the user chooses a language from the picker.",
    },
    {
      name: "code-copy",
      detail: "{ text: string; success: boolean }",
      description: "Fires after a clipboard copy attempt.",
    },
  ],
  packageTypes: [
    "CodeMode",
    "CodeActions",
    "CodeCopyFeedback",
    "CodeLanguageChangeDetail",
    "CodeCopyDetail",
  ],
  examples: [
    {
      id: "default",
      title: "Read + copy",
      previewLabel: "*mode=read · actions=copy",
      group: "Combinations",
      props: {
        mode: "read",
        actions: "copy",
        language: "JavaScript",
      },
      html: '<div class="code" data-surface data-mode="read" data-actions="copy" data-language="JavaScript"><pre class="code__scroll" role="group" tabindex="0" aria-label="Code block"><code class="code__content" data-language="JavaScript">const block = {&#10;  kind: "code",&#10;  layer: "patterns",&#10;};</code></pre><div class="code__toolbar" role="group" aria-label="Code actions"><button class="button button--transparent button--16 button--round button--icon-only code__copy" type="button" aria-label="Copy code"><span class="button__icon" aria-hidden="true"><span class="icon icon--symbol">content_copy</span></span></button></div></div>',
      webComponentHtml:
        '<n-code language="JavaScript">const block = {&#10;  kind: "code",&#10;  layer: "patterns",&#10;};</n-code>',
    },
    {
      id: "read-language-copy",
      title: "Read + language and copy",
      previewLabel: "mode=read · actions=language-copy",
      group: "Combinations",
      props: {
        mode: "read",
        actions: "language-copy",
        language: "JavaScript",
      },
      html: '<div class="code" data-surface data-mode="read" data-actions="language-copy" data-language="JavaScript"><pre class="code__scroll" role="group" tabindex="0" aria-label="Code block"><code class="code__content" data-language="JavaScript">const block = {&#10;  kind: "code",&#10;  layer: "patterns",&#10;};</code></pre><div class="code__toolbar" role="group" aria-label="Code actions"><button class="button button--transparent button--14 button--rectangle button--icon-end code__language-trigger" type="button" aria-haspopup="listbox" aria-expanded="false"><span class="button__label">JavaScript</span><span class="button__icon" aria-hidden="true"><span class="icon icon--symbol code__language-indicator">chevron_right</span></span></button><span class="code__toolbar-divider" aria-hidden="true"></span><button class="button button--transparent button--16 button--round button--icon-only code__copy" type="button" aria-label="Copy code"><span class="button__icon" aria-hidden="true"><span class="icon icon--symbol">content_copy</span></span></button></div></div>',
      webComponentHtml:
        '<n-code actions="language-copy" language="JavaScript">const block = {&#10;  kind: "code",&#10;  layer: "patterns",&#10;};</n-code>',
    },
    {
      id: "edit-copy",
      title: "Edit + copy",
      previewLabel: "mode=edit · actions=copy",
      group: "Combinations",
      props: { mode: "edit", actions: "copy", language: "JavaScript" },
      html: `<div class="code" data-surface data-mode="edit" data-actions="copy" data-language="JavaScript"><div class="code__edit-surface"><pre class="code__edit-highlight" data-language="JavaScript" data-highlight-language="javascript" aria-hidden="true"><code class="code__content" data-language="JavaScript"><span class="code__highlight">${EDIT_PREVIEW_HIGHLIGHT}</span></code></pre><textarea class="code__editor" data-language="JavaScript" aria-label="Code block" rows="4" wrap="off" spellcheck="false" autocorrect="off" autocapitalize="off">${EDIT_PREVIEW_SOURCE}</textarea></div><div class="code__toolbar" role="group" aria-label="Code actions"><button class="button button--transparent button--16 button--round button--icon-only code__copy" type="button" aria-label="Copy code"><span class="button__icon" aria-hidden="true"><span class="icon icon--symbol">content_copy</span></span></button></div></div>`,
      webComponentHtml:
        '<n-code mode="edit" language="JavaScript">const block = {&#10;  kind: "code",&#10;  layer: "patterns",&#10;};</n-code>',
    },
    {
      id: "edit-language-copy",
      title: "Edit + language and copy",
      previewLabel: "mode=edit · actions=language-copy",
      group: "Combinations",
      props: {
        mode: "edit",
        actions: "language-copy",
        language: "JavaScript",
      },
      html: `<div class="code" data-surface data-mode="edit" data-actions="language-copy" data-language="JavaScript"><div class="code__edit-surface"><pre class="code__edit-highlight" data-language="JavaScript" data-highlight-language="javascript" aria-hidden="true"><code class="code__content" data-language="JavaScript"><span class="code__highlight">${EDIT_PREVIEW_HIGHLIGHT}</span></code></pre><textarea class="code__editor" data-language="JavaScript" aria-label="Code block" rows="4" wrap="off" spellcheck="false" autocorrect="off" autocapitalize="off">${EDIT_PREVIEW_SOURCE}</textarea></div><div class="code__toolbar" role="group" aria-label="Code actions"><button class="button button--transparent button--14 button--rectangle button--icon-end code__language-trigger" type="button" aria-haspopup="listbox" aria-expanded="false"><span class="button__label">JavaScript</span><span class="button__icon" aria-hidden="true"><span class="icon icon--symbol code__language-indicator">chevron_right</span></span></button><span class="code__toolbar-divider" aria-hidden="true"></span><button class="button button--transparent button--16 button--round button--icon-only code__copy" type="button" aria-label="Copy code"><span class="button__icon" aria-hidden="true"><span class="icon icon--symbol">content_copy</span></span></button></div></div>`,
      webComponentHtml:
        '<n-code mode="edit" actions="language-copy" language="JavaScript">const block = {&#10;  kind: "code",&#10;  layer: "patterns",&#10;};</n-code>',
    },
    {
      id: "open",
      title: "Language picker open",
      previewLabel: "open",
      group: "States",
      props: {
        mode: "read",
        actions: "language-copy",
        language: "Makefile",
        open: "true",
      },
      html: '<div class="code" data-surface data-mode="read" data-actions="language-copy" data-language="Makefile" data-open><pre class="code__scroll" role="group" tabindex="0" aria-label="Code block"><code class="code__content" data-language="Makefile">const block = {&#10;  kind: "code",&#10;  layer: "patterns",&#10;};</code></pre><div class="code__toolbar" role="group" aria-label="Code actions"><button class="button button--transparent button--14 button--rectangle button--icon-end code__language-trigger" type="button" aria-haspopup="listbox" aria-expanded="true" data-popup-open><span class="button__label">Makefile</span><span class="button__icon" aria-hidden="true"><span class="icon icon--symbol code__language-indicator">chevron_right</span></span></button><span class="code__toolbar-divider" aria-hidden="true"></span><button class="button button--transparent button--16 button--round button--icon-only code__copy" type="button" aria-label="Copy code"><span class="button__icon" aria-hidden="true"><span class="icon icon--symbol">content_copy</span></span></button></div><div class="code__language-positioner" data-open><div class="code__language-popup"><input class="input code__language-search" data-size="14" type="search" role="combobox" aria-label="Search languages" aria-autocomplete="list" aria-expanded="true" placeholder="Search for a language…"><div class="code__language-listbox" role="listbox" aria-label="Code language"><button class="code__language-option" type="button" role="option" aria-selected="false">JSON</button><button class="code__language-option" type="button" role="option" aria-selected="false">Julia</button><button class="code__language-option" type="button" role="option" aria-selected="true" data-selected data-highlighted>Makefile<span class="icon icon--symbol code__language-check" aria-hidden="true">check</span></button><button class="code__language-option" type="button" role="option" aria-selected="false">Markdown</button></div></div></div></div>',
      webComponentHtml:
        '<n-code actions="language-copy" language="Makefile" open>const block = {&#10;  kind: "code",&#10;  layer: "patterns",&#10;};</n-code>',
    },
    {
      id: "collapsible",
      title: "View code",
      previewLabel: "collapsible=true",
      previewCustomElement: true,
      group: "Collapsible",
      props: {
        mode: "read",
        actions: "copy",
        collapsible: "true",
        language: "JavaScript",
      },
      html: `<div class="code" data-surface data-mode="read" data-actions="copy" data-collapsible data-language="JavaScript"><div class="code__collapse-panel" id="code-collapse-preview"><pre class="code__scroll" role="group" tabindex="-1" aria-label="Code block"><code class="code__content" data-language="JavaScript">${COLLAPSIBLE_PREVIEW_SOURCE}</code></pre></div><div class="code__collapse-actions"><button class="button button--outlined button--14 button--round code__collapse-trigger" type="button" aria-expanded="false" aria-controls="code-collapse-preview"><span class="button__label">View code</span></button></div><div class="code__toolbar" role="group" aria-label="Code actions"><button class="button button--transparent button--16 button--round button--icon-only code__copy" type="button" aria-label="Copy code"><span class="button__icon" aria-hidden="true"><span class="icon icon--symbol">content_copy</span></span></button></div></div>`,
      webComponentHtml:
        `<n-code collapsible language="JavaScript">${COLLAPSIBLE_PREVIEW_SOURCE}</n-code>`,
    },
    {
      id: "before-script",
      title: "Before its script",
      previewLabel: "not defined, then rendered",
      group: "Before its script",
      props: { mode: "read", actions: "copy", language: "JavaScript" },
      html: '<n-code language="JavaScript">const block = {&#10;  kind: "code",&#10;  layer: "patterns",&#10;};</n-code><n-code language="JavaScript" collapsible>import "nanaos/web-components/n-code";&#10;&#10;const blocks = [&#10;  { kind: "heading", text: "Release notes" },&#10;  { kind: "body", text: "Code reads before its script." },&#10;  { kind: "code", language: "JavaScript" },&#10;  { kind: "divider" },&#10;  { kind: "body", text: "Nothing moves when it renders." },&#10;];&#10;&#10;export default blocks;</n-code>',
      webComponentHtml: '<div class="no-script-frames"><iframe class="no-script-frame" data-block-size="480" title="Code before its script, Light" srcdoc="&lt;!doctype html&gt;&lt;html lang=&quot;en&quot; data-theme=&quot;light&quot;&gt;&lt;head&gt;&lt;meta charset=&quot;utf-8&quot;&gt;&lt;title&gt;Code before its script, Light&lt;/title&gt;&lt;link rel=&quot;stylesheet&quot; href=&quot;../../generated/dist/nanaos.css&quot;&gt;&lt;style&gt;body{display:grid;gap:var(--spacing-16);margin:0;padding:var(--spacing-24)}&lt;/style&gt;&lt;/head&gt;&lt;body&gt;&lt;n-code language=&quot;JavaScript&quot;&gt;const block = {&amp;#10;  kind: &quot;code&quot;,&amp;#10;  layer: &quot;patterns&quot;,&amp;#10;};&lt;/n-code&gt;&lt;n-code language=&quot;JavaScript&quot; collapsible&gt;import &quot;nanaos/web-components/n-code&quot;;&amp;#10;&amp;#10;const blocks = [&amp;#10;  { kind: &quot;heading&quot;, text: &quot;Release notes&quot; },&amp;#10;  { kind: &quot;body&quot;, text: &quot;Code reads before its script.&quot; },&amp;#10;  { kind: &quot;code&quot;, language: &quot;JavaScript&quot; },&amp;#10;  { kind: &quot;divider&quot; },&amp;#10;  { kind: &quot;body&quot;, text: &quot;Nothing moves when it renders.&quot; },&amp;#10;];&amp;#10;&amp;#10;export default blocks;&lt;/n-code&gt;&lt;/body&gt;&lt;/html&gt;"></iframe><iframe class="no-script-frame" data-block-size="480" title="Code before its script, Dark" srcdoc="&lt;!doctype html&gt;&lt;html lang=&quot;en&quot; data-theme=&quot;dark&quot;&gt;&lt;head&gt;&lt;meta charset=&quot;utf-8&quot;&gt;&lt;title&gt;Code before its script, Dark&lt;/title&gt;&lt;link rel=&quot;stylesheet&quot; href=&quot;../../generated/dist/nanaos.css&quot;&gt;&lt;style&gt;body{display:grid;gap:var(--spacing-16);margin:0;padding:var(--spacing-24)}&lt;/style&gt;&lt;/head&gt;&lt;body&gt;&lt;n-code language=&quot;JavaScript&quot;&gt;const block = {&amp;#10;  kind: &quot;code&quot;,&amp;#10;  layer: &quot;patterns&quot;,&amp;#10;};&lt;/n-code&gt;&lt;n-code language=&quot;JavaScript&quot; collapsible&gt;import &quot;nanaos/web-components/n-code&quot;;&amp;#10;&amp;#10;const blocks = [&amp;#10;  { kind: &quot;heading&quot;, text: &quot;Release notes&quot; },&amp;#10;  { kind: &quot;body&quot;, text: &quot;Code reads before its script.&quot; },&amp;#10;  { kind: &quot;code&quot;, language: &quot;JavaScript&quot; },&amp;#10;  { kind: &quot;divider&quot; },&amp;#10;  { kind: &quot;body&quot;, text: &quot;Nothing moves when it renders.&quot; },&amp;#10;];&amp;#10;&amp;#10;export default blocks;&lt;/n-code&gt;&lt;/body&gt;&lt;/html&gt;"></iframe></div><div class="code-before-script" data-code-demo="before-script"><n-code language="JavaScript" defer-hydration>const block = {&#10;  kind: "code",&#10;  layer: "patterns",&#10;};</n-code><n-code language="JavaScript" collapsible defer-hydration>import "nanaos/web-components/n-code";&#10;&#10;const blocks = [&#10;  { kind: "heading", text: "Release notes" },&#10;  { kind: "body", text: "Code reads before its script." },&#10;  { kind: "code", language: "JavaScript" },&#10;  { kind: "divider" },&#10;  { kind: "body", text: "Nothing moves when it renders." },&#10;];&#10;&#10;export default blocks;</n-code><n-button surface="outlined" size="14" label="Run the script" data-code-demo-upgrade></n-button></div>',
    },
    {
      id: "wrapping",
      title: "Responsive wrapping",
      previewLabel: "Long line wraps",
      group: "Wrapping",
      props: {
        mode: "read",
        actions: "copy",
        language: "TypeScript",
        label: "Long code line",
      },
      html: '<div class="code" data-surface data-mode="read" data-actions="copy" data-language="TypeScript"><pre class="code__scroll" role="group" tabindex="0" aria-label="Long code line"><code class="code__content" data-language="TypeScript">const componentContract = "Code wraps this intentionally long line at narrow widths so every character remains visible.";</code></pre><div class="code__toolbar" role="group" aria-label="Code actions"><button class="button button--transparent button--16 button--round button--icon-only code__copy" type="button" aria-label="Copy code"><span class="button__icon" aria-hidden="true"><span class="icon icon--symbol">content_copy</span></span></button></div></div>',
      webComponentHtml:
        '<n-code language="TypeScript" label="Long code line">const componentContract = "Code wraps this intentionally long line at narrow widths so every character remains visible.";</n-code>',
    },
  ],
});

export class NCode extends NanaosElement {
  static readonly tag = "n-code";

  @property({ reflect: true }) mode: CodeMode = "read";
  @property({ reflect: true }) actions: CodeActions = "copy";
  @property({ attribute: "copy-feedback", reflect: true }) copyFeedback: CodeCopyFeedback = "check";
  @property({ type: Boolean, reflect: true }) collapsible = false;
  @property() label = codeRecipe.defaults.label;
  @property({ reflect: true }) language =
    codeRecipe.defaults.language;
  @property({ type: Boolean, reflect: true }) open = false;
  @property() placeholder = codeRecipe.defaults.placeholder;
  @property({ attribute: "copy-label" }) copyLabel = codeRecipe.defaults.copyLabel;
  @property({ attribute: "copied-label" }) copiedLabel =
    codeRecipe.defaults.copiedLabel;
  @property({ attribute: "expand-label" }) expandLabel =
    codeRecipe.defaults.expandLabel;
  @property({ attribute: "collapse-label" }) collapseLabel =
    codeRecipe.defaults.collapseLabel;

  @state() private query = "";
  @state() private highlightedIndex = 0;
  @state() private copied = false;
  @state() private expanded = false;
  @state() private sourceText = "";
  @state() private highlightedMarkup: string | null = null;
  @state() private highlightedLanguage = "plaintext";

  private readonly instanceId = ++codeIdCounter;
  private readonly listboxId = `n-code-language-listbox-${this.instanceId}`;
  private readonly searchId = `n-code-language-search-${this.instanceId}`;
  private dismissHandle: DismissHandle | null = null;
  private triggerElement: HTMLButtonElement | null = null;
  private searchElement: HTMLInputElement | null = null;
  private sourceElement: HTMLElement | null = null;
  private highlightElement: HTMLElement | null = null;
  private readSurfaceElement: HTMLPreElement | null = null;
  private collapsePanelElement: HTMLElement | null = null;
  private editHighlightElement: HTMLPreElement | null = null;
  private editorElement: HTMLTextAreaElement | null = null;
  private collapseResizeObserver: ResizeObserver | null = null;
  private observedReadSurface: HTMLPreElement | null = null;
  private highlightRequestId = 0;
  private highlightRequestKey = "";
  private copyFeedbackTimer: ReturnType<typeof setTimeout> | null = null;
  private keyboardResetFrame: number | null = null;

  // Stable ref callbacks: Lit unsets a callback ref only while it still holds
  // the element being removed, so a replaced element never clears its successor.
  private readonly refTrigger = (element?: Element): void => {
    this.triggerElement = (element as HTMLButtonElement | undefined) ?? null;
  };
  private readonly refSearch = (element?: Element): void => {
    this.searchElement = (element as HTMLInputElement | undefined) ?? null;
  };
  private readonly refSource = (element?: Element): void => {
    this.sourceElement = (element as HTMLElement | undefined) ?? null;
  };
  private readonly refHighlight = (element?: Element): void => {
    this.highlightElement = (element as HTMLElement | undefined) ?? null;
  };
  private readonly refReadSurface = (element?: Element): void => {
    this.readSurfaceElement = (element as HTMLPreElement | undefined) ?? null;
  };
  private readonly refCollapsePanel = (element?: Element): void => {
    this.collapsePanelElement = (element as HTMLElement | undefined) ?? null;
  };
  private readonly refEditHighlight = (element?: Element): void => {
    this.editHighlightElement = (element as HTMLPreElement | undefined) ?? null;
  };
  private readonly refEditor = (element?: Element): void => {
    this.editorElement = (element as HTMLTextAreaElement | undefined) ?? null;
  };

  protected override willUpdate(changed: PropertyValues<this>): void {
    if (!this.hasUpdated) {
      this.sourceText = this.host.textContent ?? "";
      if (this.open && this.normalizeActions() !== "language-copy") {
        this.open = false;
      }
      return;
    }
    // Watchers run in this order on each update. Actions runs
    // first so the picker it closes reaches the open watcher in this pass.
    if (changed.has("actions")) this.handleActionsChange();
    if (changed.has("open")) this.handleOpenChange();
    if (changed.has("language")) this.handleLanguageChange();
    if (changed.has("mode")) this.handleModeChange();
    if (changed.has("collapsible")) this.handleCollapsibleChange();
  }

  protected override firstUpdated(_changed: PropertyValues<this>): void {
    this.syncDismiss();
    if (this.open) this.scrollActiveOption();
    this.syncSourceFromSlot();
  }

  protected override updated(changed: PropertyValues<this>): void {
    super.updated(changed);
    this.syncEditorScroll();
    this.syncCollapsePanel();
  }

  override disconnectedCallback(): void {
    super.disconnectedCallback();
    this.highlightRequestId += 1;
    this.dismissHandle?.release();
    this.dismissHandle = null;
    this.collapseResizeObserver?.disconnect();
    this.collapseResizeObserver = null;
    if (this.keyboardResetFrame !== null) {
      cancelAnimationFrame(this.keyboardResetFrame);
    }
    if (this.copyFeedbackTimer) clearTimeout(this.copyFeedbackTimer);
  }

  handleOpenChange(): void {
    if (this.open && this.normalizeActions() !== "language-copy") {
      this.open = false;
      return;
    }
    if (this.open) {
      this.query = "";
      this.highlightedIndex = this.selectedLanguageIndex(this.languageList());
    }
    this.syncDismiss();
    if (this.open) this.focusSearch();
  }

  handleLanguageChange(): void {
    if (this.open) {
      this.highlightedIndex = this.selectedLanguageIndex(
        this.filteredLanguages()
      );
    }
    void this.syncHighlight();
  }

  handleModeChange(): void {
    if (this.normalizeMode() !== "read") this.expanded = false;
    void this.syncHighlight();
  }

  handleCollapsibleChange(): void {
    if (!this.collapsible) this.expanded = false;
  }

  handleActionsChange(): void {
    if (this.normalizeActions() === "copy") {
      this.closePicker(false);
    }
  }

  private normalizeMode(): CodeMode {
    return CODE_MODES.includes(this.mode) ? this.mode : "read";
  }

  private normalizeActions(): CodeActions {
    return CODE_ACTIONS.includes(this.actions) ? this.actions : "copy";
  }

  private shouldCollapse(): boolean {
    return this.collapsible && this.normalizeMode() === "read";
  }

  private syncCollapsePanel(): void {
    const panel = this.collapsePanelElement;
    const readSurface = this.readSurfaceElement;
    if (!this.shouldCollapse() || !panel || !readSurface) {
      this.collapseResizeObserver?.disconnect();
      this.collapseResizeObserver = null;
      this.observedReadSurface = null;
      return;
    }

    syncPanelDimension(panel, "height");
    if (this.observedReadSurface === readSurface) return;

    this.collapseResizeObserver?.disconnect();
    this.observedReadSurface = readSurface;
    if (typeof ResizeObserver !== "function") return;

    this.collapseResizeObserver = new ResizeObserver(() => {
      if (this.collapsePanelElement) {
        syncPanelDimension(this.collapsePanelElement, "height");
      }
    });
    this.collapseResizeObserver.observe(readSurface);
  }

  private markCollapseKeyboardActivation = (event: KeyboardEvent): void => {
    if (event.key !== "Enter" && event.key !== " ") return;
    this.host.setAttribute("data-keyboard-activation", "");
  };

  private toggleCollapse = (): void => {
    if (!this.shouldCollapse()) return;
    this.expanded = !this.expanded;

    if (!this.host.hasAttribute("data-keyboard-activation")) return;
    if (this.keyboardResetFrame !== null) {
      cancelAnimationFrame(this.keyboardResetFrame);
    }
    this.keyboardResetFrame = requestAnimationFrame(() => {
      this.host.removeAttribute("data-keyboard-activation");
      this.keyboardResetFrame = null;
    });
  };

  private languageList(): string[] {
    const seen = new Set<string>();
    return DEFAULT_LANGUAGES
      .split("|")
      .map((item) => item.trim())
      .filter((item) => {
        const key = item.toLocaleLowerCase();
        if (!item || seen.has(key)) return false;
        seen.add(key);
        return true;
      });
  }

  private filteredLanguages(): string[] {
    const normalizedQuery = this.query.trim().toLocaleLowerCase();
    const languages = this.languageList();
    if (!normalizedQuery) return languages;
    return languages.filter((item) =>
      item.toLocaleLowerCase().includes(normalizedQuery)
    );
  }

  private selectedLanguageIndex(languages: string[]): number {
    const selected = languages.findIndex(
      (item) => item.toLocaleLowerCase() === this.language.toLocaleLowerCase()
    );
    return selected >= 0 ? selected : 0;
  }

  private syncDismiss(): void {
    this.dismissHandle?.release();
    this.dismissHandle = null;
    if (!this.open || this.normalizeActions() !== "language-copy") return;
    this.dismissHandle = installDismiss(
      this.host,
      () => this.closePicker(false),
      {
        escapeKey: true,
        outsidePress: true,
      }
    );
  }

  private focusSearch(): void {
    this.host.ownerDocument.defaultView?.requestAnimationFrame(() => {
      this.searchElement?.focus();
      this.scrollActiveOption();
    });
  }

  private scrollActiveOption(): void {
    const activeId = this.activeOptionId();
    if (!activeId) return;

    const document = this.host.ownerDocument;
    const activeOption = document.getElementById(activeId);
    const listbox = document.getElementById(this.listboxId);
    if (!activeOption || !listbox) return;

    const optionRect = activeOption.getBoundingClientRect();
    const listboxRect = listbox.getBoundingClientRect();

    if (optionRect.top < listboxRect.top) {
      listbox.scrollTop -= listboxRect.top - optionRect.top;
    } else if (optionRect.bottom > listboxRect.bottom) {
      listbox.scrollTop += optionRect.bottom - listboxRect.bottom;
    }
  }

  private activeOptionId(): string | undefined {
    const languages = this.filteredLanguages();
    if (!languages.length) return undefined;
    return `${this.listboxId}-option-${this.highlightedIndex}`;
  }

  private togglePicker(): void {
    if (this.normalizeActions() !== "language-copy") return;
    this.open = !this.open;
  }

  private closePicker(returnFocus: boolean): void {
    if (!this.open) return;
    this.open = false;
    this.query = "";
    if (returnFocus) {
      this.host.ownerDocument.defaultView?.requestAnimationFrame(() =>
        this.triggerElement?.focus()
      );
    }
  }

  private moveHighlight(step: number): void {
    const languages = this.filteredLanguages();
    if (!languages.length) return;
    this.highlightedIndex =
      (this.highlightedIndex + step + languages.length) % languages.length;
    this.host.ownerDocument.defaultView?.requestAnimationFrame(() =>
      this.scrollActiveOption()
    );
  }

  private handleSearchInput(event: Event): void {
    this.query = (event.currentTarget as HTMLInputElement).value;
    this.highlightedIndex = 0;
  }

  private handleSearchKeyDown(event: KeyboardEvent): void {
    const languages = this.filteredLanguages();
    if (event.key === "ArrowDown") {
      event.preventDefault();
      this.moveHighlight(1);
      return;
    }
    if (event.key === "ArrowUp") {
      event.preventDefault();
      this.moveHighlight(-1);
      return;
    }
    if (event.key === "Home") {
      event.preventDefault();
      this.highlightedIndex = 0;
      return;
    }
    if (event.key === "End") {
      event.preventDefault();
      this.highlightedIndex = Math.max(0, languages.length - 1);
      return;
    }
    if (event.key === "Enter") {
      event.preventDefault();
      const selected = languages[this.highlightedIndex];
      if (selected) this.selectLanguage(selected);
      return;
    }
    if (event.key === "Escape") {
      event.preventDefault();
      this.closePicker(true);
    }
  }

  private selectLanguage(value: string): void {
    this.language = value;
    this.emit<CodeLanguageChangeDetail>("code-language-change", { value });
    this.closePicker(true);
  }

  private syncSourceFromSlot(): void {
    const source = this.sourceElement?.textContent ?? this.sourceText;
    if (source !== this.sourceText) {
      this.sourceText = source;
    }
    void this.syncHighlight(source);
  }

  private handleEditorInput(event: Event): void {
    const source = (event.currentTarget as HTMLTextAreaElement).value;
    this.sourceText = source;
    void this.syncHighlight(source);
  }

  private syncEditorScroll(): void {
    if (!this.editorElement || !this.editHighlightElement) return;
    this.editHighlightElement.scrollTop = this.editorElement.scrollTop;
    this.editHighlightElement.scrollLeft = this.editorElement.scrollLeft;
  }

  private readSourceText(): string {
    return this.normalizeMode() === "edit"
      ? this.editorElement?.value ?? this.sourceText
      : this.sourceText;
  }

  private async syncHighlight(source = this.sourceText): Promise<void> {
    const requestKey = `${this.language}\u0000${source}`;
    if (requestKey === this.highlightRequestKey) return;

    this.highlightRequestKey = requestKey;
    this.sourceText = source;
    this.highlightedMarkup = null;
    const requestId = ++this.highlightRequestId;
    const result = await highlightCode(source, this.language);
    if (requestId !== this.highlightRequestId) return;

    this.highlightedLanguage = result.language;
    this.highlightedMarkup = result.markup;
  }

  private fallbackCopy(text: string): boolean {
    const doc = this.host.ownerDocument;
    if (this.normalizeMode() === "edit" && this.editorElement) {
      const editor = this.editorElement;
      const activeElement = doc.activeElement as HTMLElement | null;
      const selectionStart = editor.selectionStart;
      const selectionEnd = editor.selectionEnd;
      const selectionDirection = editor.selectionDirection;
      try {
        editor.select();
        const success = doc.execCommand("copy");
        editor.setSelectionRange(
          selectionStart,
          selectionEnd,
          selectionDirection ?? "none"
        );
        activeElement?.focus();
        return success;
      } catch {
        activeElement?.focus();
        return false;
      }
    }

    const selection = doc.getSelection();
    if (!selection || !this.highlightElement) return false;
    const savedRanges = Array.from(
      { length: selection.rangeCount },
      (_, index) => selection.getRangeAt(index).cloneRange()
    );
    const range = doc.createRange();
    range.selectNodeContents(this.highlightElement);
    selection.removeAllRanges();
    selection.addRange(range);
    const success = doc.execCommand("copy");
    selection.removeAllRanges();
    savedRanges.forEach((savedRange) => selection.addRange(savedRange));
    return success;
  }

  private async copyCode(trigger?: HTMLElement): Promise<void> {
    const text = this.readSourceText();
    let success = false;
    try {
      const clipboard =
        this.host.ownerDocument.defaultView?.navigator.clipboard;
      if (clipboard?.writeText) {
        await clipboard.writeText(text);
        success = true;
      } else {
        success = this.fallbackCopy(text);
      }
    } catch {
      success = this.fallbackCopy(text);
    }

    this.emit<CodeCopyDetail>("code-copy", { text, success });
    if (!success) return;
    this.copied = true;
    // The burst celebrates a completed write, never the press itself.
    if (this.copyFeedback === "confetti" && trigger?.isConnected) confettiTransition(trigger);
    if (this.copyFeedbackTimer) clearTimeout(this.copyFeedbackTimer);
    this.copyFeedbackTimer = setTimeout(() => {
      this.copied = false;
      this.copyFeedbackTimer = null;
    }, 2000);
  }

  private renderLanguagePicker() {
    const languages = this.filteredLanguages();
    const activeId = this.activeOptionId();

    const options = languages.length
      ? languages.map((item, index) => {
          const selected =
            item.toLocaleLowerCase() ===
            this.language.toLocaleLowerCase();
          const highlighted = index === this.highlightedIndex;
          const check = selected
            ? html`<span class="icon icon--symbol code__language-check" aria-hidden="true">check</span>`
            : nothing;
          return html`<button id=${`${this.listboxId}-option-${index}`} class="code__language-option" type="button" role="option" tabindex="-1"
            aria-selected=${selected ? "true" : "false"}
            data-selected=${ifDefined(selected ? "" : undefined)}
            data-highlighted=${ifDefined(highlighted ? "" : undefined)}
            @mouseenter=${() => {
              this.highlightedIndex = index;
            }}
            @mousedown=${(event: MouseEvent) => event.preventDefault()}
            @click=${() => this.selectLanguage(item)}><span class="code__language-option-label">${item}</span>${check}</button>`;
        })
      : html`<p class="code__language-empty">No languages found.</p>`;

    return html`<div class="code__language-positioner" data-open=""><div class="code__language-popup"><input id=${this.searchId} ${ref(this.refSearch)} class="input code__language-search" data-size="14" type="search" role="combobox"
      aria-label="Search languages"
      aria-autocomplete="list"
      aria-haspopup="listbox"
      aria-expanded="true"
      aria-controls=${this.listboxId}
      aria-activedescendant=${ifDefined(activeId)}
      autocomplete="off"
      data-1p-ignore=""
      data-op-ignore=""
      placeholder=${this.placeholder}
      .value=${live(this.query)}
      @input=${(event: Event) => this.handleSearchInput(event)}
      @keydown=${(event: KeyboardEvent) => this.handleSearchKeyDown(event)}><div id=${this.listboxId} class="code__language-listbox" role="listbox" aria-label="Code language">${options}</div></div></div>`;
  }

  private renderSourceSlot() {
    // Light DOM has no <slot> to fire slotchange; the authored source nodes
    // are projected here and read once after the first render.
    return html`<span class="code__source" ${ref(this.refSource)} hidden aria-hidden="true">${this.slotted()}</span>`;
  }

  private renderHighlight() {
    return this.highlightedMarkup !== null
      ? unsafeHTML(this.highlightedMarkup)
      : this.sourceText;
  }

  private renderReadSurface() {
    const collapsible = this.shouldCollapse();
    const surface = html`<pre class="code__scroll" ${ref(this.refReadSurface)} role="group" tabindex=${collapsible && !this.expanded ? "-1" : "0"} aria-label=${this.label}><code class="code__content" data-language=${this.language} data-highlight-language=${this.highlightedLanguage}><span class="code__highlight" ${ref(this.refHighlight)}>${this.renderHighlight()}</span></code></pre>`;

    if (!collapsible) return surface;
    return html`<div class="code__collapse-panel" ${ref(this.refCollapsePanel)} id=${`n-code-collapse-panel-${this.instanceId}`}>${surface}</div>`;
  }

  private renderEditSurface() {
    return html`<div class="code__edit-surface"><pre class="code__edit-highlight" ${ref(this.refEditHighlight)} data-language=${this.language} data-highlight-language=${this.highlightedLanguage} aria-hidden="true"><code class="code__content" data-language=${this.language}><span class="code__highlight">${this.renderHighlight()}</span></code></pre><textarea class="code__editor" ${ref(this.refEditor)}
      data-language=${this.language}
      aria-label=${this.label}
      rows=${Math.max(1, this.sourceText.split("\n").length)}
      wrap="off"
      spellcheck="false"
      autocorrect="off"
      autocapitalize="off"
      autocomplete="off"
      .value=${live(this.sourceText)}
      @input=${(event: Event) => this.handleEditorInput(event)}
      @scroll=${() => this.syncEditorScroll()}></textarea></div>`;
  }

  private renderToolbar(actions: CodeActions) {
    const showLanguage = actions === "language-copy";
    const languageTrigger = showLanguage
      ? html`<button class="button button--transparent button--14 button--rectangle button--icon-end code__language-trigger" ${ref(this.refTrigger)} type="button"
          aria-haspopup="listbox"
          aria-expanded=${this.open ? "true" : "false"}
          aria-controls=${ifDefined(this.open ? this.listboxId : undefined)}
          data-popup-open=${ifDefined(this.open ? "" : undefined)}
          @click=${() => this.togglePicker()}><span class="button__label">${this.language}</span><span class="button__icon" aria-hidden="true"><span class="icon icon--symbol code__language-indicator">chevron_right</span></span></button><span class="code__toolbar-divider" aria-hidden="true"></span>`
      : nothing;

    return html`<div class="code__toolbar" role="group" aria-label="Code actions">${languageTrigger}${this.copied && this.copyFeedback === "confetti" ? html`<span class="code__copied" aria-hidden="true">${this.copiedLabel}</span>` : nothing}<button class="button button--transparent button--16 button--round button--icon-only code__copy" type="button" aria-label=${this.copied ? this.copiedLabel : this.copyLabel} @click=${(event: Event) => this.copyCode(event.currentTarget as HTMLElement)}><span class="button__icon" aria-hidden="true"><span class="icon icon--symbol">${this.copied ? "check" : "content_copy"}</span></span></button></div>`;
  }

  private renderCollapseAction() {
    if (!this.shouldCollapse()) return nothing;
    const panelId = `n-code-collapse-panel-${this.instanceId}`;
    const label = this.expanded ? this.collapseLabel : this.expandLabel;

    return html`<div class="code__collapse-actions"><button class="button button--outlined button--14 button--round code__collapse-trigger" type="button" aria-expanded=${this.expanded ? "true" : "false"} aria-controls=${panelId} @click=${this.toggleCollapse} @keydown=${this.markCollapseKeyboardActivation}><span class="button__label">${label}</span></button></div>`;
  }

  render() {
    const mode = this.normalizeMode();
    const actions = this.normalizeActions();
    const pickerOpen = actions === "language-copy" && this.open;
    const collapseAction = this.renderCollapseAction();

    return html`<div class="code" data-surface="" data-surface-part=""
      data-mode=${mode}
      data-actions=${actions}
      data-collapsible=${ifDefined(this.shouldCollapse() ? "" : undefined)}
      data-expanded=${ifDefined(this.shouldCollapse() && this.expanded ? "" : undefined)}
      data-language=${this.language}
      data-open=${ifDefined(pickerOpen ? "" : undefined)}
      data-copied=${ifDefined(this.copied ? "" : undefined)}
      data-copy-feedback=${this.copyFeedback === "confetti" ? "confetti" : "check"}>${this.renderSourceSlot()}${mode === "edit" ? this.renderEditSurface() : this.renderReadSurface()}${collapseAction}${this.renderToolbar(actions)}${pickerOpen ? this.renderLanguagePicker() : nothing}<span class="code__status" role="status" aria-live="polite" aria-atomic="true">${this.copied ? this.copiedLabel : ""}</span></div>`;
  }
}
