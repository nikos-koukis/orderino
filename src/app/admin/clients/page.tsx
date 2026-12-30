import type { Metadata } from "next";
import { PlusIcon } from "lucide-react";
import { headers } from "next/headers";
import { ListPage } from "@/components/list-page";
import { Button } from "@/components/ui/button";
import { getDb } from "@/db";
import { el } from "@/i18n/el";
import { requireSupplier } from "@/server/auth";
import { listClients } from "@/server/clients";
import { ClientDialog } from "./client-dialog";
import { ClientRow } from "./client-row";

export const metadata: Metadata = { title: el.clients.metaTitle };

/** The address the supplier is using right now, so the links work on localhost, a LAN address and the real domain. */
async function getOrigin(): Promise<string> {
  const requestHeaders = await headers();
  const host = requestHeaders.get("x-forwarded-host") ?? requestHeaders.get("host");
  return `${requestHeaders.get("x-forwarded-proto") ?? "http"}://${host}`;
}

export default async function ClientsPage() {
  const supplier = await requireSupplier();
  const [clients, origin] = await Promise.all([listClients(getDb(), supplier.id), getOrigin()]);

  return (
    <ListPage
      title={el.clients.title}
      description={el.clients.description}
      emptyTitle={el.clients.empty}
      emptyHint={el.clients.emptyHint}
      isEmpty={clients.length === 0}
      addButton={
        <ClientDialog
          client={null}
          trigger={
            <Button>
              <PlusIcon />
              {el.clients.add}
            </Button>
          }
        />
      }
    >
      {clients.map((client) => (
        <ClientRow
          key={client.id}
          client={client}
          supplierName={supplier.name}
          orderLink={`${origin}/o/${client.magicToken}`}
        />
      ))}
    </ListPage>
  );
}
