import { addMinutes, format } from "date-fns";
import type { Database } from "@/integrations/supabase/types";

export type AppRole = Database["public"]["Enums"]["app_role"];
export type MealType = Database["public"]["Enums"]["meal_type"];
export type StudentCategory = Database["public"]["Enums"]["student_category"];
export type Profile = Database["public"]["Tables"]["profiles"]["Row"];
export type MealSchedule = Database["public"]["Tables"]["meal_schedules"]["Row"];
export type Booking = Database["public"]["Tables"]["bookings"]["Row"];
export type Payment = Database["public"]["Tables"]["payments"]["Row"];
export type EntryLog = Database["public"]["Tables"]["entry_logs"]["Row"];
export type AppNotification = Database["public"]["Tables"]["notifications"]["Row"];
export type BookingWithSchedule = Booking & { meal_schedules: MealSchedule | null };
export type BookingWithDetails = BookingWithSchedule & { profiles: Profile | null };

export function hasMealSchedule<T extends { meal_schedules: MealSchedule | null }>(
  booking: T,
): booking is T & { meal_schedules: MealSchedule } {
  return booking.meal_schedules !== null;
}

export const MEALS: Array<{ value: MealType; label: string; icon: string }> = [
  { value: "breakfast", label: "Breakfast", icon: "Sunrise" },
  { value: "lunch", label: "Lunch", icon: "Sun" },
  { value: "dinner", label: "Dinner", icon: "Moon" },
];

export const mealLabel = (meal: MealType) => MEALS.find((item) => item.value === meal)?.label ?? meal;
export const categoryLabel = (category: StudentCategory | null) =>
  category === "hostel" ? "Hostel student" : category === "day_scholar" ? "Day scholar" : "Team member";

export function formatMoney(amount: number) {
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 2,
  }).format(amount);
}

export function getBatchWindow(schedule: Pick<MealSchedule, "starts_at" | "batch_duration_minutes">, batch: number) {
  const start = addMinutes(new Date(schedule.starts_at), (batch - 1) * schedule.batch_duration_minutes);
  const end = addMinutes(start, schedule.batch_duration_minutes);
  return { start, end, label: `${format(start, "h:mm a")} – ${format(end, "h:mm a")}` };
}

export function availableSeats(capacity: number, booked: number) {
  return Math.max(0, capacity - booked);
}

export function requiredBatchCount(students: number, capacity: number) {
  if (capacity <= 0) throw new Error("Capacity must be positive");
  return Math.ceil(students / capacity);
}

export function bookingAmount(category: StudentCategory, price: number) {
  return category === "day_scholar" ? price : 0;
}

export function isBookingWindowOpen(schedule: Pick<MealSchedule, "booking_opens_at" | "booking_closes_at" | "is_active">, at = new Date()) {
  return schedule.is_active && at >= new Date(schedule.booking_opens_at) && at <= new Date(schedule.booking_closes_at);
}

export function toDateTimeInput(date: Date) {
  return format(date, "yyyy-MM-dd'T'HH:mm");
}

export function bookingQrValue(token: string) {
  return `SMARTMESS:MEAL:${token}`;
}

export function studentQrValue(token: string) {
  return `SMARTMESS:STUDENT:${token}`;
}

export function statusLabel(status: string) {
  return status.replaceAll("_", " ").replace(/\b\w/g, (letter) => letter.toUpperCase());
}

export function csvEscape(value: string | number | null) {
  const text = String(value ?? "");
  return /[",\n]/.test(text) ? `"${text.replaceAll('"', '""')}"` : text;
}

export function downloadCsv(filename: string, headers: string[], rows: Array<Array<string | number | null>>) {
  const csv = [headers, ...rows].map((row) => row.map(csvEscape).join(",")).join("\n");
  const url = URL.createObjectURL(new Blob([csv], { type: "text/csv;charset=utf-8" }));
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = filename;
  anchor.click();
  URL.revokeObjectURL(url);
}

export type ScanResponse = {
  status: "success" | "duplicate" | "invalid" | "needs_schedule";
  message: string;
  scannedAt?: string;
  firstEntryAt?: string;
  student?: { name: string; studentId: string; rollNumber: string | null; category: StudentCategory };
  booking?: { batch: number; seat: number; meal: MealType; serviceDate: string };
};
