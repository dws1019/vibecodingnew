"use client";

import { useActionState, useEffect, useRef } from "react";
import { addComment, type FormState } from "@/app/actions/posts";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";

export function CommentForm({ postId }: { postId: number }) {
  const [state, action, pending] = useActionState<FormState, FormData>(
    addComment.bind(null, postId),
    undefined,
  );
  const formRef = useRef<HTMLFormElement>(null);

  useEffect(() => {
    if (state && !state.error) formRef.current?.reset();
  }, [state]);

  return (
    <form ref={formRef} action={action} className="grid gap-2">
      <Textarea
        name="content"
        rows={3}
        maxLength={1000}
        placeholder="댓글을 입력하세요"
        defaultValue={state?.error ? state.content : undefined}
        required
      />
      <div className="flex items-center justify-between">
        <p className="text-sm text-destructive">{state?.error}</p>
        <Button type="submit" size="sm" disabled={pending}>
          {pending ? "등록 중…" : "댓글 등록"}
        </Button>
      </div>
    </form>
  );
}
