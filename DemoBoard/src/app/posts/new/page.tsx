import { requireUser } from "@/lib/auth";
import { createPost } from "@/app/actions/posts";
import { PostForm } from "@/components/post-form";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

export const metadata = { title: "글쓰기 · DemoBoard" };

export default async function NewPostPage() {
  await requireUser();
  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-xl">글쓰기</CardTitle>
      </CardHeader>
      <CardContent>
        <PostForm action={createPost} submitLabel="등록" cancelHref="/" />
      </CardContent>
    </Card>
  );
}
