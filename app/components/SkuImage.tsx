"use client";

import { variantsForImage } from "@/lib/responsive-images";
import SkuPhoto from "./SkuPhoto";

export default function SkuImage(props: Omit<Parameters<typeof SkuPhoto>[0], "entry">) {
  return <SkuPhoto {...props} entry={props.src ? variantsForImage(props.src) : undefined} />;
}
