import { useState, type FormEvent } from "react";
import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { ShieldCheck } from "lucide-react";
import { toast } from "sonner";
import { bootstrapFirstAdmin } from "@/lib/account.functions";
import { supabase } from "@/integrations/supabase/client";
import { Brand } from "@/components/AppShell";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

export const Route = createFileRoute("/setup")({
  head: () => ({ meta: [
    { title: "First administrator setup — SmartMess" }, { name: "description", content: "Securely create the first SmartMess mess administrator account." },
    { property: "og:title", content: "SmartMess administrator setup" }, { property: "og:description", content: "Set up your SmartMess management workspace." },
    { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary_large_image" }, { name: "robots", content: "noindex" },
  ] }), component: SetupPage,
});

function SetupPage() {
  const bootstrap = useServerFn(bootstrapFirstAdmin);
  const navigate = useNavigate();
  const [form, setForm] = useState({ fullName: "", email: "", password: "" });
  const [busy, setBusy] = useState(false);
  const submit = async (event: FormEvent) => {
    event.preventDefault(); setBusy(true);
    try {
      await bootstrap({ data: form });
      const { error } = await supabase.auth.signInWithPassword({ email: form.email, password: form.password });
      if (error) throw error;
      toast.success("Administrator workspace created"); await navigate({ to: "/dashboard" });
    } catch (error) { toast.error(error instanceof Error ? error.message : "Setup failed"); }
    finally { setBusy(false); }
  };
  return <main className="grid min-h-screen place-items-center bg-background px-5 py-10"><div className="w-full max-w-md"><Brand /><div className="mt-8 rounded-3xl border bg-card p-7 shadow-sm sm:p-8"><span className="grid size-12 place-items-center rounded-2xl bg-secondary text-primary"><ShieldCheck className="size-6" /></span><h1 className="mt-5 text-3xl font-bold tracking-tight">Set up SmartMess</h1><p className="mt-3 text-sm leading-6 text-muted-foreground">Create the first administrator account. This one-time setup closes automatically after an administrator exists.</p><form onSubmit={submit} className="mt-7 space-y-4"><div className="space-y-2"><Label htmlFor="name">Administrator name</Label><Input id="name" required minLength={2} value={form.fullName} onChange={(e) => setForm({ ...form, fullName: e.target.value })} className="h-12 rounded-xl" /></div><div className="space-y-2"><Label htmlFor="setup-email">Work email</Label><Input id="setup-email" type="email" required value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} className="h-12 rounded-xl" /></div><div className="space-y-2"><Label htmlFor="setup-password">Password</Label><Input id="setup-password" type="password" minLength={8} required value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} className="h-12 rounded-xl" placeholder="At least 8 characters" /></div><Button disabled={busy} className="h-12 w-full rounded-xl">{busy ? "Creating workspace…" : "Create administrator account"}</Button></form></div><p className="mt-5 text-center text-xs text-muted-foreground">Already set up? <Link to="/auth" className="font-bold text-primary">Sign in</Link></p></div></main>;
}
