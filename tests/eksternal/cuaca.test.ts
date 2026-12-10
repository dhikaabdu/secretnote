import { afterEach, describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));

const { ambilCuaca } = await import("@/lib/eksternal/cuaca");

function stubFetch(fn: typeof fetch) {
  const mockedFetch = vi.fn(fn);
  vi.stubGlobal("fetch", mockedFetch);
  return mockedFetch;
}

afterEach(() => {
  vi.restoreAllMocks();
});

describe("ambilCuaca", () => {
  it("mengubah respons valid dan meminta current temperature", async () => {
    const fetchMock = stubFetch(async () =>
      new Response(
        JSON.stringify({
          current: {
            time: "2026-10-16T15:30",
            temperature_2m: 31.2,
          },
        }),
        { status: 200 },
      )
    );

    await expect(ambilCuaca()).resolves.toEqual({
      suhuC: 31.2,
      waktu: "2026-10-16T15:30",
    });
    expect(String(fetchMock.mock.calls[0]?.[0])).toContain(
      "current=temperature_2m",
    );
  });

  it("mengembalikan null untuk status layanan yang gagal", async () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    stubFetch(async () => new Response(null, { status: 503 }));

    await expect(ambilCuaca()).resolves.toBeNull();
  });

  it("mengembalikan null saat format respons berubah", async () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    stubFetch(async () =>
      new Response(
        JSON.stringify({ current: { temp: "panas" } }),
        { status: 200 },
      )
    );

    await expect(ambilCuaca()).resolves.toBeNull();
  });

  it("mengembalikan null saat fetch timeout", async () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    stubFetch(async () => {
      throw new DOMException("habis", "TimeoutError");
    });

    await expect(ambilCuaca()).resolves.toBeNull();
  });
});
