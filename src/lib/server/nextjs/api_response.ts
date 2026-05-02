import { NextResponse } from "next/server";

export type ApiOk<T> = { ok: true; data: T };
export type ApiErr = { ok: false; error: { message: string } };

export function jsonOk<T>(data: T, init?: ResponseInit) {
  return NextResponse.json<ApiOk<T>>({ ok: true, data }, init);
}

export function jsonFail(error: Error, status = 400) {
  return NextResponse.json<ApiErr>({ ok: false, error: { message: error.message } }, { status });
}
