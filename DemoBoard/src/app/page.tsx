import Link from "next/link";
import { MessageSquare, Search } from "lucide-react";
import { requireUser } from "@/lib/auth";
import { read } from "@/lib/db";
import { formatDate } from "@/lib/format";
import { Button, buttonVariants } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardHeader, CardTitle, CardAction } from "@/components/ui/card";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { cn } from "@/lib/utils";

const PAGE_SIZE = 10;

export default async function BoardPage({ searchParams }: PageProps<"/">) {
  await requireUser();
  const sp = await searchParams;
  const q = (typeof sp.q === "string" ? sp.q : "").trim();
  const pageParam = Number(typeof sp.page === "string" ? sp.page : 1);

  const db = await read();
  const commentCount = new Map<number, number>();
  for (const c of db.comments) commentCount.set(c.postId, (commentCount.get(c.postId) ?? 0) + 1);

  const needle = q.toLowerCase();
  const filtered = db.posts
    .filter(
      (p) =>
        !needle ||
        p.title.toLowerCase().includes(needle) ||
        p.content.toLowerCase().includes(needle) ||
        p.authorId.toLowerCase().includes(needle),
    )
    .sort((a, b) => b.id - a.id);

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const page = Math.min(Math.max(1, Number.isFinite(pageParam) ? Math.floor(pageParam) : 1), totalPages);
  const rows = filtered.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);

  const href = (p: number) => {
    const params = new URLSearchParams();
    if (q) params.set("q", q);
    if (p > 1) params.set("page", String(p));
    const s = params.toString();
    return s ? `/?${s}` : "/";
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-xl">자유게시판</CardTitle>
        <CardAction>
          <Link href="/posts/new" className={buttonVariants({ size: "sm" })}>
            글쓰기
          </Link>
        </CardAction>
      </CardHeader>
      <CardContent className="grid gap-4">
        <form action="/" className="flex gap-2">
          <Input name="q" defaultValue={q} placeholder="제목, 내용, 작성자 검색" className="max-w-xs" />
          <Button type="submit" variant="outline">
            <Search /> 검색
          </Button>
          {q && (
            <Link href="/" className={buttonVariants({ variant: "ghost" })}>
              초기화
            </Link>
          )}
        </form>

        <Table>
          <TableHeader>
            <TableRow>
              <TableHead className="w-16 text-center">번호</TableHead>
              <TableHead>제목</TableHead>
              <TableHead className="w-28">작성자</TableHead>
              <TableHead className="hidden w-28 sm:table-cell">작성일</TableHead>
              <TableHead className="hidden w-16 text-center sm:table-cell">조회</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {rows.length === 0 ? (
              <TableRow>
                <TableCell colSpan={5} className="h-32 text-center text-muted-foreground">
                  {q ? "검색 결과가 없습니다." : "아직 글이 없습니다. 첫 글을 작성해 보세요!"}
                </TableCell>
              </TableRow>
            ) : (
              rows.map((post) => (
                <TableRow key={post.id}>
                  <TableCell className="text-center text-muted-foreground">{post.id}</TableCell>
                  <TableCell className="max-w-0">
                    <Link
                      href={`/posts/${post.id}`}
                      className="flex items-center gap-2 font-medium hover:underline"
                    >
                      <span className="truncate">{post.title}</span>
                      {(commentCount.get(post.id) ?? 0) > 0 && (
                        <span className="flex shrink-0 items-center gap-0.5 text-xs text-primary">
                          <MessageSquare className="size-3" />
                          {commentCount.get(post.id)}
                        </span>
                      )}
                    </Link>
                  </TableCell>
                  <TableCell className="truncate">{post.authorId}</TableCell>
                  <TableCell className="hidden text-muted-foreground sm:table-cell">
                    {formatDate(post.createdAt)}
                  </TableCell>
                  <TableCell className="hidden text-center text-muted-foreground sm:table-cell">
                    {post.views}
                  </TableCell>
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>

        {totalPages > 1 && (
          <nav className="flex justify-center gap-1" aria-label="페이지">
            {Array.from({ length: totalPages }, (_, i) => i + 1).map((p) => (
              <Link
                key={p}
                href={href(p)}
                aria-current={p === page ? "page" : undefined}
                className={cn(buttonVariants({ variant: p === page ? "default" : "outline", size: "icon-sm" }))}
              >
                {p}
              </Link>
            ))}
          </nav>
        )}
      </CardContent>
    </Card>
  );
}
