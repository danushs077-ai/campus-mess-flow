import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowRight, BadgeIndianRupee, CalendarCheck2, Check, ChevronRight, Clock3, QrCode, ScanLine, ShieldCheck, Sparkles, UsersRound, UtensilsCrossed } from "lucide-react";
import { Brand } from "@/components/AppShell";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/hooks/use-auth";

export const Route = createFileRoute("/")({
  head: () => ({ meta: [
    { title: "SmartMess — Less queue. More time to enjoy." },
    { name: "description", content: "Book campus meals, join capacity-managed batches, scan QR entry tickets, and keep every mess bill organised." },
    { property: "og:title", content: "SmartMess — Less queue. More time to enjoy." },
    { property: "og:description", content: "Smart meal booking, batch queues, QR entry, and mess billing in one simple system." },
    { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary_large_image" },
  ] }),
  component: LandingPage,
});

const features = [
  { icon: CalendarCheck2, title: "Book your batch", text: "Choose a live meal slot with real seat availability. No double bookings, no guesswork." },
  { icon: QrCode, title: "Walk in with QR", text: "Every booking gets a dated ticket. Staff verify it once and duplicate entries are stopped." },
  { icon: BadgeIndianRupee, title: "Bills, sorted", text: "Hostel and day-scholar records stay separate, with daily and monthly totals always clear." },
];

function LandingPage() {
  const { user } = useAuth();
  return (
    <div className="min-h-screen overflow-hidden bg-background">
      <header className="mx-auto flex max-w-7xl items-center justify-between px-5 py-6 sm:px-8">
        <Brand />
        <nav className="hidden items-center gap-8 text-sm font-semibold text-muted-foreground md:flex">
          <a href="#how-it-works" className="hover:text-foreground">How it works</a><a href="#features" className="hover:text-foreground">Features</a><a href="#roles" className="hover:text-foreground">For teams</a>
        </nav>
        <Button asChild className="rounded-xl px-5"><Link to={user ? "/dashboard" : "/auth"}>{user ? "Open dashboard" : "Sign in"}<ArrowRight className="size-4" /></Link></Button>
      </header>

      <main>
        <section className="relative mx-auto grid max-w-7xl items-center gap-14 px-5 pb-20 pt-14 sm:px-8 lg:grid-cols-[1.02fr_0.98fr] lg:pb-28 lg:pt-20">
          <div className="absolute -left-28 top-16 -z-10 size-80 rounded-full bg-secondary blur-3xl" />
          <div className="animate-rise">
            <div className="mb-6 inline-flex items-center gap-2 rounded-full border bg-card px-3.5 py-2 text-xs font-bold text-primary shadow-xs"><Sparkles className="size-3.5" />A calmer mess starts here</div>
            <h1 className="text-balance font-display text-5xl font-extrabold leading-[1.02] tracking-[-0.04em] sm:text-6xl lg:text-[72px]">Good food.<br /><span className="text-primary">Right on time.</span></h1>
            <p className="mt-7 max-w-xl text-base leading-7 text-muted-foreground sm:text-lg">Meal bookings, batch-wise queues, QR entry, and transparent billing—one thoughtfully connected system for students and mess teams.</p>
            <div className="mt-8 flex flex-col gap-3 sm:flex-row">
              <Button asChild size="lg" className="h-13 rounded-xl px-6 text-sm"><Link to={user ? "/dashboard" : "/auth"}>{user ? "Go to my meals" : "Get started"}<ArrowRight className="size-4" /></Link></Button>
              <Button asChild size="lg" variant="outline" className="h-13 rounded-xl bg-card px-6"><a href="#how-it-works">See how it works<ChevronRight className="size-4" /></a></Button>
            </div>
            <div className="mt-8 flex flex-wrap gap-x-6 gap-y-2 text-xs font-semibold text-muted-foreground">
              {['Live seat counts', 'Duplicate-safe entry', 'Built for mobile'].map((item) => <span key={item} className="flex items-center gap-1.5"><Check className="size-3.5 text-primary" />{item}</span>)}
            </div>
          </div>

          <div className="relative mx-auto w-full max-w-[570px] lg:mx-0">
            <div className="absolute -right-16 -top-16 -z-10 size-64 rounded-full bg-accent/65 blur-3xl" />
            <div className="rotate-[1.5deg] rounded-[32px] bg-sidebar p-3 shadow-2xl shadow-primary/15 sm:p-4">
              <div className="rounded-[24px] bg-background p-5 sm:p-6">
                <div className="flex items-center justify-between"><div><p className="text-[10px] font-bold uppercase tracking-widest text-muted-foreground">Today · Lunch</p><h3 className="mt-1 text-xl font-bold">Your meal is on track</h3></div><span className="rounded-full bg-secondary px-3 py-1.5 text-xs font-bold text-secondary-foreground">Batch 2</span></div>
                <div className="mt-6 grid grid-cols-[1fr_auto] gap-5 rounded-2xl border bg-card p-5">
                  <div><p className="text-xs font-semibold text-muted-foreground">Your eating window</p><p className="mt-2 font-display text-2xl font-bold">12:30 – 1:00 PM</p><div className="mt-5 flex items-center gap-2 text-xs font-semibold text-primary"><span className="size-2 rounded-full bg-primary" />Seat confirmed · #18</div><div className="mt-5 flex -space-x-2">{[1,2,3,4].map((n) => <span key={n} className="grid size-8 place-items-center rounded-full border-2 border-card bg-secondary text-[10px] font-bold">{n * 3}</span>)}<span className="grid size-8 place-items-center rounded-full border-2 border-card bg-accent text-[10px] font-bold">+46</span></div></div>
                  <div className="grid size-28 place-items-center rounded-2xl bg-foreground text-background sm:size-32"><QrCode className="size-20 sm:size-24" strokeWidth={1.2} /></div>
                </div>
                <div className="mt-5 grid grid-cols-3 gap-3">{[["50", "Seats / batch"],["30m", "Eating time"],["0", "Queues to wait"]].map(([value,label]) => <div key={label} className="rounded-xl bg-muted p-3 text-center"><p className="font-display text-lg font-bold">{value}</p><p className="mt-0.5 text-[9px] font-semibold text-muted-foreground">{label}</p></div>)}</div>
              </div>
            </div>
            <div className="absolute -bottom-7 -left-4 flex -rotate-3 items-center gap-3 rounded-2xl border bg-card p-4 shadow-xl sm:-left-10"><span className="rounded-xl bg-secondary p-2.5 text-primary"><ScanLine className="size-5" /></span><div><p className="text-xs font-bold">Entry verified</p><p className="text-[10px] text-muted-foreground">Just now · Gate 01</p></div><Check className="ml-3 size-4 text-primary" /></div>
          </div>
        </section>

        <section id="how-it-works" className="bg-sidebar py-20 text-sidebar-foreground sm:py-24">
          <div className="mx-auto max-w-7xl px-5 sm:px-8">
            <div className="max-w-xl"><p className="text-xs font-bold uppercase tracking-[0.2em] text-sidebar-primary">From booking to plate</p><h2 className="mt-4 text-3xl font-bold tracking-tight sm:text-4xl">Three steps. No standing around.</h2></div>
            <div className="mt-12 grid gap-6 md:grid-cols-3">
              {[{n:"01",icon:CalendarCheck2,title:"Pick a meal & batch",text:"See every available slot and reserve your seat before booking closes."},{n:"02",icon:QrCode,title:"Keep your ticket handy",text:"Your dated QR ticket holds your batch, seat, and booking details."},{n:"03",icon:UtensilsCrossed,title:"Scan. Enter. Eat.",text:"Mess staff verify your ticket in seconds, and your entry is recorded."}].map((step) => <div key={step.n} className="rounded-3xl border border-sidebar-border bg-sidebar-accent/35 p-6"><div className="flex items-center justify-between"><step.icon className="size-6 text-sidebar-primary" /><span className="font-display text-sm font-bold text-sidebar-foreground/35">{step.n}</span></div><h3 className="mt-8 text-xl font-bold">{step.title}</h3><p className="mt-3 text-sm leading-6 text-sidebar-foreground/60">{step.text}</p></div>)}
            </div>
          </div>
        </section>

        <section id="features" className="mx-auto max-w-7xl px-5 py-20 sm:px-8 sm:py-24">
          <div className="grid gap-10 lg:grid-cols-[0.8fr_1.2fr]"><div><p className="text-xs font-bold uppercase tracking-[0.2em] text-primary">One connected system</p><h2 className="mt-4 text-3xl font-bold tracking-tight sm:text-4xl">Everything your mess needs. Nothing it doesn’t.</h2><p className="mt-5 text-sm leading-6 text-muted-foreground">SmartMess keeps students moving and gives administrators a live, reliable view of every service.</p></div><div className="grid gap-4 sm:grid-cols-3">{features.map((feature) => <div key={feature.title} className="rounded-3xl border bg-card p-5"><feature.icon className="size-6 text-primary" /><h3 className="mt-5 text-lg font-bold">{feature.title}</h3><p className="mt-2 text-xs leading-5 text-muted-foreground">{feature.text}</p></div>)}</div></div>
        </section>

        <section id="roles" className="mx-auto max-w-7xl px-5 pb-20 sm:px-8 sm:pb-24">
          <div className="grid overflow-hidden rounded-[32px] bg-secondary md:grid-cols-3">{[{icon:UsersRound,title:"Students",text:"Book meals, view your batch and QR, and track every bill."},{icon:ScanLine,title:"Mess staff",text:"Scan tickets, verify students, and see today's entry records."},{icon:ShieldCheck,title:"Administrators",text:"Manage schedules, seats, students, batches, and billing reports."}].map((role) => <div key={role.title} className="border-b p-8 last:border-0 md:border-b-0 md:border-r md:last:border-0"><role.icon className="size-6 text-primary" /><h3 className="mt-5 text-xl font-bold">{role.title}</h3><p className="mt-2 text-sm leading-6 text-muted-foreground">{role.text}</p></div>)}</div>
        </section>

        <section className="mx-auto max-w-7xl px-5 pb-20 sm:px-8"><div className="relative overflow-hidden rounded-[32px] bg-accent p-8 text-center sm:p-14"><Clock3 className="absolute -left-5 -top-8 size-40 text-accent-foreground/5" /><h2 className="relative text-3xl font-bold tracking-tight sm:text-4xl">Make lunch break feel like a break.</h2><p className="relative mx-auto mt-4 max-w-lg text-sm leading-6 text-accent-foreground/75">Create your student account, or set up your mess team to get started.</p><Button asChild size="lg" className="relative mt-7 h-12 rounded-xl px-7"><Link to="/auth">Start with SmartMess<ArrowRight className="size-4" /></Link></Button></div></section>
      </main>
      <footer className="border-t"><div className="mx-auto flex max-w-7xl flex-col gap-4 px-5 py-7 sm:flex-row sm:items-center sm:justify-between sm:px-8"><Brand /><p className="text-xs text-muted-foreground">© 2026 SmartMess. Eat well. Wait less.</p></div></footer>
    </div>
  );
}
