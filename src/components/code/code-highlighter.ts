import type { LanguageFn } from "highlight.js";

type HighlightJs = typeof import("highlight.js/lib/core").default;
type LanguageModule = { default: LanguageFn };
type LanguageLoader = () => Promise<LanguageModule>;

const LANGUAGE_IDS: Record<string, string> = {
  abap: "abap",
  arduino: "arduino",
  assembly: "x86asm",
  bash: "bash",
  basic: "basic",
  c: "c",
  "c#": "csharp",
  "c++": "cpp",
  clojure: "clojure",
  coffeescript: "coffeescript",
  css: "css",
  dart: "dart",
  diff: "diff",
  docker: "dockerfile",
  elixir: "elixir",
  elm: "elm",
  erlang: "erlang",
  flow: "javascript",
  fortran: "fortran",
  "f#": "fsharp",
  gherkin: "gherkin",
  glsl: "glsl",
  go: "go",
  graphql: "graphql",
  groovy: "groovy",
  haskell: "haskell",
  html: "xml",
  java: "java",
  javascript: "javascript",
  json: "json",
  julia: "julia",
  kotlin: "kotlin",
  latex: "latex",
  less: "less",
  lisp: "lisp",
  livescript: "livescript",
  "llvm ir": "llvm",
  lua: "lua",
  makefile: "makefile",
  markdown: "markdown",
  markup: "xml",
  matlab: "matlab",
  mermaid: "mermaid",
  nix: "nix",
  "objective-c": "objectivec",
  ocaml: "ocaml",
  pascal: "delphi",
  perl: "perl",
  php: "php",
  "plain text": "plaintext",
  powershell: "powershell",
  prolog: "prolog",
  protobuf: "protobuf",
  pug: "pug",
  python: "python",
  r: "r",
  reason: "reasonml",
  ruby: "ruby",
  rust: "rust",
  sass: "scss",
  scala: "scala",
  scheme: "scheme",
  scss: "scss",
  shell: "shell",
  solidity: "solidity",
  sql: "sql",
  swift: "swift",
  typescript: "typescript",
  "vb.net": "vbnet",
  verilog: "verilog",
  vhdl: "vhdl",
  "visual basic": "vbnet",
  webassembly: "wasm",
  xml: "xml",
  yaml: "yaml",
  zig: "zig",
};

const CUSTOM_LANGUAGES: Record<string, LanguageFn> = {
  abap: (hljs) => ({
    name: "ABAP",
    case_insensitive: true,
    keywords: {
      keyword:
        "abstract add alias-to appending assigning casting channels class class-events class-modes class-coding-tabs deferred endclass interfaces methods events types data constants field-symbols parameters select from where into table loop endloop if elseif else endif case when endcase do enddo while endwhile form endform function endfunction module endmodule report program include",
      literal: "abap_true abap_false abap_undefined",
    },
    contains: [
      hljs.COMMENT("^\\*", "$"),
      hljs.COMMENT('"', "$"),
      hljs.APOS_STRING_MODE,
      hljs.C_NUMBER_MODE,
    ],
  }),
  mermaid: (hljs) => ({
    name: "Mermaid",
    case_insensitive: true,
    keywords: {
      keyword:
        "graph flowchart sequenceDiagram classDiagram stateDiagram stateDiagram-v2 erDiagram gantt pie mindmap timeline journey gitGraph subgraph end direction participant actor activate deactivate autonumber loop alt else opt par and rect critical break",
    },
    contains: [
      hljs.COMMENT("%%", "$"),
      hljs.QUOTE_STRING_MODE,
      hljs.APOS_STRING_MODE,
      hljs.C_NUMBER_MODE,
    ],
  }),
  pug: (hljs) => ({
    name: "Pug",
    case_insensitive: true,
    keywords: {
      keyword:
        "doctype extends include block append prepend mixin case when default each while if else unless",
      literal: "true false null undefined",
    },
    contains: [
      hljs.COMMENT("^\\s*//-", "$"),
      hljs.QUOTE_STRING_MODE,
      hljs.APOS_STRING_MODE,
      hljs.C_NUMBER_MODE,
    ],
  }),
  solidity: (hljs) => ({
    name: "Solidity",
    keywords: {
      keyword:
        "abstract after alias apply auto byte case catch constant contract default define final immutable implements import in inline let macro match modifier mutable null of override partial promise reference relocatable sealed sizeof static supports switch typedef typeof unchecked var address bool string bytes enum event error function mapping struct constructor fallback receive returns memory storage calldata public private internal external payable view pure virtual is new delete emit revert require assert try catch throw using for while do break continue return if else",
      literal: "true false",
      built_in:
        "block msg tx abi now this super selfdestruct keccak256 sha256 ripemd160 ecrecover addmod mulmod gasleft",
    },
    contains: [
      hljs.C_LINE_COMMENT_MODE,
      hljs.C_BLOCK_COMMENT_MODE,
      hljs.QUOTE_STRING_MODE,
      hljs.APOS_STRING_MODE,
      hljs.C_NUMBER_MODE,
    ],
  }),
  zig: (hljs) => ({
    name: "Zig",
    keywords: {
      keyword:
        "addrspace align allowzero and anyframe anytype asm async await break callconv catch comptime const continue defer else enum errdefer error export extern fn for if inline linksection noalias noinline nosuspend opaque or orelse packed pub resume return struct suspend switch test threadlocal try union unreachable usingnamespace var volatile while",
      literal: "true false null undefined",
      built_in:
        "bool void noreturn type anyerror anyopaque usize isize comptime_int comptime_float",
    },
    contains: [
      hljs.C_LINE_COMMENT_MODE,
      hljs.QUOTE_STRING_MODE,
      hljs.APOS_STRING_MODE,
      hljs.C_NUMBER_MODE,
    ],
  }),
};

