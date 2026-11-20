import { ThemeToggle } from "@/components/theme-toggle";
import { Logo } from "@/components/ui";

export default function WelcomeLayout({ children }: LayoutProps<"/welcome">) {
  return (
    <div className="flex min-h-dvh flex-1 flex-col items-center px-4 py-8 sm:justify-center">
      <div className="flex w-full max-w-lg flex-col gap-8">
        <div className="flex items-center justify-between">
          <Logo />
          <ThemeToggle />
        </div>
        {children}
      </div>
    </div>
  );
}
