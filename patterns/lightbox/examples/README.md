# Lightbox adoption examples

Lightbox is a composition pattern. Copy one example into your product; there is
no `Lightbox` export in the React component package. The `ImageGallery`
function in `lightbox.tsx` belongs to the consuming application.

## Registration ownership

- You author `n-dialog`, so you register it: the React Dialog adapter does this
  after hydration, and the HTML example calls `n-dialog`'s `defineCustomElement`.
- `mountLightbox` creates its own `n-pagination` host and registers it before
  creating it. Do not import `nanaos/web-components/elements`
  to fill this gap.
- If the Lightbox root lives in another window's document (an iframe), register
  `n-pagination` in that window; the runtime logs an error when it cannot.

## React and Next.js

Copy `lightbox.tsx` beside your application components and import the public
CSS bundle once from your app entry:

```tsx
import "nanaos/css";
```

```tsx
import { ImageGallery } from "./lightbox";

<ImageGallery
  items={[
    { src: "/photo-1.jpg", alt: "Describe photo one", caption: "Photo one", triggerLabel: "Open image: Photo one" },
    { type: "video", src: "/demo.mp4", poster: "/demo-poster.jpg", alt: "Product demonstration", caption: "Product demo", triggerLabel: "Open video: Product demo", tracks: [{ src: "/demo.en.vtt", kind: "captions", srclang: "en", label: "English", default: true }] },
  ]}
/>
```

The example waits for `n-dialog`, mounts once per item set, and calls
`destroy()` during effect cleanup, which also covers React Strict Mode and route
unmounts before registration finishes. Lightbox owns the Dialog's open state:
do not pass `open` to the Dialog adapter. Keep the `.lightbox` root empty.

## HTML

Use `lightbox.html` as an HTML entry in a bundler that resolves installed
package imports, such as Vite. Replace the placeholder media URLs, alternative
text and captions with your own media.

## Defaults to verify in your product

- Two or more items show a visible, defined `n-pagination` (counter by default)
  with previous/next controls; next changes both the media and the counter.
- Navigation stops at the first and last item; a single item hides navigation.
- Escape and the close button return focus to the originating trigger.
- Reduced motion opens and closes without the image transition.

Omit `type` for images, or set `type: "video"` for native video URLs. `poster`
and WebVTT `tracks` are optional; give a video its `width` and `height` in
pixels so the stage fits the player before its metadata loads. The example is named `ImageGallery`, and its
items can contain both kinds of media. The player uses native
controls, inline playback, and metadata preloading. A press on a video trigger
(or `open(index)` called from one) opens the viewer and starts playback in the
same press, and a visible trigger morphs into the player the way an image
trigger does; browsing to a video selects it paused. Closing pauses playback
and morphs the paused frame back to the trigger; switching items or destroying
the controller also releases the source. Reopening starts from the beginning.

Use `alt` for the player's accessible name and timed `captions` tracks for
speech and relevant sounds (`subtitles` for translations). Serve WebVTT files
from the page's origin. A visible figure caption does not replace timed captions.
Player arrow keys keep their native behavior; Pagination still browses items.
YouTube and Vimeo player-page URLs require a product-owned embed.
