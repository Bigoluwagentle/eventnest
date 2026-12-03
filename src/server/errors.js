import "server-only";
import { NextResponse } from "next/server";

export class ApiError extends Error {
  constructor(status, code, message) {
    super(message);
    this.status = status;
    this.code = code;
  }
}

export function handleError(err) {
  if (err instanceof ApiError) {
    return NextResponse.json(
      { error: { code: err.code, message: err.message } },
      { status: err.status }
    );
  }
  if (err?.name === "ZodError") {
    return NextResponse.json(
      { error: { code: "INVALID_INPUT", message: "Invalid input", issues: err.issues } },
      { status: 400 }
    );
  }
  console.error(err); // log the details server-side, never send them to the client
  return NextResponse.json(
    { error: { code: "INTERNAL", message: "Something went wrong" } },
    { status: 500 }
  );
}