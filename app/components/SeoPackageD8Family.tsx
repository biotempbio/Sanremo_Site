import SeoPackageCopyBody from "./SeoPackageCopyBody";

export default function SeoPackageD8Family() {
  return (
    <section className="section wrap seo-package-copy">
      <SeoPackageCopyBody path="/products/d8/" includeIntro={false} includeFaq={false} headingIds={{ "Чем отличаются D8 и D8 PRO": "d8-comparison" }} />
    </section>
  );
}
