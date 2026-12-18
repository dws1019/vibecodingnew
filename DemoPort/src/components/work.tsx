import { ClipboardCheck, Lightbulb, ShieldCheck } from "lucide-react";
import { work, type WorkItem } from "@/data/profile";
import { Section } from "@/components/section";

const icons: Record<WorkItem["icon"], typeof ClipboardCheck> = {
  "clipboard-check": ClipboardCheck,
  "shield-check": ShieldCheck,
  lightbulb: Lightbulb,
};

export function Work() {
  return (
    <Section id="work" eyebrow="Work" title="주요 업무" className="bg-muted/50">
      <ul className="grid gap-5 md:grid-cols-3">
        {work.map((item) => {
          const Icon = icons[item.icon];
          return (
            <li key={item.title} className="rounded-xl border bg-card p-6 transition-shadow hover:shadow-md">
              <span className="inline-flex size-11 items-center justify-center rounded-lg bg-accent text-accent-foreground">
                <Icon className="size-5" aria-hidden />
              </span>
              <h3 className="mt-5 text-lg font-semibold">{item.title}</h3>
              <p className="mt-2 leading-relaxed text-muted-foreground">{item.description}</p>
            </li>
          );
        })}
      </ul>
    </Section>
  );
}
