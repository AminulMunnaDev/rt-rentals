import { setRequestLocale } from "next-intl/server";
import type { AppLocale } from "@/i18n/routing";
import { OtpLoginForm } from "@/components/auth/OtpLoginForm";

export const dynamic = "force-dynamic";

export default async function LoginPage({
  params,
  searchParams,
}: {
  params: Promise<{ locale: string }>;
  searchParams: Promise<{ next?: string }>;
}) {
  const { locale } = await params;
  const query = await searchParams;
  setRequestLocale(locale as AppLocale);

  return (
    <div className="mx-auto max-w-6xl px-4 py-12 sm:px-6 sm:py-16">
      <OtpLoginForm redirectTo={query.next} />
    </div>
  );
}
