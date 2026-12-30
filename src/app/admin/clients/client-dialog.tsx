"use client";

import type { ReactNode } from "react";
import { FormDialog, FormField } from "@/components/form-dialog";
import type { Client } from "@/db/schema";
import { el } from "@/i18n/el";
import { saveClient } from "./actions";

interface ClientDialogProps {
  /** Null creates a new client. */
  client: Client | null;
  trigger: ReactNode;
}

export function ClientDialog({ client, trigger }: ClientDialogProps) {
  return (
    <FormDialog
      title={client ? el.clients.editTitle : el.clients.add}
      trigger={trigger}
      onSubmit={(data) =>
        saveClient(client?.id ?? null, { name: String(data.get("name")), phone: String(data.get("phone")) })
      }
    >
      <FormField name="name" label={el.clients.name} defaultValue={client?.name} required maxLength={100} autoComplete="off" />
      <FormField
        name="phone"
        label={el.clients.phone}
        placeholder={el.clients.phonePlaceholder}
        defaultValue={client?.phone ?? ""}
        type="tel"
        maxLength={30}
        autoComplete="off"
      />
    </FormDialog>
  );
}
