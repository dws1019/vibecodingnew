import { Badge } from "@/components/ui/badge";
import { skills } from "@/data/profile";
import { Section } from "@/components/section";

export function Skills() {
  return (
    <Section id="skills" eyebrow="Skills" title="역량">
      <div className="grid gap-8 md:grid-cols-2">
        {skills.map((group) => (
          <div key={group.group}>
            <h3 className="text-base font-semibold">{group.group}</h3>
            <ul className="mt-4 flex flex-wrap gap-2">
              {group.items.map((item) => (
                <li key={item}>
                  <Badge variant="secondary" className="h-8 px-3 text-sm">
                    {item}
                  </Badge>
                </li>
              ))}
            </ul>
          </div>
        ))}
      </div>
    </Section>
  );
}
