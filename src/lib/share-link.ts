const GREECE_PREFIX = "30";
const GREEK_NUMBER = /^[26]\d{9}$/;

/** Digits with country code, as wa.me needs them. Greek numbers may be stored without the +30. */
function toInternationalDigits(phone: string): string {
  const digits = phone.replace(/\D/g, "").replace(/^00/, "");
  return GREEK_NUMBER.test(digits) ? `${GREECE_PREFIX}${digits}` : digits;
}

/** Opens the chat with this phone, or the contact picker when there is no phone. */
export function getWhatsAppLink(phone: string | null, message: string): string {
  return `https://wa.me/${phone ? toInternationalDigits(phone) : ""}?text=${encodeURIComponent(message)}`;
}

/** Viber cannot target a phone number with a text, so this always opens the contact picker. */
export function getViberLink(message: string): string {
  return `viber://forward?text=${encodeURIComponent(message)}`;
}
