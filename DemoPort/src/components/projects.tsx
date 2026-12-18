import { CodeXml, ExternalLink } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { buttonVariants } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { projects } from "@/data/projects";
import { Section } from "@/components/section";

export function Projects() {
  return (
    <Section id="projects" eyebrow="Projects" title="프로젝트" className="bg-muted/50">
      <ul className="grid gap-5 md:grid-cols-2">
        {projects.map((p) => (
          <li key={p.title}>
            <Card className="h-full [--card-spacing:--spacing(6)]">
              <CardHeader>
                <CardTitle className="text-lg font-semibold">{p.title}</CardTitle>
                <CardDescription className="text-base leading-relaxed">{p.description}</CardDescription>
              </CardHeader>
              <CardContent className="mt-auto">
                <ul className="flex flex-wrap gap-1.5" aria-label="사용 기술">
                  {p.tech.map((t) => (
                    <li key={t}>
                      <Badge variant="outline">{t}</Badge>
                    </li>
                  ))}
                </ul>
              </CardContent>
              <CardFooter className="gap-2">
                {p.link || p.repo ? (
                  <>
                    {p.link && (
                      <a
                        href={p.link}
                        target="_blank"
                        rel="noreferrer"
                        className={buttonVariants({ size: "sm" })}
                      >
                        <ExternalLink /> 사이트
                      </a>
                    )}
                    {p.repo && (
                      <a
                        href={p.repo}
                        target="_blank"
                        rel="noreferrer"
                        className={buttonVariants({ variant: "outline", size: "sm" })}
                      >
                        <CodeXml /> 코드
                      </a>
                    )}
                  </>
                ) : (
                  <span className="text-sm text-muted-foreground">링크 준비 중</span>
                )}
              </CardFooter>
            </Card>
          </li>
        ))}
      </ul>
    </Section>
  );
}
