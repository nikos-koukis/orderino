import type { ReactNode } from "react";

interface ListPageProps {
  title: string;
  description: string;
  addButton: ReactNode;
  emptyTitle: string;
  emptyHint: string;
  isEmpty: boolean;
  children: ReactNode;
}

/** The shared frame of the product and client lists: heading, add button, rows or empty state. */
export function ListPage({ title, description, addButton, emptyTitle, emptyHint, isEmpty, children }: ListPageProps) {
  return (
    <>
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div className="max-w-xl">
          <h1 className="font-figures text-4xl leading-tight font-bold">{title}</h1>
          <p className="text-muted-foreground">{description}</p>
        </div>
        {addButton}
      </div>
      {isEmpty ? (
        <section className="mt-6 border-y py-10">
          <h2 className="font-figures text-2xl font-bold">{emptyTitle}</h2>
          <p className="mt-1 text-muted-foreground">{emptyHint}</p>
        </section>
      ) : (
        <ul className="mt-6 divide-y border-y">{children}</ul>
      )}
    </>
  );
}
