"use client";

import { useEffect, useRef } from "react";
import { incrementView } from "@/app/actions/posts";

/** 글 상세 화면이 열릴 때 한 번만 조회수를 올린다. (댓글 등록 등으로 다시 렌더링되어도 세지 않음) */
export function ViewTracker({ postId }: { postId: number }) {
  const counted = useRef<number | null>(null);
  useEffect(() => {
    if (counted.current === postId) return;
    counted.current = postId;
    void incrementView(postId);
  }, [postId]);
  return null;
}
