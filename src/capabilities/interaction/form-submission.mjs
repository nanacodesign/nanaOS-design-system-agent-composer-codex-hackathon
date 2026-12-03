// After a submission the person made, the first control that fails takes the
// focus (WCAG 3.3.1 Error Identification, 2.4.3 Focus Order). A control that
// prints its own validation words cancels its `invalid` event, which also
// cancels the browser's move to it, so the control makes that move itself.
//
// `invalid` fires for a submission and for a script's checkValidity() alike,
// and a script that checks a field while the person types must never take
// the focus away. A submission starts with a click on a submit button of the
// form (Enter in a field clicks the form's default button), and the form's
// validation runs before that click's task ends. So one capture listener on
// the document remembers the form until then. A form submitted with
// requestSubmit() from a script, or one with no submit button, moves no focus.
const watched = new WeakSet();
let submitting = null;

/** Starts remembering submissions in this document. Safe to call again. */
export function watchSubmissions(doc) {
  if (!doc || watched.has(doc)) return;
  watched.add(doc);
  doc.addEventListener("click", (event) => {
    const target = event.target;
    const button = target && typeof target.closest === "function" ? target.closest("button, input") : null;
    const form = button && (button.type === "submit" || button.type === "image") ? button.form : null;
    if (!form) return;
    submitting = form;
    setTimeout(() => { if (submitting === form) submitting = null; }, 0);
  }, true);
}

/**
 * True when `control` failed a submission the person just made and is the
 * first control of its form that fails: the one that takes the focus.
 */
export function takesFocusAfterSubmission(control) {
  const form = control?.form;
  if (!form || submitting !== form) return false;
  return form.querySelector(":invalid:not(fieldset, form)") === control;
}
