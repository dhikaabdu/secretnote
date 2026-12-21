import "server-only";

import { z } from "zod";

const responsCuacaSchema = z.object({
  current: z.object({
    time: z.string(),
    temperature_2m: z.number(),
  }),
});

export type Cuaca = {
  suhuC: number;
  waktu: string;
};

export async function ambilCuaca(
  lat = -6.23,
  lon = 106.78,
): Promise<Cuaca | null> {
  try {
    const url = new URL(
      process.env.CUACA_API_URL ??
        "https://api.open-meteo.com/v1/forecast",
    );
    url.searchParams.set("latitude", String(lat));
    url.searchParams.set("longitude", String(lon));
    url.searchParams.set("current", "temperature_2m");
    url.searchParams.set("timezone", "Asia/Jakarta");

    const res = await fetch(url, {
      cache: "no-store",
      signal: AbortSignal.timeout(3000),
    });

    if (!res.ok) {
      console.error("cuaca: status", res.status);
      return null;
    }

    const body: unknown = await res.json();
    const result = responsCuacaSchema.safeParse(body);
    if (!result.success) {
      console.error("cuaca: format respons berubah");
      return null;
    }

    return {
      suhuC: result.data.current.temperature_2m,
      waktu: result.data.current.time,
    };
  } catch (error) {
    console.error(
      "cuaca: gagal",
      error instanceof Error ? error.name : "UnknownError",
    );
    return null;
  }
}
