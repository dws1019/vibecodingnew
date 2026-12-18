"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import {
  addView,
  deleteCommentRow,
  deletePostRow,
  insertComment,
  insertPost,
  updatePostRow,
} from "@/lib/db";
import { requireUser } from "@/lib/auth";

export type FormState =
  | { error?: string; title?: string; content?: string }
  | undefined;

function postFields(formData: FormData) {
  return {
    title: String(formData.get("title") ?? "").trim(),
    content: String(formData.get("content") ?? "").trim(),
  };
}

function validate(title: string, content: string): string | null {
  if (!title) return "제목을 입력하세요.";
  if (title.length > 100) return "제목은 100자 이하로 입력하세요.";
  if (!content) return "내용을 입력하세요.";
  if (content.length > 10000) return "내용은 10,000자 이하로 입력하세요.";
  return null;
}

export async function createPost(_: FormState, formData: FormData): Promise<FormState> {
  const user = await requireUser();
  const { title, content } = postFields(formData);
  const error = validate(title, content);
  if (error) return { error, title, content };

  const id = await insertPost(title, content, user);
  revalidatePath("/");
  redirect(`/posts/${id}`);
}

export async function updatePost(
  postId: number,
  _: FormState,
  formData: FormData,
): Promise<FormState> {
  const user = await requireUser();
  const { title, content } = postFields(formData);
  const error = validate(title, content);
  if (error) return { error, title, content };

  const ok = await updatePostRow(postId, user, title, content);
  if (!ok) return { error: "본인이 작성한 글만 수정할 수 있습니다.", title, content };

  revalidatePath("/");
  redirect(`/posts/${postId}`);
}

export async function deletePost(postId: number) {
  const user = await requireUser();
  await deletePostRow(postId, user);
  revalidatePath("/");
  redirect("/");
}

export async function addComment(
  postId: number,
  _: FormState,
  formData: FormData,
): Promise<FormState> {
  const user = await requireUser();
  const content = String(formData.get("content") ?? "").trim();
  if (!content) return { error: "댓글 내용을 입력하세요." };
  if (content.length > 1000) return { error: "댓글은 1,000자 이하로 입력하세요.", content };

  const ok = await insertComment(postId, user, content);
  if (!ok) return { error: "글을 찾을 수 없습니다." };

  revalidatePath(`/posts/${postId}`);
  return {};
}

export async function deleteComment(commentId: number) {
  const user = await requireUser();
  const postId = await deleteCommentRow(commentId, user);
  if (postId) revalidatePath(`/posts/${postId}`);
}

/** 상세 페이지를 처음 열 때 한 번 호출되어 조회수를 올린다. */
export async function incrementView(postId: number) {
  await requireUser();
  await addView(postId);
}
