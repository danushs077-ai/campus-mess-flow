import { useState } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { format } from "date-fns";
import { ArrowRight, BadgeIndianRupee, BookOpen, CalendarDays, CheckCircle2, ClipboardList, Clock3, QrCode as QrCodeIcon, ScanLine, TicketCheck, Users, UtensilsCrossed } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/use-auth";
import { useRealtime } from "@/hooks/use-realtime";
import { formatMoney, getBatchWindow, hasMealSchedule, mealLabel, type BookingWithDetails, type BookingWithSchedule } from "@/lib/mess";
import { PageHeader, StatCard, EmptyState, StatusBadge } from "@/components/PageElements";
import { QrCode } from "@/components/QrCode";
import { bookingQrValue } from "@/lib/mess";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

export const Route = createFileRoute("/_authenticated/dashboard")({
  head: () => ({ meta: [
    { title: "Dashboard — SmartMess" }, { name: "description", content: "Your live SmartMess meals, batches, entries, seats, and billing overview." },
    { property: "og:title", content: "SmartMess dashboard" }, { property: "og:description", content: "A live view of your SmartMess workspace." },
    { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary_large_image" },
  ] }), component: DashboardPage,
});

function DashboardPage() {
  const { role } = useAuth();
  if (role === "admin") return <AdminDashboard />;
  if (role === "mess_staff") return <StaffDashboard />;
  return <StudentDashboard />;
}

function StudentDashboard() {
  const { user, profile } = useAuth();
  const today = format(new Date(), "yyyy-MM-dd");
  const queryKey = ["student-dashboard", user?.id];
  const { data: bookings = [], isLoading } = useQuery({
    queryKey, enabled: Boolean(user),
    queryFn: async () => {
      const { data, error } = await supabase.from("bookings").select("*, meal_schedules(*)").eq("student_id", user!.id).order("booked_at", { ascending: false }).limit(40);
      if (error) throw error;
      return data as unknown as BookingWithSchedule[];
    },
  });
  useRealtime(queryKey, ["bookings", "meal_schedules", "payments"], user?.id);
  const active = bookings.filter((item) => item.status !== "cancelled" && hasMealSchedule(item));
  const upcoming = active.filter((item) => item.meal_schedules && item.meal_schedules.service_date >= today).sort((a, b) => a.meal_schedules!.starts_at.localeCompare(b.meal_schedules!.starts_at))[0];
  const month = format(new Date(), "yyyy-MM");
  const monthBookings = active.filter((item) => item.meal_schedules?.service_date.startsWith(month));
  const due = monthBookings.filter((item) => item.payment_status === "pending").reduce((sum, item) => sum + item.amount, 0);

  return <>
    <PageHeader eyebrow={format(new Date(), "EEEE, d MMMM")} title={`Hello, ${profile?.full_name.split(" ")[0] ?? "student"}.`} description="Here’s what’s on your plate today. Your next meal, batch, and bill are all in one place." action={<Button asChild className="rounded-xl"><Link to="/book"><BookOpen className="size-4" />Book a meal</Link></Button>} />
    <div className="grid gap-4 sm:grid-cols-3"><StatCard label="Meals this month" value={monthBookings.length} detail="Confirmed food records" icon={UtensilsCrossed} /><StatCard label="Pending bill" value={formatMoney(due)} detail={profile?.category === "hostel" ? "Hostel meals are included" : "Day-scholar meal payments"} icon={BadgeIndianRupee} tone={due > 0 ? "accent" : "success"} /><StatCard label="Student ID" value={profile?.student_id ?? "—"} detail={`${profile?.department ?? ""} · Year ${profile?.year ?? "—"}`} icon={TicketCheck} /></div>
    {isLoading ? <DashboardSkeleton /> : upcoming ? <div className="mt-6 grid gap-6 lg:grid-cols-[1.2fr_0.8fr]"><Card className="overflow-hidden rounded-3xl bg-sidebar text-sidebar-foreground shadow-sm"><CardContent className="p-6 sm:p-8"><div className="flex items-center justify-between"><p className="text-xs font-bold uppercase tracking-[0.18em] text-sidebar-primary">Next meal</p><StatusBadge status={upcoming.status} /></div><h2 className="mt-5 text-3xl font-bold">{mealLabel(upcoming.meal_schedules!.meal_type)}</h2><p className="mt-2 text-sm text-sidebar-foreground/60">{format(new Date(upcoming.meal_schedules!.starts_at), "EEEE, d MMMM")}</p><div className="mt-7 grid gap-4 sm:grid-cols-3"><DarkMetric label="Batch" value={`#${upcoming.batch_number}`} /><DarkMetric label="Eating time" value={getBatchWindow(upcoming.meal_schedules!, upcoming.batch_number).label} /><DarkMetric label="Seat" value={`#${upcoming.seat_number}`} /></div><Button asChild className="mt-7 rounded-xl bg-sidebar-primary text-sidebar-primary-foreground hover:bg-sidebar-primary/90"><Link to="/bookings">Open meal ticket<ArrowRight className="size-4" /></Link></Button></CardContent></Card><Card className="rounded-3xl"><CardHeader><CardTitle className="text-base">Scan & enjoy</CardTitle></CardHeader><CardContent><QrCode value={bookingQrValue(upcoming.qr_token)} label={`${mealLabel(upcoming.meal_schedules!.meal_type)} · ${format(new Date(upcoming.meal_schedules!.starts_at), "d MMM")}`} /></CardContent></Card></div> : <div className="mt-6"><EmptyState icon={BookOpen} title="No upcoming meals booked" description="Choose breakfast, lunch, or dinner and reserve a batch that fits your day." action={<Button asChild className="rounded-xl"><Link to="/book">Browse meal slots</Link></Button>} /></div>}
    <RecentStudentBookings bookings={active.slice(0, 5)} />
  </>;
}

function DarkMetric({ label, value }: { label: string; value: string }) { return <div className="rounded-2xl bg-sidebar-accent/60 p-4"><p className="text-[10px] font-bold uppercase tracking-wider text-sidebar-foreground/45">{label}</p><p className="mt-1.5 text-sm font-bold text-sidebar-foreground">{value}</p></div>; }
function DashboardSkeleton() { return <div className="mt-6 h-80 animate-pulse rounded-3xl bg-muted" />; }
function RecentStudentBookings({ bookings }: { bookings: BookingWithSchedule[] }) { return <Card className="mt-6 rounded-3xl"><CardHeader className="flex-row items-center justify-between"><CardTitle className="text-lg">Recent bookings</CardTitle><Link to="/bookings" className="text-xs font-bold text-primary">View all</Link></CardHeader><CardContent className="space-y-3">{bookings.length === 0 ? <p className="pb-4 text-sm text-muted-foreground">Your booking history will appear here.</p> : bookings.map((item) => <div key={item.id} className="flex items-center justify-between rounded-2xl bg-muted/60 p-4"><div><p className="text-sm font-bold">{mealLabel(item.meal_schedules!.meal_type)} · Batch {item.batch_number}</p><p className="mt-1 text-xs text-muted-foreground">{format(new Date(item.meal_schedules!.starts_at), "d MMM yyyy")} · {getBatchWindow(item.meal_schedules!, item.batch_number).label}</p></div><StatusBadge status={item.status} /></div>)}</CardContent></Card>; }

function AdminDashboard() {
  const { user } = useAuth();
  const today = format(new Date(), "yyyy-MM-dd");
  const [selectedSchedule, setSelectedSchedule] = useState<string>("all");
  const queryKey = ["admin-dashboard", today];
  const { data, isLoading } = useQuery({
    queryKey,
    queryFn: async () => {
      const schedules = await supabase.from("meal_schedules").select("*").eq("service_date", today).order("starts_at");
      if (schedules.error) throw schedules.error;
      const scheduleRows = schedules.data ?? [];
      const scheduleIds = scheduleRows.map((schedule) => schedule.id);
      const [students, hostel, scholars, bookings, entries] = await Promise.all([
        supabase.from("profiles").select("id", { count: "exact", head: true }).not("student_id", "is", null),
        supabase.from("profiles").select("id", { count: "exact", head: true }).eq("category", "hostel"),
        supabase.from("profiles").select("id", { count: "exact", head: true }).eq("category", "day_scholar"),
        supabase.from("bookings").select("*, meal_schedules!inner(*), profiles(*)").eq("meal_schedules.service_date", today).order("booked_at", { ascending: false }),
        supabase.from("entry_logs").select("id, result, scanned_at, schedule_id").in("schedule_id", scheduleIds.length ? scheduleIds : ["00000000-0000-0000-0000-000000000000"]),
      ]);
      for (const result of [students, hostel, scholars, bookings, entries]) if (result.error) throw result.error;
      return { total: students.count ?? 0, hostel: hostel.count ?? 0, scholars: scholars.count ?? 0, schedules: scheduleRows, bookings: (bookings.data ?? []) as unknown as BookingWithDetails[], entries: entries.data ?? [] };
    },
  });
  useRealtime(queryKey, ["bookings", "meal_schedules", "entry_logs"]);
  const bookings = data?.bookings.filter((item) => item.status !== "cancelled") ?? [];
  const filtered = selectedSchedule === "all" ? bookings : bookings.filter((item) => item.schedule_id === selectedSchedule);
  const totalCapacity = (data?.schedules ?? []).reduce((sum, item) => sum + item.seat_capacity * item.batch_count, 0);
  const pending = bookings.filter((item) => item.payment_status === "pending").reduce((sum, item) => sum + item.amount, 0);

  return <>
    <PageHeader eyebrow="Live operations" title="Today at a glance" description={`${format(new Date(), "EEEE, d MMMM yyyy")} · Monitor students, seats, batches, entries, and payments in real time.`} action={<Button asChild className="rounded-xl"><Link to="/schedule"><CalendarDays className="size-4" />Manage schedule</Link></Button>} />
    <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4"><StatCard label="Total students" value={data?.total ?? 0} detail={`${data?.hostel ?? 0} hostel · ${data?.scholars ?? 0} day scholars`} icon={Users} /><StatCard label="Food bookings" value={bookings.length} detail="Across today's meals" icon={ClipboardList} /><StatCard label="Available seats" value={Math.max(0, totalCapacity - bookings.length)} detail={`${totalCapacity} total seats today`} icon={TicketCheck} tone="success" /><StatCard label="Pending payments" value={formatMoney(pending)} detail="Day-scholar meal bills" icon={BadgeIndianRupee} tone="accent" /></div>
    <div className="mt-6 grid gap-6 xl:grid-cols-[1.35fr_0.65fr]"><Card className="rounded-3xl"><CardHeader><div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between"><CardTitle className="text-lg">Batch-wise students</CardTitle><select value={selectedSchedule} onChange={(e) => setSelectedSchedule(e.target.value)} className="h-9 rounded-lg border bg-card px-3 text-xs font-semibold"><option value="all">All meals today</option>{data?.schedules.map((item) => <option key={item.id} value={item.id}>{mealLabel(item.meal_type)}</option>)}</select></div></CardHeader><CardContent>{isLoading ? <DashboardSkeleton /> : filtered.length === 0 ? <EmptyState icon={ClipboardList} title="No bookings yet" description="Today's batch assignments will appear as students book meals." /> : <div className="space-y-5">{[1,2,3,4,5,6].filter((batch) => filtered.some((item) => item.batch_number === batch)).map((batch) => { const rows = filtered.filter((item) => item.batch_number === batch); const schedule = rows[0]!.meal_schedules!; return <div key={batch}><div className="mb-2 flex items-center justify-between"><p className="text-xs font-bold">Batch {batch} <span className="ml-2 font-normal text-muted-foreground">{getBatchWindow(schedule, batch).label}</span></p><span className="text-xs font-semibold text-muted-foreground">{rows.length} students</span></div><div className="grid gap-2 sm:grid-cols-2">{rows.slice(0, 6).map((item) => <div key={item.id} className="flex items-center justify-between rounded-xl border p-3"><div><p className="text-xs font-bold">{item.profiles?.full_name}</p><p className="text-[10px] text-muted-foreground">{item.profiles?.student_id} · Seat {item.seat_number}</p></div><StatusBadge status={item.status} /></div>)}</div></div>; })}</div>}</CardContent></Card>
    <Card className="rounded-3xl"><CardHeader><CardTitle className="text-lg">Today’s meals</CardTitle></CardHeader><CardContent className="space-y-3">{data?.schedules.length === 0 ? <p className="text-sm text-muted-foreground">No meal schedules configured for today.</p> : data?.schedules.map((schedule) => { const count = bookings.filter((item) => item.schedule_id === schedule.id).length; const entered = data.entries.filter((item) => item.schedule_id === schedule.id && item.result === "success").length; return <div key={schedule.id} className="rounded-2xl bg-muted/60 p-4"><div className="flex items-center justify-between"><p className="font-bold">{mealLabel(schedule.meal_type)}</p><span className="text-xs font-semibold text-primary">{count} booked</span></div><p className="mt-2 text-xs text-muted-foreground">{format(new Date(schedule.starts_at), "h:mm a")} · {schedule.batch_count} batches · {schedule.seat_capacity} seats</p><div className="mt-3 h-1.5 overflow-hidden rounded-full bg-border"><div className="h-full rounded-full bg-primary" style={{ width: `${Math.min(100, (count / (schedule.batch_count * schedule.seat_capacity)) * 100)}%` }} /></div><p className="mt-2 text-[10px] text-muted-foreground">{entered} verified entries</p></div>; })}</CardContent></Card></div>
  </>;
}

function StaffDashboard() {
  const { user, profile } = useAuth();
  const today = format(new Date(), "yyyy-MM-dd");
  const queryKey = ["staff-dashboard", today];
  const { data } = useQuery({ queryKey, queryFn: async () => {
    const { data: schedules, error } = await supabase.from("meal_schedules").select("*").eq("service_date", today).order("starts_at"); if (error) throw error;
    const ids = schedules.map((item) => item.id);
    const { data: entries, error: entryError } = await supabase.from("entry_logs").select("*, profiles!entry_logs_student_id_fkey(*), meal_schedules(*)").in("schedule_id", ids.length ? ids : ["00000000-0000-0000-0000-000000000000"]).order("scanned_at", { ascending: false }).limit(20); if (entryError) throw entryError;
    return { schedules, entries };
  } });
  useRealtime(queryKey, ["entry_logs", "meal_schedules"]);
  const success = data?.entries.filter((item) => item.result === "success") ?? [];
  return <><PageHeader eyebrow="Mess entrance" title={`Ready, ${profile?.full_name.split(" ")[0] ?? "team"}?`} description="Scan tickets, verify each booking, and keep today’s meal entry moving smoothly." action={<Button asChild size="lg" className="rounded-xl"><Link to="/scanner"><ScanLine className="size-4" />Open QR scanner</Link></Button>} /><div className="grid gap-4 sm:grid-cols-3"><StatCard label="Verified entries" value={success.length} detail="Successful scans today" icon={CheckCircle2} tone="success" /><StatCard label="Meals today" value={data?.schedules.length ?? 0} detail="Scheduled services" icon={UtensilsCrossed} /><StatCard label="Scan attempts" value={data?.entries.length ?? 0} detail="Including duplicate warnings" icon={ScanLine} /></div><Card className="mt-6 rounded-3xl"><CardHeader><CardTitle className="text-lg">Latest entry records</CardTitle></CardHeader><CardContent className="space-y-3">{success.length === 0 ? <EmptyState icon={ScanLine} title="No entries scanned yet" description="Open the scanner to verify the first student ticket." /> : success.slice(0, 8).map((entry) => <div key={entry.id} className="flex items-center justify-between rounded-2xl bg-muted/60 p-4"><div><p className="text-sm font-bold">{entry.profiles?.full_name}</p><p className="mt-1 text-xs text-muted-foreground">{entry.profiles?.student_id} · {format(new Date(entry.scanned_at), "h:mm:ss a")}</p></div><StatusBadge status="entered" /></div>)}</CardContent></Card></>;
}
