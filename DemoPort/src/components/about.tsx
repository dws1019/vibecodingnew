import { Building2, Mail, UserRound } from "lucide-react";
import { profile } from "@/data/profile";
import { Section } from "@/components/section";

export function About() {
  const facts = [
    { icon: Building2, label: "소속", value: `${profile.organization} ${profile.team}` },
    { icon: UserRound, label: "직위", value: profile.position },
    { icon: Mail, label: "이메일", value: profile.email },
  ];

  return (
    <Section id="about" eyebrow="About" title="소개">
      <div className="grid gap-10 md:grid-cols-[1fr_280px]">
        <div className="space-y-4 text-base leading-relaxed text-foreground/85 sm:text-lg">
          {profile.about.map((p) => (
            <p key={p}>{p}</p>
          ))}
        </div>
        <dl className="space-y-4 rounded-xl border bg-card p-5">
          {facts.map(({ icon: Icon, label, value }) => (
            <div key={label} className="flex items-start gap-3">
              <Icon className="mt-0.5 size-5 shrink-0 text-primary" aria-hidden />
              <div>
                <dt className="text-xs text-muted-foreground">{label}</dt>
                <dd className="font-medium break-all">{value}</dd>
              </div>
            </div>
          ))}
        </dl>
      </div>
    </Section>
  );
}
