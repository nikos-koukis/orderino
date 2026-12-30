"use client";

import { useId, useState, useTransition, type FormEvent, type ReactNode } from "react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { el } from "@/i18n/el";
import type { ActionResult } from "@/lib/action-result";

interface FormDialogProps {
  title: string;
  trigger: ReactNode;
  /** The form fields. They are mounted fresh every time the dialog opens. */
  children: ReactNode;
  onSubmit: (data: FormData) => Promise<ActionResult>;
}

/** A form in a dialog: closes when the save succeeds, shows the message when it does not. */
export function FormDialog({ title, trigger, children, onSubmit }: FormDialogProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [isSaving, startSaving] = useTransition();

  function changeOpen(open: boolean): void {
    setIsOpen(open);
    setError(null);
  }

  function submit(event: FormEvent<HTMLFormElement>): void {
    event.preventDefault();
    if (isSaving) return;
    const data = new FormData(event.currentTarget);
    startSaving(async () => {
      try {
        const result = await onSubmit(data);
        if (result.ok) changeOpen(false);
        else setError(result.message);
      } catch {
        setError(el.common.connectionError);
      }
    });
  }

  return (
    <Dialog open={isOpen} onOpenChange={changeOpen}>
      <DialogTrigger asChild>{trigger}</DialogTrigger>
      <DialogContent aria-describedby={undefined} className="max-h-[calc(100dvh-2rem)] overflow-y-auto">
        <form onSubmit={submit} className="grid gap-5">
          <DialogHeader className="text-left">
            <DialogTitle>{title}</DialogTitle>
          </DialogHeader>
          {children}
          {error && (
            <p role="alert" className="font-semibold text-missing">
              {error}
            </p>
          )}
          <DialogFooter>
            <DialogClose asChild>
              <Button type="button" variant="outline">
                {el.common.cancel}
              </Button>
            </DialogClose>
            <Button type="submit" disabled={isSaving}>
              {isSaving ? el.common.saving : el.common.save}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

interface FormFieldProps extends React.ComponentProps<typeof Input> {
  name: string;
  label: string;
  hint?: string;
}

export function FormField({ label, hint, ...inputProps }: FormFieldProps) {
  const id = useId();
  return (
    <div className="grid content-start gap-2">
      <Label htmlFor={id}>{label}</Label>
      <Input id={id} aria-describedby={hint && `${id}-hint`} {...inputProps} />
      {hint && (
        <p id={`${id}-hint`} className="text-sm text-muted-foreground">
          {hint}
        </p>
      )}
    </div>
  );
}
