// Discovery vocabulary, not a new CSS token layer or a list of runtime presets.
// Names describe the actual animated subject, boundary, orchestration and effect.
const terms = (axis, entries) => entries.map(([id, label, description]) => Object.freeze({ id, label, axis, description }));
export const TRANSITION_TERMS = Object.freeze([
  ...terms('target', [
    ['image', 'Image', 'Shared sample images make effects and content changes comparable.'],
    ['text', 'Text', 'Hello world is the shared text specimen; swaps alternate with Bye world.'],
    ['number', 'Number', 'An ordered numeric value changes through its component owner.'],
    ['panel', 'Panel', 'A disclosure panel opens and closes around its content.'],
    ['button', 'Button', 'A pressable control changes its selected appearance.'],
    ['progress', 'Progress', 'A determinate progress track changes its filled extent.'],
    ['pane-trigger', 'Pane Trigger', 'The public pane control used by Sidebar and Search Dialog.'],
    ['table-of-contents', 'Table of Contents', 'The public section navigation owns its rail, preview, and current and hover markers.'],
    ['tabs', 'Tabs', 'The public Tabs component owns its selected and hover indicators.'],
    ['card', 'Card', 'The public Card owns border, shadow, and media hover feedback.'],
    ['outline', 'Outline', 'An SVG outline and a round border, both drawn as a stroke with no fill.'],
    ['skeleton', 'Skeleton', 'The public loading placeholder stands where content will arrive, here a Card\'s picture.'],
    ['spinner', 'Spinner', 'The public loading indicator, a ring that turns while its work is under way.'],
  ]),
  ...terms('scope', [
    ['group', 'Group', 'Animate the image and text together as one enclosing group.'],
    ['label', 'Label', 'Animate only the text label; the adjacent image stays still.'],
    ['words', 'Words', 'Animate the two words of Hello world as separate elements.'],
    ['shared', 'Shared', 'Preserve image and title identity between the source and detail view.'],
    ['indicator', 'Indicator', 'The persistent selection marker inside its public component.'],
    ['rail', 'Rail', 'The compact section ticks and their adjacent preview.'],
    ['list', 'List', 'The section rows and their independent current and hover markers.'],
    ['media', 'Media', 'Only the image inside the Card changes scale; its frame and text stay fixed.'],
  ]),
  ...terms('composition', [
    ['swap', 'Swap', 'Exit the existing host, commit its content, then enter the same host. The layers do not overlap.'],
    ['sequence', 'Sequence', 'Start ordered elements at the midpoint of the previous element\'s motion.'],
    ['incremental', 'Incremental', 'Animate only newly inserted or corrected text, preserving unchanged text.'],
    ['layout', 'Layout', 'Measure bounds before and after one layout change and interpolate between them.'],
    ['view', 'View', 'Coordinate old and new document snapshots through the native View Transition lifecycle.'],
    ['hover', 'Hover', 'The real pointer drives the component response; moving away restores its resting state.'],
    ['press', 'Press', 'Native pointer-down feedback lasts until release or cancellation.'],
    ['scroll', 'Scroll', 'One wheel push, key press, or Play moves the scroller; momentum never adds a second step.'],
  ]),
  ...terms('effect', [
    ['fade', 'Fade', 'Change opacity without spatial movement.'],
    ['rise', 'Rise', 'Enter from the block end with opacity; text travels at most half a line.'],
    ['slide', 'Slide', 'Travel along the reading direction; back reverses the journey.'],
    ['zoom', 'Zoom', 'Change the subject scale, using the finite entrance or the native Card media hover policy.'],
    ['blur', 'Blur', 'Resolve through a small blur and opacity change.'],
    ['flip', 'Flip', 'Rotate through a quarter turn and a flat midpoint.'],
    ['shake', 'Shake', 'Give one bounded horizontal attention cue.'],
    ['expand', 'Expand', 'Interpolate a disclosure panel\'s measured height.'],
    ['edge-slide', 'Edge Slide', 'A panel travels its own size from the edge it stands at, and back past it to leave.'],
    ['resize', 'Resize', 'Change measured bounds or the width of proximity-sensitive rail ticks.'],
    ['glide', 'Glide', 'Move one persistent selection marker between positions.'],
    ['roll', 'Roll', 'Cross the old and new values simultaneously in the direction of change.'],
    ['fill', 'Fill', 'Change the filled extent of a progress track or pane indicator.'],
    ['color', 'Color', 'Interpolate the selected background and border colors.'],
    ['fade-through', 'Fade Through', 'Fade the old snapshot out before fading the new snapshot in.'],
    ['transform', 'Transform', 'Interpolate shared image and title bounds between views.'],
    ['shadow', 'Shadow', 'Raise the Card shadow on hover and settle it on leave or press.'],
    ['border', 'Border', 'Emphasize the Card keyline on hover.'],
    ['step', 'Step', 'Settle exactly one authored stop further; a journey past one scrollport takes the 1000 intent.'],
    ['light', 'Light', 'Light the stroke inside a radial mask around the pointer: in Dark a halo under a bright core, in Light the spectrum flowing along the outline; nothing fills.'],
    ['pulse', 'Pulse', 'Dim to the loading waypoint and come back, on a loop, until the content arrives.'],
    ['spin', 'Spin', 'Turn at one uniform speed, on a loop, until the work ends.'],
  ]),
]);
const vocabulary = new Map(TRANSITION_TERMS.map(term => [term.id, term]));
const anatomy = (target, scope, composition, effect, selector, description) => Object.freeze({
  target: Object.freeze(target), scope: Object.freeze(scope), composition: Object.freeze(composition),
  effect: Object.freeze(effect), selector, description,
});
const imageEffects = ['fade', 'rise', 'slide', 'blur', 'flip', 'shake'];
export const TRANSITION_ANATOMY = Object.freeze({
  ...Object.fromEntries(imageEffects.map(effect => [`image-${effect}`,
    anatomy(['image'], [], [], [effect], '[data-image]', vocabulary.get(effect).description)])),
  'image-swap-rise': anatomy(['image'], [], ['swap'], ['rise'], '[data-image]', 'The image leaves, is replaced, and rises back into the same host.'),
  'image-swap-blur': anatomy(['image'], [], ['swap'], ['blur'], '[data-image]', 'The image blurs out, is replaced, and resolves in the same host.'),
  'text-swap-fade': anatomy(['text'], [], ['swap'], ['fade'], '[data-text]', 'Hello world and Bye world alternate through one fading text host.'),
  'status-swap': anatomy(['image', 'text'], ['group'], ['swap'], ['rise'], '[data-status]', 'The image and Hello world / Bye world change and rise together as one group.'),
  'thinking-states': anatomy(['text'], ['label'], ['swap'], ['rise'], '[data-thinking-label]', 'Hello world and Bye world alternate with a rise; the adjacent image stays still.'),
  'text-reveal': anatomy(['text'], ['words'], ['sequence'], ['rise'], '[data-word]', 'Hello and world rise in order, with overlapping entrances.'),
  'streaming-text': anatomy(['text'], ['words'], ['sequence'], ['blur'], '[data-word]', 'Hello and world resolve through blur in order, with overlapping entrances.'),
  'incremental-text': anatomy(['text'], [], ['incremental'], ['fade'], '[data-incremental-text]', 'Hello stays still while the newly supplied word world fades in.'),
  'card-resize': anatomy(['image'], [], ['layout'], ['resize'], '[data-resize]', 'Click the small 1:1 image to expand it into a 3:2 frame that fills the preview.'),
  'rolling-value': anatomy(['number'], [], [], ['roll'], '[data-roll-value]', 'Next value steps from 24 to 28 and back, rolling the old and new numerals together in the direction of change.'),
  'pointer-light': anatomy(['outline'], [], ['hover', 'press'], ['light'], '[data-pointer-light-scope]', 'Move a mouse over nanaOS and the pill, or touch and slide a finger sideways: in Dark the stroke near the pointer lights up as a bright core in a soft halo; in Light it becomes a rainbow flowing along the outline. The light fades when the pointer leaves or the finger lifts.'),
  'scroll-step': anatomy(['image'], [], ['scroll'], ['step'], '[data-scroll-step]', 'Wheel over the frame or press the down arrow: the Scroll Stage moves one scene per push, however hard the flick.'),
  accordion: anatomy(['panel'], [], [], ['expand'], 'n-accordion', 'Each Accordion item expands its own image panel while the other items stay closed.'),
  'edge-slide': anatomy(['panel'], [], [], ['edge-slide'], 'n-backplate', 'Click me brings the plate out from behind the box\'s top edge and sends it back. A Drawer slides from the window\'s edge with this same motion.'),
  'like-button': anatomy(['button'], [], [], ['color'], 'n-toggle', 'The Hello world control changes its selected background and border colors.'),
  'loading-progress': anatomy(['progress'], [], [], ['fill'], 'n-progress', 'The progress fill advances inside one unchanged track.'),
  'loading-pulse': anatomy(['skeleton'], [], [], ['pulse'], 'n-skeleton', 'A Skeleton holds the Card\'s picture place and pulses until the picture arrives; the indeterminate Progress ring pulses the same way. The pulse runs on its own, so Play has nothing to start.'),
  'loading-spin': anatomy(['spinner'], [], [], ['spin'], 'n-spinner', 'A Spinner turns while its work is under way; every host that shows one (Button, Live Status, Toast, Combobox, Card, File Upload) turns at this pace. The spin runs on its own, so Play has nothing to start.'),
  'pane-trigger-fill': anatomy(['pane-trigger'], [], [], ['fill'], 'n-pane-trigger', 'Hover or toggle the real Sidebar control to fill and drain its pane column.'),
  'toc-rail': anatomy(['table-of-contents'], ['rail'], ['hover'], ['resize'], 'n-table-of-contents', 'Hover along the real rail: nearby ticks widen while the adjacent section preview fades in.'),
  'tabs-hover': anatomy(['tabs'], [], ['hover'], ['glide'], 'n-tabs', 'Hover or select Overview, Details, History, or API to move the independent markers. Compare horizontal and vertical tabs with round or rectangle corners in Configuration.'),
  'card-hover-shadow': anatomy(['card'], [], ['hover'], ['shadow'], 'n-card', 'Hover the real Card to lift its shadow; leaving or pressing settles it.'),
  'card-hover-border': anatomy(['card'], [], ['hover'], ['border'], 'n-card', 'Hover the real Card to emphasize its keyline.'),
  'card-hover-media': anatomy(['card'], ['media'], ['hover'], ['zoom'], 'n-card', 'Hover the real Card: the purple bird enlarges within its fixed frame while Hello world stays still.'),
  'button-hover': anatomy(['button'], [], ['hover', 'press'], ['color'], 'n-button', 'Hover the Button to change its color, then press and hold to deepen it; its size never changes, and release restores it.'),
  'fade-through': anatomy(['image'], [], ['view'], ['fade-through'], '[data-navigation-page]', 'Four distinct images cycle through a clear frame between views.'),
  'page-slide': anatomy(['image'], [], ['view'], ['slide'], '[data-navigation-page]', 'Four distinct images cycle as outgoing and incoming views travel side by side.'),
  'container-transform': anatomy(['image', 'text'], ['shared'], [], ['transform'], '[data-transition-slot]', 'The purple bird and Hello world keep their identity while expanding into the detail view.'),
});

function resolve(example) {
  const id = typeof example === 'string' ? example : example.id;
  const value = TRANSITION_ANATOMY[id];
  if (!value) throw new RangeError(`Unknown transition anatomy: ${id}`);
  return value;
}
export function getTransitionTerms(example) {
  const value = resolve(example);
  return ['target', 'scope', 'composition', 'effect'].flatMap(axis => value[axis]);
}
export function getTransitionTitle(example) {
  const value = resolve(example);
  const label = id => vocabulary.get(id).label;
  // Combined native states keep each trigger beside its corresponding effect.
  if (value.composition.length > 1 && value.composition.length === value.effect.length) {
    const effects = value.composition.map((composition, index) => `${label(composition)} ${label(value.effect[index])}`).join(' + ');
    return [value.target.map(label).join(' + '), ...value.scope.map(label), effects].join(' ');
  }
  return [value.target.map(label).join(' + '), ...value.scope.map(label), ...value.composition.map(label), ...value.effect.map(label)].join(' ');
}
export const getTransitionDescription = example => resolve(example).description;
