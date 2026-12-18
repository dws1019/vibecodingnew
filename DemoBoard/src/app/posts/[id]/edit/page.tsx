import { notFound, redirect } from "next/navigation";
import { requireUser } from "@/lib/auth";
import { read } from "@/lib/db";
import { updatePost } from "@/app/actions/posts";
import { PostForm } from "@/components/post-form";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

export default async function EditPostPage({ params }: PageProps<"/posts/[id]/edit">) {
  const user = await requireUser();
  const id = Number((await params).id);
  const post = (await read()).posts.find((p) => p.id === id);
  if (!post) notFound();
  if (post.authorId !== user) redirect(`/posts/${id}`);

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-xl">글 수정</CardTitle>
      </CardHeader>
      <CardContent>
        <PostForm
          action={updatePost.bind(null, id)}
          initial={{ title: post.title, content: post.content }}
          submitLabel="수정 완료"
          cancelHref={`/posts/${id}`}
        />
      </CardContent>
    </Card>
  );
}
