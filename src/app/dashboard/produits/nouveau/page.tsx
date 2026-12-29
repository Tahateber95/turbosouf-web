import { NewProductView } from "@/components/dashboard/admin-product-pages";
import { SERVER_API_URL, type Category, type Brand, type VehicleMake } from "@/lib/api";

const API = SERVER_API_URL;

interface Props {
  searchParams: Promise<{ from?: string }>;
}

export default async function NewProductPage({ searchParams }: Props) {
  const { from } = await searchParams;

  // The product to duplicate loads in the browser with the admin login, so drafts can be duplicated
  const [categoriesRes, brandsRes, makesRes] = await Promise.all([
    fetch(`${API}/api/v1/categories`, { next: { revalidate: 60 } }).then(r => r.json()).catch(() => ({ data: [] })),
    fetch(`${API}/api/v1/brands`, { next: { revalidate: 60 } }).then(r => r.json()).catch(() => ({ data: [] })),
    fetch(`${API}/api/v1/vehicles/makes`, { next: { revalidate: 60 } }).then(r => r.json()).catch(() => ({ data: [] })),
  ]);

  const categories: Category[] = categoriesRes.data || [];
  const brands: Brand[] = brandsRes.data || [];
  const makes: VehicleMake[] = makesRes.data || [];

  return <NewProductView from={from} categories={categories} brands={brands} makes={makes} />;
}
