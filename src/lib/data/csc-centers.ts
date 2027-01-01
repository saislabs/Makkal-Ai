import { CscBooking, CscCenter } from "@/types/csc";

// Production mode: start with zero fabricated CSC centres or fake citizen bookings.
// Approved CSC partners appear live once registered at /csc/register and verified by Admin.
export const INITIAL_CSC_CENTERS: CscCenter[] = [];

export function buildInitialCscBookings(): CscBooking[] {
  return [];
}
