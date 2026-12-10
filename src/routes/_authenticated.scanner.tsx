import { useEffect, useRef, useState, type FormEvent } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { format } from "date-fns";
import { AlertTriangle, Camera, CameraOff, CheckCircle2, Clock3, Keyboard, ScanLine, ShieldCheck, XCircle } from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { useRealtime } from "@/hooks/use-realtime";
import { mealLabel, type ScanResponse } from "@/lib/mess";
import { PageHeader, EmptyState, StatusBadge } from "@/components/PageElements";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/_authenticated/scanner")({
  head: () => ({ meta: [
    { title: "QR entry scanner — SmartMess staff" }, { name: "description", content: "Verify SmartMess meal QR tickets, student identity, batches, and duplicate entries with live entry records." },
    { property: "og:title", content: "SmartMess QR entry verification" }, { property: "og:description", content: "Duplicate-safe meal entry scanning for mess staff." },
    { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary_large_image" },
  ] }), component: ScannerPage,
});

function ScannerPage() {
  const queryClient = useQueryClient();
  const today = format(new Date(), "yyyy-MM-dd");
  const [scheduleId, setScheduleId] = useState("");
  const [camera, setCamera] = useState(false);
  const [manual, setManual] = useState("");
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState<ScanResponse | null>(null);
  const scannerRef = useRef<import("html5-qrcode").Html5Qrcode | null>(null);
  const processingRef = useRef(false);
  const queryKey = ["scanner-schedules", today];
  const { data: schedules = [] } = useQuery({ queryKey, queryFn: async () => {
    const { data, error } = await supabase.from("meal_schedules").select("*").eq("service_date", today).order("starts_at"); if (error) throw error; return data;
  } });
  useEffect(() => { if (!scheduleId && schedules[0]) setScheduleId(schedules[0].id); }, [schedules, scheduleId]);
  const entriesKey = ["entry-records", scheduleId];
  const { data: entries = [] } = useQuery({ queryKey: entriesKey, enabled: Boolean(scheduleId), queryFn: async () => {
    const { data, error } = await supabase.from("entry_logs").select("*, profiles!entry_logs_student_id_fkey(full_name,student_id,roll_number), bookings(batch_number,seat_number), meal_schedules(meal_type)").eq("schedule_id", scheduleId).order("scanned_at", { ascending: false }).limit(100); if (error) throw error; return data;
  } });
  useRealtime(entriesKey, ["entry_logs"]);

  const verify = async (token: string) => {
    if (!token.trim() || processingRef.current) return;
    processingRef.current = true; setBusy(true); setCamera(false);
    const { data, error } = await supabase.rpc("scan_meal_ticket", { p_token: token.trim(), ...(scheduleId ? { p_schedule_id: scheduleId } : {}) });
    processingRef.current = false; setBusy(false); setManual("");
    if (error) { toast.error(error.message); return; }
    const response = data as unknown as ScanResponse; setResult(response);
    if (response.status === "success") { toast.success("Entry approved"); void queryClient.invalidateQueries({ queryKey: entriesKey }); }
    else if (response.status === "duplicate") { toast.warning("Duplicate entry blocked"); void queryClient.invalidateQueries({ queryKey: entriesKey }); }
    else toast.error(response.message);
  };

  useEffect(() => {
    if (!camera) return;
    let cancelled = false;
    void import("html5-qrcode").then(async ({ Html5Qrcode }) => {
      const scanner = new Html5Qrcode("qr-reader"); scannerRef.current = scanner;
      try {
        await scanner.start({ facingMode: "environment" }, { fps: 10, qrbox: { width: 240, height: 240 } }, (decoded) => { if (!cancelled) void verify(decoded); }, () => undefined);
        if (cancelled) { await scanner.stop(); scanner.clear(); }
      } catch { if (!cancelled) { toast.error("Camera unavailable. Check permission or use manual ticket entry."); setCamera(false); } }
    });
    return () => {
      cancelled = true;
      const scanner = scannerRef.current;
      if (scanner?.isScanning) void scanner.stop().then(() => scanner.clear()).catch(() => undefined);
      scannerRef.current = null;
    };
  }, [camera]);

  const submitManual = (event: FormEvent) => { event.preventDefault(); void verify(manual); };
  return <>
    <PageHeader eyebrow="Mess entrance" title="Scan. Verify. Allow entry." description="Scan a daily meal ticket or student ID QR. Each successful ticket works once; repeat scans create a duplicate warning." />
    <div className="grid gap-6 xl:grid-cols-[1.05fr_0.95fr]"><div className="space-y-6"><Card className="overflow-hidden rounded-3xl"><CardContent className="p-5 sm:p-6"><label className="text-xs font-bold uppercase tracking-wider text-muted-foreground">Meal being served</label><select value={scheduleId} onChange={(e) => { setScheduleId(e.target.value); setResult(null); }} className="mt-2 h-12 w-full rounded-xl border bg-card px-3 text-sm font-semibold"><option value="">Select a meal schedule</option>{schedules.map((schedule) => <option key={schedule.id} value={schedule.id}>{mealLabel(schedule.meal_type)} · {format(new Date(schedule.starts_at), "h:mm a")}</option>)}</select>{schedules.length === 0 && <p className="mt-3 text-xs text-destructive">No meal schedules are configured for today.</p>}
      <div className="relative mt-5 overflow-hidden rounded-3xl bg-sidebar"><div id="qr-reader" className="min-h-[300px] w-full overflow-hidden [&_video]:h-full [&_video]:w-full [&_video]:object-cover" />{!camera && <div className="absolute inset-0 grid place-items-center bg-sidebar p-8 text-center text-sidebar-foreground"><div><span className="mx-auto grid size-20 place-items-center rounded-3xl border-2 border-dashed border-sidebar-primary/50 text-sidebar-primary"><ScanLine className="size-9" /></span><p className="mt-5 font-display text-lg font-bold">Camera is off</p><p className="mt-2 text-xs text-sidebar-foreground/50">Start the camera or enter a ticket code below.</p></div></div>}{camera && <div className="pointer-events-none absolute inset-8 rounded-3xl border-2 border-sidebar-primary/70" />}</div>
      <div className="mt-4 grid grid-cols-2 gap-3"><Button onClick={() => setCamera(!camera)} variant={camera ? "outline" : "default"} className="h-11 rounded-xl">{camera ? <CameraOff className="size-4" /> : <Camera className="size-4" />}{camera ? "Stop camera" : "Start camera"}</Button><Button variant="outline" className="h-11 rounded-xl" onClick={() => document.getElementById("manual-token")?.focus()}><Keyboard className="size-4" />Manual entry</Button></div></CardContent></Card>
      <Card className="rounded-3xl"><CardContent className="p-5"><form onSubmit={submitManual} className="flex flex-col gap-3 sm:flex-row"><Input id="manual-token" value={manual} onChange={(e) => setManual(e.target.value)} placeholder="SMARTMESS:MEAL:… or QR token" className="h-11 rounded-xl font-mono text-xs" required /><Button disabled={busy || !scheduleId} className="h-11 rounded-xl">{busy ? "Verifying…" : "Verify ticket"}</Button></form></CardContent></Card>
      {result && <ScanResult result={result} onReset={() => setResult(null)} />}
    </div>
    <Card className="rounded-3xl"><CardHeader><div className="flex items-center justify-between"><CardTitle className="text-lg">Daily entry records</CardTitle><span className="rounded-full bg-secondary px-3 py-1 text-xs font-bold text-secondary-foreground">{entries.filter((e) => e.result === "success").length} entered</span></div></CardHeader><CardContent>{entries.length === 0 ? <EmptyState icon={ScanLine} title="No scans for this meal" description="Successful and duplicate scan attempts will appear here with student and entry-time details." /> : <div className="max-h-[760px] space-y-3 overflow-y-auto pr-1">{entries.map((entry) => <div key={entry.id} className="rounded-2xl border p-4"><div className="flex items-start justify-between gap-3"><div><p className="text-sm font-bold">{entry.profiles?.full_name}</p><p className="mt-1 text-[10px] font-semibold text-muted-foreground">{entry.profiles?.student_id} · {entry.profiles?.roll_number}</p></div><StatusBadge status={entry.result} /></div><div className="mt-3 flex items-center justify-between text-[10px] text-muted-foreground"><span>Batch {entry.bookings?.batch_number} · Seat {entry.bookings?.seat_number}</span><span className="flex items-center gap-1"><Clock3 className="size-3" />{format(new Date(entry.scanned_at), "h:mm:ss a")}</span></div></div>)}</div>}</CardContent></Card></div>
  </>;
}

