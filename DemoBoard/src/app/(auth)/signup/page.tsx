import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth";
import { AuthForm } from "@/components/auth-form";

export const metadata = { title: "회원가입 · DemoBoard" };

export default async function SignupPage() {
  if (await getCurrentUser()) redirect("/");
  return (
    <div className="flex justify-center pt-10">
      <AuthForm mode="signup" />
    </div>
  );
}
