import SeoPackageCopyBody, { approvedQuestions } from "./SeoPackageCopyBody";
import { faqSchema, jsonLd } from "@/lib/seo";
export default function SeoPackageComparison() {
 const questions=approvedQuestions("/compare/").map(q=>({...q,answer:q.answer.replace(/\[([^\]]+)\]\([^)]+\)/g,"$1").replace(/\*\*([^*]+)\*\*/g,"$1")}));
 return <section className="section-tight seo-package-copy"><SeoPackageCopyBody path="/compare/" includeIntro={false}/><script type="application/ld+json" dangerouslySetInnerHTML={{__html:jsonLd(faqSchema(questions))}}/></section>;
}
