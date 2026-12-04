"use client";

import Image from "next/image";
import { useRef, useState } from "react";

type AvatarPhotoProps = {
  src: string;
  /**
   * Makes the photo open larger in a dialog on click (person header only). `open` names the button
   * ("View photo of Hibi Eden"), `close` the dialog's close button. Rows and chain pills are links: no zoom there.
   */
  zoom?: { open: string; close: string };
};

const focus = "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-label";

/**
 * A person's portrait inside an avatar circle (Person row, Slot · Person, chain pill). Fills the circle's
 * content box, so the party ring (the circle's border) stays visible; cropped to cover with the crop anchored
 * at the top, where faces are in landscape shots. Shown as served: no resizing (unoptimized).
 * alt="" because the person's name is printed next to every avatar.
 * The initials stay in the circle underneath: when the image fails to load it is removed and they show, as with
 * no photo at all. Client component for onError and the zoom dialog.
 *
 * Zoom: a native modal <dialog> (focus kept inside, Esc closes) showing the whole photo, uncropped, never larger
 * than its own pixel size (small portraits are not blown up). Closes with Esc, the close button or a click outside.
 */
export function AvatarPhoto({ src, zoom }: AvatarPhotoProps) {
  const [failed, setFailed] = useState(false);
  const [size, setSize] = useState<{ w: number; h: number } | null>(null);
  const dialog = useRef<HTMLDialogElement>(null);
  if (failed) return null;

  const photo = (
    <Image
      src={src}
      alt=""
      fill
      unoptimized
      className="object-cover object-top"
      onError={() => setFailed(true)}
      onLoad={(e) => setSize({ w: e.currentTarget.naturalWidth, h: e.currentTarget.naturalHeight })}
    />
  );
  if (!zoom) return photo;

  return (
    <>
      {photo}
      <button
        type="button"
        aria-label={zoom.open}
        aria-haspopup="dialog"
        disabled={!size}
        onClick={() => dialog.current?.showModal()}
        className={`absolute inset-0 cursor-zoom-in rounded-pill disabled:cursor-default ${focus}`}
      />
      <dialog
        ref={dialog}
        aria-label={zoom.open}
        // A click on the backdrop lands on the <dialog> itself (the content is inside the inner box)
        onClick={(e) => {
          if (e.target === e.currentTarget) e.currentTarget.close();
        }}
        className="m-auto max-h-none max-w-none overflow-visible bg-transparent p-0 backdrop:bg-hero-overlay"
      >
        {size && (
          <div className="relative flex flex-col items-end gap-2">
            <button
              type="button"
              aria-label={zoom.close}
              onClick={() => dialog.current?.close()}
              className={`t-strong flex size-10 items-center justify-center rounded-pill bg-surface text-ink ${focus}`}
            >
              <span aria-hidden className="font-latin text-[22px] leading-none">×</span>
            </button>
            <Image
              src={src}
              alt=""
              width={size.w}
              height={size.h}
              unoptimized
              className="h-auto max-h-[80vh] w-auto max-w-[90vw] rounded-md border border-cream-500 bg-surface object-contain"
            />
          </div>
        )}
      </dialog>
    </>
  );
}
