import { Suspense } from "react";
import { getTranslations } from "next-intl/server";
import { getCurrentUser } from "@/server/auth/session";
import { getPublicCatalog } from "@/server/services/catalog";
import { ModernNavbar } from "./ModernNavbar";

export async function Header() {
  const [tBrand, tNav, tSearch, user, catalog] = await Promise.all([
    getTranslations("brand"),
    getTranslations("nav"),
    getTranslations("search"),
    getCurrentUser(),
    getPublicCatalog(),
  ]);

  const labels = {
    brandName: tBrand("name"),
    brandBadge: tBrand("badge"),
    cars: tNav("cars"),
    routes: tNav("routes"),
    paymentDemo: tNav("paymentDemo"),
    terms: tNav("terms"),
    myBookings: tNav("myBookings"),
    admin: tNav("admin"),
    login: tNav("login"),
    bookNow: tNav("bookNow"),
    switchLanguage: tNav("switchLanguage"),
    withDriver: tSearch("withDriver"),
    selfDrive: tSearch("selfDrive"),
  };

  const navUser = user
    ? { phone: user.phone, name: user.name, role: user.role }
    : null;

  const navRoutes = catalog.routes.map((r) => ({
    slug: r.slug,
    name: r.name,
    tag: r.tag,
  }));

  return (
    <Suspense
      fallback={
        <header className="sticky top-0 z-40 h-16 border-b border-border-warm bg-canvas/90 backdrop-blur-md" />
      }
    >
      <ModernNavbar labels={labels} user={navUser} routes={navRoutes} />
    </Suspense>
  );
}
