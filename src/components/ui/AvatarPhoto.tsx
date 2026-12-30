"use client";

import Image from "next/image";
import { useState } from "react";

/**
 * A person's portrait inside an avatar circle. Fills the circle's content box; cropped to cover with the crop anchored
 * at the top, where faces are in landscape shots. Shown as served: no resizing (unoptimized).
 * alt="" because the person's name is printed next to every avatar.
 * The initials stay in the circle underneath: when the image fails to load it is removed and they show, as with
 * no photo at all. Client component for onError.
 */
export function AvatarPhoto({ src }: { src: string }) {
  const [failed, setFailed] = useState(false);
  if (failed) return null;
  return <Image src={src} alt="" fill unoptimized className="object-cover object-top" onError={() => setFailed(true)} />;
}
