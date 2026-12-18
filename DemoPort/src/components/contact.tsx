"use client";

import { Copy, Mail } from "lucide-react";
import { toast } from "sonner";
import { Button, buttonVariants } from "@/components/ui/button";
import { profile } from "@/data/profile";
import { Section } from "@/components/section";
import { cn } from "@/lib/utils";

// 클립보드 API가 막힌 환경(http, 일부 내장 브라우저)에서는 예전 방식으로 복사한다.
async function copyText(text: string) {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    const textarea = document.createElement("textarea");
    textarea.value = text;
    textarea.setAttribute("readonly", "");
    textarea.style.position = "fixed";
    textarea.style.opacity = "0";
    document.body.appendChild(textarea);
    textarea.select();
    const ok = document.execCommand("copy");
    textarea.remove();
    return ok;
  }
}

export function Contact() {
  async function copyEmail() {
    if (await copyText(profile.email)) {
      toast.success("이메일 주소가 복사되었습니다");
    } else {
      toast.error("복사하지 못했습니다. 주소를 직접 선택해 주세요.");
    }
  }

  return (
    <Section id="contact" eyebrow="Contact" title="연락하기">
      <div className="rounded-2xl border bg-card p-8 sm:p-10">
        <p className="max-w-xl text-base leading-relaxed text-muted-foreground sm:text-lg">
          업무점검·윤리감사 협업이나 프로젝트에 관한 문의는 이메일로 보내 주세요.
        </p>
        <p className="mt-6 text-xl font-semibold break-all sm:text-2xl">{profile.email}</p>
        <div className="mt-8 flex flex-wrap gap-3">
          <a
            href={`mailto:${profile.email}`}
            className={cn(buttonVariants({ size: "lg" }), "h-11 px-5 text-base")}
          >
            <Mail /> 메일 보내기
          </a>
          <Button variant="outline" size="lg" className="h-11 px-5 text-base" onClick={copyEmail}>
            <Copy /> 주소 복사
          </Button>
        </div>
      </div>
    </Section>
  );
}
