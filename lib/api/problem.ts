import { NextResponse } from "next/server";

type ProblemDetailsInput = {
  type?: string;
  title: string;
  status: number;
  detail: string;
  instance?: string;
};

export function problemResponse({
  type = "about:blank",
  title,
  status,
  detail,
  instance,
}: ProblemDetailsInput) {
  return NextResponse.json(
    {
      type,
      title,
      status,
      detail,
      ...(instance ? { instance } : {}),
    },
    {
      status,
      headers: {
        "Content-Type": "application/problem+json",
        "Cache-Control": "no-store",
      },
    },
  );
}
