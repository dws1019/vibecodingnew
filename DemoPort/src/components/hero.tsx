import { ArrowRight, Mail } from "lucide-react";
import { buttonVariants } from "@/components/ui/button";
import { profile } from "@/data/profile";
import { cn } from "@/lib/utils";

export function Hero() {
  return (
    <section id="top" className="relative overflow-hidden border-b">
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0 bg-[radial-gradient(60%_60%_at_80%_0%,var(--accent),transparent)] opacity-70"
      />
      <div className="relative mx-auto max-w-5xl px-5 py-24 sm:py-32">
        <p className="inline-flex items-center gap-2 rounded-full border bg-background/70 px-3 py-1 text-sm text-muted-foreground">
          <span className="size-2 rounded-full bg-accent-foreground" aria-hidden />
          {profile.organization} · {profile.team} · {profile.position}
        </p>
        <h1 className="mt-6 text-4xl font-bold tracking-tight sm:text-6xl">
          {profile.name}
        </h1>
        <p className="mt-4 text-xl font-semibold text-primary sm:text-2xl">{profile.tagline}</p>
        <p className="mt-6 max-w-2xl text-base leading-relaxed text-muted-foreground sm:text-lg">
          {profile.intro}
        </p>
        <div className="mt-10 flex flex-wrap gap-3">
          <a href="#projects" className={cn(buttonVariants({ size: "lg" }), "h-11 px-5 text-base")}>
            프로젝트 보기 <ArrowRight />
          </a>
          <a
            href="#contact"
            className={cn(buttonVariants({ variant: "outline", size: "lg" }), "h-11 px-5 text-base")}
          >
            <Mail /> 연락하기
          </a>
        </div>
      </div>
    </section>
  );
}
