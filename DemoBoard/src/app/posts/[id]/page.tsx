import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, Eye, MessageSquare } from "lucide-react";
import { requireUser } from "@/lib/auth";
import { read } from "@/lib/db";
import { formatDateTime } from "@/lib/format";
import { deleteComment, deletePost } from "@/app/actions/posts";
import { CommentForm } from "@/components/comment-form";
import { ConfirmButton } from "@/components/confirm-button";
import { ViewTracker } from "@/components/view-tracker";
import { buttonVariants } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import { Card, CardContent, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";

export default async function PostPage({ params }: PageProps<"/posts/[id]">) {
  const user = await requireUser();
  const id = Number((await params).id);

  const db = await read();
  const found = db.posts.find((p) => p.id === id);
  const data = found && {
    post: found,
    comments: db.comments.filter((c) => c.postId === id).sort((a, b) => a.id - b.id),
  };
  if (!data) notFound();
  const { post, comments } = data;
  const isMine = post.authorId === user;
  const edited = post.updatedAt !== post.createdAt;

  return (
    <div className="grid gap-6">
      <ViewTracker postId={post.id} />
      <Link href="/" className={buttonVariants({ variant: "ghost", size: "sm", className: "w-fit" })}>
        <ArrowLeft /> 목록으로
      </Link>

      <Card>
        <CardHeader className="gap-3">
          <CardTitle className="text-2xl leading-snug break-words">{post.title}</CardTitle>
          <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-muted-foreground">
            <span className="font-medium text-foreground">{post.authorId}</span>
            {isMine && <Badge variant="secondary">내 글</Badge>}
            <span>{formatDateTime(post.createdAt)}</span>
            {edited && <span>(수정됨 {formatDateTime(post.updatedAt)})</span>}
            <span className="flex items-center gap-1">
              <Eye className="size-4" /> {post.views}
            </span>
          </div>
        </CardHeader>
        <Separator />
        <CardContent className="py-6">
          <div className="min-h-32 leading-7 break-words whitespace-pre-wrap">{post.content}</div>
        </CardContent>
        {isMine && (
          <CardFooter className="justify-end gap-2">
            <Link href={`/posts/${post.id}/edit`} className={buttonVariants({ variant: "outline", size: "sm" })}>
              수정
            </Link>
            <ConfirmButton onConfirm={deletePost.bind(null, post.id)} message="이 글을 삭제할까요? 댓글도 함께 삭제됩니다.">
              삭제
            </ConfirmButton>
          </CardFooter>
        )}
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-base">
            <MessageSquare className="size-4" /> 댓글 {comments.length}
          </CardTitle>
        </CardHeader>
        <CardContent className="grid gap-4">
          {comments.length > 0 && (
            <ul className="grid gap-3">
              {comments.map((c) => (
                <li key={c.id} className="rounded-lg border bg-background p-3">
                  <div className="mb-1 flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2 text-sm">
                      <span className="font-medium">{c.authorId}</span>
                      {c.authorId === post.authorId && <Badge variant="outline">작성자</Badge>}
                      <span className="text-muted-foreground">{formatDateTime(c.createdAt)}</span>
                    </div>
                    {c.authorId === user && (
                      <ConfirmButton size="xs" onConfirm={deleteComment.bind(null, c.id)} message="댓글을 삭제할까요?">
                        삭제
                      </ConfirmButton>
                    )}
                  </div>
                  <p className="text-sm break-words whitespace-pre-wrap">{c.content}</p>
                </li>
              ))}
            </ul>
          )}
          <CommentForm postId={post.id} />
        </CardContent>
      </Card>
    </div>
  );
}
