import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  authenticateApiRequest: vi.fn(),
  authorizeApiRole: vi.fn(),
  findMany: vi.fn(),
}));

vi.mock("@/lib/api/auth", () => ({
  authenticateApiRequest: mocks.authenticateApiRequest,
  authorizeApiRole: mocks.authorizeApiRole,
}));

vi.mock("@/lib/app-prisma", () => ({
  appPrisma: {
    user: {
      findMany: mocks.findMany,
    },
  },
}));

import { GET } from "@/app/api/v1/admin/users/route";
import { NextResponse } from "next/server";

const adminSession = {
  userId: "admin-test-001",
  username: "admin_test",
  email: "admin@example.test",
  role: "ADMIN" as const,
  expiresAt: new Date("2027-01-01T00:00:00.000Z"),
};

const userSession = {
  ...adminSession,
  userId: "user-test-001",
  username: "user_test",
  email: "user@example.test",
  role: "USER" as const,
};

const sampleUsers = [
  {
    id: "user-test-001",
    username: "user_test",
    email: "user@example.test",
    role: "USER",
    createdAt: new Date("2026-12-18T10:00:00.000Z"),
  },
];

describe("SecretNote API v1 - Admin Users", () => {
  beforeEach(() => {
    vi.clearAllMocks();

    mocks.authenticateApiRequest.mockResolvedValue({
      session: adminSession,
      response: null,
    });

    mocks.authorizeApiRole.mockReturnValue(null);
  });

  it("ADMIN dapat melihat daftar pengguna dengan status 200", async () => {
    mocks.findMany.mockResolvedValue(sampleUsers);

    const response = await GET();

    expect(response.status).toBe(200);
    expect(await response.json()).toEqual({
      data: [
        {
          ...sampleUsers[0],
          createdAt: sampleUsers[0].createdAt.toISOString(),
        },
      ],
      meta: { total: 1 },
    });

    expect(mocks.authorizeApiRole).toHaveBeenCalledWith(
      adminSession,
      ["ADMIN"],
      "/api/v1/admin/users",
    );
  });

  it("USER ditolak dengan status 403", async () => {
    const forbiddenResponse = NextResponse.json(
      {
        type: "about:blank",
        title: "Forbidden",
        status: 403,
        detail: "Anda tidak memiliki izin.",
      },
      {
        status: 403,
        headers: {
          "Content-Type": "application/problem+json",
        },
      },
    );

    mocks.authenticateApiRequest.mockResolvedValue({
      session: userSession,
      response: null,
    });

    mocks.authorizeApiRole.mockReturnValue(forbiddenResponse);

    const response = await GET();

    expect(response.status).toBe(403);
    expect(response.headers.get("Content-Type")).toContain(
      "application/problem+json",
    );
    expect(mocks.findMany).not.toHaveBeenCalled();
  });

  it("pengguna tanpa session ditolak dengan status 401", async () => {
    const unauthorizedResponse = NextResponse.json(
      {
        type: "about:blank",
        title: "Unauthorized",
        status: 401,
        detail: "Autentikasi diperlukan.",
      },
      {
        status: 401,
        headers: {
          "Content-Type": "application/problem+json",
        },
      },
    );

    mocks.authenticateApiRequest.mockResolvedValue({
      session: null,
      response: unauthorizedResponse,
    });

    const response = await GET();

    expect(response.status).toBe(401);
    expect(mocks.authorizeApiRole).not.toHaveBeenCalled();
    expect(mocks.findMany).not.toHaveBeenCalled();
  });

  it("tidak mengirim passwordHash dalam respons API", async () => {
    mocks.findMany.mockResolvedValue(sampleUsers);

    const response = await GET();
    const body = await response.json();

    expect(response.status).toBe(200);
    expect(body.data[0]).not.toHaveProperty("passwordHash");
    expect(mocks.findMany).toHaveBeenCalledWith({
      select: {
        id: true,
        username: true,
        email: true,
        role: true,
        createdAt: true,
      },
      orderBy: {
        createdAt: "desc",
      },
    });
  });
});