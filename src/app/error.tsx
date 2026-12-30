"use client";

import { useEffect } from "react";
import { MessagePage } from "@/components/message-page";
import { Button } from "@/components/ui/button";
import { el } from "@/i18n/el";

export default function ErrorPage({ error, retry }: { error: unknown; retry: () => void }) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <MessagePage title={el.error.title} description={el.error.description}>
      <Button size="lg" onClick={() => retry()}>
        {el.error.retry}
      </Button>
    </MessagePage>
  );
}
