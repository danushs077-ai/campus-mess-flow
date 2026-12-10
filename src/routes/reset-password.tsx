import { useEffect, useState, type FormEvent } from "react";
import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { KeyRound } from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { Brand } from "@/components/AppShell";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

export const Route = createFileRoute("/reset-password")({
  head: () => ({ meta: [
    { title: "Reset password — SmartMess" }, { name: "description", content: "Choose a new secure password for your SmartMess account." },
    { property: "og:title", content: "Reset your SmartMess password" }, { property: "og:description", content: "Securely choose a new SmartMess account password." },
    { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary_large_image" }, { name: "robots", content: "noindex" },
  ] }), component: ResetPasswordPage,
});

function ResetPasswordPage() {
  const navigate = useNavigate();
  const [ready, setReady] = useState(false);
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  useEffect(() => {
    const hash = new URLSearchParams(window.location.hash.slice(1));
    if (hash.get("type") === "recovery") setReady(true);
    const { data } = supabase.auth.onAuthStateChange((event) => { if (event === "PASSWORD_RECOVERY") setReady(true); });
    return () => data.subscription.unsubscribe();
  }, []);
  const submit = async (event: FormEvent) => {
    event.preventDefault(); setBusy(true);
    const { error } = await supabase.auth.updateUser({ password }); setBusy(false);
    if (error) { toast.error(error.message); return; }
    toast.success("Password updated"); await navigate({ to: "/dashboard" });
  };
  return <main className="grid min-h-screen place-items-center bg-background px-5"><div className="w-full max-w-md"><Brand /><div className="mt-8 rounded-3xl border bg-card p-8"><KeyRound className="size-7 text-primary" /><h1 className="mt-5 text-3xl font-bold">Choose a new password</h1>{ready ? <form onSubmit={submit} className="mt-7 space-y-5"><div className="space-y-2"><Label htmlFor="new-password">New password</Label><Input id="new-password" type="password" required minLength={8} value={password} onChange={(e) => setPassword(e.target.value)} className="h-12 rounded-xl" /></div><Button disabled={busy} className="h-12 w-full rounded-xl">{busy ? "Updating…" : "Update password"}</Button></form> : <div className="mt-4"><p className="text-sm leading-6 text-muted-foreground">This page needs a valid password recovery link. Request a new link from the sign-in page.</p><Button asChild className="mt-6 rounded-xl"><Link to="/auth">Back to sign in</Link></Button></div>}</div></div></main>;
}
