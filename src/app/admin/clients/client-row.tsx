"use client";

import Link from "next/link";
import { ActiveSwitch } from "@/components/active-switch";
import { CopyButton } from "@/components/copy-button";
import { DeleteButton } from "@/components/delete-button";
import { Button } from "@/components/ui/button";
import type { Client } from "@/db/schema";
import { el } from "@/i18n/el";
import { getViberLink, getWhatsAppLink } from "@/lib/share-link";
import { cn } from "@/lib/utils";
import { removeClient, setClientActive } from "./actions";
import { ClientDialog } from "./client-dialog";

interface ClientRowProps {
  client: Client;
  supplierName: string;
  orderLink: string;
}

export function ClientRow({ client, supplierName, orderLink }: ClientRowProps) {
  const message = el.clients.shareMessage(supplierName, orderLink);
  const historyButton = (
    <Button asChild variant="outline" className="relative z-10">
      <Link href={`/admin/clients/${client.id}`} aria-label={el.history.openClient(client.name)}>
        {el.history.open}
      </Link>
    </Button>
  );

  return (
    <li className="relative py-4 hover:bg-muted">
      <div className="flex items-center gap-4">
        <div className="min-w-0 flex-1">
          <ClientDialog
            client={client}
            trigger={
              // The ::after covers the whole row, so a tap anywhere opens the edit form
              <button
                type="button"
                className={cn(
                  "text-left text-lg leading-snug font-semibold wrap-break-word outline-none after:absolute after:inset-0 focus-visible:after:ring-3 focus-visible:after:ring-ring",
                  !client.active && "text-muted-foreground line-through",
                )}
              >
                {client.name}
              </button>
            }
          />
          <p className="text-muted-foreground">{client.phone ?? el.dashboard.noPhone}</p>
        </div>
        <div className="relative z-10 flex shrink-0 items-center gap-2">
          <ActiveSwitch
            active={client.active}
            label={el.clients.toggle(client.name)}
            onToggle={(active) => setClientActive(client.id, active)}
          />
          <DeleteButton
            itemName={client.name}
            title={el.clients.deleteTitle(client.name)}
            description={el.clients.deleteDescription}
            onDelete={() => removeClient(client.id)}
          />
        </div>
      </div>

      {client.active ? (
        <div className="mt-2 flex flex-wrap items-center gap-2">
          <a
            href={orderLink}
            target="_blank"
            rel="noopener noreferrer"
            aria-label={`${el.clients.link}: ${client.name}`}
            className="relative z-10 min-w-0 flex-1 basis-60 truncate text-primary underline underline-offset-4"
          >
            {orderLink}
          </a>
          <div className="relative z-10 flex flex-wrap gap-2">
            <CopyButton text={orderLink} label={el.clients.copyLink} />
            <Button asChild variant="outline">
              <a href={getViberLink(message)}>{el.clients.viber}</a>
            </Button>
            <Button asChild variant="outline">
              <a href={getWhatsAppLink(client.phone, message)} target="_blank" rel="noopener noreferrer">
                {el.clients.whatsApp}
              </a>
            </Button>
            {historyButton}
          </div>
        </div>
      ) : (
        <div className="mt-2 flex flex-wrap items-center justify-between gap-2">
          <p className="min-w-0 text-muted-foreground">{el.clients.inactiveLink}</p>
          {historyButton}
        </div>
      )}
    </li>
  );
}
