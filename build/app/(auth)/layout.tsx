import { Logo } from "@/components/ui";

export default function AuthLayout({ children }: LayoutProps<"/">) {
  return (
    <main className="grid min-h-dvh place-items-center bg-[radial-gradient(60%_60%_at_50%_0%,#0c3a20,transparent)] px-5 py-12">
      <div className="w-full max-w-[440px]">
        <div className="mb-8 flex justify-center"><Logo /></div>
        <div className="card p-7 sm:p-9">{children}</div>
      </div>
    </main>
  );
}
