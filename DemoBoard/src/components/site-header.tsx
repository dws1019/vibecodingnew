import Link from "next/link";
import { LogOut, PenSquare, UserRound } from "lucide-react";
import { getCurrentUser } from "@/lib/auth";
import { logout } from "@/app/actions/auth";
import { Button, buttonVariants } from "@/components/ui/button";

export async function SiteHeader() {
  const user = await getCurrentUser();

  return (
    <header className="sticky top-0 z-10 border-b bg-background/90 backdrop-blur">
      <div className="mx-auto flex h-14 max-w-4xl items-center justify-between px-4">
        <Link href="/" className="text-lg font-bold tracking-tight">
          DemoBoard
        </Link>
        {user ? (
          <div className="flex items-center gap-2">
            <Link href="/posts/new" className={buttonVariants({ size: "sm" })}>
              <PenSquare /> 글쓰기
            </Link>
            <span className="hidden items-center gap-1 px-2 text-sm text-muted-foreground sm:flex">
              <UserRound className="size-4" /> {user}
            </span>
            <form action={logout}>
              <Button type="submit" variant="ghost" size="sm">
                <LogOut /> 로그아웃
              </Button>
            </form>
          </div>
        ) : (
          <div className="flex items-center gap-2">
            <Link href="/login" className={buttonVariants({ variant: "ghost", size: "sm" })}>
              로그인
            </Link>
            <Link href="/signup" className={buttonVariants({ size: "sm" })}>
              회원가입
            </Link>
          </div>
        )}
      </div>
    </header>
  );
}
