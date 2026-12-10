import { useEffect, useState, type FormEvent } from "react";
import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { ArrowLeft, Check, Eye, EyeOff, KeyRound, Mail, ShieldCheck, UtensilsCrossed } from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/use-auth";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Brand } from "@/components/AppShell";

export const Route = createFileRoute("/auth")({
  head: () => ({ meta: [
    { title: "Sign in or register — SmartMess" }, { name: "description", content: "Sign in to SmartMess or create your student meal booking account." },
    { property: "og:title", content: "Your SmartMess account" }, { property: "og:description", content: "Book meals, view QR tickets, and track your mess bills." },
    { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary_large_image" },
  ] }),
  component: AuthPage,
});

function AuthPage() {
  const { user, loading } = useAuth();
  const navigate = useNavigate();
  const [busy, setBusy] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [registered, setRegistered] = useState(false);
  const [forgot, setForgot] = useState(false);
  const [signIn, setSignIn] = useState({ email: "", password: "" });
  const [register, setRegister] = useState({ fullName: "", email: "", password: "", rollNumber: "", department: "", year: "1", category: "hostel" });

  useEffect(() => { if (!loading && user) void navigate({ to: "/dashboard", replace: true }); }, [user, loading, navigate]);

  const doSignIn = async (event: FormEvent) => {
    event.preventDefault(); setBusy(true);
    const { error } = await supabase.auth.signInWithPassword(signIn);
    setBusy(false);
    if (error) { toast.error(error.message); return; }
    toast.success("Welcome back to SmartMess");
    await navigate({ to: "/dashboard" });
  };
  const doRegister = async (event: FormEvent) => {
    event.preventDefault(); setBusy(true);
    const { data, error } = await supabase.auth.signUp({
      email: register.email, password: register.password,
      options: { emailRedirectTo: window.location.origin, data: { full_name: register.fullName, roll_number: register.rollNumber, department: register.department, year: register.year, category: register.category } },
    });
    setBusy(false);
    if (error) { toast.error(error.message); return; }
    if (!data.session) { setRegistered(true); return; }
    toast.success("Your SmartMess account is ready"); await navigate({ to: "/dashboard" });
  };
  const doForgot = async (event: FormEvent) => {
    event.preventDefault(); setBusy(true);
    const { error } = await supabase.auth.resetPasswordForEmail(signIn.email, { redirectTo: `${window.location.origin}/reset-password` });
    setBusy(false);
    if (error) { toast.error(error.message); return; }
    toast.success("Password reset link sent. Check your email."); setForgot(false);
  };

  return (
    <div className="grid min-h-screen bg-background lg:grid-cols-[0.85fr_1.15fr]">
      <aside className="relative hidden overflow-hidden bg-sidebar p-12 text-sidebar-foreground lg:flex lg:flex-col">
        <div className="absolute -right-32 -top-32 size-96 rounded-full border-[70px] border-sidebar-accent/50" /><Brand inverse />
        <div className="relative my-auto max-w-md"><div className="mb-7 grid size-14 place-items-center rounded-2xl bg-sidebar-accent text-sidebar-primary"><UtensilsCrossed className="size-7" /></div><h1 className="text-5xl font-bold leading-[1.08] tracking-tight">Your mealtime,<br />beautifully organised.</h1><p className="mt-6 text-base leading-7 text-sidebar-foreground/60">Reserve your batch, arrive at your time, and enjoy your meal. SmartMess takes care of the queue.</p><div className="mt-9 space-y-4">{["Live batch availability", "One QR ticket per meal", "Clear, automatic bill records"].map((item) => <div key={item} className="flex items-center gap-3 text-sm font-semibold"><span className="grid size-6 place-items-center rounded-full bg-sidebar-accent text-sidebar-primary"><Check className="size-3.5" /></span>{item}</div>)}</div></div>
        <p className="relative text-xs text-sidebar-foreground/40">Secure accounts · Real-time bookings · Duplicate-safe entry</p>
      </aside>
      <main className="flex items-center justify-center px-5 py-10 sm:px-10">
        <div className="w-full max-w-[500px]">
          <div className="mb-10 flex items-center justify-between lg:hidden"><Brand /><Button variant="ghost" size="sm" asChild><Link to="/"><ArrowLeft className="size-4" />Home</Link></Button></div>
          {registered ? (
            <div className="rounded-3xl border bg-card p-8 text-center shadow-sm"><span className="mx-auto grid size-16 place-items-center rounded-2xl bg-secondary text-primary"><Mail className="size-7" /></span><h2 className="mt-6 text-3xl font-bold">Check your inbox</h2><p className="mt-3 text-sm leading-6 text-muted-foreground">We sent a confirmation link to <strong className="text-foreground">{register.email}</strong>. Confirm your email, then sign in to book your first meal.</p><Button className="mt-7 w-full rounded-xl" onClick={() => setRegistered(false)}>Back to sign in</Button></div>
          ) : forgot ? (
            <div><Button variant="ghost" className="mb-6 -ml-3" onClick={() => setForgot(false)}><ArrowLeft className="size-4" />Back to sign in</Button><h2 className="text-3xl font-bold tracking-tight">Reset your password</h2><p className="mt-2 text-sm text-muted-foreground">Enter your account email and we’ll send a secure reset link.</p><form onSubmit={doForgot} className="mt-8 space-y-5"><div className="space-y-2"><Label htmlFor="reset-email">Email address</Label><Input id="reset-email" type="email" required value={signIn.email} onChange={(e) => setSignIn({ ...signIn, email: e.target.value })} className="h-12 rounded-xl" placeholder="you@college.edu" /></div><Button disabled={busy} className="h-12 w-full rounded-xl">{busy ? "Sending…" : "Send reset link"}</Button></form></div>
          ) : (
            <><div className="mb-8"><p className="text-xs font-bold uppercase tracking-[0.2em] text-primary">Welcome to SmartMess</p><h2 className="mt-3 text-3xl font-bold tracking-tight">Let’s get you to dinner.</h2><p className="mt-2 text-sm text-muted-foreground">Sign in or create your student account.</p></div>
            <Tabs defaultValue="signin" className="w-full"><TabsList className="grid h-12 w-full grid-cols-2 rounded-xl"><TabsTrigger value="signin" className="rounded-lg">Sign in</TabsTrigger><TabsTrigger value="register" className="rounded-lg">Student registration</TabsTrigger></TabsList>
              <TabsContent value="signin"><form onSubmit={doSignIn} className="mt-7 space-y-5"><div className="space-y-2"><Label htmlFor="email">Email address</Label><Input id="email" type="email" required autoComplete="email" value={signIn.email} onChange={(e) => setSignIn({ ...signIn, email: e.target.value })} className="h-12 rounded-xl" placeholder="you@college.edu" /></div><div className="space-y-2"><div className="flex justify-between"><Label htmlFor="password">Password</Label><button type="button" onClick={() => setForgot(true)} className="text-xs font-semibold text-primary">Forgot password?</button></div><div className="relative"><Input id="password" type={showPassword ? "text" : "password"} required autoComplete="current-password" value={signIn.password} onChange={(e) => setSignIn({ ...signIn, password: e.target.value })} className="h-12 rounded-xl pr-11" placeholder="Your password" /><button type="button" onClick={() => setShowPassword(!showPassword)} className="absolute right-3 top-3.5 text-muted-foreground" aria-label="Toggle password visibility">{showPassword ? <EyeOff className="size-4" /> : <Eye className="size-4" />}</button></div></div><Button disabled={busy} className="h-12 w-full rounded-xl">{busy ? "Signing in…" : "Sign in to SmartMess"}</Button></form></TabsContent>
              <TabsContent value="register"><form onSubmit={doRegister} className="mt-7 space-y-4"><div className="grid gap-4 sm:grid-cols-2"><Field id="fullName" label="Full name" value={register.fullName} onChange={(v) => setRegister({ ...register, fullName: v })} placeholder="Your full name" /><Field id="roll" label="Roll number" value={register.rollNumber} onChange={(v) => setRegister({ ...register, rollNumber: v })} placeholder="e.g. CS2026-042" /></div><div className="grid gap-4 sm:grid-cols-2"><Field id="department" label="Department" value={register.department} onChange={(v) => setRegister({ ...register, department: v })} placeholder="e.g. Computer Science" /><div className="space-y-2"><Label>Year</Label><Select value={register.year} onValueChange={(year) => setRegister({ ...register, year })}><SelectTrigger className="h-12 w-full rounded-xl"><SelectValue /></SelectTrigger><SelectContent>{[1,2,3,4].map((year) => <SelectItem key={year} value={String(year)}>Year {year}</SelectItem>)}</SelectContent></Select></div></div><div className="space-y-2"><Label>Student category</Label><Select value={register.category} onValueChange={(category) => setRegister({ ...register, category })}><SelectTrigger className="h-12 w-full rounded-xl"><SelectValue /></SelectTrigger><SelectContent><SelectItem value="hostel">Hostel student · food included</SelectItem><SelectItem value="day_scholar">Day scholar · pay per meal</SelectItem></SelectContent></Select></div><Field id="regEmail" label="Email address" type="email" value={register.email} onChange={(v) => setRegister({ ...register, email: v })} placeholder="you@college.edu" /><div className="space-y-2"><Label htmlFor="regPassword">Password</Label><Input id="regPassword" type="password" minLength={8} required autoComplete="new-password" value={register.password} onChange={(e) => setRegister({ ...register, password: e.target.value })} className="h-12 rounded-xl" placeholder="At least 8 characters" /></div><Button disabled={busy} className="h-12 w-full rounded-xl">{busy ? "Creating account…" : "Create student account"}</Button></form></TabsContent>
            </Tabs><div className="mt-7 flex items-center justify-center gap-2 text-xs text-muted-foreground"><ShieldCheck className="size-3.5" />Your account and meal records are securely protected.</div><p className="mt-6 text-center text-xs text-muted-foreground">Mess manager? <Link to="/setup" className="font-bold text-primary hover:underline">Set up the first administrator</Link></p></>
          )}
        </div>
      </main>
    </div>
  );
}

function Field({ id, label, value, onChange, placeholder, type = "text" }: { id: string; label: string; value: string; onChange: (value: string) => void; placeholder: string; type?: string }) {
  return <div className="space-y-2"><Label htmlFor={id}>{label}</Label><Input id={id} type={type} required value={value} onChange={(e) => onChange(e.target.value)} className="h-12 rounded-xl" placeholder={placeholder} /></div>;
}
