// Inline page scripts and head extras for component catalog pages.

import { escapeHtml } from "../../lib/recipe-shared.mjs";
import { indent } from "./markup.mjs";
import { contentSlotsConstraintScript } from "./controls.mjs";

function mountModeTabsScript(recipe) {
  if (
    !Array.isArray(recipe.playgroundModes) ||
    recipe.playgroundModes.length === 0
  )
    return "";
  const playgroundId = `${recipe.slug}-playground`;
  const fallbackMode = recipe.playgroundModes[0].value;
  return `<script type="module">
    // The mode radio the template reads exists only once the hidden carrier's
    // Radio Group and Radios have rendered (each host is then hydrated). A sync
    // that runs earlier, such as a ?mode= load or a tab chosen during
    // hydration, checks the radio as soon as the carrier is ready.
    function onModeCarrierReady(playground, sync) {
      const hosts = Array.from(playground.querySelectorAll(".playground__mode-control :is(n-radio-group, n-radio)"));
      const ready = () => hosts.every((host) => host.classList.contains("hydrated"));
      if (ready()) {
        sync();
        return;
      }
      const observer = new MutationObserver(() => {
        if (!ready()) return;
        observer.disconnect();
        sync();
      });
      hosts.forEach((host) => observer.observe(host, { attributes: true, attributeFilter: ["class"] }));
    }

    function syncPlaygroundMode(playground, mode) {
      playground.dataset.mode = mode;
      onModeCarrierReady(playground, () => {
        // A later tab choice supersedes a sync that was still waiting.
        if (playground.dataset.mode !== mode) return;
        const radio = playground.querySelector(\`input[name="mode"][value="\${mode}"]\`);
        if (radio && !radio.checked) {
          radio.checked = true;
          radio.dispatchEvent(new Event("change", { bubbles: true }));
        }
      });
      playground.querySelectorAll("[data-mode-target]").forEach((btn) => {
        const active = btn.dataset.modeTarget === mode;
        btn.setAttribute("aria-selected", String(active));
        btn.tabIndex = active ? 0 : -1;
      });
    }

    function initPlaygroundModes() {
      const playground = document.querySelector('[data-playground-id="${playgroundId}"]');
      if (!playground) return;
      const tabs = Array.from(playground.querySelectorAll("[data-mode-target]"));
      playground.addEventListener("click", (event) => {
        const btn = event.target.closest("[data-mode-target]");
        if (!btn || !playground.contains(btn)) return;
        syncPlaygroundMode(playground, btn.dataset.modeTarget);
      });
      playground.addEventListener("keydown", (event) => {
        const btn = event.target.closest("[data-mode-target]");
        if (!btn || !playground.contains(btn)) return;
        const tabs = Array.from(playground.querySelectorAll("[data-mode-target]"));
        const index = tabs.indexOf(btn);
        const last = tabs.length - 1;
        const orientation = btn.closest('[role="tablist"]')?.getAttribute("aria-orientation") || "horizontal";
        let nextIndex = index;
        if ((orientation === "horizontal" && event.key === "ArrowRight") || (orientation === "vertical" && event.key === "ArrowDown")) nextIndex = index === last ? 0 : index + 1;
        else if ((orientation === "horizontal" && event.key === "ArrowLeft") || (orientation === "vertical" && event.key === "ArrowUp")) nextIndex = index === 0 ? last : index - 1;
        else if (event.key === "Home") nextIndex = 0;
        else if (event.key === "End") nextIndex = last;
        else if (event.key === "Enter" || event.key === " ") nextIndex = index;
        else return;
        event.preventDefault();
        const next = tabs[nextIndex];
        syncPlaygroundMode(playground, next.dataset.modeTarget);
        next.focus();
      });
      const checked = playground.querySelector('input[name="mode"]:checked');
      const requested = new URLSearchParams(window.location.search).get("mode");
      const requestedTab = tabs.find((tab) => tab.dataset.modeTarget === requested);
      syncPlaygroundMode(playground, requestedTab ? requested : checked?.value || playground.dataset.mode || "${fallbackMode}");
    }

    if (document.readyState === "loading") {
      document.addEventListener("DOMContentLoaded", initPlaygroundModes, { once: true });
    } else {
      initPlaygroundModes();
    }
  </script>`;
}

export function catalogPageScripts(recipe) {
  const modeTabsScript = mountModeTabsScript(recipe);
  const interactionScript = catalogPageInteractionScript(recipe);
  const constraintScript = catalogPageConstraintScript(recipe);
  return [modeTabsScript, contentSlotsConstraintScript(recipe), interactionScript, constraintScript]
    .filter(Boolean)
    .join("\n");
}

