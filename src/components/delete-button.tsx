"use client";

import { Trash2Icon } from "lucide-react";
import { useState, useTransition, type MouseEvent } from "react";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import { el } from "@/i18n/el";
import type { ActionResult } from "@/lib/action-result";

interface DeleteButtonProps {
  itemName: string;
  title: string;
  description: string;
  onDelete: () => Promise<ActionResult>;
}

export function DeleteButton({ itemName, title, description, onDelete }: DeleteButtonProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [isDeleting, startDeleting] = useTransition();

  function changeOpen(open: boolean): void {
    setIsOpen(open);
    setError(null);
  }

  function confirm(event: MouseEvent): void {
    // Keep the dialog open until the server answers, it may refuse
    event.preventDefault();
    startDeleting(async () => {
      try {
        const result = await onDelete();
        if (result.ok) changeOpen(false);
        else setError(result.message);
      } catch {
        setError(el.common.connectionError);
      }
    });
  }

  return (
    <AlertDialog open={isOpen} onOpenChange={changeOpen}>
      <AlertDialogTrigger asChild>
        <Button type="button" variant="ghost" size="icon" aria-label={`${el.common.delete}: ${itemName}`} className="text-muted-foreground">
          <Trash2Icon />
        </Button>
      </AlertDialogTrigger>
      <AlertDialogContent>
        <AlertDialogHeader className="place-items-start text-left">
          <AlertDialogTitle className="font-figures text-2xl leading-tight font-bold">{title}</AlertDialogTitle>
          <AlertDialogDescription role={error ? "alert" : undefined} className="text-base">
            {error ?? description}
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel>{error ? el.common.close : el.common.cancel}</AlertDialogCancel>
          {!error && (
            <AlertDialogAction variant="destructive" disabled={isDeleting} onClick={confirm}>
              {el.common.delete}
            </AlertDialogAction>
          )}
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}
