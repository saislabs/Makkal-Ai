import { NextResponse } from "next/server";

export interface ApiSuccessResponse<T> {
  success: true;
  data: T;
  message?: string;
  meta?: {
    total?: number;
    page?: number;
    pageSize?: number;
    totalPages?: number;
  };
}

export interface ApiErrorResponse {
  success: false;
  error: string;
  message: string;
  statusCode: number;
  details?: any;
}

export function apiSuccess<T>(data: T, message?: string, meta?: ApiSuccessResponse<T>["meta"], status = 200) {
  return NextResponse.json(
    {
      success: true,
      data,
      message,
      meta,
    },
    { status }
  );
}

export function apiError(message: string, error = "BAD_REQUEST", statusCode = 400, details?: any) {
  return NextResponse.json(
    {
      success: false,
      error,
      message,
      statusCode,
      details,
    },
    { status: statusCode }
  );
}

export function apiValidationError(details?: any, message = "Validation failed") {
  return apiError(message, "VALIDATION_ERROR", 400, details);
}

export function apiUnauthorized(message = "Authentication required") {
  return apiError(message, "UNAUTHORIZED", 401);
}

export function apiForbidden(message = "Insufficient permissions") {
  return apiError(message, "FORBIDDEN", 403);
}

export function apiNotFound(message = "Resource not found") {
  return apiError(message, "NOT_FOUND", 404);
}

export function apiServerError(message = "An internal server error occurred", error?: any) {
  console.error("[API Server Error]", error || message);
  return apiError(message, "INTERNAL_SERVER_ERROR", 500);
}
