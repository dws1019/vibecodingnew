import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth";
import { AuthForm } from "@/components/auth-form";

export const metadata = { title: "로그인 · DemoBoard" };

export default async function LoginPage() {
  if (await getCurrentUser()) redirect("/");
  return (
    <div className="flex justify-center pt-10">
      <AuthForm mode="login" />
    </div>
  );
}
