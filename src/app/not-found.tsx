import { MessagePage } from "@/components/message-page";
import { el } from "@/i18n/el";

export default function NotFoundPage() {
  return <MessagePage title={el.error.notFoundTitle} description={el.error.notFoundDescription} />;
}
