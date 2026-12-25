"use client";

import { useState } from "react";
import Link from "next/link";
import { Loader2, RotateCcw, FileText } from "lucide-react";
import { toast } from "sonner";
import { adminCreateRefund, adminRefundOrder } from "@/lib/admin-api";
import type { OrderDetail, RefundReason } from "@/lib/api";

function formatPrice(n: number) {
  return new Intl.NumberFormat("fr-FR", { style: "currency", currency: "EUR" }).format(n);
}

function formatDate(iso: string) {
  return new Date(iso).toLocaleDateString("fr-FR", {
    day: "numeric", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit",
  });
}

type PartialReason = Exclude<RefundReason, "FullRefund">;

const REASONS: { value: PartialReason; label: string }[] = [
  { value: "Product", label: "Produit (retour, garantie)" },
  { value: "Shipping", label: "Frais de livraison" },
  { value: "Goodwill", label: "Geste commercial" },
  { value: "Deposit", label: "Consigne" },
  { value: "Other", label: "Autre" },
];

const REFUNDABLE_PAYMENT_STATUSES = ["Paid", "PartiallyRefunded", "Refunded"];

interface Props {
  order: OrderDetail;
  onRefunded: () => void;
}

export function RefundPanel({ order, onRefunded }: Props) {
  const [reason, setReason] = useState<PartialReason>("Product");
  const [amount, setAmount] = useState("");
  const [note, setNote] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [refundingAll, setRefundingAll] = useState(false);

  const refunds = order.refunds ?? [];
  const refundedTotal = order.refundedTotal ?? 0;
  const depositLeft = order.refundableDeposit ?? 0;
  const invoicedLeft = order.refundableInvoiced ?? 0;
  const remaining = depositLeft + invoicedLeft;
  const canRefund = REFUNDABLE_PAYMENT_STATUSES.includes(order.paymentStatus) && remaining > 0;

  if (!canRefund && refunds.length === 0) return null;

  const reasons = REASONS.filter((r) => r.value !== "Deposit" || depositLeft > 0);
  const maxAmount = reason === "Deposit" ? depositLeft : invoicedLeft;
  const parsedAmount = Number(amount.replace(",", "."));
  const amountValid = parsedAmount > 0 && parsedAmount <= maxAmount;

  const handlePartialRefund = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!amountValid) return;
    const reasonLabel = REASONS.find((r) => r.value === reason)?.label;
    if (!window.confirm(`Rembourser ${formatPrice(parsedAmount)} (${reasonLabel}) ?\n\nUn avoir sera généré et le client recevra un email. Cette action est irréversible.`)) return;
    setSubmitting(true);
    try {
      await adminCreateRefund(order.id, { amount: parsedAmount, reason, note: note.trim() || undefined });
      toast.success(`${formatPrice(parsedAmount)} remboursés`);
      setAmount("");
      setNote("");
      onRefunded();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Échec du remboursement.");
    } finally {
      setSubmitting(false);
    }
  };

  const handleFullRefund = async () => {
    if (!window.confirm(`Rembourser le solde de la commande ?\n\nMontant : ${formatPrice(remaining)}\n\nLa commande passera en « Remboursée » et le stock sera restauré. Cette action est irréversible.`)) return;
    setRefundingAll(true);
    try {
      await adminRefundOrder(order.id);
      toast.success(`${formatPrice(remaining)} remboursés`);
      onRefunded();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Échec du remboursement.");
    } finally {
      setRefundingAll(false);
    }
  };

  return (
    <div className="bg-white rounded-xl border border-gray-100 p-5">
      <h2 className="text-sm font-bold text-gray-900 mb-3">Remboursement</h2>

      <div className="space-y-1.5 text-sm mb-4">
        <div className="flex justify-between">
          <span className="text-gray-500">Payé</span>
          <span className="font-medium">{formatPrice(order.totalTTC)}</span>
        </div>
        <div className="flex justify-between">
          <span className="text-gray-500">Déjà remboursé</span>
          <span className="font-medium">{formatPrice(refundedTotal)}</span>
        </div>
        {canRefund && (
          <>
            <div className="flex justify-between">
              <span className="text-gray-500">Restant hors consigne</span>
              <span className="font-medium">{formatPrice(invoicedLeft)}</span>
            </div>
            {order.depositTotal > 0 && (
              <div className="flex justify-between">
                <span className="text-amber-600">Consigne restante</span>
                <span className="font-medium text-amber-600">{formatPrice(depositLeft)}</span>
              </div>
            )}
          </>
        )}
      </div>

      {refunds.length > 0 && (
        <ul className="mb-4 divide-y divide-gray-50 border-y border-gray-50">
          {refunds.map((r) => (
            <li key={r.id} className="py-2 text-xs">
              <div className="flex justify-between gap-2">
                <span className="font-semibold text-gray-900">{r.reasonLabel}</span>
                <span className="font-semibold text-gray-900">{formatPrice(r.amount)}</span>
              </div>
              <div className="flex justify-between gap-2 text-gray-400 mt-0.5">
                <span>{formatDate(r.createdAt)}{r.createdBy ? ` · ${r.createdBy}` : ""}</span>
                {r.creditNoteId && r.creditNoteNumber && (
                  <Link href={`/dashboard/factures/${r.creditNoteId}`} className="inline-flex items-center gap-1 text-blue-600 hover:underline">
                    <FileText className="h-3 w-3" />
                    {r.creditNoteNumber}
                  </Link>
                )}
              </div>
              {r.note && <p className="text-gray-500 mt-0.5">{r.note}</p>}
            </li>
          ))}
        </ul>
      )}

      {canRefund && (
        <>
          <form onSubmit={handlePartialRefund} className="space-y-2.5">
            <p className="text-xs font-semibold text-gray-700">Remboursement partiel</p>
            <select
              value={reason}
              onChange={(e) => setReason(e.target.value as PartialReason)}
              className="w-full h-9 px-2 rounded-lg border border-gray-200 text-sm bg-white"
            >
              {reasons.map((r) => (
                <option key={r.value} value={r.value}>{r.label}</option>
              ))}
            </select>
            <div>
              <input
                type="number"
                inputMode="decimal"
                step="0.01"
                min="0.01"
                max={maxAmount}
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
                placeholder="Montant TTC (€)"
                className="w-full h-9 px-3 rounded-lg border border-gray-200 text-sm"
              />
              <p className="text-[11px] text-gray-400 mt-1">Maximum : {formatPrice(maxAmount)}</p>
            </div>
            <textarea
              value={note}
              onChange={(e) => setNote(e.target.value)}
              maxLength={500}
              rows={2}
              placeholder="Note (visible sur l'avoir)"
              className="w-full px-3 py-2 rounded-lg border border-gray-200 text-sm resize-none"
            />
            <button
              type="submit"
              disabled={!amountValid || submitting}
              className="w-full h-9 flex items-center justify-center gap-2 rounded-lg bg-[var(--ts-primary-500)] hover:bg-[var(--ts-primary-600)] text-white text-sm font-medium transition-colors disabled:opacity-50"
            >
              {submitting ? <Loader2 className="h-4 w-4 animate-spin" /> : <RotateCcw className="h-4 w-4" />}
              {submitting ? "Remboursement..." : amountValid ? `Rembourser ${formatPrice(parsedAmount)}` : "Rembourser"}
            </button>
          </form>

          <div className="mt-4 pt-4 border-t border-gray-100">
            <p className="text-xs text-gray-500 mb-2">Rembourse tout le restant. La commande passe en « Remboursée » et le stock est restauré.</p>
            <button
              onClick={handleFullRefund}
              disabled={refundingAll}
              className="w-full h-9 flex items-center justify-center gap-2 bg-red-500 hover:bg-red-600 text-white text-sm font-medium rounded-lg transition-colors disabled:opacity-50"
            >
              {refundingAll ? <Loader2 className="h-4 w-4 animate-spin" /> : <RotateCcw className="h-4 w-4" />}
              {refundingAll ? "Remboursement..." : `Rembourser le solde (${formatPrice(remaining)})`}
            </button>
          </div>
        </>
      )}
    </div>
  );
}
