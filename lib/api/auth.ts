import "server-only";

import { cookies } from "next/headers";
import { SESSION_COOKIE_NAME } from "@/lib/auth/constants";
import { findUserSession } from "@/lib/auth/db-session";
import { problemResponse } from "./problem";

export type ApiSession = NonNullable<
  Awaited<ReturnType<typeof findUserSession>>
>;

export async function authenticateApiRequest(instance: string) {
  const cookieStore = await cookies();
  const token = cookieStore.get(SESSION_COOKIE_NAME)?.value;

  if (!token) {
    return {
      session: null,
      response: problemResponse({
        title: "Unauthorized",
        status: 401,
        detail: "Autentikasi diperlukan untuk mengakses resource ini.",
        instance,
      }),
    };
  }

  const session = await findUserSession(token);

  if (!session) {
    return {
      session: null,
      response: problemResponse({
        title: "Unauthorized",
        status: 401,
        detail: "Session tidak valid atau telah kedaluwarsa.",
        instance,
      }),
    };
  }

  return {
    session,
    response: null,
  };
}

export function authorizeApiRole(
  session: ApiSession,
  allowedRoles: Array<"ADMIN" | "USER">,
  instance: string,
) {
  if (allowedRoles.includes(session.role)) {
    return null;
  }

  return problemResponse({
    title: "Forbidden",
    status: 403,
    detail: "Anda tidak memiliki izin untuk mengakses resource ini.",
    instance,
  });
}
