import type { ReactNode } from "react";

interface MessagePageProps {
  title: string;
  description: string;
  children?: ReactNode;
}

/** A full screen with one message, for errors and dead links. */
export function MessagePage({ title, description, children }: MessagePageProps) {
  return (
    <main className="mx-auto flex min-h-dvh max-w-md flex-col justify-center gap-3 px-6 py-12">
      <h1 className="font-figures text-4xl leading-tight font-bold">{title}</h1>
      <p className="text-lg text-muted-foreground">{description}</p>
      {children && <div className="mt-4">{children}</div>}
    </main>
  );
}
