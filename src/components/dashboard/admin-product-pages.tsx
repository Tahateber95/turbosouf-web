"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { ChevronLeft, Copy, Loader2 } from "lucide-react";
import { ProductForm } from "@/components/dashboard/product-form";
import { adminGetProductBySlug } from "@/lib/admin-api";
import type { ProductDetail, Category, Brand, VehicleMake } from "@/lib/api";

interface Catalog {
  categories: Category[];
  brands: Brand[];
  makes: VehicleMake[];
}

/** Loads a product with the admin login, so drafts load too (the public endpoint only returns published products). */
function useAdminProduct(slug: string | undefined) {
  const [product, setProduct] = useState<ProductDetail | null>(null);
  const [loading, setLoading] = useState(!!slug);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!slug) return;
    let cancelled = false;
    adminGetProductBySlug(slug)
      .then((p) => { if (!cancelled) setProduct(p); })
      .catch((err) => { if (!cancelled) setError(err instanceof Error ? err.message : "Produit introuvable."); })
      .finally(() => { if (!cancelled) setLoading(false); });
    return () => { cancelled = true; };
  }, [slug]);

  return { product, loading, error };
}

function BackLink() {
  return (
    <Link href="/dashboard/produits" className="h-9 w-9 flex items-center justify-center rounded-lg border border-gray-200 hover:bg-gray-50 transition-colors">
      <ChevronLeft className="h-4 w-4 text-gray-600" />
    </Link>
  );
}

function Loading() {
  return (
    <div className="flex items-center justify-center py-20 text-gray-400">
      <Loader2 className="h-6 w-6 animate-spin mr-2" /> Chargement...
    </div>
  );
}

function NotFound({ message }: { message: string | null }) {
  return (
    <div className="py-12 text-center">
      <p className="text-sm text-red-500 mb-4">{message || "Produit introuvable."}</p>
      <Link href="/dashboard/produits" className="text-sm font-medium text-[var(--ts-primary-500)] hover:underline">
        Retour aux produits
      </Link>
    </div>
  );
}

export function EditProductView({ slug, categories, brands, makes }: Catalog & { slug: string }) {
  const { product, loading, error } = useAdminProduct(slug);

  if (loading) return <Loading />;
  if (!product) return <NotFound message={error} />;

  return (
    <div>
      <div className="flex items-center gap-3 mb-6">
        <BackLink />
        <div>
          <h1 className="text-2xl font-black text-gray-900">Modifier le produit</h1>
          <p className="text-sm text-gray-500">{product.name} · {product.sku}</p>
        </div>
      </div>
      <ProductForm mode="edit" product={product} categories={categories} brands={brands} makes={makes} />
    </div>
  );
}

export function NewProductView({ from, categories, brands, makes }: Catalog & { from?: string }) {
  const { product: source, loading } = useAdminProduct(from);

  if (loading) return <Loading />;

  return (
    <div>
      <div className="flex items-center gap-3 mb-6">
        <BackLink />
        <div>
          {source ? (
            <>
              <div className="flex items-center gap-2">
                <Copy className="h-5 w-5 text-[var(--ts-primary-500)]" />
                <h1 className="text-2xl font-black text-gray-900">Dupliquer le produit</h1>
              </div>
              <p className="text-sm text-gray-500">Copie de : {source.name} · {source.sku}</p>
            </>
          ) : (
            <>
              <h1 className="text-2xl font-black text-gray-900">Nouveau produit</h1>
              <p className="text-sm text-gray-500">Créer un nouveau turbo dans le catalogue</p>
            </>
          )}
        </div>
      </div>
      <ProductForm
        mode={source ? "duplicate" : "create"}
        product={source ?? undefined}
        categories={categories}
        brands={brands}
        makes={makes}
      />
    </div>
  );
}
