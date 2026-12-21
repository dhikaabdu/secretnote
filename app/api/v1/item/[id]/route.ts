import { revalidateTag } from "next/cache";
import { itemApi } from "@/lib/api/item-service";

type RouteContext = {
  params: Promise<{ id: string }>;
};

export async function GET(request: Request, { params }: RouteContext) {
  const { id } = await params;
  return itemApi.getDetail(request, id);
}

export async function PATCH(request: Request, { params }: RouteContext) {
  const { id } = await params;
  const response = await itemApi.patch(request, id);
  if (response.ok) {
    revalidateTag("item", "max");
  }
  return response;
}

export async function DELETE(request: Request, { params }: RouteContext) {
  const { id } = await params;
  const response = await itemApi.delete(request, id);
  if (response.ok) {
    revalidateTag("item", "max");
  }
  return response;
}
