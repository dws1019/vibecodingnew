import { profile } from "@/data/profile";

export function SiteFooter() {
  return (
    <footer className="border-t py-8">
      <div className="mx-auto flex max-w-5xl flex-col gap-1 px-5 text-sm text-muted-foreground sm:flex-row sm:justify-between">
        <p>© {profile.updatedAt.slice(0, 4)} {profile.name}. All rights reserved.</p>
        <p>최종 업데이트 {profile.updatedAt}</p>
      </div>
    </footer>
  );
}