// Keep the grammar catalog contract broad without shipping highlight.js's
// all-languages entry point. Each requested grammar becomes its own async
// chunk, while the unsupported-in-upstream grammars stay as local definitions.
const LANGUAGE_LOADERS: Record<string, LanguageLoader> = {
  arduino: () => import("highlight.js/lib/languages/arduino"),
  bash: () => import("highlight.js/lib/languages/bash"),
  basic: () => import("highlight.js/lib/languages/basic"),
  c: () => import("highlight.js/lib/languages/c"),
  clojure: () => import("highlight.js/lib/languages/clojure"),
  coffeescript: () => import("highlight.js/lib/languages/coffeescript"),
  cpp: () => import("highlight.js/lib/languages/cpp"),
  csharp: () => import("highlight.js/lib/languages/csharp"),
  css: () => import("highlight.js/lib/languages/css"),
  dart: () => import("highlight.js/lib/languages/dart"),
  delphi: () => import("highlight.js/lib/languages/delphi"),
  diff: () => import("highlight.js/lib/languages/diff"),
  dockerfile: () => import("highlight.js/lib/languages/dockerfile"),
  elixir: () => import("highlight.js/lib/languages/elixir"),
  elm: () => import("highlight.js/lib/languages/elm"),
  erlang: () => import("highlight.js/lib/languages/erlang"),
  fortran: () => import("highlight.js/lib/languages/fortran"),
  fsharp: () => import("highlight.js/lib/languages/fsharp"),
  gherkin: () => import("highlight.js/lib/languages/gherkin"),
  glsl: () => import("highlight.js/lib/languages/glsl"),
  go: () => import("highlight.js/lib/languages/go"),
  graphql: () => import("highlight.js/lib/languages/graphql"),
  groovy: () => import("highlight.js/lib/languages/groovy"),
  haskell: () => import("highlight.js/lib/languages/haskell"),
  java: () => import("highlight.js/lib/languages/java"),
  javascript: () => import("highlight.js/lib/languages/javascript"),
  json: () => import("highlight.js/lib/languages/json"),
  julia: () => import("highlight.js/lib/languages/julia"),
  kotlin: () => import("highlight.js/lib/languages/kotlin"),
  latex: () => import("highlight.js/lib/languages/latex"),
  less: () => import("highlight.js/lib/languages/less"),
  lisp: () => import("highlight.js/lib/languages/lisp"),
  livescript: () => import("highlight.js/lib/languages/livescript"),
  llvm: () => import("highlight.js/lib/languages/llvm"),
  lua: () => import("highlight.js/lib/languages/lua"),
  makefile: () => import("highlight.js/lib/languages/makefile"),
  markdown: () => import("highlight.js/lib/languages/markdown"),
  matlab: () => import("highlight.js/lib/languages/matlab"),
  nix: () => import("highlight.js/lib/languages/nix"),
  objectivec: () => import("highlight.js/lib/languages/objectivec"),
  ocaml: () => import("highlight.js/lib/languages/ocaml"),
  perl: () => import("highlight.js/lib/languages/perl"),
  php: () => import("highlight.js/lib/languages/php"),
  plaintext: () => import("highlight.js/lib/languages/plaintext"),
  powershell: () => import("highlight.js/lib/languages/powershell"),
  prolog: () => import("highlight.js/lib/languages/prolog"),
  protobuf: () => import("highlight.js/lib/languages/protobuf"),
  python: () => import("highlight.js/lib/languages/python"),
  r: () => import("highlight.js/lib/languages/r"),
  reasonml: () => import("highlight.js/lib/languages/reasonml"),
  ruby: () => import("highlight.js/lib/languages/ruby"),
  rust: () => import("highlight.js/lib/languages/rust"),
  scala: () => import("highlight.js/lib/languages/scala"),
  scheme: () => import("highlight.js/lib/languages/scheme"),
  scss: () => import("highlight.js/lib/languages/scss"),
  shell: () => import("highlight.js/lib/languages/shell"),
  sql: () => import("highlight.js/lib/languages/sql"),
  swift: () => import("highlight.js/lib/languages/swift"),
  typescript: () => import("highlight.js/lib/languages/typescript"),
  vbnet: () => import("highlight.js/lib/languages/vbnet"),
  verilog: () => import("highlight.js/lib/languages/verilog"),
  vhdl: () => import("highlight.js/lib/languages/vhdl"),
  wasm: () => import("highlight.js/lib/languages/wasm"),
  x86asm: () => import("highlight.js/lib/languages/x86asm"),
  xml: () => import("highlight.js/lib/languages/xml"),
  yaml: () => import("highlight.js/lib/languages/yaml"),
};

