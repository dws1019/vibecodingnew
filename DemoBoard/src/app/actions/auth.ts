"use server";

import bcrypt from "bcryptjs";
import { redirect } from "next/navigation";
import { read, write } from "@/lib/db";
import { createSession, deleteSession } from "@/lib/auth";

export type AuthState = { error?: string; id?: string } | undefined;

const ID_RULE = /^[a-zA-Z0-9_]{4,20}$/;

function fields(formData: FormData) {
  return {
    id: String(formData.get("id") ?? "").trim(),
    pwd: String(formData.get("pwd") ?? ""),
  };
}

export async function signup(_: AuthState, formData: FormData): Promise<AuthState> {
  const { id, pwd } = fields(formData);
  const pwdConfirm = String(formData.get("pwdConfirm") ?? "");

  if (!ID_RULE.test(id)) {
    return { id, error: "아이디는 영문, 숫자, _ 로 4~20자여야 합니다." };
  }
  if (pwd.length < 6 || pwd.length > 64) {
    return { id, error: "비밀번호는 6~64자여야 합니다." };
  }
  if (pwd !== pwdConfirm) {
    return { id, error: "비밀번호 확인이 일치하지 않습니다." };
  }

  const passwordHash = await bcrypt.hash(pwd, 10);
  const created = await write((db) => {
    if (db.users.some((u) => u.id.toLowerCase() === id.toLowerCase())) return false;
    db.users.push({ id, passwordHash, createdAt: new Date().toISOString() });
    return true;
  });
  if (!created) return { id, error: "이미 사용 중인 아이디입니다." };

  await createSession(id);
  redirect("/");
}

export async function login(_: AuthState, formData: FormData): Promise<AuthState> {
  const { id, pwd } = fields(formData);
  if (!id || !pwd) return { id, error: "아이디와 비밀번호를 입력하세요." };

  const db = await read();
  const user = db.users.find((u) => u.id.toLowerCase() === id.toLowerCase());
  const ok = user ? await bcrypt.compare(pwd, user.passwordHash) : false;
  if (!user || !ok) return { id, error: "아이디 또는 비밀번호가 올바르지 않습니다." };

  await createSession(user.id);
  redirect("/");
}

export async function logout() {
  await deleteSession();
  redirect("/login");
}
