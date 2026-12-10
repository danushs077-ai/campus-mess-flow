import { useState, type FormEvent } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { useQuery } from "@tanstack/react-query";
import { KeyRound, Mail, Plus, QrCode as QrCodeIcon, ShieldCheck, UserRound, Users } from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/use-auth";
import { categoryLabel, studentQrValue } from "@/lib/mess";
import { createStaffAccount } from "@/lib/account.functions";
import { PageHeader } from "@/components/PageElements";
import { QrCode } from "@/components/QrCode";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";

export const Route = createFileRoute("/_authenticated/settings")({
  head: () => ({ meta: [
    { title: "Account & team settings — SmartMess" }, { name: "description", content: "Manage your SmartMess account, student identity QR, password, and mess staff access." },
    { property: "og:title", content: "SmartMess account settings" }, { property: "og:description", content: "Manage account security and mess team access." },
    { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary_large_image" },
  ] }), component: SettingsPage,
});

function SettingsPage() {
  const { user, profile, role } = useAuth();
  const createStaff = useServerFn(createStaffAccount);
  const [staffOpen, setStaffOpen] = useState(false);
  const [staff, setStaff] = useState({ fullName: "", email: "", password: "" });
  const [passwords, setPasswords] = useState({ current: "", next: "" });
  const [busy, setBusy] = useState(false);
  const { data: roles = [], refetch: refetchRoles } = useQuery({ queryKey: ["team-roles"], enabled: role === "admin", queryFn: async () => {
    const { data, error } = await supabase.from("user_roles").select("*").neq("role", "student"); if (error) throw error;
    const { data: profiles, error: profileError } = await supabase.from("profiles").select("*").is("student_id", null); if (profileError) throw profileError;
    return data.map((item) => ({ ...item, profile: profiles.find((p) => p.id === item.user_id) }));
  } });
  const addStaff = async (event: FormEvent) => {
    event.preventDefault(); setBusy(true);
    try { await createStaff({ data: staff }); toast.success("Mess staff account created"); setStaffOpen(false); setStaff({ fullName: "", email: "", password: "" }); await refetchRoles(); }
    catch (error) { toast.error(error instanceof Error ? error.message : "Could not create staff account"); }
    finally { setBusy(false); }
  };
  const changePassword = async (event: FormEvent) => {
    event.preventDefault(); setBusy(true);
    const { error } = await supabase.auth.updateUser({ password: passwords.next, current_password: passwords.current }); setBusy(false);
    if (error) { toast.error(error.message); return; }
    setPasswords({ current: "", next: "" }); toast.success("Password changed securely");
  };
  return <>
    <PageHeader eyebrow="Your account" title="Profile, security & team" description="Review your registered details, manage your password, and keep your student identity QR handy." />
    <div className="grid gap-6 lg:grid-cols-2"><Card className="rounded-3xl"><CardHeader><CardTitle className="flex items-center gap-2 text-lg"><UserRound className="size-5 text-primary" />Account details</CardTitle><CardDescription>Registration information linked to your secure account.</CardDescription></CardHeader><CardContent><div className="grid gap-4 sm:grid-cols-2"><Detail label="Full name" value={profile?.full_name} /><Detail label="Email" value={user?.email} /><Detail label="Unique ID" value={profile?.student_id ?? (role === "admin" ? "Administrator" : "Mess staff")} /><Detail label="Role / category" value={role === "student" ? categoryLabel(profile?.category ?? null) : role === "mess_staff" ? "Mess staff" : "Administrator"} />{role === "student" && <><Detail label="Roll number" value={profile?.roll_number} /><Detail label="Department & year" value={`${profile?.department ?? "—"} · Year ${profile?.year ?? "—"}`} /></>}</div>{role === "student" && profile && <Dialog><DialogTrigger asChild><Button variant="outline" className="mt-6 rounded-xl"><QrCodeIcon className="size-4" />View permanent student QR</Button></DialogTrigger><DialogContent className="rounded-3xl"><DialogHeader><DialogTitle>{profile.full_name}</DialogTitle><DialogDescription>{profile.student_id} · {profile.roll_number}</DialogDescription></DialogHeader><QrCode value={studentQrValue(profile.student_qr_token)} label="SmartMess student identity" /></DialogContent></Dialog>}</CardContent></Card>
    <Card className="rounded-3xl"><CardHeader><CardTitle className="flex items-center gap-2 text-lg"><KeyRound className="size-5 text-primary" />Change password</CardTitle><CardDescription>Confirm your current password before choosing a new one.</CardDescription></CardHeader><CardContent><form onSubmit={changePassword} className="space-y-4"><div className="space-y-2"><Label htmlFor="current-password">Current password</Label><Input id="current-password" type="password" required autoComplete="current-password" value={passwords.current} onChange={(e) => setPasswords({ ...passwords, current: e.target.value })} className="h-11 rounded-xl" /></div><div className="space-y-2"><Label htmlFor="new-password">New password</Label><Input id="new-password" type="password" required minLength={8} autoComplete="new-password" value={passwords.next} onChange={(e) => setPasswords({ ...passwords, next: e.target.value })} className="h-11 rounded-xl" placeholder="At least 8 characters" /></div><Button disabled={busy} variant="outline" className="rounded-xl">Update password</Button></form></CardContent></Card></div>
    {role === "admin" && <Card className="mt-6 rounded-3xl"><CardHeader><div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between"><div><CardTitle className="flex items-center gap-2 text-lg"><Users className="size-5 text-primary" />Mess team access</CardTitle><CardDescription className="mt-1">Create staff accounts for QR scanning and daily entry operations.</CardDescription></div><Dialog open={staffOpen} onOpenChange={setStaffOpen}><DialogTrigger asChild><Button className="rounded-xl"><Plus className="size-4" />Add mess staff</Button></DialogTrigger><DialogContent className="rounded-3xl"><DialogHeader><DialogTitle>Create mess staff account</DialogTitle><DialogDescription>The staff member can sign in immediately with these credentials. Share the temporary password privately.</DialogDescription></DialogHeader><form onSubmit={addStaff} className="space-y-4"><div className="space-y-2"><Label>Full name</Label><Input required minLength={2} value={staff.fullName} onChange={(e) => setStaff({ ...staff, fullName: e.target.value })} className="h-11 rounded-xl" /></div><div className="space-y-2"><Label>Email address</Label><Input type="email" required value={staff.email} onChange={(e) => setStaff({ ...staff, email: e.target.value })} className="h-11 rounded-xl" /></div><div className="space-y-2"><Label>Temporary password</Label><Input type="text" required minLength={8} value={staff.password} onChange={(e) => setStaff({ ...staff, password: e.target.value })} className="h-11 rounded-xl" /></div><Button disabled={busy} className="h-11 w-full rounded-xl">{busy ? "Creating…" : "Create staff account"}</Button></form></DialogContent></Dialog></div></CardHeader><CardContent className="grid gap-3 md:grid-cols-2">{roles.map((item) => <div key={item.id} className="flex items-center gap-3 rounded-2xl bg-muted/60 p-4"><span className="grid size-10 place-items-center rounded-xl bg-secondary text-primary">{item.role === "admin" ? <ShieldCheck className="size-5" /> : <Mail className="size-5" />}</span><div><p className="text-sm font-bold">{item.profile?.full_name ?? "Team member"}</p><p className="mt-1 text-[10px] capitalize text-muted-foreground">{item.role === "mess_staff" ? "Mess staff" : "Administrator"}</p></div></div>)}</CardContent></Card>}
  </>;
}
function Detail({ label, value }: { label: string; value: string | null | undefined }) { return <div className="rounded-xl bg-muted/60 p-3.5"><p className="text-[9px] font-bold uppercase tracking-wider text-muted-foreground">{label}</p><p className="mt-1.5 break-words text-xs font-bold">{value || "—"}</p></div>; }
