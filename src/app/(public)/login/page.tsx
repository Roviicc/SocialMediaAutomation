import { AppLogo } from "@/components/ui";
import { LoginForm } from "./LoginForm";

export default async function LoginPage({ searchParams }: PageProps<"/login">) {
  const { next } = await searchParams;
  return (
    <main className="flex min-h-screen items-center justify-center px-4 py-10">
      <div className="flex w-full max-w-[420px] flex-col gap-6 rounded-lg border border-border bg-surface p-6 sm:p-10">
        <div className="flex flex-col gap-3">
          <AppLogo size={32} />
          <h1 className="text-xl font-semibold">Social Media Automation</h1>
          <p className="text-sm text-muted">Private workspace. Enter your password to continue.</p>
        </div>
        <LoginForm next={typeof next === "string" ? next : "/"} />
      </div>
    </main>
  );
}