function catalogPageInteractionScript(recipe) {
  if (recipe.slug === "binary-selector") {
    return `<script type="module">
    document.addEventListener("binary-selector-change", (event) => {
      const selector = event.target instanceof Element
        ? event.target.closest("n-binary-selector")
        : null;
      const playground = selector?.closest('[data-playground-id="binary-selector-playground"]');
      if (!playground) return;
      const value = String(
        event.detail?.value ?? selector.value ?? selector.getAttribute("value") ?? ""
      ).trim();
      if (value !== "light" && value !== "dark") return;
      playground.querySelector(".playground__viewport")?.setAttribute("data-theme", value);
      const control = playground.querySelector('input[data-prop="value"]');
      if (!(control instanceof HTMLInputElement) || control.value === value) return;
      control.value = value;
      control.dispatchEvent(new Event("change", { bubbles: true }));
    });
  </script>`;
  }

  if (recipe.slug === "list") {
    return `<script type="module">
    const eventTarget = (event) => event.target instanceof Element ? event.target : null;
    const sortableListItems = (root) => Array.from(root.querySelectorAll("[data-list-sortable-item]"));
    const sortableListLabel = (item) =>
      item.querySelector('[data-composition-role="title"], [data-composition-role="headline"], [data-composition-role="display"], .list__item-label')?.textContent?.trim() || "Row";
    const moveNodeBefore = (parent, node, reference) => {
      if (typeof parent.moveBefore === "function") parent.moveBefore(node, reference);
      else parent.insertBefore(node, reference);
    };
    const setSortableListDragged = (item, dragged) => {
      item.toggleAttribute("data-dragged", dragged);
      item.toggleAttribute("dragged", dragged);
      if ("draggable" in item) item.draggable = true;
    };
    const setOnlySortableListDragged = (root, item) => {
      sortableListItems(root).forEach((other) => setSortableListDragged(other, other === item));
    };
    const clearSortableListDropTargets = (root) => {
      root.querySelectorAll("[data-drop-target]").forEach((item) => item.removeAttribute("data-drop-target"));
    };
    const clearSortableListDragged = (root) => {
      sortableListItems(root).forEach((item) => setSortableListDragged(item, false));
    };
    const syncSortableList = (root) => {
      const items = sortableListItems(root);
      const size = String(items.length);
      items.forEach((item, index) => {
        item.setAttribute("aria-posinset", String(index + 1));
        item.setAttribute("aria-setsize", size);
        if (!item.hasAttribute("type") && item.tagName === "BUTTON") item.setAttribute("type", "button");
        if (!item.hasAttribute("draggable")) item.setAttribute("draggable", "true");
        const marker = item.querySelector(".list__item-end");
        if (marker) marker.textContent = String(index + 1);
      });
    };
    const announceSortableListMove = (root, item) => {
      const status = root.querySelector("[data-list-sortable-status]");
      const items = sortableListItems(root);
      const index = items.indexOf(item);
      if (status && index >= 0) status.textContent = sortableListLabel(item) + " moved to position " + (index + 1) + " of " + items.length + ".";
    };
    const moveSortableListItem = (root, item, direction) => {
      const sibling = direction === "up" ? item.previousElementSibling : item.nextElementSibling;
      if (!sibling?.matches("[data-list-sortable-item]") || !item.parentElement) return;
      const reference = direction === "up" ? sibling : sibling.nextElementSibling;
      moveNodeBefore(item.parentElement, item, reference);
      setOnlySortableListDragged(root, item);
      syncSortableList(root);
      announceSortableListMove(root, item);
      item.focus();
    };
    const initSortableList = (root) => {
      if (root.dataset.listSortableReady === "true") return;
      root.dataset.listSortableReady = "true";
      syncSortableList(root);
      root.addEventListener("keydown", (event) => {
        if (event.key !== "ArrowUp" && event.key !== "ArrowDown") return;
        const item = eventTarget(event)?.closest("[data-list-sortable-item]");
        if (!item || !root.contains(item)) return;
        event.preventDefault();
        moveSortableListItem(root, item, event.key === "ArrowUp" ? "up" : "down");
      });
      root.addEventListener("dragstart", (event) => {
        const item = eventTarget(event)?.closest("[data-list-sortable-item]");
        if (!item || !root.contains(item)) return;
        const dragRect = item.getBoundingClientRect();
        setOnlySortableListDragged(root, item);
        root.dataset.draggingId = item.dataset.listId || sortableListLabel(item);
        if (event.dataTransfer) {
          event.dataTransfer.effectAllowed = "move";
          event.dataTransfer.setData("text/plain", root.dataset.draggingId);
          event.dataTransfer.setDragImage(item, event.clientX - dragRect.left, event.clientY - dragRect.top);
        }
      });
      root.addEventListener("dragover", (event) => {
        const dragging = root.querySelector("[data-list-sortable-item][data-dragged]");
        const over = eventTarget(event)?.closest("[data-list-sortable-item]");
        if (!dragging || !over || dragging === over || !root.contains(over)) return;
        event.preventDefault();
        clearSortableListDropTargets(root);
        over.setAttribute("data-drop-target", "");
        if (event.dataTransfer) event.dataTransfer.dropEffect = "move";
      });
      root.addEventListener("drop", (event) => {
        const dragging = root.querySelector("[data-list-sortable-item][data-dragged]");
        const over = eventTarget(event)?.closest("[data-list-sortable-item]");
        if (!dragging || !over || dragging === over || !root.contains(over) || !dragging.parentElement) return;
        event.preventDefault();
        const items = sortableListItems(root);
        const reference = items.indexOf(over) < items.indexOf(dragging) ? over : over.nextElementSibling;
        moveNodeBefore(dragging.parentElement, dragging, reference);
        clearSortableListDropTargets(root);
        setOnlySortableListDragged(root, dragging);
        syncSortableList(root);
        announceSortableListMove(root, dragging);
      });
      root.addEventListener("dragend", () => {
        clearSortableListDropTargets(root);
        clearSortableListDragged(root);
        delete root.dataset.draggingId;
      });
    };
    const initSortableLists = () => {
      document.querySelectorAll("#examples [data-list-sortable]").forEach(initSortableList);
    };
    if (document.readyState === "loading") {
      document.addEventListener("DOMContentLoaded", () => requestAnimationFrame(initSortableLists), { once: true });
    } else {
      requestAnimationFrame(initSortableLists);
    }
  </script>`;
  }

  if (recipe.slug === "combobox") {
    // The Combobox never fetches. This page plays the server for the Preview
    // hosts marked data-combobox-demo (people) and for a Playground stage
    // Combobox that names records in data-live-preview-search: on
    // combobox-query-change it sets loading, waits like a network call, then
    // replaces options with the records whose name holds the query.
    return `<script type="module">
    import { answerComboboxQuery, comboboxDemoRecords, COMBOBOX_DEMO_RECORDS } from "../assets/js/combobox-demo-search.js";
    const demoHosts = () => Array.from(document.querySelectorAll("#examples n-combobox[data-combobox-demo]"));
    const stageHosts = () => Array.from(document.querySelectorAll('[data-playground-id="combobox-playground"] [data-playground-stage] n-combobox[data-live-preview-search]'));
    const recordsFor = (host) => host.matches("[data-combobox-demo]") ? COMBOBOX_DEMO_RECORDS.people : comboboxDemoRecords(host);

    document.addEventListener("combobox-query-change", (event) => {
      const host = event.target instanceof Element ? event.target.closest("n-combobox") : null;
      if (!host || !(demoHosts().includes(host) || stageHosts().includes(host))) return;
      const records = recordsFor(host);
      if (records) answerComboboxQuery(host, event.detail.query, records);
    });
    // A stage render brings a new Combobox; its first results load at once.
    document.addEventListener("catalog:playground-rendered", () => {
      stageHosts().forEach((host) => answerComboboxQuery(host, "", recordsFor(host)));
    });

    const initComboboxDemos = () => [...demoHosts(), ...stageHosts()].forEach((host) => answerComboboxQuery(host, "", recordsFor(host)));
    if (document.readyState === "loading") {
      document.addEventListener("DOMContentLoaded", initComboboxDemos, { once: true });
    } else {
      initComboboxDemos();
    }
  </script>`;
  }

  if (recipe.slug === "pagination") {
    // The Pagination only asks: it fires pagination-change and waits for the
    // consumer to set the state. This page plays the consumer (a server that
    // pages 100 rows) for the Preview example marked data-pagination-demo, and
    // says under it what the Pagination asked for.
    return `<script type="module">
    const demoHosts = () => Array.from(document.querySelectorAll("#examples n-pagination[data-pagination-demo]"));
    const demoStatus = (host, text) => {
      let status = host.nextElementSibling;
      if (!status?.matches("[data-pagination-demo-status]")) {
        status = document.createElement("p");
        status.className = "preview-table__note";
        status.setAttribute("role", "status");
        status.setAttribute("data-pagination-demo-status", "");
        host.after(status);
      }
      status.textContent = text;
    };

    document.addEventListener("pagination-change", (event) => {
      const host = event.target instanceof Element ? event.target.closest("n-pagination[data-pagination-demo]") : null;
      if (!host || !demoHosts().includes(host)) return;
      // A router would load the rows here. preventDefault() keeps the link
      // from navigating to its href.
      event.preventDefault();
      const { page, pageSize, previousPage, previousPageSize } = event.detail;
      const total = Number(host.getAttribute("total"));
      host.setAttribute("page-size", String(pageSize));
      host.setAttribute("page-count", String(Math.max(1, Math.ceil(total / pageSize))));
      host.setAttribute("page", String(page));
      demoStatus(host, "pagination-change asked for { page: " + page + ", pageSize: " + pageSize + ", previousPage: " + previousPage + ", previousPageSize: " + previousPageSize + " }. This page called preventDefault(), then set page, page-size and page-count.");
    });

    const initPaginationDemos = () => {
      demoHosts().forEach((host) => demoStatus(host, "Press a page link or choose another page size. The Pagination fires pagination-change and waits; this page plays the server and sets page, page-size and page-count."));
    };
    if (document.readyState === "loading") {
      document.addEventListener("DOMContentLoaded", initPaginationDemos, { once: true });
    } else {
      initPaginationDemos();
    }
  </script>`;
  }

  if (recipe.slug === "drawer") {
    // The Preview example marked data-<slug>-demo="before-script" holds a frame
    // whose open markup waits through defer-hydration. Run the script releases
    // it inside the frame and the page prints the popup's box before and after,
    // what the adopted popup is named, where focus went, and how it closed.
    const slug = recipe.slug;
    return `<script type="module">
    const box = (popup) => { const r = popup.getBoundingClientRect(); return Math.round(r.width) + " x " + Math.round(r.height) + "px at " + Math.round(r.x) + ", " + Math.round(r.y); };
    const initBeforeScript = (root) => {
      if (root.dataset.demoReady) return;
      root.dataset.demoReady = "";
      const status = document.createElement("p");
      status.className = "preview-table__note";
      status.setAttribute("role", "status");
      root.after(status);
      const frame = root.querySelector("iframe");
      const popups = () => Array.from(frame.contentDocument?.querySelectorAll(".${slug}-popup") ?? []);
      const ready = () => { const popup = popups()[0]; if (popup) status.textContent = "Waiting for the script: the open markup draws the popup " + box(popup) + "."; };
      frame.addEventListener("load", ready);
      ready();
      root.querySelector("[data-${slug}-demo-upgrade]")?.addEventListener("click", async () => {
        const doc = frame.contentDocument;
        const host = doc?.querySelector("n-${slug}");
        if (!doc || !host) return;
        const before = box(popups()[0]);
        await frame.contentWindow.customElements.whenDefined("n-${slug}");
        host.removeAttribute("defer-hydration");
        await host.updateComplete;
        await new Promise((resolve) => frame.contentWindow.requestAnimationFrame(() => frame.contentWindow.requestAnimationFrame(resolve)));
        // The initial focus lands after a short delay, as for any opening.
        await new Promise((resolve) => setTimeout(resolve, 150));
        const found = popups();
        const popup = found[0];
        const name = doc.getElementById(popup.getAttribute("aria-labelledby"))?.textContent ?? "";
        // The frame does not have the focus when Run the script is pressed in
        // this page, so the adopted overlay moves none.
        const label = (element) => (element.getAttribute("aria-label") || element.textContent.trim() || element.localName).replace(/\\s+/g, " ");
        const kept = document.activeElement && document.activeElement !== document.body ? label(document.activeElement) : "this page";
        const kind = "Drawer";
        status.textContent = "Before the script: " + before + ". Adopted: " + box(popup) + ", " + found.length + " popup, role " + popup.getAttribute("role") + ", aria-modal " + popup.getAttribute("aria-modal") + ", named " + name + ". Focus stays on " + kept + ": the frame does not have the focus, so the " + kind + " moved none. Tab into the frame, or press in it, and focus goes into the " + kind + ".";
        const entered = (event) => {
          if (!popup.contains(event.target) && !event.target.closest?.("n-${slug}")) return;
          doc.removeEventListener("focusin", entered, true);
          status.textContent = "Focus went into the " + kind + ", on " + label(event.target) + ". Escape or its close button closes it.";
        };
        doc.addEventListener("focusin", entered, true);
        doc.addEventListener("${slug}-change", (event) => {
          if (event.detail.open) return;
          // Read once the exit is over: a control inside the closed overlay
          // holds the focus until then.
          setTimeout(() => {
            const active = doc.activeElement;
            const inside = active && (popup.contains(active) || active.closest?.("n-${slug}"));
            const back = doc.hasFocus() && active && active !== doc.body && !inside ? label(active) + ", where it entered the frame" : "the frame's document: the focus came in on the " + kind + " itself, so there is nothing to return it to";
            status.textContent = "Closed (" + event.detail.reason + "). Focus is on " + back + ".";
          }, 700);
        });
      }, { once: true });
    };
    const initAll = () => document.querySelectorAll('#examples [data-${slug}-demo="before-script"]').forEach(initBeforeScript);
    if (document.readyState === "loading") {
      document.addEventListener("DOMContentLoaded", initAll, { once: true });
    } else {
      initAll();
    }
  </script>`;
  }

  if (recipe.slug === "dropdown-menu") {
    // anchorRect: the menu does not watch the text. This page plays the editor
    // for the Preview example marked data-dropdown-menu-demo="caret": when the
    // text before the caret ends in a slash and a few letters, it sets
    // options to the matching blocks, anchorRect to that text's rectangle,
    // and open. It says under the example what the menu reported.
    return `<script type="module">
    const BLOCKS = [
      ["heading-2", "Heading 2", "title"], ["heading-3", "Heading 3", "title"], ["bulleted-list", "Bulleted list", "format_list_bulleted"],
      ["numbered-list", "Numbered list", "format_list_numbered"], ["quote", "Quote", "format_quote"], ["image", "Image", "image"], ["code", "Code", "code"],
    ].map(([value, label, startIcon]) => ({ value, label, startIcon }));
    const initCaretDemo = (demo) => {
      const prompt = demo.querySelector("n-prompt-input");
      const menu = demo.querySelector("n-dropdown-menu");
      if (!prompt || !menu || demo.dataset.demoReady) return;
      demo.dataset.demoReady = "";
      const status = document.createElement("p");
      status.className = "preview-table__note";
      status.setAttribute("role", "status");
      demo.after(status);
      // Read only: the Prompt Input owns its editable node.
      const editor = () => prompt.querySelector("[contenteditable]");
      // The slash and the letters after it, as a Range that ends at the caret.
      const slashRange = () => {
        const selection = document.getSelection();
        const input = editor();
        if (!selection || !selection.isCollapsed || !selection.rangeCount || !input?.contains(selection.anchorNode)) return null;
        const node = selection.anchorNode;
        if (node.nodeType !== Node.TEXT_NODE) return null;
        const before = node.textContent.slice(0, selection.anchorOffset);
        const match = /(?:^|\\s)\\/([\\p{L}\\p{N}-]*)$/u.exec(before);
        if (!match) return null;
        const range = document.createRange();
        range.setStart(node, selection.anchorOffset - match[1].length - 1);
        range.setEnd(node, selection.anchorOffset);
        return { range, query: match[1].toLowerCase() };
      };
      const sync = () => {
        const found = slashRange();
        const options = found ? BLOCKS.filter((block) => block.label.toLowerCase().includes(found.query)) : [];
        if (!found || !options.length) {
          menu.open = false;
          return;
        }
        menu.options = options;
        menu.anchorRect = found.range.getBoundingClientRect();
        if (!menu.open) status.textContent = "";
        menu.open = true;
      };
      prompt.addEventListener("input", sync);
      document.addEventListener("selectionchange", () => { if (menu.open) sync(); });
      window.addEventListener("scroll", () => { if (menu.open) sync(); }, true);
      let chose = false;
      menu.addEventListener("dropdown-menu-select", (event) => {
        chose = true;
        // A command is not a choice to remember: no check mark next time.
        menu.selected = "";
        status.textContent = 'dropdown-menu-select { value: "' + event.detail.value + '", label: "' + event.detail.label + '" }. An editor would now replace the slash text with this block; focus is still in the text.';
      });
      menu.addEventListener("dropdown-menu-change", (event) => {
        if (!event.detail.open && !chose) status.textContent = "dropdown-menu-change { open: false }. The person dismissed the menu with Escape, Tab or a press outside it.";
        chose = false;
      });
    };
    const initCaretDemos = () => document.querySelectorAll('#examples [data-dropdown-menu-demo="caret"]').forEach(initCaretDemo);
    if (document.readyState === "loading") {
      document.addEventListener("DOMContentLoaded", initCaretDemos, { once: true });
    } else {
      initCaretDemos();
    }
  </script>`;
  }

  if (recipe.slug === "popover") {
    // anchorRect: the Popover does not watch the text. This page plays the
    // editor for the Preview example marked data-popover-demo="selection":
    // while words are selected in the text it sets anchorRect to the
    // selection's rectangle and open, and it follows the selection on scroll.
    // Escape or an outside press dismisses the toolbar until the selection
    // collapses. It says under the example what happened.
    return `<script type="module">
    const initSelectionDemo = (demo) => {
      const prompt = demo.querySelector("n-prompt-input");
      const popover = demo.querySelector("n-popover");
      if (!prompt || !popover || demo.dataset.demoReady) return;
      demo.dataset.demoReady = "";
      const status = document.createElement("p");
      status.className = "preview-table__note";
      status.setAttribute("role", "status");
      demo.after(status);
      // Read only: the Prompt Input owns its editable node.
      const editor = () => prompt.querySelector("[contenteditable]");
      let dismissed = false;
      const selectedRange = () => {
        const selection = document.getSelection();
        if (!selection || selection.isCollapsed || !selection.rangeCount) return null;
        const range = selection.getRangeAt(0);
        return editor()?.contains(range.commonAncestorContainer) ? range : null;
      };
      const sync = () => {
        const range = selectedRange();
        if (!range) {
          // A collapsed selection ends the toolbar, unless focus is inside it.
          if (!popover.contains(document.activeElement)) {
            dismissed = false;
            popover.open = false;
          }
          return;
        }
        if (dismissed) return;
        popover.anchorRect = range.getBoundingClientRect();
        popover.open = true;
      };
      document.addEventListener("selectionchange", sync);
      window.addEventListener("scroll", () => { if (popover.open) sync(); }, true);
      window.addEventListener("resize", () => { if (popover.open) sync(); });
      popover.addEventListener("popover-change", (event) => {
        if (event.detail.open) return;
        dismissed = true;
        status.textContent = "popover-change { open: false }. Focus is back in the text, and the toolbar waits for a new selection.";
      });
      popover.addEventListener("click", (event) => {
        const button = event.target instanceof Element ? event.target.closest("n-button, n-toggle") : null;
        if (button) status.textContent = button.getAttribute("label") + " pressed. An editor would format the selection; press Escape to go back to the text.";
      });
    };
    const initSelectionDemos = () => document.querySelectorAll('#examples [data-popover-demo="selection"]').forEach(initSelectionDemo);
    if (document.readyState === "loading") {
      document.addEventListener("DOMContentLoaded", initSelectionDemos, { once: true });
    } else {
      initSelectionDemos();
    }
  </script>`;
  }

  if (recipe.slug === "select" || recipe.slug === "input" || recipe.slug === "button") {
    // A native form needs no script: the browser submits it. This page only
    // shows what the form would send. For the Preview example marked
    // data-<slug>-demo="native-form" it stops the navigation and prints the
    // query string the form submits (with the pressed button's own name and
    // value), prints it again after a reset, and releases every host that
    // waits to hydrate when Run the script is pressed.
    // A form names in data-demo-mask the fields whose value it never prints
    // (a password): each character shows as a bullet.
    const tag = `n-${recipe.slug}`;
    const waitingLead = recipe.slug === "input"
      ? "The password field and the Sign in and Reset buttons wait for their script, so the native control inside each is the control."
      : recipe.slug === "button"
        ? "Save and Reset wait for their script, so the native button inside each is the control."
        : "The first field and the Filter and Reset buttons wait for their script, so the native control inside each is the control.";
    return `<script type="module">
    const initNativeForm = (form) => {
      if (form.dataset.demoReady) return;
      form.dataset.demoReady = "";
      const status = document.createElement("p");
      status.className = "preview-table__note";
      status.setAttribute("role", "status");
      form.after(status);
      const masked = (form.dataset.demoMask || "").split(" ").filter(Boolean);
      const query = (submitter) => Array.from(new FormData(form, submitter), ([name, value]) => masked.includes(name)
        ? name + "=" + "\u2022".repeat(String(value).length)
        : new URLSearchParams([[name, String(value)]]).toString()).join("&");
      const waiting = () => form.querySelectorAll("[defer-hydration]").length;
      const say = (lead, submitter) => { status.textContent = lead + " The form holds: " + (query(submitter) || "nothing") + "."; };
      // A rendered host adds its form controls on its first render: print
      // once the element is defined and has drawn.
      customElements.whenDefined("${tag}").then(() => requestAnimationFrame(() => say(waiting() ? ${JSON.stringify(waitingLead)} : "Every field has rendered.")));
      form.addEventListener("submit", (event) => {
        event.preventDefault();
        say("Submitted (this page stopped the navigation).", event.submitter);
      });
      form.addEventListener("reset", () => setTimeout(() => say("Reset."), 50));
      form.addEventListener("invalid", () => setTimeout(() => { status.textContent = "The form's own validation stopped the submission."; }, 50), true);
      form.querySelector("[data-demo-upgrade]")?.addEventListener("click", () => {
        form.querySelectorAll("[defer-hydration]").forEach((host) => host.removeAttribute("defer-hydration"));
        setTimeout(() => say("The script ran: each native control was upgraded in place."), 100);
      });
    };
    const initNativeForms = () => document.querySelectorAll('#examples form[data-${recipe.slug}-demo="native-form"]').forEach(initNativeForm);
    if (document.readyState === "loading") {
      document.addEventListener("DOMContentLoaded", initNativeForms, { once: true });
    } else {
      initNativeForms();
    }
  </script>`;
  }

  if (recipe.slug === "table") {
    // The Table only asks: it fires an event and waits for the consumer to
    // set the state. This page plays the consumer for the Preview examples
    // marked data-table-demo, and says under each one what the Table asked for.
    return `<script type="module">
    import { sortTableDemoRows } from "../assets/js/table-demo-sort.js";
    const demoHosts = (name) => Array.from(document.querySelectorAll("#examples n-table[data-table-demo]"))
      .filter((host) => host.dataset.tableDemo.split(" ").includes(name));
    const demoHost = (event, name) => {
      const host = event.target instanceof Element ? event.target.closest("n-table[data-table-demo]") : null;
      return host && demoHosts(name).includes(host) ? host : null;
    };
    const demoStatus = (host, text) => {
      let status = host.nextElementSibling;
      if (!status?.matches("[data-table-demo-status]")) {
        status = document.createElement("p");
        status.className = "preview-table__note";
        status.setAttribute("role", "status");
        status.setAttribute("data-table-demo-status", "");
        host.after(status);
      }
      status.textContent = text;
    };

    document.addEventListener("table-sort", (event) => {
      // The Playground stage sorts too, without a status line.
      const stageHost = event.target instanceof Element
        ? event.target.closest('[data-playground-id="table-playground"] [data-playground-stage] n-table')
        : null;
      if (stageHost) {
        sortTableDemoRows(stageHost, event.detail);
        return;
      }
      const host = demoHost(event, "sort");
      if (!host || !sortTableDemoRows(host, event.detail)) return;
      const { column, direction } = event.detail;
      demoStatus(host, 'table-sort asked for { column: "' + column + '", direction: "' + direction + '" }. This page sorted the rows, then set sort-column and sort-direction.');
    });

    document.addEventListener("table-selection-change", (event) => {
      const host = demoHost(event, "selection");
      if (!host) return;
      const { selected } = event.detail;
      demoStatus(host, "table-selection-change: selected = [" + selected.map((id) => '"' + id + '"').join(", ") + "]. The Table then set data-selected on those rows.");
    });

    // The columns example: a Checkbox under the table plays the consumer's
    // chooser and sets data-hidden on the Updated column.
    const initColumnsDemo = (host) => {
      const column = host.querySelector('col[data-column="updated"]');
      if (!column || host.nextElementSibling?.matches("[data-table-demo-toggle]")) return;
      const toggle = document.createElement("n-checkbox");
      toggle.setAttribute("label", "Show the Updated column");
      toggle.setAttribute("size", "14");
      toggle.setAttribute("data-table-demo-toggle", "");
      host.after(toggle);
      toggle.addEventListener("checkbox-change", (event) => {
        column.toggleAttribute("data-hidden", !event.detail.checked);
        demoStatus(toggle, event.detail.checked
          ? "The page removed data-hidden from the Updated col: its header and cells are back, and column sizing gave it its width."
          : "The page set data-hidden on the Updated col: its header and cells left together, and the other columns took the room.");
      });
      demoStatus(toggle, "The Updated column starts hidden through data-hidden on its col. Check the box: this page, not the Table, sets the attribute. Each row ends in an actions cell with one icon-only Button named for its row.");
    };

    const initTableDemos = () => {
      demoHosts("columns").forEach(initColumnsDemo);
      demoHosts("sort").forEach((host) => demoStatus(host, "Press Title, Status or Updated. The Table fires table-sort and waits; this page sorts the rows and sets sort-column and sort-direction."));
      demoHosts("fold").forEach((host) => demoStatus(host.closest("n-resize-frame") ?? host, "The frame starts 360px wide, so the rows are stacked. Drag its corner wider than 600px, or focus the corner and press End, and the table returns to columns."));
      demoHosts("selection").forEach((host) => demoStatus(host, "The first row starts selected through data-selected, so the header box shows indeterminate. Check a row or the header box: the Table fires table-selection-change with the selected row ids."));
    };
    if (document.readyState === "loading") {
      document.addEventListener("DOMContentLoaded", initTableDemos, { once: true });
    } else {
      initTableDemos();
    }
  </script>`;
  }

  return "";
}

