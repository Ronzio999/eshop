// components/Recommendations.tsx
import React, { useEffect, useState } from "react";
import Link from "next/link";

type Rec = {
  id: string;
  name: string;
  price: number;
  images: string[];
};

export default function Recommendations({ productId, limit = 6 }: { productId?: string; limit?: number }) {
  const [items, setItems] = useState<Rec[] | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function load() {
      setLoading(true);
      try {
        const q = new URLSearchParams();
        if (productId) q.set("productId", productId);
        q.set("limit", String(limit));
        const res = await fetch(`/api/recommendations?${q.toString()}`);
        const data = await res.json();
        setItems(data);
      } catch (e) {
        console.error(e);
        setItems([]);
      } finally {
        setLoading(false);
      }
    }
    load();
  }, [productId, limit]);

  if (loading) return <div>Завантаження рекомендацій...</div>;
  if (!items || items.length === 0) return <div>Немає рекомендацій</div>;

  return (
    <section className="my-6">
      <h3 className="text-xl font-semibold mb-4">Рекомендовані товари для вас</h3>
      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
        {items.map((it) => (
          <Link key={it.id} href={`/product/${it.id}`} legacyBehavior>
            <a className="border p-2 rounded hover:shadow">
              <div className="h-40 flex items-center justify-center mb-2">
                {it.images && it.images[0] ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={it.images[0]} alt={it.name} className="max-h-36 object-contain" />
                ) : (
                  <div className="text-sm text-gray-500">Нема зображення</div>
                )}
              </div>
              <div className="text-sm font-medium">{it.name}</div>
              <div className="text-sm text-gray-600">{(it.price / 100).toFixed(2)} ₴</div>
            </a>
          </Link>
        ))}
      </div>
    </section>
  );
}
