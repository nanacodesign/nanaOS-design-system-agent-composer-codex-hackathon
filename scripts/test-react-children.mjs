#!/usr/bin/env node
// npm run test:react
// React keeps its own record of an element's children and changes them with
// appendChild, insertBefore and removeChild on the host. A projecting element
// moves those children into its template through slotted(), so this test
// mounts the shipped React adapters (packages/react, built from the recipes:
// run `npm run build:elements` after a source edit) in headless Chrome and
// changes their children step by step: List rows filtered to fewer, none,
// back and more, then reordered; a keyed Media image and its caption; a
// keyed Hover Card trigger beside conditional content; Tag label parts,
// which render straight on the host; and a Button around a native button,
// whose label React rewrites inside that button. The same host must
// stay mounted, every step must commit without an error, and the right nodes
// must sit, in order, in the projected place. A last group makes the same
// changes through the DOM methods directly, as a script would. A Drawer then
// opens, closes and reopens, by script and through React: its viewport waits
// in <body> while open, and what it projects there must stay its own.
import { build } from "esbuild";
import { execFile } from "node:child_process";
import { existsSync, promises as fs } from "node:fs";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
// The installed Google Chrome, where each platform puts it. CHROME_PATH names
// another browser binary.
const INSTALLED_CHROME = {
  darwin: "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome",
  linux: "/usr/bin/google-chrome",
  win32: "C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe",
};
const CHROME = process.env.CHROME_PATH ?? INSTALLED_CHROME[process.platform];

