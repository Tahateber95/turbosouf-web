"use client";

import { Info } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { PdpAddToCart } from "@/components/store/pdp-add-to-cart";
import type { ProductDetail, ProductAddOn } from "@/lib/api";
import { RENOVATION_FROM_PRICE_TTC } from "@/lib/format";

function formatPrice(amount: number): string {
  return new Intl.NumberFormat("fr-FR", { style: "currency", currency: "EUR" }).format(amount);
}

interface Props {
  product: ProductDetail;
  addOns: ProductAddOn[];
}

export function ProductPricingPanel({ product, addOns }: Props) {
  const hasDiscount = product.salePriceHT && product.salePriceHT < product.priceHT;
  // The cart must use the discounted price, matching what checkout charges
  const effectivePriceHT = hasDiscount ? product.salePriceHT! : product.priceHT;
  const effectivePriceTTC = hasDiscount
    ? product.salePriceHT! * (1 + product.tvaRate / 100)
    : product.priceTTC;
  const isRenovation = product.condition === "Refurbished";

  return (
    <div className="space-y-4">
      {/* Condition badge */}
      {product.conditionLabel && (
        <div>
          <Badge className="text-xs font-semibold text-[var(--ts-primary-500)] border border-[var(--ts-primary-400)] bg-orange-50">
            {product.conditionLabel}
          </Badge>
        </div>
      )}

      {/* Price */}
      {isRenovation ? (
        <div>
          <p className="text-sm text-gray-500">À partir de</p>
          <div className="flex items-baseline gap-2">
            <span className="text-3xl font-black text-gray-900">{formatPrice(RENOVATION_FROM_PRICE_TTC)}</span>
            <span className="text-xs text-gray-400">TTC</span>
          </div>
        </div>
      ) : (
      <>
      <div>
        {hasDiscount ? (
          <div className="flex items-baseline gap-2">
            <span className="text-3xl font-black text-gray-900">
              {formatPrice((product.salePriceHT! * (1 + product.tvaRate / 100)))}
            </span>
            <span className="text-xs text-gray-400">TTC</span>
            <span className="text-lg text-gray-400 line-through">{formatPrice(product.priceTTC)}</span>
          </div>
        ) : (
          <div className="flex items-baseline gap-2">
            <span className="text-3xl font-black text-gray-900">{formatPrice(product.priceTTC)}</span>
            <span className="text-xs text-gray-400">TTC</span>
          </div>
        )}
        <p className="text-xs text-gray-400 mt-0.5">
          {formatPrice(product.priceHT)} HT · TVA {product.tvaRate}%
        </p>
      </div>
      </>
      )}

      {/* Return instructions — Échange Standard only */}
      {product.condition === "ExchangeStandard" && product.returnInstructions && (
        <div className="flex items-start gap-3 p-4 rounded-xl bg-blue-50 border border-blue-100">
          <Info className="h-4 w-4 text-blue-500 shrink-0 mt-0.5" />
          <div>
            <p className="text-xs font-semibold text-blue-700 mb-1">Instructions de retour</p>
            <p className="text-sm text-blue-700 whitespace-pre-line">{product.returnInstructions}</p>
          </div>
        </div>
      )}

      {/* Add to cart */}
      <PdpAddToCart
        productId={product.id}
        name={product.name}
        sku={product.sku}
        primaryImageUrl={product.primaryImageUrl}
        priceHT={effectivePriceHT}
        priceTTC={effectivePriceTTC}
        depositAmount={product.depositAmount}
        stockQuantity={product.stockQuantity}
        addOns={addOns}
        conditionLabel={product.conditionLabel}
        condition={product.condition}
      />
    </div>
  );
}
