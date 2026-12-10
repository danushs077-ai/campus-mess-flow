import { useMemo, useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { endOfMonth, format, startOfMonth } from "date-fns";
import { BadgeIndianRupee, CheckCircle2, Download, ReceiptIndianRupee, Send, UtensilsCrossed, WalletCards } from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/use-auth";
import { useRealtime } from "@/hooks/use-realtime";
import { downloadCsv, formatMoney, mealLabel, type BookingWithDetails, type Payment } from "@/lib/mess";
import { PageHeader, StatCard, EmptyState, StatusBadge } from "@/components/PageElements";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";

export const Route = createFileRoute("/_authenticated/billing")({
  head: () => ({ meta: [
    { title: "Bills & payment records — SmartMess" }, { name: "description", content: "Automatic SmartMess daily and monthly food bills, paid and pending status, payment history, and CSV reports." },
    { property: "og:title", content: "SmartMess billing and payments" }, { property: "og:description", content: "Transparent food bills and payment records." },
    { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary_large_image" },
  ] }), component: BillingPage,
});

function BillingPage() {
  const { user, role, profile } = useAuth();
  const queryClient = useQueryClient();
  const isAdmin = role === "admin";
  const [period, setPeriod] = useState("month");
  const [month, setMonth] = useState(format(new Date(), "yyyy-MM"));
  const [date, setDate] = useState(format(new Date(), "yyyy-MM-dd"));
  const start = period === "month" ? format(startOfMonth(new Date(`${month}-02`)), "yyyy-MM-dd") : date;
  const end = period === "month" ? format(endOfMonth(new Date(`${month}-02`)), "yyyy-MM-dd") : date;
  const queryKey = ["billing", user?.id, role, start, end];
  const { data: bookings = [], isLoading } = useQuery({ queryKey, enabled: Boolean(user), queryFn: async () => {
    let query = supabase.from("bookings").select("*, meal_schedules!inner(*), profiles(*)").gte("meal_schedules.service_date", start).lte("meal_schedules.service_date", end).neq("status", "cancelled").order("booked_at", { ascending: false });
    if (!isAdmin) query = query.eq("student_id", user!.id);
    const { data, error } = await query.limit(1000); if (error) throw error; return data as unknown as BookingWithDetails[];
  } });
  const { data: payments = [] } = useQuery({ queryKey: ["payment-history", user?.id, role], enabled: Boolean(user), queryFn: async () => {
    let query = supabase.from("payments").select("*").order("created_at", { ascending: false }).limit(100);
    if (!isAdmin) query = query.eq("student_id", user!.id);
    const { data, error } = await query; if (error) throw error; return data;
  } });
  useRealtime(queryKey, ["bookings", "payments"], isAdmin ? undefined : user?.id);

  const totals = useMemo(() => ({ billed: bookings.reduce((sum, item) => sum + item.amount, 0), paid: bookings.filter((b) => b.payment_status === "paid" || b.payment_status === "not_required").reduce((sum, b) => sum + b.amount, 0), pending: bookings.filter((b) => b.payment_status === "pending").reduce((sum, b) => sum + b.amount, 0) }), [bookings]);
  const exportReport = () => {
    downloadCsv(`smartmess-${period}-${period === "month" ? month : date}.csv`, ["Date", "Meal", "Student ID", "Student", "Category", "Batch", "Amount INR", "Payment", "Entry"], bookings.map((item) => [item.meal_schedules!.service_date, mealLabel(item.meal_schedules!.meal_type), item.profiles?.student_id ?? profile?.student_id ?? "", item.profiles?.full_name ?? profile?.full_name ?? "", item.profiles?.category ?? profile?.category ?? "", item.batch_number, item.amount, item.payment_status, item.status]));
    toast.success("CSV report downloaded");
  };
  const recordPayment = async (booking: BookingWithDetails) => {
    const { error } = await supabase.rpc("record_offline_payment", { p_booking_id: booking.id });
    if (error) { toast.error(error.message); return; }
    toast.success(`Payment recorded for ${booking.profiles?.full_name}`); await queryClient.invalidateQueries({ queryKey: ["billing"] }); await queryClient.invalidateQueries({ queryKey: ["payment-history"] });
  };
  const sendBills = async () => {
    const [year, monthNumber] = month.split("-").map(Number);
    const { data, error } = await supabase.rpc("send_monthly_bill_notifications", { p_year: year!, p_month: monthNumber! });
    if (error) { toast.error(error.message); return; }
    toast.success(`Bill details sent to ${data} students`);
  };
  return <>
    <PageHeader eyebrow={isAdmin ? "Billing operations" : "Your food account"} title={isAdmin ? "Bills, payments & reports" : "My food bills"} description={isAdmin ? "Automatic daily and monthly totals, separate student categories, recorded payments, and downloadable reports." : profile?.category === "hostel" ? "Your hostel food records are maintained separately and every meal is included under hostel rules." : "Your day-scholar meal fees are calculated automatically. Pending amounts can be paid at the mess office and recorded by an administrator."} action={<Button variant="outline" className="rounded-xl bg-card" onClick={exportReport} disabled={!bookings.length}><Download className="size-4" />Export CSV</Button>} />
    <div className="mb-6 flex flex-col gap-3 rounded-2xl border bg-card p-3 sm:flex-row sm:items-center sm:justify-between"><Tabs value={period} onValueChange={setPeriod}><TabsList className="rounded-xl"><TabsTrigger value="day" className="rounded-lg">Daily report</TabsTrigger><TabsTrigger value="month" className="rounded-lg">Monthly report</TabsTrigger></TabsList></Tabs><div className="flex items-center gap-2">{period === "month" ? <Input type="month" value={month} onChange={(e) => setMonth(e.target.value)} className="h-10 rounded-xl" /> : <Input type="date" value={date} onChange={(e) => setDate(e.target.value)} className="h-10 rounded-xl" />}{isAdmin && period === "month" && <Button variant="outline" className="rounded-xl" onClick={() => void sendBills()}><Send className="size-4" />Send bill details</Button>}</div></div>
    <div className="grid gap-4 sm:grid-cols-3"><StatCard label="Total billed" value={formatMoney(totals.billed)} detail={`${bookings.length} meal records`} icon={ReceiptIndianRupee} /><StatCard label="Paid / included" value={formatMoney(totals.paid)} detail={`${bookings.filter((b) => b.payment_status === "not_required").length} included hostel meals`} icon={CheckCircle2} tone="success" /><StatCard label="Pending" value={formatMoney(totals.pending)} detail={`${bookings.filter((b) => b.payment_status === "pending").length} payments awaiting record`} icon={BadgeIndianRupee} tone="accent" /></div>
    <Card className="mt-6 rounded-3xl"><CardHeader><CardTitle className="text-lg">Food bill details</CardTitle></CardHeader><CardContent>{isLoading ? <div className="h-64 animate-pulse rounded-2xl bg-muted" /> : bookings.length === 0 ? <EmptyState icon={UtensilsCrossed} title="No food records for this period" description="Choose another date or month, or book a meal to create an automatic bill record." /> : <div className="overflow-x-auto"><table className="w-full min-w-[850px] text-left"><thead><tr className="border-b text-[10px] uppercase tracking-wider text-muted-foreground"><th className="pb-3">Date & meal</th>{isAdmin && <th className="pb-3">Student</th>}<th className="pb-3">Batch</th><th className="pb-3">Amount</th><th className="pb-3">Payment</th><th className="pb-3">Entry</th>{isAdmin && <th className="pb-3 text-right">Action</th>}</tr></thead><tbody>{bookings.map((item) => <tr key={item.id} className="border-b last:border-0"><td className="py-4"><p className="text-xs font-bold">{mealLabel(item.meal_schedules!.meal_type)}</p><p className="mt-1 text-[10px] text-muted-foreground">{format(new Date(item.meal_schedules!.starts_at), "d MMM yyyy")}</p></td>{isAdmin && <td><p className="text-xs font-bold">{item.profiles?.full_name}</p><p className="mt-1 text-[10px] text-muted-foreground">{item.profiles?.student_id} · {item.profiles?.category === "hostel" ? "Hostel" : "Day scholar"}</p></td>}<td className="text-xs font-semibold">Batch {item.batch_number} · Seat {item.seat_number}</td><td className="text-xs font-bold">{item.amount === 0 ? "Included" : formatMoney(item.amount)}</td><td><StatusBadge status={item.payment_status} /></td><td><StatusBadge status={item.status} /></td>{isAdmin && <td className="text-right">{item.payment_status === "pending" && <Button size="sm" variant="outline" className="rounded-lg" onClick={() => void recordPayment(item)}><WalletCards className="size-3.5" />Record payment</Button>}</td>}</tr>)}</tbody></table></div>}</CardContent></Card>
    <Card className="mt-6 rounded-3xl"><CardHeader><CardTitle className="text-lg">Payment history</CardTitle></CardHeader><CardContent>{payments.length === 0 ? <p className="pb-4 text-sm text-muted-foreground">Recorded payments will appear here.</p> : <div className="grid gap-3 md:grid-cols-2">{payments.map((payment: Payment) => <div key={payment.id} className="flex items-center justify-between rounded-2xl bg-muted/60 p-4"><div><p className="text-sm font-bold">{formatMoney(payment.amount)}</p><p className="mt-1 text-[10px] text-muted-foreground">{format(new Date(payment.paid_at ?? payment.created_at), "d MMM yyyy, h:mm a")} · {payment.provider === "recorded_by_admin" ? "Recorded by admin" : payment.provider}</p></div><StatusBadge status={payment.status} /></div>)}</div>}</CardContent></Card>
  </>;
}