// Runs in the page and writes its results into #result.
const page = String.raw`
import * as React from "react";
import { flushSync } from "react-dom";
import { createRoot } from "react-dom/client";
import { List } from "./packages/react/list.js";
import { Media } from "./packages/react/media.js";
import { HoverCard } from "./packages/react/hover-card.js";
import { Tag } from "./packages/react/tag.js";
import { Button } from "./packages/react/button.js";
import { Drawer } from "./packages/react/drawer.js";
import { defineCustomElement as defineList } from "./packages/web-components/n-list.js";
import { defineCustomElement as defineMedia } from "./packages/web-components/n-media.js";
import { defineCustomElement as defineHoverCard } from "./packages/web-components/n-hover-card.js";
import { defineCustomElement as defineTag } from "./packages/web-components/n-tag.js";
import { defineCustomElement as defineButton } from "./packages/web-components/n-button.js";
import { defineCustomElement as defineTextarea } from "./packages/web-components/n-textarea.js";
import { defineCustomElement as defineDrawer } from "./packages/web-components/n-drawer.js";
import { defineCustomElement as defineDialog } from "./packages/web-components/n-dialog.js";

defineList();
defineMedia();
defineHoverCard();
defineTag();
defineButton();
defineTextarea();
defineDrawer();
defineDialog();

const h = React.createElement;
const PIXEL = "data:image/gif;base64,R0lGODlhAQABAAAAACH5BAEKAAEALAAAAAABAAEAAAICTAEAOw==";
const errors = [];
const results = [];
window.addEventListener("error", (event) => errors.push(String(event.error ?? event.message)));
const container = document.getElementById("app");
const reactRoot = createRoot(container, {
  onUncaughtError: (error) => errors.push(String(error)),
  onCaughtError: (error) => errors.push(String(error)),
});

const settle = async (host) => {
  for (let pass = 0; pass < 3; pass += 1) {
    await new Promise((resolve) => setTimeout(resolve));
    await host.updateComplete;
  }
};
const ids = (nodes) => Array.from(nodes, (node) => node.getAttribute("data-id"));
let previousHost = null;

// Applies one change, waits for the element, and compares what it holds.
async function check(name, change, read, expected, { mount = false, wait = 0 } = {}) {
  const before = errors.length;
  try {
    change();
  } catch (error) {
    errors.push(String(error));
  }
  if (wait) await new Promise((resolve) => setTimeout(resolve, wait));
  const host = currentHost();
  if (host) await settle(host);
  const thrown = errors.slice(before);
  const actual = host ? { ...read(host), sameHost: mount || host === previousHost } : null;
  const wanted = { ...expected, sameHost: true };
  previousHost = host;
  results.push({ name, pass: thrown.length === 0 && JSON.stringify(actual) === JSON.stringify(wanted), expected: wanted, actual, errors: thrown });
}
let currentHost = () => container.firstElementChild;
const step = (name, element, read, expected, options) => check(name, () => flushSync(() => reactRoot.render(element)), read, expected, options);

// List: the rows live inside div.list; none stays on the host or behind.
const playlist = (items) => h(List, { label: "Playlist" }, items.map((id) => h("button", { key: id, type: "button", className: "list__item", "data-id": id }, id)));
const listRows = (host) => ({
  projected: ids(host.querySelectorAll(":scope > .list > [data-id]")),
  onHost: ids(host.querySelectorAll(":scope > [data-id]")),
  total: host.querySelectorAll("[data-id]").length,
});
const listState = (items) => ({ projected: items, onHost: [], total: items.length });

// Media: a keyed image swaps in the frame; a conditional caption comes and goes.
const media = (id, caption) => h(Media, { ratio: "16:9" },
  h("img", { key: id, src: PIXEL, alt: "", "data-id": id }),
  caption ? h("span", { slot: "caption", "data-id": "caption" }, "Caption") : null);
const mediaState = (host) => ({
  frame: ids(host.querySelectorAll(".media__frame > [data-id]")),
  caption: ids(host.querySelectorAll(".media__caption > [data-id]")),
  total: host.querySelectorAll("[data-id]").length,
});

// Hover Card: a keyed trigger swaps; conditional content enters before projected content.
const hoverCard = (id, extra) => h(HoverCard, null,
  h("button", { key: id, type: "button", slot: "trigger", "data-id": id }, id),
  extra ? h("span", { key: "extra", "data-id": "extra" }, "Extra") : null,
  h("span", { key: "body", "data-id": "body" }, "Body"));
const hoverState = (host) => ({
  trigger: ids(host.querySelectorAll(":scope > .hover-card > [data-id]")),
  popup: ids(host.querySelectorAll(".hover-card__body > [data-id]")),
  total: host.querySelectorAll("[data-id]").length,
});

// Tag: its label renders at the template root, straight on the host.
// A start icon wraps the label in .tag__label, placing the parts again.
const tag = (labels, startIcon) => h(Tag, { startIcon }, labels.map((id) => h("span", { key: id, "data-id": id }, id)));
const tagState = (host) => ({
  label: ids(host.querySelectorAll(":scope > [data-id], :scope > .tag__label > [data-id]")),
  total: host.querySelectorAll("[data-id]").length,
});

// Button around an authored native button: that button stays the control,
// with its name and value, and the label React writes into it is the label.
// React sets the button's textContent for a new label, which removes what the
// element rendered there; the element starts over around the new text.
const nativeButton = (label, state) => h(Button, { type: "submit", state },
  h("button", { type: "submit", name: "intent", value: "save" }, label));
const buttonState = (host) => {
  const control = host.querySelector(":scope > button");
  return {
    control: Boolean(control?.classList.contains("button")),
    type: control?.type,
    submits: control ? control.name + "=" + control.value : "",
    label: control?.querySelector(".button__rest")?.textContent.trim() ?? control?.textContent.trim(),
    total: host.querySelectorAll("button").length,
  };
};
const buttonHolds = (label, type = "submit") => ({ control: true, type, submits: "intent=save", label, total: 1 });

const rowOf = (id) => {
  const node = Object.assign(document.createElement("button"), { type: "button", className: "list__item", textContent: id });
  node.dataset.id = id;
  return node;
};

async function run() {
  await step("List mounts five rows", playlist(["a", "b", "c", "d", "e"]), listRows, listState(["a", "b", "c", "d", "e"]), { mount: true });
  await step("List filters to fewer", playlist(["b", "d"]), listRows, listState(["b", "d"]));
  await step("List filters to more, inserting before projected rows", playlist(["a", "b", "c", "d", "e", "f"]), listRows, listState(["a", "b", "c", "d", "e", "f"]));
  await step("List filters to none", playlist([]), listRows, listState([]));
  await step("List filters back to all", playlist(["a", "b", "c", "d", "e"]), listRows, listState(["a", "b", "c", "d", "e"]));
  await step("List reorders", playlist(["e", "c", "a", "d", "b"]), listRows, listState(["e", "c", "a", "d", "b"]));
  await step("List reorders and filters at once", playlist(["d", "x", "e", "a"]), listRows, listState(["d", "x", "e", "a"]));

  flushSync(() => reactRoot.render(null));
  await step("Media mounts an image", media("one", false), mediaState, { frame: ["one"], caption: [], total: 1 }, { mount: true });
  await step("Media swaps a keyed image", media("two", false), mediaState, { frame: ["two"], caption: [], total: 1 });
  await step("Media adds a caption", media("two", true), mediaState, { frame: ["two"], caption: ["caption"], total: 2 });
  await step("Media swaps the image beside its caption", media("three", true), mediaState, { frame: ["three"], caption: ["caption"], total: 2 });
  await step("Media removes the caption", media("three", false), mediaState, { frame: ["three"], caption: [], total: 1 });

  flushSync(() => reactRoot.render(null));
  await step("Hover Card mounts a trigger", hoverCard("first", false), hoverState, { trigger: ["first"], popup: ["body"], total: 2 }, { mount: true });
  await step("Hover Card swaps a keyed trigger", hoverCard("second", false), hoverState, { trigger: ["second"], popup: ["body"], total: 2 });
  await step("Hover Card inserts content before projected content", hoverCard("second", true), hoverState, { trigger: ["second"], popup: ["extra", "body"], total: 3 });
  await step("Hover Card swaps the trigger and drops content", hoverCard("third", false), hoverState, { trigger: ["third"], popup: ["body"], total: 2 });

  flushSync(() => reactRoot.render(null));
  await step("Tag mounts two label parts", tag(["one", "two"]), tagState, { label: ["one", "two"], total: 2 }, { mount: true });
  await step("Tag reorders label parts on the host", tag(["two", "one"]), tagState, { label: ["two", "one"], total: 2 });
  await step("Tag wraps its reordered label for a start icon", tag(["two", "one"], "star"), tagState, { label: ["two", "one"], total: 2 });
  await step("Tag swaps and drops label parts", tag(["three"], "star"), tagState, { label: ["three"], total: 1 });
  flushSync(() => reactRoot.render(null));

  await step("Button mounts around its native button", nativeButton("Save"), buttonState, buttonHolds("Save"), { mount: true });
  await step("Button takes a new label React wrote into the native button", nativeButton("Save changes"), buttonState, buttonHolds("Save changes"), { wait: 50 });
  await step("Button shows loading on the native button", nativeButton("Save changes", "loading"), buttonState, buttonHolds("Save changes", "button"), { wait: 50 });
  await step("Button returns to its label and its type", nativeButton("Save changes", "default"), buttonState, buttonHolds("Save changes"), { wait: 50 });
  await step("Button takes another label after a state", nativeButton("Saved"), buttonState, buttonHolds("Saved"), { wait: 50 });
  flushSync(() => reactRoot.render(null));

  // The same contract through the DOM methods, with no React in between.
  const list = document.createElement("n-list");
  const [a, b, c] = ["a", "b", "c"].map(rowOf);
  list.append(a, b, c);
  currentHost = () => list;
  await check("DOM list mounts three rows", () => document.body.append(list), listRows, listState(["a", "b", "c"]), { mount: true });
  await check("DOM removeChild then insertBefore at the same place", () => { list.removeChild(b); list.insertBefore(b, c); }, listRows, listState(["a", "b", "c"]));
  await check("DOM replaceChild swaps a projected row", () => list.replaceChild(rowOf("x"), b), listRows, listState(["a", "x", "c"]));
  await check("DOM appendChild moves a projected row to the end", () => list.appendChild(a), listRows, listState(["x", "c", "a"]));
  await check("DOM insertBefore places a fragment before a projected row", () => {
    const fragment = document.createDocumentFragment();
    fragment.append(rowOf("y"), rowOf("z"));
    list.insertBefore(fragment, c);
  }, listRows, listState(["x", "y", "z", "c", "a"]));
  await check("DOM removeChild of a row the element never had still throws", () => {
    try { list.removeChild(rowOf("stray")); errors.push("removeChild accepted a stranger"); }
    catch (error) { if (error.name !== "NotFoundError") errors.push(String(error)); }
  }, listRows, listState(["x", "y", "z", "c", "a"]));

  // Slot parking. A render that stops placing a slot parks its nodes, and the
  // render that places it again gets the same nodes back; what the author
  // removes, replaces, reorders or moves away while they are parked wins.
  const actionOf = (id) => {
    const node = Object.assign(document.createElement("button"), { type: "button", slot: "actions", textContent: id });
    node.dataset.id = id;
    return node;
  };
  let clicks = 0;
  const ok = actionOf("ok");
  ok.addEventListener("click", () => { clicks += 1; });
  const cancel = actionOf("cancel");
  const card = document.createElement("n-hover-card");
  card.setAttribute("heading", "Card");
  card.append(ok, cancel);
  const actionState = (host) => ({
    actions: ids(host.querySelectorAll(".hover-card__actions > [data-id]")),
    onHost: ids(host.querySelectorAll(":scope > [data-id]")),
    total: host.querySelectorAll("[data-id]").length,
    sameOk: host.contains(ok),
    clicks,
  });
  currentHost = () => card;
  await check("Parked actions mount on an interactive card", () => { card.interactive = true; document.body.append(card); }, actionState, { actions: ["ok", "cancel"], onHost: [], total: 2, sameOk: true, clicks: 0 }, { mount: true });
  await check("Parked actions leave with interactive", () => { card.interactive = false; }, actionState, { actions: [], onHost: [], total: 0, sameOk: false, clicks: 0 });
  await check("Parked actions return as the same nodes", () => { card.interactive = true; }, actionState, { actions: ["ok", "cancel"], onHost: [], total: 2, sameOk: true, clicks: 0 });
  await check("Parked actions keep their listeners", () => ok.click(), actionState, { actions: ["ok", "cancel"], onHost: [], total: 2, sameOk: true, clicks: 1 });
  await check("Parked actions: interactive off again", () => { card.interactive = false; }, actionState, { actions: [], onHost: [], total: 0, sameOk: false, clicks: 1 });
  await check("Parked actions: removeChild while parked wins", () => { card.removeChild(cancel); card.interactive = true; }, actionState, { actions: ["ok"], onHost: [], total: 1, sameOk: true, clicks: 1 });
  await check("Parked actions: interactive off before a replace", () => { card.interactive = false; }, actionState, { actions: [], onHost: [], total: 0, sameOk: false, clicks: 1 });
  const retry = actionOf("retry");
  await check("Parked actions: replaceChild while parked wins", () => { card.replaceChild(retry, ok); card.interactive = true; }, actionState, { actions: ["retry"], onHost: [], total: 1, sameOk: false, clicks: 1 });
  const later = actionOf("later");
  await check("Parked actions: a second action appends while shown", () => card.append(later), actionState, { actions: ["retry", "later"], onHost: [], total: 2, sameOk: false, clicks: 1 });
  await check("Parked actions: interactive off before a reorder", () => { card.interactive = false; }, actionState, { actions: [], onHost: [], total: 0, sameOk: false, clicks: 1 });
  await check("Parked actions: insertBefore while parked reorders", () => { card.insertBefore(later, retry); card.interactive = true; }, actionState, { actions: ["later", "retry"], onHost: [], total: 2, sameOk: false, clicks: 1 });
  await check("Parked actions: interactive off before a move", () => { card.interactive = false; }, actionState, { actions: [], onHost: [], total: 0, sameOk: false, clicks: 1 });
  const fragment = document.createDocumentFragment();
  await check("Parked actions: a node moved to a fragment is given up", () => { fragment.append(retry); card.interactive = true; if (!fragment.contains(retry)) errors.push("the fragment lost the node"); }, actionState, { actions: ["later"], onHost: [], total: 1, sameOk: false, clicks: 1 });
  await check("Parked actions: the fragment still holds it after the render", () => { if (!fragment.contains(retry) || card.contains(retry)) errors.push("the host took the node back"); }, actionState, { actions: ["later"], onHost: [], total: 1, sameOk: false, clicks: 1 });
  await check("Parked actions: interactive off before a move into the document", () => { card.interactive = false; }, actionState, { actions: [], onHost: [], total: 0, sameOk: false, clicks: 1 });
  await check("Parked actions: a node moved into the document is given up", () => { document.body.append(later); card.interactive = true; }, actionState, { actions: [], onHost: [], total: 0, sameOk: false, clicks: 1 });
  const again = actionOf("again");
  await check("Parked actions: a new action shows", () => card.append(again), actionState, { actions: ["again"], onHost: [], total: 1, sameOk: false, clicks: 1 });
  await check("Parked actions: interactive off before the root is replaced", () => { card.interactive = false; }, actionState, { actions: [], onHost: [], total: 0, sameOk: false, clicks: 1 });
  await check("Parked actions: innerHTML replaces the root and drops the parked node", () => { card.innerHTML = '<button type="button" slot="actions" data-id="fresh">fresh</button>'; card.interactive = true; }, actionState, { actions: ["fresh"], onHost: [], total: 1, sameOk: false, clicks: 1 });
  // A parked node's detached wrapper moved as a whole leaves this host too.
  const moved = actionOf("moved");
  await check("Parked actions: a second action shows before a wrapper move", () => card.append(moved), actionState, { actions: ["fresh", "moved"], onHost: [], total: 2, sameOk: false, clicks: 1 });
  await check("Parked actions: interactive off before the wrapper move", () => { card.interactive = false; }, actionState, { actions: [], onHost: [], total: 0, sameOk: false, clicks: 1 });
  const crate = document.createDocumentFragment();
  await check("Parked actions: a detached wrapper moved to a fragment is given up", () => { crate.append(moved.parentNode); card.interactive = true; }, actionState, { actions: [], onHost: [], total: 0, sameOk: false, clicks: 1 });
  await check("Parked actions: the fragment keeps the wrapper and its nodes", () => { if (!crate.contains(moved) || card.contains(moved)) errors.push("the host took the wrapped node back"); }, actionState, { actions: [], onHost: [], total: 0, sameOk: false, clicks: 1 });
  // An authored element that moves itself elsewhere from disconnectedCallback
  // while the render drops its wrapper is not parked: it chose its home.
  customElements.define("test-adopting-action", class extends HTMLElement {
    // Armed by the test right before the render drops it: a render that
    // places it also moves it, and that move must not count.
    disconnectedCallback() { if (this.adoptInto && !this.isConnected) this.adoptInto.append(this); }
  });
  const adopting = document.createElement("test-adopting-action");
  adopting.slot = "actions";
  adopting.dataset.id = "adopting";
  adopting.textContent = "adopting";
  const home = document.createDocumentFragment();
  await check("Parked actions: an adopting action shows", () => card.append(adopting), actionState, { actions: ["adopting"], onHost: [], total: 1, sameOk: false, clicks: 1 });
  await check("Parked actions: the action adopts itself while the wrapper drops", () => { adopting.adoptInto = home; card.interactive = false; }, actionState, { actions: [], onHost: [], total: 0, sameOk: false, clicks: 1 });
  await check("Parked actions: a self-adopted action is not taken back", () => { card.interactive = true; if (!home.contains(adopting) || card.contains(adopting)) errors.push("the host took the adopted node back"); }, actionState, { actions: [], onHost: [], total: 0, sameOk: false, clicks: 1 });

  // slotted("image") runs whenever an image is authored, but the picture is
  // only placed while the slots selection shows it.
  const picture = document.createElement("img");
  Object.assign(picture, { src: PIXEL, alt: "", slot: "image" });
  picture.dataset.id = "pic";
  const pictureCard = document.createElement("n-hover-card");
  pictureCard.setAttribute("heading", "Card");
  pictureCard.append(picture);
  // The picture must reach Media's frame and show, not only remain in the DOM.
  const pictureState = (host) => ({ image: ids(host.querySelectorAll(".hover-card__media [data-id]")), inFrame: ids(host.querySelectorAll(".media__frame > [data-id]")), hidden: picture.hidden, total: host.querySelectorAll("[data-id]").length, same: host.contains(picture) });
  currentHost = () => pictureCard;
  await check("Parked image mounts in the Media frame", () => document.body.append(pictureCard), pictureState, { image: ["pic"], inFrame: ["pic"], hidden: false, total: 1, same: true }, { mount: true });
  await check("Parked image leaves with the slots selection", () => { pictureCard.slots = "heading"; }, pictureState, { image: [], inFrame: [], hidden: false, total: 0, same: false });
  await check("Parked image returns as the same node, shown in the frame", () => { pictureCard.slots = "image heading"; }, pictureState, { image: ["pic"], inFrame: ["pic"], hidden: false, total: 1, same: true });
  // An image authored while the slots selection leaves it out is read by
  // slotted() but not placed: it stays on the host, hidden, until it is.
  const laterPicture = document.createElement("img");
  Object.assign(laterPicture, { src: PIXEL, alt: "", slot: "image" });
  laterPicture.dataset.id = "later";
  const laterCard = document.createElement("n-hover-card");
  laterCard.setAttribute("heading", "Card");
  laterCard.setAttribute("slots", "heading");
  laterCard.append(laterPicture);
  const laterState = (host) => ({ onHost: laterPicture.parentNode === host, hidden: laterPicture.hidden, inFrame: Boolean(host.querySelector(".media__frame > [data-id='later']")), total: host.querySelectorAll("[data-id]").length });
  currentHost = () => laterCard;
  await check("Unplaced image stays on the host, hidden", () => document.body.append(laterCard), laterState, { onHost: true, hidden: true, inFrame: false, total: 1 }, { mount: true });
  await check("Unplaced image shows in the frame once the slots selection includes it", () => { laterCard.slots = "image heading"; }, laterState, { onHost: false, hidden: false, inFrame: true, total: 1 });

  // Textarea places its default slot, the rich validation message, only while
  // it is invalid and no supporting text shows.
  const hint = document.createElement("span");
  hint.dataset.id = "hint";
  hint.textContent = "hint";
  const textarea = document.createElement("n-textarea");
  textarea.setAttribute("label", "Notes");
  textarea.setAttribute("description", "Help");
  textarea.setAttribute("invalid", "");
  textarea.append(hint);
  const hintState = (host) => ({ hint: ids(host.querySelectorAll(".textarea-field > [data-id]")), total: host.querySelectorAll("[data-id]").length, same: host.contains(hint) });
  currentHost = () => textarea;
  await check("Parked hint mounts under the Textarea", () => document.body.append(textarea), hintState, { hint: ["hint"], total: 1, same: true }, { mount: true });
  await check("Parked hint leaves while the error text shows", () => { textarea.supporting = "Error"; }, hintState, { hint: [], total: 0, same: false });
  await check("Parked hint returns as the same node", () => { textarea.supporting = ""; }, hintState, { hint: ["hint"], total: 1, same: true });
  // A raw text node the first render leaves out cannot be hidden: it is
  // parked off the host until the render that places it.
  const privateText = document.createTextNode("Private hint");
  const erroredTextarea = document.createElement("n-textarea");
  erroredTextarea.setAttribute("label", "Notes");
  erroredTextarea.setAttribute("description", "Help");
  erroredTextarea.setAttribute("supporting", "Error");
  erroredTextarea.setAttribute("invalid", "");
  erroredTextarea.append(privateText);
  const privateState = (host) => ({ onHost: privateText.parentNode === host, placed: Boolean(host.querySelector(".textarea-field")?.contains(privateText)), visibleText: host.textContent.includes("Private hint") });
  currentHost = () => erroredTextarea;
  await check("Omitted text waits off the host while the error shows", () => document.body.append(erroredTextarea), privateState, { onHost: false, placed: false, visibleText: false }, { mount: true });
  await check("Omitted text is placed once the error text clears", () => { erroredTextarea.supporting = ""; }, privateState, { onHost: false, placed: true, visibleText: true });

  // The same through React: a keyed action parks and returns, and one React
  // drops while parked stays gone.
  currentHost = () => container.firstElementChild;
  const reactCard = (interactive, actions) => h(HoverCard, { interactive, heading: "Card" },
    h("button", { key: "trigger", type: "button", slot: "trigger", "data-id": "trigger" }, "Open"),
    actions.map((id) => h("button", { key: id, type: "button", slot: "actions", "data-id": id }, id)));
  const reactActionState = (host) => ({ actions: ids(host.querySelectorAll(".hover-card__actions > [data-id]")), total: host.querySelectorAll("[data-id]").length });
  await step("React parks: an interactive card mounts an action", reactCard(true, ["go"]), reactActionState, { actions: ["go"], total: 2 }, { mount: true });
  await step("React parks: interactive off parks the action", reactCard(false, ["go"]), reactActionState, { actions: [], total: 1 });
  await step("React parks: interactive on returns it", reactCard(true, ["go"]), reactActionState, { actions: ["go"], total: 2 });
  await step("React parks: interactive off again", reactCard(false, ["go"]), reactActionState, { actions: [], total: 1 });
  await step("React parks: React drops the action while parked", reactCard(false, []), reactActionState, { actions: [], total: 1 });
  await step("React parks: interactive on shows no dropped action", reactCard(true, []), reactActionState, { actions: [], total: 1 });
  await step("React parks: two actions show", reactCard(true, ["go", "stop"]), reactActionState, { actions: ["go", "stop"], total: 3 });
  await step("React parks: interactive off parks both", reactCard(false, ["go", "stop"]), reactActionState, { actions: [], total: 1 });
  await step("React parks: React reorders while parked", reactCard(false, ["stop", "go"]), reactActionState, { actions: [], total: 1 });
  await step("React parks: interactive on shows the new order", reactCard(true, ["stop", "go"]), reactActionState, { actions: ["stop", "go"], total: 3 });
  await step("React parks: interactive off before a replacement", reactCard(false, ["stop", "go"]), reactActionState, { actions: [], total: 1 });
  await step("React parks: React replaces one action while parked", reactCard(false, ["stop", "retry"]), reactActionState, { actions: [], total: 1 });
  await step("React parks: interactive on shows the replacement", reactCard(true, ["stop", "retry"]), reactActionState, { actions: ["stop", "retry"], total: 3 });
  flushSync(() => reactRoot.render(null));

  // Headless Chrome under --dump-dom paints one frame and then never runs
  // requestAnimationFrame again. A Drawer opens and closes across frames, so
  // from here a frame is a timer, which virtual time advances.
  window.requestAnimationFrame = (callback) => setTimeout(() => callback(performance.now()), 16);
  window.cancelAnimationFrame = (handle) => clearTimeout(handle);
  const FRAMES = 200;

  // Drawer: an open drawer portals its viewport to <body>, leaving an anchor
  // that names it and a hidden color context on the host. What the viewport
  // projects stays the drawer's, and the context never enters the body.
  const PORTALED = Symbol.for("nanaos.portal.element.v1");
  const drawerState = (host) => {
    const viewport = Array.from(host.childNodes, (node) => (node.nodeType === Node.COMMENT_NODE ? node[PORTALED] : node)).find((node) => node?.classList?.contains("drawer-viewport"));
    return {
      body: ids(viewport?.querySelectorAll(".drawer-body > [data-id]") ?? []),
      actions: ids(viewport?.querySelectorAll(".drawer-actions > [data-id]") ?? []),
      portaled: viewport?.parentNode === document.body,
      context: host.querySelectorAll(":scope > [data-nanaos-portal-context]").length,
      total: host.querySelectorAll("[data-id]").length + (viewport?.parentNode === document.body ? viewport.querySelectorAll("[data-id]").length : 0),
    };
  };
  const drawerRow = (id, slot) => {
    const node = Object.assign(document.createElement(slot ? "button" : "div"), { textContent: id });
    if (slot) node.slot = slot;
    node.dataset.id = id;
    return node;
  };
  const drawer = document.createElement("n-drawer");
  drawer.setAttribute("heading", "Drawer");
  const first = drawerRow("a");
  drawer.append(first, drawerRow("go", "actions"));
  currentHost = () => drawer;
  const closedDrawer = (body) => ({ body, actions: ["go"], portaled: false, context: 0, total: body.length + 1 });
  const openDrawer = (body) => ({ body, actions: ["go"], portaled: true, context: 1, total: body.length + 1 });
  await check("Drawer mounts with its body and actions", () => document.body.append(drawer), drawerState, closedDrawer(["a"]), { mount: true });
  await check("Drawer opens with its body and actions in the portaled viewport", () => { drawer.open = true; }, drawerState, openDrawer(["a"]), { wait: FRAMES });
  await check("Drawer takes a child appended while open", () => drawer.append(drawerRow("b")), drawerState, openDrawer(["a", "b"]), { wait: FRAMES });
  await check("Drawer gives up a child removed while open", () => drawer.removeChild(first), drawerState, openDrawer(["b"]), { wait: FRAMES });
  await check("Drawer closes with its body and actions", () => { drawer.open = false; }, drawerState, closedDrawer(["b"]), { wait: FRAMES });
  await check("Drawer reopens without taking its own viewport for a child", () => { drawer.open = true; }, drawerState, openDrawer(["b"]), { wait: FRAMES });
  await check("Drawer closes again", () => { drawer.open = false; }, drawerState, closedDrawer(["b"]), { wait: FRAMES });

  // The same through React, which changes the rows while the drawer is open.
  currentHost = () => container.firstElementChild;
  const reactDrawer = (open, rows) => h(Drawer, { open, heading: "Drawer" },
    rows.map((id) => h("div", { key: id, "data-id": id }, id)),
    h("button", { key: "go", type: "button", slot: "actions", "data-id": "go" }, "go"));
  const drawerStep = (name, element, expected, options) => check(name, () => flushSync(() => reactRoot.render(element)), drawerState, expected, { wait: FRAMES, ...options });
  await drawerStep("React Drawer mounts closed", reactDrawer(false, ["r1", "r2"]), closedDrawer(["r1", "r2"]), { mount: true });
  await drawerStep("React Drawer opens with its rows", reactDrawer(true, ["r1", "r2"]), openDrawer(["r1", "r2"]));
  await drawerStep("React Drawer reorders and adds rows while open", reactDrawer(true, ["r2", "r3", "r1"]), openDrawer(["r2", "r3", "r1"]));
  await drawerStep("React Drawer filters rows while open", reactDrawer(true, ["r3"]), openDrawer(["r3"]));
  await drawerStep("React Drawer closes with its rows", reactDrawer(false, ["r3"]), closedDrawer(["r3"]));
  await drawerStep("React Drawer reopens with rows changed while closed", reactDrawer(true, ["r3", "r4"]), openDrawer(["r3", "r4"]));
  flushSync(() => reactRoot.render(null));

  // Dialog portals its whole host after its first render, closed or open, so
  // its projected nodes never leave it.
  const dialog = document.createElement("n-dialog");
  dialog.setAttribute("heading", "Dialog");
  dialog.append(drawerRow("text"), drawerRow("ok", "actions"));
  const dialogState = (host) => ({ body: ids(host.querySelectorAll(".dialog-body > [data-id]")), actions: ids(host.querySelectorAll(".dialog-actions > [data-id]")), portaled: host.parentNode === document.body });
  const dialogParts = { body: ["text"], actions: ["ok"], portaled: true };
  currentHost = () => dialog;
  const wrapper = document.createElement("div");
  wrapper.append(dialog);
  await check("Dialog mounts with its body and actions", () => document.body.append(wrapper), dialogState, dialogParts, { mount: true });
  await check("Dialog opens with its body and actions", () => { dialog.open = true; }, dialogState, dialogParts, { wait: FRAMES });
  await check("Dialog closes with its body and actions", () => { dialog.open = false; }, dialogState, dialogParts, { wait: FRAMES });
  await check("Dialog reopens with its body and actions", () => { dialog.open = true; }, dialogState, dialogParts, { wait: FRAMES });
}

run().catch((error) => errors.push(String(error))).finally(() => {
  document.getElementById("result").textContent = JSON.stringify(results.length ? results : [{ name: "page", pass: false, errors }]);
});
`;

