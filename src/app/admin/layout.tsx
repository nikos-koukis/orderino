import { Suspense, type ReactNode } from "react";
import { Button } from "@/components/ui/button";
import { el } from "@/i18n/el";
import { requireSupplier } from "@/server/auth";
import packageJson from "../../../package.json";
import { submitLogOut } from "./actions";
import { AdminNav } from "./admin-nav";

async function SupplierName() {
  const supplier = await requireSupplier();
  return supplier.name;
}

export default function AdminLayout({ children }: { children: ReactNode }) {
  return (
    <div className="mx-auto flex min-h-dvh max-w-5xl flex-col px-4 sm:px-6">
      <header className="flex flex-wrap items-center justify-between gap-x-6 border-b-2 border-foreground pt-4 print:hidden">
        <p className="font-figures text-2xl font-bold">
          <Suspense fallback={el.common.appName}>
            <SupplierName />
          </Suspense>
        </p>
        <form action={submitLogOut} className="sm:order-last">
          <Button type="submit" variant="ghost" className="-mr-3 px-3 text-muted-foreground">
            {el.admin.logOut}
          </Button>
        </form>
        <Suspense>
          <AdminNav />
        </Suspense>
      </header>
      <main className="flex-1 py-6">{children}</main>
      <footer className="border-t py-4 text-sm text-muted-foreground print:hidden">
        {el.admin.version(packageJson.version)}
      </footer>
    </div>
  );
}
