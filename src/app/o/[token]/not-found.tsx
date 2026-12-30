import { MessagePage } from "@/components/message-page";
import { el } from "@/i18n/el";

export default function InvalidLinkPage() {
  return <MessagePage title={el.order.invalidLinkTitle} description={el.order.invalidLinkDescription} />;
}