function ScanResult({ result, onReset }: { result: ScanResponse; onReset: () => void }) {
  const success = result.status === "success"; const duplicate = result.status === "duplicate";
  return <Card className={cn("rounded-3xl border-2", success ? "border-primary bg-secondary/55" : duplicate ? "border-accent bg-accent/30" : "border-destructive bg-destructive/5")}><CardContent className="p-6"><div className="flex items-start gap-4"><span className={cn("grid size-12 shrink-0 place-items-center rounded-2xl", success ? "bg-primary text-primary-foreground" : duplicate ? "bg-accent text-accent-foreground" : "bg-destructive text-destructive-foreground")}>{success ? <CheckCircle2 className="size-6" /> : duplicate ? <AlertTriangle className="size-6" /> : <XCircle className="size-6" />}</span><div><h2 className="text-xl font-bold">{success ? "Entry approved" : duplicate ? "Duplicate entry" : "Ticket not valid"}</h2><p className="mt-1 text-sm text-muted-foreground">{result.message}</p></div></div>{result.student && <div className="mt-5 rounded-2xl bg-card p-4"><p className="font-bold">{result.student.name}</p><p className="mt-1 text-xs text-muted-foreground">{result.student.studentId} · {result.student.rollNumber}</p>{result.booking && <div className="mt-4 grid grid-cols-3 gap-2"><div className="rounded-xl bg-muted p-3 text-center"><p className="text-[9px] uppercase text-muted-foreground">Meal</p><p className="mt-1 text-xs font-bold">{mealLabel(result.booking.meal)}</p></div><div className="rounded-xl bg-muted p-3 text-center"><p className="text-[9px] uppercase text-muted-foreground">Batch</p><p className="mt-1 text-xs font-bold">#{result.booking.batch}</p></div><div className="rounded-xl bg-muted p-3 text-center"><p className="text-[9px] uppercase text-muted-foreground">Seat</p><p className="mt-1 text-xs font-bold">#{result.booking.seat}</p></div></div>}{result.firstEntryAt && <p className="mt-3 text-xs font-semibold text-destructive">First entry: {format(new Date(result.firstEntryAt), "d MMM, h:mm:ss a")}</p>}</div>}<Button onClick={onReset} variant="outline" className="mt-5 w-full rounded-xl bg-card"><ShieldCheck className="size-4" />Scan next student</Button></CardContent></Card>;
}
