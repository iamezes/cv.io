import { Accordion } from "@/components/ui";
import { Markdown } from "@/components/markdown";

export function FaqList({ faqs }: { faqs: { id: string; question: string; answer: string }[] }) {
  return (
    <div className="mx-auto max-w-[820px] space-y-3">
      {faqs.map((f) => <Accordion key={f.id} title={f.question}><Markdown>{f.answer}</Markdown></Accordion>)}
    </div>
  );
}
