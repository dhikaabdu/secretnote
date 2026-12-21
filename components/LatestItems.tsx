import ItemCard from "@/components/ItemCard";

type ItemForCard = {
  id: number;
  judul: string;
  kategori: string;
  deskripsi: string;
};

export default function LatestItems({ items }: { items: ItemForCard[] }) {
  const catalogItems = items.map((item) => ({
    id: item.id,
    title: item.judul,
    category: item.kategori,
    description: item.deskripsi,
  }));

  return (
    <section
      aria-label="Daftar item terbaru"
      className="mt-6 grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3"
    >
      {catalogItems.map((item) => (
        <ItemCard key={item.id} item={item} />
      ))}
    </section>
  );
}
