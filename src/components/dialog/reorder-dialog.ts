import { html, render } from "lit";
import { repeat } from "lit/directives/repeat.js";
import { moveReorderHandleItem, reorderHandleItemLabel } from "../../capabilities/interaction/reorder-handle/reorder-handle.js";

type ReadRows = () => HTMLElement[];
type OpenDialog = { dialog: HTMLElement; body: HTMLElement };
const dialogs = new WeakMap<HTMLElement, OpenDialog>();

function createDialog(trigger: HTMLElement): OpenDialog {
  const fragment = trigger.ownerDocument.createDocumentFragment();
  render(html`<n-dialog heading="Change order" data-reorder-dialog><div class="reorder-dialog__body"></div></n-dialog>`, fragment);
  const dialog = fragment.querySelector<HTMLElement>("n-dialog")!;
  const body = dialog.querySelector<HTMLElement>(".reorder-dialog__body")!;
  trigger.parentElement!.append(fragment);
  return { dialog, body };
}

function openReorderDialog(trigger: HTMLElement, owner: HTMLElement, readRows: ReadRows) {
  const view = dialogs.get(trigger) ?? createDialog(trigger);
  dialogs.set(trigger, view);
  const { dialog, body } = view;
  if (dialog.hasAttribute("open")) return;
  let announcement = "";

  function canMove(rows: HTMLElement[], index: number, delta: number) {
    return rows[index + delta]?.parentElement === rows[index].parentElement;
  }

  function move(row: HTMLElement, delta: number) {
    const before = readRows();
    const index = before.indexOf(row);
    if (index < 0 || !canMove(before, index, delta) || !moveReorderHandleItem(row, delta)) return;
    const group = readRows().filter(item => item.parentElement === row.parentElement);
    announcement = `${reorderHandleItemLabel(row)} moved to position ${group.indexOf(row) + 1} of ${group.length}.`;
    draw();
    // A keyed item follows its real row. Return focus to its usable direction
    // even when this move has just disabled the button that was pressed.
    const entry = body.querySelectorAll("li")[readRows().indexOf(row)];
    const action = entry?.querySelector<HTMLElement>(`[data-step="${delta}"]:not([disabled])`)
      ?? entry?.querySelector<HTMLElement>("[data-step]:not([disabled])");
    queueMicrotask(() => action?.querySelector("button")?.focus({ preventScroll: true }));
  }

  function draw() {
    const rows = readRows();
    render(html`${rows.length ? null : html`<p>No items to reorder.</p>`}<ol class="reorder-dialog__rows">${repeat(rows, row => row, (row, index) => {
      const name = reorderHandleItemLabel(row);
      return html`<li class="reorder-dialog__row"><span>${name}</span>
        <n-button size="14" surface="transparent" slots="icon-only" icon="arrow_upward" data-step="-1"
          aria-label=${`Move ${name} up`} ?disabled=${!canMove(rows, index, -1)} @click=${() => move(row, -1)}></n-button>
        <n-button size="14" surface="transparent" slots="icon-only" icon="arrow_downward" data-step="1"
          aria-label=${`Move ${name} down`} ?disabled=${!canMove(rows, index, 1)} @click=${() => move(row, 1)}></n-button>
      </li>`;
    })}</ol><p class="reorder-dialog__status" role="status">${announcement}</p>`, body);
  }

  draw();
  trigger.querySelector("button")?.focus({ preventScroll: true });
  dialog.setAttribute("open", "");
  // Observe only while open. Applications may add, remove, rename or reorder
  // rows, turn movement off, or replace the host while its Dialog is portaled.
  const observer = new MutationObserver(records => {
    if (!trigger.isConnected || !dialog.hasAttribute("open")) {
      observer.disconnect();
      if (!trigger.isConnected) dialog.removeAttribute("open");
    } else if (records.some(record => owner.contains(record.target) && !trigger.parentElement?.contains(record.target))) {
      draw();
    }
  });
  observer.observe(owner.ownerDocument.body, { subtree: true, childList: true, characterData: true,
    attributes: true, attributeFilter: ["open", "label", "legend", "aria-label", "data-reorder-label", "reorder-handle", "data-reorder-handle"] });
}

/** One action for an ordered surface. The caller supplies its current, owned rows. */
export function reorderDialogButton(owner: HTMLElement, readRows: ReadRows) {
  return html`<div class="reorder-actions" data-content-system><n-button size="14" surface="outlined"
    label="Change order" aria-haspopup="dialog" data-reorder-dialog-trigger
    @click=${(event: MouseEvent) => openReorderDialog(event.currentTarget as HTMLElement, owner, readRows)}></n-button></div>`;
}
