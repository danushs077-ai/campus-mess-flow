import { useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { addDays, format } from "date-fns";
import { CalendarDays, Check, ChevronLeft, ChevronRight, Clock3, Moon, Sun, Sunrise, Users } from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/use-auth";
import { useRealtime } from "@/hooks/use-realtime";
import { availableSeats, formatMoney, getBatchWindow, isBookingWindowOpen, mealLabel, type BookingWithSchedule, type MealSchedule, type MealType } from "@/lib/mess";
import { PageHeader, EmptyState } from "@/components/PageElements";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/_authenticated/book")({
  head: () => ({ meta: [
    { title: "Book a meal — SmartMess" }, { name: "description", content: "Choose breakfast, lunch, or dinner and reserve an available SmartMess batch and seat." },
    { property: "og:title", content: "Book your next SmartMess meal" }, { property: "og:description", content: "Live meal batches and seat availability." },
    { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary_large_image" },
  ] }), component: BookMealPage,
});

type Availability = { batch_number: number; booked_count: number; seat_capacity: number };
type ScheduleWithAvailability = MealSchedule & { availability: Availability[]; ownBooking: BookingWithSchedule | undefined };
const mealIcons = { breakfast: Sunrise, lunch: Sun, dinner: Moon };

function BookMealPage() {
  const { user, profile } = useAuth();
  const queryClient = useQueryClient();
  const [date, setDate] = useState(format(new Date(), "yyyy-MM-dd"));
  const [booking, setBooking] = useState("");
  const queryKey = ["meal-booking", date, user?.id];
  const { data: schedules = [], isLoading } = useQuery({
    queryKey, enabled: Boolean(user),
    queryFn: async () => {
      const { data: mealData, error } = await supabase.from("meal_schedules").select("*").eq("service_date", date).eq("is_active", true).order("starts_at");
      if (error) throw error;
      const { data: own, error: ownError } = await supabase.from("bookings").select("*, meal_schedules(*)").eq("student_id", user!.id).eq("meal_schedules.service_date", date);
      if (ownError) throw ownError;
      const ownBookings = (own ?? []) as unknown as BookingWithSchedule[];
      return Promise.all(mealData.map(async (schedule) => {
        const { data, error: availabilityError } = await supabase.rpc("get_schedule_availability", { p_schedule_id: schedule.id });
        if (availabilityError) throw availabilityError;
        return { ...schedule, availability: data as Availability[], ownBooking: ownBookings.find((item) => item.schedule_id === schedule.id && item.status !== "cancelled") };
      }));
    },
  });
  useRealtime(queryKey, ["bookings", "meal_schedules"], user?.id);

  const book = async (schedule: MealSchedule, batch: number) => {
    setBooking(`${schedule.id}-${batch}`);
    const { error } = await supabase.rpc("book_meal", { p_schedule_id: schedule.id, p_batch_number: batch });
    setBooking("");
    if (error) { toast.error(error.message); return; }
    toast.success(`${mealLabel(schedule.meal_type)} booked`, { description: `Batch ${batch} · ${getBatchWindow(schedule, batch).label}` });
    await queryClient.invalidateQueries({ queryKey: ["meal-booking"] });
    await queryClient.invalidateQueries({ queryKey: ["student-bookings"] });
  };

  return <>
    <PageHeader eyebrow="Live availability" title="Book your next meal" description={`Choose a batch that fits your day. ${profile?.category === "hostel" ? "Your hostel meals are included." : "Day-scholar meal prices are shown before you book."}`} />
    <div className="mb-6 flex items-center justify-between rounded-2xl border bg-card p-2.5"><Button variant="ghost" size="icon" className="rounded-xl" onClick={() => setDate(format(addDays(new Date(date), -1), "yyyy-MM-dd"))}><ChevronLeft className="size-4" /></Button><div className="text-center"><p className="text-sm font-bold">{format(new Date(date), "EEEE, d MMMM")}</p><label className="mt-0.5 flex cursor-pointer items-center justify-center gap-1 text-[10px] font-semibold text-primary"><CalendarDays className="size-3" />Change date<input type="date" value={date} onChange={(e) => setDate(e.target.value)} className="sr-only" /></label></div><Button variant="ghost" size="icon" className="rounded-xl" onClick={() => setDate(format(addDays(new Date(date), 1), "yyyy-MM-dd"))}><ChevronRight className="size-4" /></Button></div>
    {isLoading ? <div className="space-y-5">{[1,2,3].map((n) => <div key={n} className="h-64 animate-pulse rounded-3xl bg-muted" />)}</div> : schedules.length === 0 ? <EmptyState icon={CalendarDays} title="No meals scheduled" description="There are no active meal schedules for this date. Try another day or check back after the administrator updates the schedule." /> : <div className="space-y-6">{schedules.map((schedule) => <MealCard key={schedule.id} schedule={schedule} booking={booking} onBook={book} />)}</div>}
  </>;
}