async function main() {
  if (!CHROME || !existsSync(CHROME)) {
    console.error(`Chrome not found${CHROME ? ` at ${CHROME}` : ` for ${process.platform}`}; set CHROME_PATH.`);
    process.exit(1);
  }
  const dir = await fs.mkdtemp(path.join(os.tmpdir(), "nanaos-react-children-"));
  await build({
    stdin: { contents: page, resolveDir: root, loader: "js", sourcefile: "react-children.page.js" },
    bundle: true,
    format: "iife",
    platform: "browser",
    target: "es2022",
    define: { "process.env.NODE_ENV": '"development"' },
    outfile: path.join(dir, "page.js"),
    logLevel: "error",
  });
  await fs.writeFile(path.join(dir, "index.html"), '<!doctype html><meta charset="utf-8"><div id="app"></div><pre id="result"></pre><script src="page.js"></script>\n');
  const dom = await new Promise((resolve, reject) => {
    execFile(CHROME, [
      "--headless=new", "--disable-gpu", "--no-first-run", "--no-default-browser-check",
      `--user-data-dir=${path.join(dir, "profile")}`, "--virtual-time-budget=20000", "--dump-dom",
      `file://${path.join(dir, "index.html")}`,
    ], { maxBuffer: 16 * 1024 * 1024 }, (error, stdout) => (error ? reject(error) : resolve(stdout)));
  });
  await fs.rm(dir, { recursive: true, force: true });
  // The last step leaves a modal Dialog open, so the page around it, this
  // element included, is inert: read it whatever attributes it has.
  const json = dom.match(/<pre id="result"[^>]*>([^<]*)<\/pre>/)?.[1];
  if (!json) {
    console.error("The page did not finish; no results were written.");
    process.exit(1);
  }
  const results = JSON.parse(json.replace(/&quot;/g, '"').replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&amp;/g, "&"));
  for (const result of results) {
    console.log(`${result.pass ? "pass" : "FAIL"}  ${result.name}`);
    if (!result.pass) {
      console.log(`      expected ${JSON.stringify(result.expected)}`);
      console.log(`      actual   ${JSON.stringify(result.actual)}`);
      for (const error of result.errors ?? []) console.log(`      error    ${error}`);
    }
  }
  const failed = results.filter((result) => !result.pass).length;
  console.log(failed ? `${failed} of ${results.length} steps failed.` : `All ${results.length} steps passed.`);
  process.exit(failed ? 1 : 0);
}

await main();