function catalogPageConstraintScript(recipe) {
  if (recipe.slug === "toggle") {
    return `<script type="module">
    // A grouped rail is filled: choosing layout=grouped selects surface=filled
    // before the shared Playground listener renders the new state.
    function syncTogglePlaygroundComposition(event) {
      const layout = event.target instanceof Element
        ? event.target.closest('[data-playground-id="toggle-playground"] [data-playground-controls] n-toggle-group[data-prop="layout"]')
        : null;
      if (!layout || String(event.detail?.value ?? layout.value) !== "grouped") return;

      const surface = layout
        .closest("[data-playground-controls]")
        ?.querySelector('[data-prop="surface"]');
      if (!surface) return;
      surface.value = "filled";
      surface.setAttribute("value", "filled");
    }

    document.addEventListener("toggle-group-change", syncTogglePlaygroundComposition, { capture: true });
  </script>`;
  }

  if (recipe.slug === "card") {
    return `<script type="module">
    const INLINE_MEDIA_PLACEMENTS = new Set([
      "inline-start",
      "inline-start-inner",
      "inline-start-separate",
      "inline-end",
      "inline-end-inner",
      "inline-end-separate",
    ]);
    const INLINE_END_MEDIA_PLACEMENTS = new Set([
      "inline-end",
      "inline-end-inner",
      "inline-end-separate",
    ]);
    const eventTarget = (event) => event.target instanceof Element ? event.target : null;
    const sortableCardItems = (list) => Array.from(list.querySelectorAll("[data-card-sortable-item]"));
    const sortableCardLabel = (item) =>
      item.querySelector('[data-composition-role="title"], [data-composition-role="headline"], [data-composition-role="display"]')?.textContent?.trim() || "Card";
    const sortableVisualCard = (item) => item.matches(".card") ? item : item.querySelector(".card");
    const setSortableDragged = (item, dragged) => {
      item.toggleAttribute("dragged", dragged);
      item.toggleAttribute("data-dragged", dragged);
      if ("dragged" in item) item.dragged = dragged;
      sortableVisualCard(item)?.toggleAttribute("data-dragged", dragged);
    };
    const setOnlySortableDragged = (list, item) => {
      sortableCardItems(list).forEach((other) => setSortableDragged(other, other === item));
    };
    const clearSortableDropTargets = (list) => {
      list.querySelectorAll("[data-drop-target]").forEach((item) => item.removeAttribute("data-drop-target"));
    };
    const clearSortableDragged = (list) => {
      sortableCardItems(list).forEach((item) => setSortableDragged(item, false));
    };
    const syncSortableCardList = (list) => {
      const items = sortableCardItems(list);
      const size = String(items.length);
      items.forEach((item, index) => {
        if (!item.hasAttribute("tabindex")) item.tabIndex = 0;
        item.setAttribute("aria-posinset", String(index + 1));
        item.setAttribute("aria-setsize", size);
      });
    };
    const announceSortableMove = (list, item) => {
      const status = list.querySelector("[data-card-sortable-status]");
      const items = sortableCardItems(list);
      const index = items.indexOf(item);
      if (status && index >= 0) status.textContent = sortableCardLabel(item) + " moved to position " + (index + 1) + " of " + items.length + ".";
    };
    const moveSortableCard = (list, item, direction) => {
      const sibling = direction === "up" ? item.previousElementSibling : item.nextElementSibling;
      if (!sibling?.matches("[data-card-sortable-item]")) return;
      if (direction === "up") sibling.before(item);
      else sibling.after(item);
      setOnlySortableDragged(list, item);
      syncSortableCardList(list);
      announceSortableMove(list, item);
      item.focus();
    };
    const initSortableCardList = (list) => {
      if (list.dataset.cardSortableReady === "true") return;
      list.dataset.cardSortableReady = "true";
      syncSortableCardList(list);
      list.addEventListener("keydown", (event) => {
        if (event.key !== "ArrowUp" && event.key !== "ArrowDown") return;
        const item = eventTarget(event)?.closest("[data-card-sortable-item]");
        if (!item || !list.contains(item)) return;
        event.preventDefault();
        moveSortableCard(list, item, event.key === "ArrowUp" ? "up" : "down");
      });
      list.addEventListener("dragstart", (event) => {
        const item = eventTarget(event)?.closest("[data-card-sortable-item]");
        if (!item || !list.contains(item)) return;
        const dragCard = sortableVisualCard(item) || item;
        const dragRect = dragCard.getBoundingClientRect();
        setOnlySortableDragged(list, item);
        list.dataset.draggingId = item.dataset.cardId || sortableCardLabel(item);
        if (event.dataTransfer) {
          event.dataTransfer.effectAllowed = "move";
          event.dataTransfer.setData("text/plain", list.dataset.draggingId);
          event.dataTransfer.setDragImage(dragCard, event.clientX - dragRect.left, event.clientY - dragRect.top);
        }
      });
      list.addEventListener("dragover", (event) => {
        const dragging = list.querySelector("[data-card-sortable-item][data-dragged]");
        const over = eventTarget(event)?.closest("[data-card-sortable-item]");
        if (!dragging || !over || dragging === over || !list.contains(over)) return;
        event.preventDefault();
        clearSortableDropTargets(list);
        over.setAttribute("data-drop-target", "");
        if (event.dataTransfer) event.dataTransfer.dropEffect = "move";
      });
      list.addEventListener("drop", (event) => {
        const dragging = list.querySelector("[data-card-sortable-item][data-dragged]");
        const over = eventTarget(event)?.closest("[data-card-sortable-item]");
        if (!dragging || !over || dragging === over || !list.contains(over)) return;
        event.preventDefault();
        const items = sortableCardItems(list);
        if (items.indexOf(over) < items.indexOf(dragging)) over.before(dragging);
        else over.after(dragging);
        clearSortableDropTargets(list);
        setOnlySortableDragged(list, dragging);
        syncSortableCardList(list);
        announceSortableMove(list, dragging);
      });
      list.addEventListener("dragend", () => {
        clearSortableDropTargets(list);
        clearSortableDragged(list);
        delete list.dataset.draggingId;
      });
    };
    // Configuration choices are Toggle Groups or Selects, and slots are
    // Checkbox hosts: read and write them through their own value contracts.
    const cardConfiguration = (playground) => playground.querySelector("[data-playground-controls]") || playground;
    const cardChoice = (playground, name) => cardConfiguration(playground).querySelector('[data-prop="' + name + '"]');
    const cardSlot = (playground, value) => cardConfiguration(playground).querySelector('n-checkbox[data-prop="slots"][data-value="' + value + '"]');
    const choiceValue = (control) => String(control?.value ?? control?.getAttribute("value") ?? "");
    const setChoiceValue = (control, value) => {
      if (!control || choiceValue(control) === value) return false;
      control.value = value;
      control.setAttribute("value", value);
      return true;
    };
    const isChecked = (checkbox) => Boolean(checkbox && (checkbox.checked === undefined ? checkbox.hasAttribute("checked") : checkbox.checked));
    const choiceItems = (control) => String(control.getAttribute("items") || "")
      .split("|")
      .filter(Boolean)
      .map((entry) => {
        const [label, value = label] = entry.split(":");
        return { label, value };
      });
    // A constrained value stays visible but cannot be chosen.
    const setDisabledChoices = (control, disabledValues) => {
      if (!control) return;
      if (!control.dataset.cardChoiceItems) control.dataset.cardChoiceItems = JSON.stringify(choiceItems(control));
      const options = JSON.stringify(JSON.parse(control.dataset.cardChoiceItems).map((option) => (
        disabledValues.includes(option.value) ? { ...option, disabled: true } : option
      )));
      if (control.dataset.cardChoiceOptions === options) return;
      control.dataset.cardChoiceOptions = options;
      control.options = options;
    };
    const setSlotDisabled = (checkbox, disabled) => {
      if (!checkbox) return;
      checkbox.disabled = disabled;
      checkbox.toggleAttribute("disabled", disabled);
    };

    function syncCardPlaygroundConstraints() {
      const playground = document.querySelector('[data-playground-id="card-playground"]');
      if (!playground) return false;

      const placement = choiceValue(cardChoice(playground, "mediaPlacement"));
      const media = cardSlot(playground, "media");
      let changed = false;
      const ratio = cardChoice(playground, "mediaRatio");
      const mediaSize = cardChoice(playground, "mediaSize");
      const actionTop = cardSlot(playground, "top-action");
      const actionFooter = cardSlot(playground, "footer");
      const leading = cardSlot(playground, "leading");
      const isInline = isChecked(media) && INLINE_MEDIA_PLACEMENTS.has(placement);
      const isInlineEnd = isChecked(media) && INLINE_END_MEDIA_PLACEMENTS.has(placement);
      // A card-wide click area forwards to the card's primary action: the
      // title link, or the footer's Open while the footer is on, so the
      // footer stays the reader's choice.

      // Inline media is always 1-1. Keep the reader's ratio while it is, and
      // give it back when the media leaves the inline placements.
      if (isInline) {
        if (ratio && !ratio.dataset.cardRatioBeforeInline && choiceValue(ratio) !== "1-1") {
          ratio.dataset.cardRatioBeforeInline = choiceValue(ratio);
        }
        if (setChoiceValue(ratio, "1-1")) changed = true;
      } else if (ratio?.dataset.cardRatioBeforeInline) {
        if (setChoiceValue(ratio, ratio.dataset.cardRatioBeforeInline)) changed = true;
        delete ratio.dataset.cardRatioBeforeInline;
      }

      if (isInlineEnd && isChecked(actionTop)) {
        actionTop.checked = false;
        actionTop.removeAttribute("checked");
        changed = true;
      }

      // An inline media takes no leading.
      if (isInline && isChecked(leading)) {
        leading.checked = false;
        leading.removeAttribute("checked");
        changed = true;
      }

      const hasAction = isChecked(actionTop) || isChecked(actionFooter);
      if (isInline && hasAction) {
        if (setChoiceValue(mediaSize, "match-content")) changed = true;
      } else if (!isInline && setChoiceValue(mediaSize, "auto")) {
        changed = true;
      }

      setDisabledChoices(ratio, isInline ? ["16-9", "3-2"] : []);
      setSlotDisabled(actionTop, isInlineEnd);
      setSlotDisabled(leading, isInline);

      // A separate placement draws no frame, so the surface and the border and
      // shadow hover effects have nothing to paint.
      const isSeparate = isChecked(media) && placement.endsWith("-separate");
      const surface = cardChoice(playground, "surface");
      setDisabledChoices(surface, isSeparate && surface ? choiceItems(surface).map((option) => option.value) : []);
      cardConfiguration(playground).querySelectorAll('n-checkbox[data-prop="hoverEffects"]:is([data-value="border"], [data-value="shadow"])')
        .forEach((checkbox) => setSlotDisabled(checkbox, isSeparate));
      setDisabledChoices(mediaSize, !isInline ? ["match-content"] : hasAction ? ["auto"] : []);

      return changed;
    }

    function syncFromEvent(event) {
      if (!event.target.closest?.('[data-playground-id="card-playground"]')) return;
      syncCardPlaygroundConstraints();
    }

    async function initCardPlaygroundConstraints() {
      const playground = document.querySelector('[data-playground-id="card-playground"]');
      if (!playground) return;
      // Choices take their item options only once they have rendered.
      await customElements.whenDefined("n-toggle-group");
      await Promise.all(Array.from(playground.querySelectorAll("[data-playground-controls] n-toggle-group"))
        .map((host) => host.updateComplete));
      const changed = syncCardPlaygroundConstraints();
      if (changed) playground.dispatchEvent(new Event("change", { bubbles: true }));
    }

    function initCardCatalogPage() {
      initCardPlaygroundConstraints();
      document.querySelectorAll("[data-card-sortable-list]").forEach(initSortableCardList);
    }

    document.addEventListener("input", syncFromEvent, { capture: true });
    document.addEventListener("change", syncFromEvent, { capture: true });
    document.addEventListener("checkbox-change", syncFromEvent, { capture: true });
    document.addEventListener("toggle-group-change", syncFromEvent, { capture: true });
    document.addEventListener("select-change", syncFromEvent, { capture: true });
    if (document.readyState === "loading") {
      document.addEventListener("DOMContentLoaded", () => requestAnimationFrame(initCardCatalogPage), { once: true });
    } else {
      requestAnimationFrame(initCardCatalogPage);
    }
  </script>`;
  }

  if (recipe.slug === "combobox") {
    return `<script type="module">
    const eventTarget = (event) => event.target instanceof Element ? event.target : null;
    const optionSelector = ".combobox__option";
    const optionText = (option) => option.querySelector(".combobox__option-text")?.textContent?.trim() ?? option.textContent?.trim() ?? "";
    const pluralizeComboboxSubject = (subject) => {
      const words = subject.split(" ").filter(Boolean);
      const last = words.pop() ?? "item";
      const plural = last.endsWith("s")
        ? last
        : /[^aeiou]y$/.test(last)
          ? last.slice(0, -1) + "ies"
          : /(s|x|z|ch|sh)$/.test(last)
            ? last + "es"
            : last + "s";
      return [...words, plural].join(" ");
    };
    const comboboxEmptySubject = (combo) =>
      (combo.querySelector(".combobox-label")?.textContent?.trim() ?? "")
        .replace(/[.:]+$/g, "")
        .replace(/\\s+/g, " ")
        .toLowerCase()
        .replace(/^(choose|select|pick|search|add)\\s+/i, "")
        .replace(/^(a|an|the)\\s+/i, "") || "items";
    const comboboxEmptyText = (combo, empty) => {
      const explicit = combo.getAttribute("data-empty-text") ?? empty?.textContent?.trim() ?? "";
      return explicit || "No " + pluralizeComboboxSubject(comboboxEmptySubject(combo)) + " found.";
    };
    const comboboxNavigationKeys = new Set(["ArrowDown", "ArrowUp", "Home", "End", "PageDown", "PageUp", "Tab"]);
    let lastComboboxFocusModality = "pointer";
    window.addEventListener("pointerdown", () => {
      lastComboboxFocusModality = "pointer";
    }, { capture: true, passive: true });
    window.addEventListener("keydown", (event) => {
      if (comboboxNavigationKeys.has(event.key)) lastComboboxFocusModality = "keyboard";
    }, { capture: true });
    const previewGroupName = (node) =>
      node.closest("[data-preview]")?.getAttribute("data-preview") ??
      node.closest(".preview-table")?.querySelector(".preview-table__heading")?.textContent?.trim().toLowerCase() ??
      "";
    const shouldStartClosed = (node) => {
      if (node.hasAttribute("data-preview-open")) return false;
      const group = previewGroupName(node);
      return group && group !== "behavior" && group !== "state";
    };

    function syncOptionSelected(option, selected) {
      let indicator = option.querySelector(".combobox__option-indicator");
      if (selected && !indicator) {
        indicator = document.createElement("span");
        indicator.className = "icon combobox__option-indicator";
        indicator.setAttribute("aria-hidden", "true");
        indicator.textContent = "check";
        option.append(indicator);
      }
      if (!selected) indicator?.remove();
      option.toggleAttribute("data-selected", selected);
      option.setAttribute("aria-selected", String(selected));
    }

    function initStaticCombobox(combo) {
      if (combo.closest("n-combobox") || combo.dataset.previewReady === "true") return;
      combo.dataset.previewReady = "true";
      const trigger = combo.querySelector(".combobox__trigger");
      const input = combo.querySelector("input.combobox__input") ?? combo.querySelector(".combobox__input");
      let value = combo.querySelector(".combobox__value");
      const clear = combo.querySelector(".combobox__clear");
      const isMultiple = combo.hasAttribute("data-multi-select");
      const control = combo.querySelector(".combobox__control");
      let empty = combo.querySelector(".combobox__empty");
      let queryActive = false;
      const setKeyboardHighlight = (active) => {
        combo.toggleAttribute("data-keyboard-highlight", active);
      };

      const setFocusModality = (modality) => {
        control?.toggleAttribute("data-pointer-focus", modality === "pointer");
        control?.toggleAttribute("data-keyboard-focus", modality === "keyboard");
      };
      const focusInput = () => {
        if (!(input instanceof HTMLInputElement)) return;
        input.focus();
        const position = input.value.length;
        input.setSelectionRange(position, position);
      };
      const allOptions = () => Array.from(combo.querySelectorAll(optionSelector));
      const visibleOptions = () => allOptions().filter((option) => !option.hidden);
      const optionIdBase = (input?.id || combo.id || "combobox") + "-option";
      const ensureOptionIds = () => {
        allOptions().forEach((option, index) => {
          if (!option.id) option.id = optionIdBase + "-" + index;
        });
      };
      const currentHighlight = () => allOptions().find((option) => option.hasAttribute("data-highlighted") && !option.hidden);
      const setHighlight = (next) => {
        allOptions().forEach((option) => option.toggleAttribute("data-highlighted", option === next));
        if (!input) return;
        if (next) {
          input.setAttribute("aria-activedescendant", next.id);
          if (typeof next.scrollIntoView === "function") next.scrollIntoView({ block: "nearest" });
        } else {
          input.removeAttribute("aria-activedescendant");
        }
      };
      const moveHighlight = (delta) => {
        const items = visibleOptions();
        if (!items.length) {
          setKeyboardHighlight(false);
          return;
        }
        const current = currentHighlight();
        const currentIdx = current ? items.indexOf(current) : -1;
        const nextIdx = currentIdx < 0
          ? (delta < 0 ? items.length - 1 : 0)
          : (currentIdx + delta + items.length) % items.length;
        setHighlight(items[nextIdx]);
        setKeyboardHighlight(true);
      };
      const setOpen = (open) => {
        combo.toggleAttribute("data-open", open);
        input?.setAttribute("aria-expanded", String(open));
        trigger?.toggleAttribute("data-popup-open", open);
        trigger?.setAttribute("aria-label", open ? "Close options" : "Open options");
        combo.querySelector(".combobox__positioner")?.toggleAttribute("data-open", open);
        combo.querySelector(".combobox__popup")?.toggleAttribute("data-open", open);
        if (open && !queryActive) filterOptions();
        if (open) syncEmptyState();
        if (!open) input?.removeAttribute("aria-activedescendant");
      };
      const ensureEmptyState = () => {
        const popup = combo.querySelector(".combobox__popup");
        if (!popup) return null;
        if (!empty) {
          empty = document.createElement("div");
          empty.className = "combobox__empty";
          empty.hidden = true;
          popup.append(empty);
        }
        empty.textContent = comboboxEmptyText(combo, empty);
        return empty;
      };
      const syncEmptyState = () => {
        const hasVisibleOptions = visibleOptions().length > 0;
        combo.querySelector(".combobox__popup")?.toggleAttribute("data-empty", !hasVisibleOptions);
        const emptyState = ensureEmptyState();
        if (emptyState) emptyState.hidden = hasVisibleOptions;
      };
      const syncGroupedListVisibility = () => {
        const list = combo.querySelector(".combobox__listbox");
        if (!list) return;
        const groups = Array.from(list.querySelectorAll(".combobox__option-group"));
        groups.forEach((group) => {
          group.hidden = !Array.from(group.querySelectorAll(optionSelector)).some((option) => !option.hidden);
        });
        const children = Array.from(list.children);
        children.forEach((child, index) => {
          if (!child.classList.contains("combobox__separator")) return;
          const previousGroup = children.slice(0, index).reverse().find((entry) => entry.classList.contains("combobox__option-group"));
          const nextGroup = children.slice(index + 1).find((entry) => entry.classList.contains("combobox__option-group"));
          child.hidden = !previousGroup || !nextGroup || previousGroup.hidden || nextGroup.hidden;
        });
      };
      const filterOptions = () => {
        const query = queryActive ? (input?.value.trim().toLowerCase() ?? "") : "";
        const options = allOptions();
        options.forEach((option) => {
          const matches = !query || optionText(option).toLowerCase().includes(query);
          option.hidden = !matches;
          if (!matches) option.toggleAttribute("data-highlighted", false);
        });
        syncGroupedListVisibility();
        syncEmptyState();
        if (!query) {
          setKeyboardHighlight(false);
          if (currentHighlight()?.hidden) setHighlight(null);
          return;
        }
        const firstMatch = options.find((option) => !option.hidden);
        setHighlight(firstMatch ?? null);
        setKeyboardHighlight(false);
      };
      const ensureMultipleValue = () => {
        if (!isMultiple) return null;
        if (value) return value;
        if (!control) return null;
        value = document.createElement("span");
        value.className = "combobox__value";
        control.insertBefore(value, input ?? control.firstChild);
        return value;
      };
      const syncMultipleChips = () => {
        const valueElement = ensureMultipleValue();
        if (!valueElement) return;
        const selectedOptions = Array.from(combo.querySelectorAll(".combobox__option[data-selected]"));
        valueElement.replaceChildren(...selectedOptions.map((option) => {
          const text = optionText(option);
          const chip = document.createElement("span");
          chip.className = "combobox__chip";
          chip.dataset.value = text;
          chip.append(document.createTextNode(text));
          const remove = document.createElement("button");
          remove.className = "combobox__chip-remove";
          remove.type = "button";
          remove.setAttribute("aria-label", "Remove " + text);
          const icon = document.createElement("span");
          icon.className = "icon";
          icon.setAttribute("aria-hidden", "true");
          icon.textContent = "close";
          remove.append(icon);
          remove.tabIndex = -1;
          chip.append(remove);
          return chip;
        }));
      };
      const select = (option) => {
        if (option.hidden || option.hasAttribute("data-disabled") || option.getAttribute("aria-disabled") === "true") return;
        if (isMultiple) {
          syncOptionSelected(option, !option.hasAttribute("data-selected"));
          if (input instanceof HTMLInputElement) input.value = "";
          queryActive = false;
          setKeyboardHighlight(false);
          syncMultipleChips();
          filterOptions();
          setOpen(true);
          focusInput();
          return;
        }
        const text = optionText(option);
        if (input instanceof HTMLInputElement) input.value = text;
        queryActive = false;
        combo.querySelectorAll(optionSelector).forEach((other) => {
          syncOptionSelected(other, other === option);
          other.toggleAttribute("data-highlighted", false);
        });
        setOpen(false);
        focusInput();
      };
      const removeSelectedText = (text) => {
        let removed = false;
        combo.querySelectorAll(optionSelector).forEach((option) => {
          if (optionText(option) !== text) return;
          removed = option.hasAttribute("data-selected") || removed;
          syncOptionSelected(option, false);
        });
        if (!removed) return;
        setKeyboardHighlight(false);
        syncMultipleChips();
        setOpen(true);
        focusInput();
      };
      const removeLastChip = () => {
        const chips = Array.from(combo.querySelectorAll(".combobox__chip"));
        const chip = chips[chips.length - 1];
        const text = chip?.dataset.value ?? chip?.firstChild?.textContent?.trim();
        if (text) removeSelectedText(text);
      };

      combo.querySelectorAll(optionSelector).forEach((option) => {
        syncOptionSelected(option, option.hasAttribute("data-selected") || option.getAttribute("aria-selected") === "true");
      });
      ensureOptionIds();
      syncMultipleChips();
      syncEmptyState();
      if (shouldStartClosed(combo)) setOpen(false);
      combo.addEventListener("pointerdown", () => setFocusModality("pointer"));
      combo.addEventListener("mousedown", (event) => {
        const target = eventTarget(event);
        if (!target || target.closest("input")) return;
        if (target.closest(".combobox__option, .combobox__chip-remove, .combobox__button") || control?.contains(target)) event.preventDefault();
      });
      control?.addEventListener("click", (event) => {
        const target = eventTarget(event);
        if (target?.closest("button")) return;
        focusInput();
        setOpen(true);
      });
      trigger?.addEventListener("click", () => {
        setOpen(!combo.hasAttribute("data-open"));
        focusInput();
      });
      clear?.addEventListener("click", () => {
        if (input instanceof HTMLInputElement) input.value = "";
        queryActive = false;
        combo.querySelectorAll(optionSelector).forEach((option) => syncOptionSelected(option, false));
        syncMultipleChips();
        filterOptions();
        setOpen(false);
        focusInput();
      });
      input?.addEventListener("input", () => {
        queryActive = true;
        filterOptions();
        setOpen(true);
      });
      input?.addEventListener("focus", () => {
        setFocusModality(lastComboboxFocusModality);
      });
      input?.addEventListener("blur", () => setFocusModality("none"));
      input?.addEventListener("click", () => setOpen(true));
      document.addEventListener("pointerdown", (event) => {
        const target = eventTarget(event);
        if (!target || combo.contains(target)) return;
        setOpen(false);
      });
      combo.addEventListener("keydown", (event) => {
        if (comboboxNavigationKeys.has(event.key)) setFocusModality("keyboard");
        if (event.key === "Escape") {
          setOpen(false);
          return;
        }
        if (event.key === "Tab") {
          setOpen(false);
          return;
        }
        if (event.key === "ArrowDown") {
          event.preventDefault();
          if (!combo.hasAttribute("data-open")) {
            setOpen(true);
            const items = visibleOptions();
            if (items.length) {
              setHighlight(currentHighlight() ?? items[0]);
              setKeyboardHighlight(true);
            }
          } else {
            moveHighlight(1);
          }
          return;
        }
        if (event.key === "ArrowUp") {
          event.preventDefault();
          if (!combo.hasAttribute("data-open")) {
            setOpen(true);
            const items = visibleOptions();
            if (items.length) {
              setHighlight(currentHighlight() ?? items[items.length - 1]);
              setKeyboardHighlight(true);
            }
          } else {
            moveHighlight(-1);
          }
          return;
        }
        if (event.key === "Home") {
          const items = visibleOptions();
          if (!items.length) return;
          event.preventDefault();
          setHighlight(items[0]);
          setKeyboardHighlight(true);
          return;
        }
        if (event.key === "End") {
          const items = visibleOptions();
          if (!items.length) return;
          event.preventDefault();
          setHighlight(items[items.length - 1]);
          setKeyboardHighlight(true);
          return;
        }
        if (event.key === "Enter") {
          const target = currentHighlight();
          if (combo.hasAttribute("data-open") && target) {
            event.preventDefault();
            select(target);
          }
          return;
        }
        if ((event.key === "Backspace" || event.key === "Delete") && isMultiple && input instanceof HTMLInputElement && input.value === "") {
          event.preventDefault();
          removeLastChip();
        }
      });
      combo.addEventListener("click", (event) => {
        const remove = eventTarget(event)?.closest(".combobox__chip-remove");
        if (remove && combo.contains(remove)) {
          event.preventDefault();
          const text = remove.closest(".combobox__chip")?.dataset.value;
          if (text) removeSelectedText(text);
          return;
        }
        const option = eventTarget(event)?.closest(optionSelector);
        if (option && combo.contains(option)) select(option);
      });
    }

    function initStaticComboboxes() {
      document.querySelectorAll("n-combobox[open]").forEach((combo) => {
        if (shouldStartClosed(combo)) combo.removeAttribute("open");
      });
      document.querySelectorAll(".combobox").forEach(initStaticCombobox);
    }

    function syncComboboxPlaygroundConstraints() {
      const playground = document.querySelector('[data-playground-id="combobox-playground"]');
      if (!playground) return false;

      const controls = playground.querySelector("[data-playground-controls]") || playground;
      const multiSelect = controls.querySelector('[data-prop="multiSelect"]');
      const iconSelect = controls.querySelector('[data-prop="icon"]');
      const isMultiple = Boolean(multiSelect && (multiSelect.checked === undefined ? multiSelect.hasAttribute("checked") : multiSelect.checked));
      let changed = false;

      // A multi-select Combobox shows chips, not a leading icon.
      if (iconSelect) {
        const icon = String(iconSelect.value ?? iconSelect.getAttribute("value") ?? "");
        if (isMultiple && icon !== "") {
          iconSelect.value = "";
          iconSelect.setAttribute("value", "");
          changed = true;
        }
        iconSelect.disabled = isMultiple;
        iconSelect.toggleAttribute("disabled", isMultiple);
      }

      return changed;
    }

    function syncComboboxPlaygroundFromEvent(event) {
      if (!event.target.closest?.('[data-playground-id="combobox-playground"]')) return;
      syncComboboxPlaygroundConstraints();
    }

    function initComboboxPage() {
      initStaticComboboxes();
      const changed = syncComboboxPlaygroundConstraints();
      if (changed) {
        document
          .querySelector('[data-playground-id="combobox-playground"]')
          ?.dispatchEvent(new Event("change", { bubbles: true }));
      }
    }

    document.addEventListener("input", syncComboboxPlaygroundFromEvent, { capture: true });
    document.addEventListener("change", syncComboboxPlaygroundFromEvent, { capture: true });
    document.addEventListener("toggle-group-change", syncComboboxPlaygroundFromEvent, { capture: true });
    // The multi-select Switch reports through switch-change.
    document.addEventListener("switch-change", syncComboboxPlaygroundFromEvent, { capture: true });
    if (document.readyState === "loading") {
      document.addEventListener("DOMContentLoaded", initComboboxPage, { once: true });
    } else {
      initComboboxPage();
    }
  </script>`;
  }

  if (recipe.slug === "chip") {
    return `<script type="module">
    // Configuration choices are Toggle Groups or Selects and slots are
    // Checkbox hosts: read and write them through their own value contracts.
    const choiceValue = (control) => String(control?.value ?? control?.getAttribute("value") ?? "");
    const choiceItems = (control) => String(control.getAttribute("items") || "")
      .split("|")
      .filter(Boolean)
      .map((entry) => {
        const [label, value = label] = entry.split(":");
        return { label, value };
      });
    // A constrained value stays visible but cannot be chosen.
    const setDisabledChoices = (control, disabledValues) => {
      if (!control) return;
      if (!control.dataset.chipChoiceItems) control.dataset.chipChoiceItems = JSON.stringify(choiceItems(control));
      const options = JSON.stringify(JSON.parse(control.dataset.chipChoiceItems).map((option) => (
        disabledValues.includes(option.value) ? { ...option, disabled: true } : option
      )));
      if (control.dataset.chipChoiceOptions === options) return;
      control.dataset.chipChoiceOptions = options;
      control.options = options;
    };
    const setControlDisabled = (control, disabled) => {
      if (!control) return;
      control.disabled = disabled;
      control.toggleAttribute("disabled", disabled);
    };

    function syncChipPlaygroundConstraints() {
      const playground = document.querySelector('[data-playground-id="chip-playground"]');
      if (!playground) return false;

      let changed = false;
      const controls = playground.querySelector("[data-playground-controls]") || playground;
      const choice = (name) => controls.querySelector('[data-prop="' + name + '"]');
      const select = (control, value) => {
        if (!control || choiceValue(control) === value) return;
        control.value = value;
        control.setAttribute("value", value);
        changed = true;
      };

      const iconSelect = choice("icon");
      const bodyMode = choice("bodyMode");
      const chipSelection = choice("chipSelection");
      const selection = choiceValue(chipSelection) || "selectable";
      const startIcon = controls.querySelector('n-checkbox[data-prop="slots"][data-value="start-icon"]');
      const hasStartIcon = Boolean(startIcon && (startIcon.checked === undefined ? startIcon.hasAttribute("checked") : startIcon.checked));
      setControlDisabled(iconSelect, !hasStartIcon || selection === "selected");

      const trailing = choiceValue(choice("trailing")) || "none";
      const canConfigureBody = trailing === "remove";
      if (!canConfigureBody) select(bodyMode, "active");
      setControlDisabled(bodyMode, !canConfigureBody);

      const isBodyInert = canConfigureBody && choiceValue(bodyMode) === "inert";
      if (isBodyInert && choiceValue(chipSelection) === "selectable") select(chipSelection, "selected");
      setDisabledChoices(chipSelection, isBodyInert ? ["selectable"] : []);

      return changed;
    }

    function syncFromEvent(event) {
      if (!event.target.closest?.('[data-playground-id="chip-playground"]')) return;
      syncChipPlaygroundConstraints();
    }

    async function initChipPlaygroundConstraints() {
      const playground = document.querySelector('[data-playground-id="chip-playground"]');
      if (!playground) return;
      // Page readiness can precede the selective component loader. Wait for
      // the choices' first render before constraining their items.
      await customElements.whenDefined("n-toggle-group");
      await Promise.all(Array.from(playground.querySelectorAll("[data-playground-controls] n-toggle-group"))
        .map((host) => host.updateComplete));
      await new Promise(requestAnimationFrame);
      const changed = syncChipPlaygroundConstraints();
      if (changed) {
        document
          .querySelector('[data-playground-id="chip-playground"]')
          ?.dispatchEvent(new Event("change", { bubbles: true }));
      }
    }

    document.addEventListener("input", syncFromEvent, { capture: true });
    document.addEventListener("change", syncFromEvent, { capture: true });
    document.addEventListener("checkbox-change", syncFromEvent, { capture: true });
    document.addEventListener("toggle-group-change", syncFromEvent, { capture: true });
    document.addEventListener("select-change", syncFromEvent, { capture: true });
    if (document.readyState === "loading") {
      document.addEventListener("DOMContentLoaded", () => requestAnimationFrame(initChipPlaygroundConstraints), { once: true });
    } else {
      requestAnimationFrame(initChipPlaygroundConstraints);
    }
  </script>`;
  }

  if (recipe.slug === "combobox") {
    return `<script type="module">
    function syncComboboxPlaygroundConstraints() {
      const playground = document.querySelector('[data-playground-id="combobox-playground"]');
      if (!playground) return false;

      const controls = playground.querySelector("[data-playground-controls]") || playground;
      const multiSelect = controls.querySelector('[data-prop="multiSelect"]');
      const iconSelect = controls.querySelector('[data-prop="icon"]');
      const isMultiple = Boolean(multiSelect && (multiSelect.checked === undefined ? multiSelect.hasAttribute("checked") : multiSelect.checked));
      let changed = false;

      // A multi-select Combobox shows chips, not a leading icon.
      if (iconSelect) {
        const icon = String(iconSelect.value ?? iconSelect.getAttribute("value") ?? "");
        if (isMultiple && icon !== "") {
          iconSelect.value = "";
          iconSelect.setAttribute("value", "");
          changed = true;
        }
        iconSelect.disabled = isMultiple;
        iconSelect.toggleAttribute("disabled", isMultiple);
      }

      return changed;
    }

    function syncFromEvent(event) {
      if (!event.target.closest?.('[data-playground-id="combobox-playground"]')) return;
      syncComboboxPlaygroundConstraints();
    }

    function initComboboxPlaygroundConstraints() {
      const changed = syncComboboxPlaygroundConstraints();
      if (changed) {
        document
          .querySelector('[data-playground-id="combobox-playground"]')
          ?.dispatchEvent(new Event("change", { bubbles: true }));
      }
    }

    document.addEventListener("input", syncFromEvent, { capture: true });
    document.addEventListener("change", syncFromEvent, { capture: true });
    // The multi-select Switch reports through switch-change.
    document.addEventListener("switch-change", syncFromEvent, { capture: true });
    if (document.readyState === "loading") {
      document.addEventListener("DOMContentLoaded", () => requestAnimationFrame(initComboboxPlaygroundConstraints), { once: true });
    } else {
      requestAnimationFrame(initComboboxPlaygroundConstraints);
    }
  </script>`;
  }

  if (recipe.slug !== "button") return "";

  return `<script type="module">
    function syncButtonPlaygroundConstraints() {
      const playground = document.querySelector('[data-playground-id="button-playground"]');
      if (!playground) return;

      const selected = Array.from(playground.querySelectorAll('n-checkbox[data-prop="slots"]'))
        .filter((control) => control.checked)
        .map((control) => control.dataset.value);
      const iconOnly = selected.includes("icon-only");
      playground.querySelectorAll('[data-button-icon-input]').forEach((fieldset) => {
        const enabled = iconOnly
          ? fieldset.dataset.buttonIconInput === "icon-only"
          : fieldset.dataset.buttonIconInput !== "icon-only";
        fieldset.hidden = !enabled;
        const control = fieldset.querySelector('n-input[data-prop], input');
        const required = enabled && fieldset.dataset.buttonIconInput === "icon-only";
        if (control?.localName === "n-input") {
          control.disabled = !enabled;
          control.required = required;
        } else if (control) {
          control.disabled = !enabled;
          control.required = required;
        }
      });
      const labelControl = playground.querySelector('n-input[data-prop="label"]');
      const labelInput = labelControl?.querySelector('input');
      // Before Input renders, its authored value attribute is the value.
      const labelValue = labelInput?.value ?? labelControl?.value ?? labelControl?.getAttribute("value") ?? "";
      const missingLabel = !String(labelValue).trim();
      labelInput?.setAttribute("aria-invalid", String(missingLabel));
      labelControl?.toggleAttribute("invalid", missingLabel);
      playground.querySelector('[data-button-label-error]')?.toggleAttribute("hidden", !missingLabel);
      const icon = playground.querySelector('n-input[data-prop="icon"]');
      const iconValue = icon?.querySelector("input")?.value ?? icon?.value ?? icon?.getAttribute("value") ?? "";
      const missingIcon = iconOnly && !String(iconValue).trim();
      icon?.querySelector("input")?.setAttribute("aria-invalid", String(missingIcon));
      icon?.toggleAttribute("invalid", missingIcon);
      playground.querySelector('[data-button-icon-error]')?.toggleAttribute("hidden", !missingIcon);
    }

    function syncButtonIconSlotFromInput(event, playground) {
      const host = event.target instanceof Element
        ? event.target.closest('n-input[data-prop="startIcon"], n-input[data-prop="endIcon"]')
        : null;
      if (!host) return;
      const slotName = host.dataset.prop === "startIcon" ? "start-icon" : "end-icon";
      const slot = playground.querySelector('n-checkbox[data-prop="slots"][data-value="' + slotName + '"]');
      if (!slot) return;
      const value = host.querySelector("input")?.value ?? host.value ?? "";
      const shouldSelect = Boolean(String(value).trim());
      if (slot.checked === shouldSelect) return;
      slot.checked = shouldSelect;
      slot.toggleAttribute("checked", shouldSelect);
      slot.dispatchEvent(new CustomEvent("checkbox-change", { bubbles: true, composed: true, detail: { checked: shouldSelect, indeterminate: false } }));
    }

    function syncButtonGroupPlaygroundConstraints() {
      const playground = document.querySelector('[data-playground-id="button-playground"]');
      if (!playground) return;

      const controls = playground.querySelector("[data-playground-controls]") || playground;
      const connection = controls.querySelector('[data-prop="groupConnection"]');
      const childShape = controls.querySelector('[data-prop="childShape"]');
      const isConnected = String(connection?.value ?? connection?.getAttribute("value") ?? "") === "connected";

      // A connected group owns its children's outer shape.
      if (childShape) {
        childShape.disabled = isConnected;
        childShape.toggleAttribute("disabled", isConnected);
      }
    }

    function syncAllConstraints() {
      syncButtonPlaygroundConstraints();
      syncButtonGroupPlaygroundConstraints();
    }

    function syncFromEvent(event) {
      if (!event.target.closest?.('[data-playground-id="button-playground"]')) return;
      syncButtonIconSlotFromInput(event, event.target.closest('[data-playground-id="button-playground"]'));
      syncAllConstraints();
    }

    document.addEventListener("input", syncFromEvent, { capture: true });
    document.addEventListener("change", syncFromEvent, { capture: true });
    document.addEventListener("checkbox-change", syncFromEvent, { capture: true });
    document.addEventListener("toggle-group-change", syncFromEvent, { capture: true });
    document.addEventListener("select-change", syncFromEvent, { capture: true });
    if (document.readyState === "loading") {
      document.addEventListener("DOMContentLoaded", () => requestAnimationFrame(syncAllConstraints), { once: true });
    } else {
      requestAnimationFrame(syncAllConstraints);
    }
  </script>`;
}

