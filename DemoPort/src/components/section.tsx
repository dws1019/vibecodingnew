import { cn } from "@/lib/utils";

type SectionProps = {
  id: string;
  eyebrow: string;
  title: string;
  className?: string;
  children: React.ReactNode;
};

export function Section({ id, eyebrow, title, className, children }: SectionProps) {
  return (
    <section id={id} aria-labelledby={`${id}-title`} className={cn("scroll-mt-16 py-20 sm:py-24", className)}>
      <div className="mx-auto max-w-5xl px-5">
        <p className="text-sm font-semibold tracking-wide text-accent-foreground uppercase">{eyebrow}</p>
        <h2 id={`${id}-title`} className="mt-2 text-2xl font-bold tracking-tight sm:text-3xl">
          {title}
        </h2>
        <div className="mt-10">{children}</div>
      </div>
    </section>
  );
}
