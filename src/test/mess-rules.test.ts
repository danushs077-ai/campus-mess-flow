import { describe, expect, it } from "vitest";
import { availableSeats, bookingAmount, bookingQrValue, getBatchWindow, hasMealSchedule, isBookingWindowOpen, requiredBatchCount } from "@/lib/mess";

describe("SmartMess business rules", () => {
  it("excludes bookings whose meal schedule is unavailable", () => {
    const schedule = { meal_type: "lunch" } as never;
    expect(hasMealSchedule({ meal_schedules: null })).toBe(false);
    expect(hasMealSchedule({ meal_schedules: schedule })).toBe(true);
  });

  it("divides 150 students into three batches of 50", () => {
    expect(requiredBatchCount(150, 50)).toBe(3);
  });

  it("never exposes more bookings than the 50 available seats", () => {
    expect(availableSeats(50, 49)).toBe(1);
    expect(availableSeats(50, 50)).toBe(0);
    expect(availableSeats(50, 51)).toBe(0);
  });

  it("opens each 30-minute batch sequentially", () => {
    const schedule = { starts_at: "2026-12-10T12:00:00.000Z", batch_duration_minutes: 30 };
    expect(getBatchWindow(schedule, 1).start.toISOString()).toBe("2026-12-10T12:00:00.000Z");
    expect(getBatchWindow(schedule, 2).start.toISOString()).toBe("2026-12-10T12:30:00.000Z");
    expect(getBatchWindow(schedule, 3).start.toISOString()).toBe("2026-12-10T13:00:00.000Z");
    expect(getBatchWindow(schedule, 3).end.toISOString()).toBe("2026-12-10T13:30:00.000Z");
  });

  it("keeps hostel food free and charges a day scholar the configured meal price", () => {
    expect(bookingAmount("hostel", 80)).toBe(0);
    expect(bookingAmount("day_scholar", 80)).toBe(80);
  });

  it("accepts bookings only inside the admin booking window", () => {
    const schedule = { booking_opens_at: "2026-12-10T08:00:00.000Z", booking_closes_at: "2026-12-10T10:00:00.000Z", is_active: true };
    expect(isBookingWindowOpen(schedule, new Date("2026-12-10T09:00:00.000Z"))).toBe(true);
    expect(isBookingWindowOpen(schedule, new Date("2026-12-10T10:01:00.000Z"))).toBe(false);
    expect(isBookingWindowOpen({ ...schedule, is_active: false }, new Date("2026-12-10T09:00:00.000Z"))).toBe(false);
  });

  it("namespaces every daily meal QR token", () => {
    expect(bookingQrValue("123e4567-e89b-42d3-a456-426614174000")).toBe("SMARTMESS:MEAL:123e4567-e89b-42d3-a456-426614174000");
  });
});