export function catalogPageHeadExtras(recipe) {
  const fullMaterialSymbolsFonts = `<style data-component-preview-style="${escapeHtml(recipe.slug)}-fonts">
    /*
     * The catalog previews the full Material Symbols Outlined font: the pinned
     * upstream bytes (icons.registry.json source), drawn at its default grade 0
     * and optical size 24, where every subset pins them. Production
     * loads a subset: nanaOS's from nanaos.css, or a product's own from
     * nanaos-icons build.
     */
    @font-face {
      font-family: "Material Symbols Outlined";
      font-style: normal;
      font-weight: 100 700;
      src: url("../../src/components/icon/fonts/material-symbols-outlined.full.woff2") format("woff2");
      font-display: block;
    }
  </style>`;

  if (
    [
      "card",
      "card-grid",
      "binary-selector",
      "drawer",
      "dropdown-menu",
      "field-set",
      "hover-card",
      "list",
      "progress",
      "radio",
      "switch",
      "table",
      "table-of-contents",
      "tabs",
      "textarea",
      "toggle-group",
    ].includes(recipe.slug) &&
    recipe.previewCss?.trim()
  ) {
    return `<style data-component-preview-style="${escapeHtml(recipe.slug)}">
${indent(recipe.previewCss.trim(), 4)}
  </style>`;
  }

  if (recipe.slug === "button") {
    return fullMaterialSymbolsFonts;
  }

  if (recipe.slug !== "icon") return "";

  return `<script type="module" src="../assets/js/icon-browser.js"></script>
  ${fullMaterialSymbolsFonts}

  <style>

    .material-browser {
      display: grid;
      gap: var(--spacing-24);
      margin-block-start: var(--spacing-20);
    }

    .material-browser__top {
      display: grid;
      grid-template-columns: minmax(0, 1fr);
      gap: var(--spacing-0);
      align-items: stretch;
      overflow: hidden;
      border: var(--dimension-1) solid var(--border-a20);
      border-radius: var(--border-radius-8);
      background: var(--background-dim1);
      scroll-margin-block-start: var(--spacing-32);
    }

    .material-browser__search {
      display: grid;
      gap: var(--spacing-8);
    }

    .material-browser__search-control {
      display: grid;
      grid-template-columns: auto minmax(0, 1fr) max-content;
      gap: var(--spacing-12);
      align-items: center;
      min-block-size: var(--dimension-48);
      padding-inline-start: var(--spacing-14);
      padding-inline-end: var(--spacing-14);
      border: var(--dimension-1) solid var(--border-a20);
      border-radius: var(--border-radius-8);
      background: var(--background-dim1);
      color: var(--foreground-default);
    }

    .material-browser__search-control .icon {
      font-size: var(--dimension-18);
      color: var(--foreground-dim4);
    }

    .material-browser__search-control input {
      min-inline-size: 0;
      border: 0;
      outline: 0;
      background: transparent;
      color: inherit;
      font: inherit;
    }

    .material-browser__count {
      font-family: var(--font-family-geist-mono);
      font-size: var(--font-size-12);
      color: var(--foreground-dim4);
      white-space: nowrap;
    }

    .material-axis-panel {
      display: grid;
      gap: var(--spacing-16);
      min-block-size: 0;
      padding: var(--spacing-20);
      border: 0;
      border-block-start: var(--dimension-1) solid var(--border-a20);
      border-radius: 0;
      background: transparent;
    }

    .material-axis {
      display: grid;
      gap: var(--spacing-8);
      margin: 0;
      padding: 0;
      border: 0;
    }

    .material-axis__label {
      font-size: var(--font-size-12);
      font-weight: var(--font-weight-600);
      color: var(--foreground-dim4);
    }

    .material-axis__option {
      min-inline-size: var(--dimension-56);
    }

    .material-browser__source {
      margin-block-end: var(--spacing-8);
    }

    .material-browser__source a {
      display: inline-flex;
      gap: var(--spacing-6);
      align-items: center;
    }

    .material-browser__source .icon {
      font-size: var(--dimension-18);
    }

    .material-preview {
      display: grid;
      gap: var(--spacing-16);
      padding: var(--spacing-20);
      border: 0;
      border-radius: 0;
      background: var(--background-default);
      color: var(--foreground-default);
    }

    .material-preview__glyph {
      display: grid;
      place-items: center;
      min-block-size: var(--container-160);
      border: var(--dimension-1) solid var(--border-a20);
      border-radius: var(--border-radius-8);
      background: var(--background-default);
    }

    .material-icon-grid {
      display: grid;
      grid-template-columns: repeat(auto-fill, minmax(var(--track-120), 1fr));
      gap: var(--spacing-10);
    }

    .material-icon-card,
    .icon-swatch {
      display: grid;
      gap: var(--spacing-8);
      align-content: center;
      justify-items: center;
      min-block-size: var(--container-120);
      padding: var(--spacing-14) var(--spacing-10);
      border: var(--dimension-1) solid var(--border-a20);
      border-radius: var(--border-radius-8);
      background: var(--background-dim1);
      color: var(--foreground-default);
      text-align: center;
    }

    .material-icon-card {
      appearance: none;
      grid-template-rows: auto minmax(0, auto);
      cursor: pointer;
    }

    .material-icon-card:hover,
    .icon-swatch--pick:hover {
      border-color: var(--border-a40);
      background: var(--background-dim2);
    }

    .material-icon-card.is-selected {
      border-color: var(--border-a80);
      box-shadow: inset 0 0 0 var(--dimension-1) var(--border-a60);
    }

    .material-icon-card__name,
    .icon-swatch code {
      max-inline-size: var(--container-full);
      font-family: var(--font-family-geist-mono);
      font-size: var(--font-size-12);
      line-height: 1.35;
      overflow-wrap: anywhere;
    }

    .material-icon-empty {
      display: grid;
      gap: var(--spacing-4);
      padding: var(--spacing-20);
      border: var(--dimension-1) solid var(--border-a20);
      border-radius: var(--border-radius-8);
      background: var(--background-dim1);
      color: var(--foreground-dim3);
    }

    .icon-sample-grid {
      display: grid;
      grid-template-columns: repeat(auto-fit, minmax(var(--track-120), 1fr));
      gap: var(--spacing-12);
      margin: var(--spacing-20) 0 0;
    }

    .bundled-icon-groups {
      display: grid;
      gap: var(--spacing-24);
      margin-block-start: var(--spacing-20);
    }

    .bundled-icon-group {
      display: grid;
      gap: var(--spacing-12);
    }

    .bundled-icon-group__label {
      margin: 0;
      font-size: var(--font-size-12);
      font-weight: var(--font-weight-600);
      color: var(--foreground-dim4);
      text-transform: capitalize;
    }

    .icon-swatch--pick {
      appearance: none;
      cursor: pointer;
    }

    .icon-swatch--pick:focus-visible {
      outline: var(--focus-ring-width) var(--focus-ring-style) var(--focus-ring-color);
      outline-offset: var(--focus-ring-offset);
    }

    @media (max-width: 720px) {
      .material-browser__search-control {
        grid-template-columns: auto minmax(0, 1fr);
      }

      .material-browser__count {
        grid-column: 2;
      }
    }
  </style>`;
}
