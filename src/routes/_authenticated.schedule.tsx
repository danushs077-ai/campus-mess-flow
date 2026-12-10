import { useState, type FormEvent } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { addDays, format, setHours, setMinutes } from "date-fns";
import { CalendarDays, Clock3, Pencil, Plus, Power, Users } from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/use-auth";
import { useRealtime } from "@/hooks/use-realtime";
import { formatMoney, getBatchWindow, mealLabel, toDateTimeInput, type MealSchedule, type MealType } from "@/lib/mess";
import { PageHeader, EmptyState, StatusBadge } from "@/components/PageElements";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Card, CardContent } from "@/components/ui/card";

export const Route = createFileRoute("/_authenticated/schedule")({
  head: () => ({ meta: [
    { title: "Meal schedules — SmartMess admin" }, { name: "description", content: "Configure SmartMess meal times, booking windows, batch duration, seats, and day-scholar prices." },
    { property: "og:title", content: "SmartMess meal schedule management" }, { property: "og:description", content: "Manage batch-wise meal services and seat capacity." },
    { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary_large_image" },
  ] }), component: SchedulePage,
});

type ScheduleForm = { mealType: MealType; serviceDate: string; startsAt: string; bookingOpensAt: string; bookingClosesAt: string; duration: string; capacity: string; batches: string; price: string };
function defaultForm(): ScheduleForm {
  const start = setMinutes(setHours(addDays(new Date(), 1), 12), 0);
  return { mealType: "lunch", serviceDate: format(start, "yyyy-MM-dd"), startsAt: toDateTimeInput(start), bookingOpensAt: toDateTimeInput(new Date()), bookingClosesAt: toDateTimeInput(start), duration: "30", capacity: "50", batches: "3", price: "80" };
}

function SchedulePage() {
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState<MealSchedule | null>(null);
  const [form, setForm] = useState<ScheduleForm>(defaultForm);
  const [busy, setBusy] = useState(false);
  const queryKey = ["admin-schedules"];
  const { data: schedules = [], isLoading } = useQuery({ queryKey, queryFn: async () => {
    const { data, error } = await supabase.from("meal_schedules").select("*").order("service_date", { ascending: false }).order("starts_at").limit(90); if (error) throw error; return data;
  } });
  useRealtime(queryKey, ["meal_schedules", "bookings"]);
  const openEdit = (schedule: MealSchedule) => {
    setEditing(schedule);
    setForm({ mealType: schedule.meal_type, serviceDate: schedule.service_date, startsAt: toDateTimeInput(new Date(schedule.starts_at)), bookingOpensAt: toDateTimeInput(new Date(schedule.booking_opens_at)), bookingClosesAt: toDateTimeInput(new Date(schedule.booking_closes_at)), duration: String(schedule.batch_duration_minutes), capacity: String(schedule.seat_capacity), batches: String(schedule.batch_count), price: String(schedule.price) });
    setOpen(true);
  };
  const openNew = () => { setEditing(null); setForm(defaultForm()); setOpen(true); };
  const submit = async (event: FormEvent) => {
    event.preventDefault(); setBusy(true);
    const payload = { meal_type: form.mealType, service_date: form.serviceDate, starts_at: new Date(form.startsAt).toISOString(), booking_opens_at: new Date(form.bookingOpensAt).toISOString(), booking_closes_at: new Date(form.bookingClosesAt).toISOString(), batch_duration_minutes: Number(form.duration), seat_capacity: Number(form.capacity), batch_count: Number(form.batches), price: Number(form.price), created_by: user!.id };
    const { error } = editing ? await supabase.from("meal_schedules").update(payload).eq("id", editing.id) : await supabase.from("meal_schedules").insert(payload);
    setBusy(false);
    if (error) { toast.error(error.message.includes("unique") ? "That meal is already scheduled on this date." : error.message); return; }
    toast.success(editing ? "Schedule updated" : "Meal schedule created"); setOpen(false); await queryClient.invalidateQueries({ queryKey });
  };
  const toggle = async (schedule: MealSchedule) => {
    const { error } = await supabase.from("meal_schedules").update({ is_active: !schedule.is_active }).eq("id", schedule.id);
    if (error) toast.error(error.message); else { toast.success(schedule.is_active ? "Booking paused" : "Booking activated"); await queryClient.invalidateQueries({ queryKey }); }
  };
  return <>
    <PageHeader eyebrow="Administrator controls" title="Meal schedules & batches" description="Set booking windows, service times, batch duration, seats, and day-scholar prices. Changes appear to students immediately." action={<Dialog open={open} onOpenChange={setOpen}><DialogTrigger asChild><Button onClick={openNew} className="rounded-xl"><Plus className="size-4" />New meal schedule</Button></DialogTrigger><DialogContent className="max-h-[92vh] overflow-y-auto rounded-3xl sm:max-w-2xl"><DialogHeader><DialogTitle>{editing ? "Edit meal schedule" : "Create meal schedule"}</DialogTitle><DialogDescription>Each batch gets its own sequential eating window based on the start time and duration.</DialogDescription></DialogHeader><form onSubmit={submit} className="mt-2 grid gap-4 sm:grid-cols-2"><div className="space-y-2"><Label>Meal</Label><Select value={form.mealType} onValueChange={(value: MealType) => setForm({ ...form, mealType: value })}><SelectTrigger className="h-11 w-full rounded-xl"><SelectValue /></SelectTrigger><SelectContent><SelectItem value="breakfast">Breakfast</SelectItem><SelectItem value="lunch">Lunch</SelectItem><SelectItem value="dinner">Dinner</SelectItem></SelectContent></Select></div><FormField label="Service date" type="date" value={form.serviceDate} onChange={(v) => setForm({ ...form, serviceDate: v })} /><FormField label="Service starts" type="datetime-local" value={form.startsAt} onChange={(v) => setForm({ ...form, startsAt: v })} /><FormField label="Booking opens" type="datetime-local" value={form.bookingOpensAt} onChange={(v) => setForm({ ...form, bookingOpensAt: v })} /><FormField label="Booking closes" type="datetime-local" value={form.bookingClosesAt} onChange={(v) => setForm({ ...form, bookingClosesAt: v })} /><FormField label="Batch duration (minutes)" type="number" value={form.duration} onChange={(v) => setForm({ ...form, duration: v })} /><FormField label="Seats per batch" type="number" value={form.capacity} onChange={(v) => setForm({ ...form, capacity: v })} /><FormField label="Number of batches" type="number" value={form.batches} onChange={(v) => setForm({ ...form, batches: v })} /><FormField label="Day-scholar price (₹)" type="number" value={form.price} onChange={(v) => setForm({ ...form, price: v })} /><div className="rounded-xl bg-muted p-3 text-xs leading-5 text-muted-foreground sm:col-span-2">Hostel student bills are always ₹0. The price applies only to day scholars. Duplicate meal bookings and over-capacity batches are blocked automatically.</div><Button disabled={busy} className="h-11 rounded-xl sm:col-span-2">{busy ? "Saving…" : editing ? "Save schedule changes" : "Create schedule"}</Button></form></DialogContent></Dialog>} />
    {isLoading ? <div className="h-80 animate-pulse rounded-3xl bg-muted" /> : schedules.length === 0 ? <EmptyState icon={CalendarDays} title="No meal schedules yet" description="Create your first breakfast, lunch, or dinner schedule so students can start booking." action={<Button onClick={openNew} className="rounded-xl"><Plus className="size-4" />Create schedule</Button>} /> : <div className="space-y-4">{schedules.map((schedule) => <Card key={schedule.id} className="rounded-3xl"><CardContent className="p-5 sm:p-6"><div className="flex flex-col gap-5 xl:flex-row xl:items-center"><div className="min-w-44"><div className="flex items-center gap-2"><h2 className="text-xl font-bold">{mealLabel(schedule.meal_type)}</h2><StatusBadge status={schedule.is_active ? "active" : "paused"} /></div><p className="mt-2 text-sm font-semibold text-muted-foreground">{format(new Date(schedule.starts_at), "EEE, d MMM yyyy")}</p></div><div className="grid flex-1 grid-cols-2 gap-3 sm:grid-cols-4"><ScheduleMetric icon={Clock3} label="Starts" value={format(new Date(schedule.starts_at), "h:mm a")} /><ScheduleMetric icon={Users} label="Capacity" value={`${schedule.seat_capacity} × ${schedule.batch_count}`} /><ScheduleMetric icon={Clock3} label="Batch time" value={`${schedule.batch_duration_minutes} min`} /><ScheduleMetric icon={CalendarDays} label="Meal price" value={formatMoney(schedule.price)} /></div><div className="flex gap-2"><Button variant="outline" size="sm" className="rounded-xl" onClick={() => openEdit(schedule)}><Pencil className="size-3.5" />Edit</Button><Button variant="outline" size="sm" className="rounded-xl" onClick={() => void toggle(schedule)}><Power className="size-3.5" />{schedule.is_active ? "Pause" : "Activate"}</Button></div></div><div className="mt-5 flex flex-wrap gap-2 border-t pt-4">{Array.from({ length: schedule.batch_count }, (_, index) => <span key={index} className="rounded-lg bg-muted px-3 py-2 text-[10px] font-semibold text-muted-foreground">Batch {index + 1} · {getBatchWindow(schedule, index + 1).label}</span>)}</div></CardContent></Card>)}</div>}
  </>;
}
function FormField({ label, type, value, onChange }: { label: string; type: string; value: string; onChange: (value: string) => void }) { return <div className="space-y-2"><Label>{label}</Label><Input type={type} required min={type === "number" ? "0" : undefined} value={value} onChange={(e) => onChange(e.target.value)} className="h-11 rounded-xl" /></div>; }
function ScheduleMetric({ icon: Icon, label, value }: { icon: typeof Clock3; label: string; value: string }) { return <div className="rounded-xl bg-muted/60 p-3"><Icon className="size-3.5 text-primary" /><p className="mt-2 text-[9px] uppercase tracking-wider text-muted-foreground">{label}</p><p className="mt-1 text-xs font-bold">{value}</p></div>; }
