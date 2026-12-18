import "server-only";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { randomBytes } from "crypto";
import { cache } from "react";
import { read, write } from "@/lib/db";

const COOKIE = "demoboard_session";
const MAX_AGE_SEC = 60 * 60 * 24 * 7; // 7일

export async function createSession(userId: string) {
  const token = randomBytes(32).toString("hex");
  const expiresAt = new Date(Date.now() + MAX_AGE_SEC * 1000);
  await write((db) => {
    const now = Date.now();
    db.sessions = db.sessions.filter((s) => new Date(s.expiresAt).getTime() > now);
    db.sessions.push({ token, userId, expiresAt: expiresAt.toISOString() });
  });
  const store = await cookies();
  store.set(COOKIE, token, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    expires: expiresAt,
  });
}

export async function deleteSession() {
  const store = await cookies();
  const token = store.get(COOKIE)?.value;
  if (token) {
    await write((db) => {
      db.sessions = db.sessions.filter((s) => s.token !== token);
    });
  }
  store.delete(COOKIE);
}

/** 현재 로그인한 사용자 아이디 (없으면 null). 요청당 한 번만 조회한다. */
export const getCurrentUser = cache(async (): Promise<string | null> => {
  const store = await cookies();
  const token = store.get(COOKIE)?.value;
  if (!token) return null;
  const db = await read();
  const session = db.sessions.find((s) => s.token === token);
  if (!session || new Date(session.expiresAt).getTime() < Date.now()) return null;
  if (!db.users.some((u) => u.id === session.userId)) return null;
  return session.userId;
});

/** 로그인이 필요한 곳에서 호출. 비로그인 시 로그인 페이지로 보낸다. */
export async function requireUser(): Promise<string> {
  const user = await getCurrentUser();
  if (!user) redirect("/login");
  return user;
}
