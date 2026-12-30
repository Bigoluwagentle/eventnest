import "server-only";
import { NextResponse } from "next/server";
import { ApiError } from "./api-error.js";

export { ApiError };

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
  if (err instanceof SyntaxError) {
    return NextResponse.json(
      { error: { code: "INVALID_JSON", message: "Invalid request body" } },
      { status: 400 }
    );
  }
  console.error(err); // details stay in the server log
  return NextResponse.json(
    { error: { code: "INTERNAL", message: "Something went wrong" } },
    { status: 500 }
  );
}