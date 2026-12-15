import { useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { format } from "date-fns";
import { CalendarDays, Clock3, QrCode as QrCodeIcon, Ticket, Trash2, UserRound } from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/use-auth";
import { useRealtime } from "@/hooks/use-realtime";
import { bookingQrValue, formatMoney, getBatchWindow, hasMealSchedule, mealLabel, studentQrValue, type BookingWithSchedule } from "@/lib/mess";
import { PageHeader, EmptyState, StatusBadge } from "@/components/PageElements";
import { QrCode } from "@/components/QrCode";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";

export const Route = createFileRoute("/_authenticated/bookings")({
  head: () => ({ meta: [
    { title: "My bookings & QR tickets — SmartMess" }, { name: "description", content: "View SmartMess meal bookings, batches, eating times, student ID, and daily QR entry tickets." },
    { property: "og:title", content: "My SmartMess meal tickets" }, { property: "og:description", content: "Your bookings, batches, and QR entry tickets." },
    { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary_large_image" },
  ] }), component: BookingsPage,
});

function BookingsPage() {
  const { user, profile } = useAuth();
  const queryClient = useQueryClient();
  const [tab, setTab] = useState("upcoming");
  const queryKey = ["student-bookings", user?.id];
  const { data: bookings = [], isLoading } = useQuery({ queryKey, enabled: Boolean(user), queryFn: async () => {
    const { data, error } = await supabase.from("bookings").select("*, meal_schedules(*)").eq("student_id", user!.id).order("booked_at", { ascending: false }).limit(100); if (error) throw error; return data as unknown as BookingWithSchedule[];
  } });
  useRealtime(queryKey, ["bookings"], user?.id);
  const today = format(new Date(), "yyyy-MM-dd");
  const filtered = bookings.filter(hasMealSchedule).filter((item) => tab === "upcoming" ? item.meal_schedules.service_date >= today && item.status !== "cancelled" : item.meal_schedules.service_date < today || item.status === "cancelled");
  const cancel = async (id: string) => {
    const { error } = await supabase.rpc("cancel_meal_booking", { p_booking_id: id });
    if (error) { toast.error(error.message); return; }
    toast.success("Booking cancelled"); await queryClient.invalidateQueries({ queryKey });
  };
  return <>
    <PageHeader eyebrow="Your meal pass" title="Bookings & QR tickets" description="Show the daily meal QR at the entrance. Your permanent student ID QR can also identify you for a selected meal." />
    {profile && <Card className="mb-6 overflow-hidden rounded-3xl bg-secondary/65"><CardContent className="flex flex-col items-center gap-6 p-6 sm:flex-row sm:justify-between"><div className="flex items-center gap-4"><span className="grid size-14 place-items-center rounded-2xl bg-card text-primary"><UserRound className="size-7" /></span><div><p className="text-xs font-bold uppercase tracking-wider text-muted-foreground">Permanent student identity</p><h2 className="mt-1 text-xl font-bold">{profile.full_name}</h2><p className="mt-1 text-sm text-muted-foreground">{profile.student_id} · {profile.roll_number}</p></div></div><Dialog><DialogTrigger asChild><Button variant="outline" className="rounded-xl bg-card"><QrCodeIcon className="size-4" />Show student ID QR</Button></DialogTrigger><DialogContent className="rounded-3xl sm:max-w-md"><DialogHeader><DialogTitle>Student identity QR</DialogTitle><DialogDescription>Staff selects a meal first, then scans this code to find your booking.</DialogDescription></DialogHeader><QrCode value={studentQrValue(profile.student_qr_token)} label={`${profile.full_name} · ${profile.student_id}`} /></DialogContent></Dialog></CardContent></Card>}
    <Tabs value={tab} onValueChange={setTab}><TabsList className="mb-5 rounded-xl"><TabsTrigger value="upcoming" className="rounded-lg">Upcoming</TabsTrigger><TabsTrigger value="history" className="rounded-lg">History & cancelled</TabsTrigger></TabsList></Tabs>
    {isLoading ? <div className="h-72 animate-pulse rounded-3xl bg-muted" /> : filtered.length === 0 ? <EmptyState icon={Ticket} title={tab === "upcoming" ? "No upcoming bookings" : "No booking history yet"} description={tab === "upcoming" ? "Book a meal to receive your batch, seat, and daily QR ticket." : "Completed and cancelled bookings will appear here."} /> : <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">{filtered.sort((a, b) => b.meal_schedules!.starts_at.localeCompare(a.meal_schedules!.starts_at)).map((item) => <Card key={item.id} className="rounded-3xl"><CardContent className="p-5"><div className="flex items-center justify-between"><span className="rounded-xl bg-secondary px-3 py-1.5 text-xs font-bold text-secondary-foreground">{mealLabel(item.meal_schedules!.meal_type)}</span><StatusBadge status={item.status} /></div><div className="mt-5 space-y-3 text-sm"><p className="flex items-center gap-2 font-semibold"><CalendarDays className="size-4 text-primary" />{format(new Date(item.meal_schedules!.starts_at), "EEEE, d MMM yyyy")}</p><p className="flex items-center gap-2 text-muted-foreground"><Clock3 className="size-4" />{getBatchWindow(item.meal_schedules!, item.batch_number).label}</p></div><div className="my-5 grid grid-cols-3 gap-2"><MiniDetail label="Batch" value={`#${item.batch_number}`} /><MiniDetail label="Seat" value={`#${item.seat_number}`} /><MiniDetail label="Bill" value={item.amount === 0 ? "Included" : formatMoney(item.amount)} /></div><div className="flex gap-2"><Dialog><DialogTrigger asChild><Button className="flex-1 rounded-xl" disabled={item.status === "cancelled"}><QrCodeIcon className="size-4" />Meal QR</Button></DialogTrigger><DialogContent className="rounded-3xl sm:max-w-md"><DialogHeader><DialogTitle>{mealLabel(item.meal_schedules!.meal_type)} entry ticket</DialogTitle><DialogDescription>{format(new Date(item.meal_schedules!.starts_at), "d MMMM yyyy")} · Batch {item.batch_number} · Seat {item.seat_number}</DialogDescription></DialogHeader><QrCode value={bookingQrValue(item.qr_token)} label={`${profile?.full_name} · ${profile?.student_id}`} /><div className="rounded-xl bg-muted p-3 text-center text-xs text-muted-foreground">Valid only for this meal and date. Entry can be recorded once.</div></DialogContent></Dialog>{tab === "upcoming" && item.status === "booked" && item.payment_status !== "paid" && <Button variant="outline" size="icon" className="rounded-xl" onClick={() => void cancel(item.id)} title="Cancel booking"><Trash2 className="size-4" /></Button>}</div></CardContent></Card>)}</div>}
  </>;
}
function MiniDetail({ label, value }: { label: string; value: string }) { return <div className="rounded-xl bg-muted p-2.5 text-center"><p className="text-[9px] uppercase tracking-wider text-muted-foreground">{label}</p><p className="mt-1 text-xs font-bold">{value}</p></div>; }
