import SeoPackageCopyBody from "./SeoPackageCopyBody";
export default function SeoPackageProfessional() {
  return (
    <section className="wrap section-tight solution-section seo-package-copy">
      <p className="eyebrow">Что проверить</p>
      <SeoPackageCopyBody
        path="/solutions/professionalnye-kofemashiny/"
        includeIntro={false}
        includeFaq={false}
        headingIds={{ "Сколько групп нужно вашей команде": "two-groups", "Что даёт бойлерная система": "multiboiler" }}
      />
    </section>
  );
}