function MealCard({ schedule, booking, onBook }: { schedule: ScheduleWithAvailability; booking: string; onBook: (schedule: MealSchedule, batch: number) => Promise<void> }) {
  const Icon = mealIcons[schedule.meal_type];
  const open = isBookingWindowOpen(schedule);
  const totalBooked = schedule.availability.reduce((sum, batch) => sum + batch.booked_count, 0);
  return <Card className="overflow-hidden rounded-3xl shadow-xs"><div className="grid lg:grid-cols-[240px_1fr]"><div className="bg-sidebar p-6 text-sidebar-foreground"><div className="flex items-center justify-between"><span className="rounded-xl bg-sidebar-accent p-2.5 text-sidebar-primary"><Icon className="size-5" /></span>{schedule.ownBooking && <span className="rounded-full bg-sidebar-accent px-2.5 py-1 text-[10px] font-bold text-sidebar-primary"><Check className="mr-1 inline size-3" />Booked</span>}</div><h2 className="mt-5 text-2xl font-bold">{mealLabel(schedule.meal_type)}</h2><p className="mt-1 text-xs text-sidebar-foreground/55">{format(new Date(schedule.starts_at), "h:mm a")} start · {schedule.batch_duration_minutes} min / batch</p><div className="mt-6 flex items-end justify-between border-t border-sidebar-border pt-4"><div><p className="text-[10px] text-sidebar-foreground/45">Meal price</p><p className="mt-1 text-lg font-bold">{schedule.price === 0 ? "Free" : formatMoney(schedule.price)}</p></div><p className="text-[10px] text-sidebar-foreground/55">{totalBooked} booked</p></div></div><CardContent className="p-5 sm:p-6"><div className="mb-4 flex items-center justify-between"><h3 className="text-sm font-bold">Choose your batch</h3><span className={cn("text-[10px] font-bold uppercase tracking-wider", open ? "text-primary" : "text-muted-foreground")}>{open ? "Booking open" : "Booking closed"}</span></div><div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">{schedule.availability.map((batch) => { const remaining = availableSeats(batch.seat_capacity, batch.booked_count); const own = schedule.ownBooking?.batch_number === batch.batch_number; const disabled = !open || remaining === 0 || Boolean(schedule.ownBooking); return <button key={batch.batch_number} disabled={disabled || Boolean(booking)} onClick={() => void onBook(schedule, batch.batch_number)} className={cn("rounded-2xl border p-4 text-left transition-all", own ? "border-primary bg-secondary" : disabled ? "cursor-not-allowed bg-muted/50 opacity-60" : "bg-card hover:-translate-y-0.5 hover:border-primary hover:shadow-md")}><div className="flex items-center justify-between"><span className="text-xs font-extrabold">Batch {batch.batch_number}</span>{own ? <Check className="size-4 text-primary" /> : <span className={cn("text-[10px] font-bold", remaining < 6 ? "text-destructive" : "text-primary")}>{remaining === 0 ? "Full" : `${remaining} left`}</span>}</div><p className="mt-3 flex items-center gap-1.5 text-xs font-semibold"><Clock3 className="size-3.5 text-muted-foreground" />{getBatchWindow(schedule, batch.batch_number).label}</p><p className="mt-2 flex items-center gap-1.5 text-[10px] text-muted-foreground"><Users className="size-3" />{batch.booked_count} / {batch.seat_capacity} reserved</p>{booking === `${schedule.id}-${batch.batch_number}` && <p className="mt-2 text-[10px] font-bold text-primary">Reserving…</p>}</button>; })}</div>{schedule.ownBooking && <p className="mt-4 rounded-xl bg-secondary px-4 py-3 text-xs font-semibold text-secondary-foreground">You’re in batch {schedule.ownBooking.batch_number}, seat {schedule.ownBooking.seat_number}. Your QR ticket is ready in My bookings.</p>}</CardContent></div></Card>;
}
