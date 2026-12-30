import { ArrowLeftIcon } from "lucide-react";
import Link from "next/link";
import type { ReactNode } from "react";
import { Button } from "@/components/ui/button";
import { el } from "@/i18n/el";

interface HistoryListProps {
  title: string;
  description: string;
  back: { href: string; label: string };
  /** The address of the newest page, without a query. */
  path: string;
  /** The date this page starts before, null on the newest page. */
  before: string | null;
  nextBefore: string | null;
  isEmpty: boolean;
  emptyTitle: string;
  children: ReactNode;
}

/** The shared frame of the history pages: way back, heading, rows or empty state, and the links to other pages. */
export function HistoryList(props: HistoryListProps) {
  const { title, description, back, path, before, nextBefore, isEmpty, emptyTitle, children } = props;

  return (
    <>
      <Button asChild variant="ghost" className="-ml-3 px-3 text-primary print:hidden">
        <Link href={back.href}>
          <ArrowLeftIcon />
          {back.label}
        </Link>
      </Button>
      <h1 className="mt-2 font-figures text-4xl leading-tight font-bold wrap-break-word">{title}</h1>
      <p className="text-muted-foreground">{description}</p>

      <div className="mt-6">
        {isEmpty ? (
          <p className="border-y py-10 text-lg font-semibold">{before ? el.history.emptyOlder : emptyTitle}</p>
        ) : (
          children
        )}
      </div>

      {(before || nextBefore) && (
        <nav aria-label={el.history.pages} className="mt-8 flex flex-wrap gap-2 print:hidden">
          {nextBefore && (
            <Button asChild variant="outline">
              <Link href={`${path}?before=${nextBefore}`}>{el.history.older}</Link>
            </Button>
          )}
          {before && (
            <Button asChild variant="outline">
              <Link href={path}>{el.history.newest}</Link>
            </Button>
          )}
        </nav>
      )}
    </>
  );
}
