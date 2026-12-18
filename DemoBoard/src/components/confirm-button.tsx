"use client";

import { useTransition } from "react";
import { Button } from "@/components/ui/button";

type Props = {
  onConfirm: () => Promise<void>;
  message: string;
  children: React.ReactNode;
  size?: "sm" | "xs";
};

/** 확인 창을 띄운 뒤 서버 액션을 실행하는 삭제 버튼 */
export function ConfirmButton({ onConfirm, message, children, size = "sm" }: Props) {
  const [pending, start] = useTransition();
  return (
    <Button
      type="button"
      variant="destructive"
      size={size}
      disabled={pending}
      onClick={() => {
        if (confirm(message)) start(() => onConfirm());
      }}
    >
      {pending ? "삭제 중…" : children}
    </Button>
  );
}
