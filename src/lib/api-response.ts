import { NextResponse } from "next/server";
import { AppError, getErrorMessage } from "@/lib/errors";

export function apiSuccess<T>(data: T, status = 200) {
  return NextResponse.json({ success: true, data }, { status });
}

export function apiError(error: unknown) {
  if (error instanceof AppError) {
    return NextResponse.json(
      {
        success: false,
        error: {
          message: error.message,
          code: error.code,
        },
      },
      { status: error.statusCode },
    );
  }

  console.error("Unhandled API error:", error);
  return NextResponse.json(
    {
      success: false,
      error: { message: getErrorMessage(error), code: "INTERNAL_ERROR" },
    },
    { status: 500 },
  );
}
