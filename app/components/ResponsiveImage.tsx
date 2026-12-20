import { variantsForImage } from "@/lib/responsive-images";
import { ResponsivePicture } from "./ResponsivePicture";

export function ResponsiveImage(props: Omit<Parameters<typeof ResponsivePicture>[0], "entry">) {
  return <ResponsivePicture {...props} entry={variantsForImage(props.src)} />;
}
