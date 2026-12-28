export function formatPrice(amount: number): string {
  return new Intl.NumberFormat("fr-FR", {
    style: "currency",
    currency: "EUR",
  }).format(amount);
}

// "Je rénove mon turbo" is quoted per job: shown as "À partir de" and handled by contact, not checkout.
export const RENOVATION_FROM_PRICE_TTC = 180;

export function formatPriceHT(amount: number): string {
  return `${formatPrice(amount)} HT`;
}

export function cn(...classes: (string | undefined | null | false)[]): string {
  return classes.filter(Boolean).join(" ");
}

const PAYMENT_METHOD_LABELS: Record<string, string> = {
  Card: "Carte bancaire",
  ApplePay: "Apple Pay",
  GooglePay: "Google Pay",
  PayPal: "PayPal",
  BankTransfer: "Virement",
  Stripe: "Stripe",
};

export function paymentMethodLabel(method: string | null | undefined): string {
  return method ? PAYMENT_METHOD_LABELS[method] ?? method : "";
}
