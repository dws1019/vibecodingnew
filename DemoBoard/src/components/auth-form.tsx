"use client";

import Link from "next/link";
import { useActionState } from "react";
import { login, signup, type AuthState } from "@/app/actions/auth";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Alert, AlertDescription } from "@/components/ui/alert";
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";

export function AuthForm({ mode }: { mode: "login" | "signup" }) {
  const isSignup = mode === "signup";
  const [state, action, pending] = useActionState<AuthState, FormData>(
    isSignup ? signup : login,
    undefined,
  );

  return (
    <Card className="w-full max-w-sm">
      <CardHeader>
        <CardTitle className="text-xl">{isSignup ? "회원가입" : "로그인"}</CardTitle>
        <CardDescription>
          {isSignup
            ? "아이디와 비밀번호만으로 가입할 수 있습니다."
            : "아이디와 비밀번호를 입력하세요."}
        </CardDescription>
      </CardHeader>
      <form action={action}>
        <CardContent className="grid gap-4">
          {state?.error && (
            <Alert variant="destructive">
              <AlertDescription>{state.error}</AlertDescription>
            </Alert>
          )}
          <div className="grid gap-2">
            <Label htmlFor="id">아이디</Label>
            <Input
              id="id"
              name="id"
              autoComplete="username"
              defaultValue={state?.id}
              placeholder={isSignup ? "영문, 숫자, _ 4~20자" : undefined}
              required
              autoFocus
            />
          </div>
          <div className="grid gap-2">
            <Label htmlFor="pwd">비밀번호</Label>
            <Input
              id="pwd"
              name="pwd"
              type="password"
              autoComplete={isSignup ? "new-password" : "current-password"}
              placeholder={isSignup ? "6자 이상" : undefined}
              required
            />
          </div>
          {isSignup && (
            <div className="grid gap-2">
              <Label htmlFor="pwdConfirm">비밀번호 확인</Label>
              <Input
                id="pwdConfirm"
                name="pwdConfirm"
                type="password"
                autoComplete="new-password"
                required
              />
            </div>
          )}
        </CardContent>
        <CardFooter className="mt-6 flex flex-col gap-3">
          <Button type="submit" className="w-full" disabled={pending}>
            {pending ? "처리 중…" : isSignup ? "가입하기" : "로그인"}
          </Button>
          <p className="text-sm text-muted-foreground">
            {isSignup ? "이미 계정이 있나요? " : "계정이 없나요? "}
            <Link
              href={isSignup ? "/login" : "/signup"}
              className="font-medium text-foreground underline underline-offset-4"
            >
              {isSignup ? "로그인" : "회원가입"}
            </Link>
          </p>
        </CardFooter>
      </form>
    </Card>
  );
}
