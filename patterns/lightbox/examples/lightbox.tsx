"use client";

import { useEffect, useRef } from "react";
import { Dialog } from "nanaos/react/dialog";
import { mountLightbox, type LightboxMediaItem } from "nanaos/patterns/lightbox";

export interface ImageGalleryItem extends LightboxMediaItem {
  /** Accessible name for the thumbnail button, such as "Open image: Coffee cup". */
  triggerLabel: string;
}

export interface ImageGalleryProps {
  items: readonly ImageGalleryItem[];
  paginationKind?: "numbered" | "counter";
}

// This is product-owned composition code to copy, not a package React export.
// Load nanaos/css once in the app's global stylesheet entry.
// mountLightbox registers the Pagination host it creates; the Dialog adapter
// registers n-dialog. No global elements.js import is required.
export function ImageGallery({ items, paginationKind = "counter" }: ImageGalleryProps) {
  const galleryRef = useRef<HTMLDivElement>(null);
  const dialogRef = useRef<HTMLElement>(null);
  const rootRef = useRef<HTMLDivElement>(null);
  const itemsKey = JSON.stringify(items);

  useEffect(() => {
    let active = true;
    let destroy = () => {};
    // The Dialog adapter registers after hydration. Cancellation also covers
    // Strict Mode and a route unmount while n-dialog is still becoming defined.
    void customElements.whenDefined("n-dialog").then(() => {
      const gallery = galleryRef.current;
      const dialog = dialogRef.current;
      const root = rootRef.current;
      if (!active || !gallery || !dialog || !root) return;
      const triggers = [...gallery.querySelectorAll<HTMLElement>("[data-lightbox-index]")]
        .map(element => ({ element, itemIndex: Number(element.dataset.lightboxIndex) }));
      const controller = mountLightbox(root, {
        dialog: dialog as Parameters<typeof mountLightbox>[1]["dialog"],
        items,
        triggers,
        paginationKind,
      });
      destroy = () => controller.destroy();
    });
    return () => {
      active = false;
      destroy();
    };
    // itemsKey tracks item content; remount only when the viewer data changes.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [itemsKey, paginationKind]);

  return (
    <>
      <div ref={galleryRef} className="image-gallery">
        {items.map((item, index) => (
          <button
            key={item.src}
            className="lightbox__trigger"
            type="button"
            aria-label={item.triggerLabel}
            data-lightbox-index={index}
          >
            {item.type === "video" ? (
              <>
                {item.poster && <img src={item.poster} alt="" loading="lazy" />}
                <span>Play video</span>
              </>
            ) : <img src={item.src} alt="" loading="lazy" />}
          </button>
        ))}
      </div>
      {/* Lightbox owns open state: do not pass `open`. The root stays empty in React. */}
      <Dialog
        ref={dialogRef}
        heading="Media viewer"
        showHeading={false}
        closeLabel="Close media"
        initialFocus="close"
        size="fullscreen"
        surface="transparent"
        backdropBlur="8"
        backdropScrim="80"
      >
        <div ref={rootRef} className="lightbox" data-lightbox-root />
      </Dialog>
    </>
  );
}