let highlighterPromise: Promise<HighlightJs> | null = null;
const languagePromises = new Map<string, Promise<boolean>>();

function loadHighlighter(): Promise<HighlightJs> {
  highlighterPromise ??= import("highlight.js/lib/core").then(
    (module) => module.default,
  );
  return highlighterPromise;
}

function registerLanguage(
  hljs: HighlightJs,
  language: string,
): Promise<boolean> {
  if (hljs.getLanguage(language)) return Promise.resolve(true);

  const pending = languagePromises.get(language);
  if (pending) return pending;

  const registration = (async () => {
    const customLanguage = CUSTOM_LANGUAGES[language];
    if (customLanguage) {
      hljs.registerLanguage(language, customLanguage);
      return true;
    }

    const loadLanguage = LANGUAGE_LOADERS[language];
    if (!loadLanguage) return false;
    const module = await loadLanguage();
    hljs.registerLanguage(language, module.default);
    return true;
  })().catch(() => false);

  languagePromises.set(language, registration);
  return registration;
}

export type HighlightedCode = {
  language: string;
  markup: string | null;
  supported: boolean;
};

export async function highlightCode(
  source: string,
  label: string,
): Promise<HighlightedCode> {
  const language = LANGUAGE_IDS[label.trim().toLocaleLowerCase()];
  if (!language) {
    return { language: "plaintext", markup: null, supported: false };
  }

  try {
    const hljs = await loadHighlighter();
    if (!(await registerLanguage(hljs, language))) {
      return { language: "plaintext", markup: null, supported: false };
    }

    return {
      language,
      markup: hljs.highlight(source, {
        language,
        ignoreIllegals: true,
      }).value,
      supported: true,
    };
  } catch {
    return { language: "plaintext", markup: null, supported: false };
  }
}
