import { Logo } from "@/components/ui";

export default function WelcomeLayout({ children }: LayoutProps<"/welcome">) {
  return (
    <div className="flex min-h-dvh flex-1 flex-col items-center px-4 py-8 sm:justify-center lg:p-8">
      <div className="glass-panel flex w-full max-w-lg flex-col gap-8 lg:max-w-2xl lg:rounded-[2rem] lg:p-10">
        <Logo />
        {children}
      </div>
    </div>
  );
}
