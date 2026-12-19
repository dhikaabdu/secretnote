import { cariItem, SkemaPencarianItem } from "@/lib/dal/item";

export async function GET(request: Request) {
  const parsed = SkemaPencarianItem.safeParse({
    q: new URL(request.url).searchParams.get("q") ?? undefined,
  });

  if (!parsed.success) {
    return Response.json(
      { title: "Unprocessable Entity", status: 422 },
      { status: 422 },
    );
  }

  const items = await cariItem(parsed.data.q ?? "");
  return Response.json(items);
}
