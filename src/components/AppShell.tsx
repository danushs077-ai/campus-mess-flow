import { useMemo, type ReactNode } from "react";
import { Link, useLocation, useNavigate } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import {
  Bell, BookOpen, CalendarDays, ChevronDown, ClipboardList, CreditCard, LayoutDashboard,
  LogOut, Menu, QrCode, ScanLine, Settings, UtensilsCrossed, Users, WalletCards,
} from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/use-auth";
import { useRealtime } from "@/hooks/use-realtime";
import type { AppRole } from "@/lib/mess";
import { categoryLabel } from "@/lib/mess";
import { Button } from "@/components/ui/button";
import { Sheet, SheetContent, SheetTrigger } from "@/components/ui/sheet";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuLabel, DropdownMenuSeparator, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { ScrollArea } from "@/components/ui/scroll-area";
import { cn } from "@/lib/utils";

type NavItem = { to: string; label: string; icon: typeof LayoutDashboard; roles: AppRole[] };
const navItems: NavItem[] = [
  { to: "/dashboard", label: "Overview", icon: LayoutDashboard, roles: ["student", "admin", "mess_staff"] },
  { to: "/book", label: "Book a meal", icon: BookOpen, roles: ["student"] },
  { to: "/bookings", label: "My bookings", icon: ClipboardList, roles: ["student"] },
  { to: "/schedule", label: "Meal schedule", icon: CalendarDays, roles: ["admin"] },
  { to: "/students", label: "Students", icon: Users, roles: ["admin"] },
  { to: "/scanner", label: "QR scanner", icon: ScanLine, roles: ["admin", "mess_staff"] },
  { to: "/billing", label: "Bills & payments", icon: WalletCards, roles: ["student", "admin"] },
  { to: "/settings", label: "Settings", icon: Settings, roles: ["student", "admin", "mess_staff"] },
];

export function Brand({ inverse = false }: { inverse?: boolean }) {
  return (
    <Link to="/" className="flex items-center gap-3">
      <span className={cn("grid size-10 place-items-center rounded-2xl", inverse ? "bg-sidebar-primary text-sidebar-primary-foreground" : "bg-primary text-primary-foreground")}>
        <UtensilsCrossed className="size-5" />
      </span>
      <span>
        <span className={cn("block font-display text-xl font-extrabold tracking-tight", inverse ? "text-sidebar-foreground" : "text-foreground")}>SmartMess</span>
        <span className={cn("block text-[10px] font-bold uppercase tracking-[0.18em]", inverse ? "text-sidebar-foreground/60" : "text-muted-foreground")}>Eat well. Wait less.</span>
      </span>
    </Link>
  );
}

function Navigation({ onNavigate }: { onNavigate?: () => void }) {
  const { role } = useAuth();
  const location = useLocation();
  const items = navItems.filter((item) => role && item.roles.includes(role));
  return (
    <nav className="space-y-1.5">
      {items.map((item) => {
        const active = location.pathname === item.to;
        return (
          <Link key={item.to} to={item.to} onClick={onNavigate} className={cn("flex items-center gap-3 rounded-xl px-3.5 py-3 text-sm font-semibold transition-colors", active ? "bg-sidebar-accent text-sidebar-primary" : "text-sidebar-foreground/70 hover:bg-sidebar-accent/60 hover:text-sidebar-foreground")}>
            <item.icon className="size-[18px]" />{item.label}
          </Link>
        );
      })}
    </nav>
  );
}

function NotificationMenu() {
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const queryKey = ["notifications", user?.id];
  const { data: notifications = [] } = useQuery({
    queryKey,
    enabled: Boolean(user),
    queryFn: async () => {
      const { data, error } = await supabase.from("notifications").select("*").order("created_at", { ascending: false }).limit(12);
      if (error) throw error;
      return data;
    },
  });
  useRealtime(queryKey, ["notifications"], user?.id);
  const unread = notifications.filter((item) => !item.read_at).length;
  const markRead = async () => {
    if (!user || !unread) return;
    const { error } = await supabase.from("notifications").update({ read_at: new Date().toISOString() }).eq("user_id", user.id).is("read_at", null);
    if (error) toast.error(error.message);
    else await queryClient.invalidateQueries({ queryKey });
  };
  return (
    <DropdownMenu onOpenChange={(open) => { if (open) void markRead(); }}>
      <DropdownMenuTrigger asChild>
        <Button variant="outline" size="icon" className="relative rounded-xl bg-card" aria-label="Notifications">
          <Bell className="size-4" />
          {unread > 0 && <span className="absolute -right-1 -top-1 grid size-5 place-items-center rounded-full bg-accent text-[10px] font-bold text-accent-foreground">{unread}</span>}
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-[min(360px,calc(100vw-24px))] rounded-2xl p-2">
        <DropdownMenuLabel className="flex items-center justify-between px-3 py-2">Notifications <span className="text-xs font-normal text-muted-foreground">{unread} unread</span></DropdownMenuLabel>
        <DropdownMenuSeparator />
        <ScrollArea className="max-h-[360px]">
          {notifications.length === 0 ? <p className="p-6 text-center text-sm text-muted-foreground">You are all caught up.</p> : notifications.map((item) => (
            <div key={item.id} className="rounded-xl px-3 py-3 hover:bg-muted">
              <div className="flex items-center gap-2"><p className="text-sm font-bold">{item.title}</p>{!item.read_at && <span className="size-1.5 rounded-full bg-primary" />}</div>
              <p className="mt-1 text-xs leading-5 text-muted-foreground">{item.message}</p>
              <p className="mt-1 text-[10px] text-muted-foreground">{new Date(item.created_at).toLocaleString("en-IN", { dateStyle: "medium", timeStyle: "short" })}</p>
            </div>
          ))}
        </ScrollArea>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

export function AppShell({ children }: { children: ReactNode }) {
  const { profile, role, loading } = useAuth();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const location = useLocation();
  const title = useMemo(() => navItems.find((item) => item.to === location.pathname)?.label ?? "SmartMess", [location.pathname]);

  const signOut = async () => {
    await queryClient.cancelQueries();
    queryClient.clear();
    await supabase.auth.signOut();
    await navigate({ to: "/auth", replace: true });
  };

  if (loading) {
    return <div className="grid min-h-screen place-items-center bg-background"><div className="text-center"><UtensilsCrossed className="mx-auto size-8 animate-pulse text-primary" /><p className="mt-3 text-sm font-semibold text-muted-foreground">Setting your table…</p></div></div>;
  }

  return (
    <div className="min-h-screen bg-background">
      <aside className="fixed inset-y-0 left-0 z-30 hidden w-64 flex-col bg-sidebar p-5 lg:flex">
        <div className="px-2 pb-8 pt-2"><Brand inverse /></div>
        <p className="mb-3 px-3 text-[10px] font-bold uppercase tracking-[0.2em] text-sidebar-foreground/40">Workspace</p>
        <Navigation />
        <div className="mt-auto rounded-2xl border border-sidebar-border bg-sidebar-accent/50 p-4">
          <QrCode className="size-5 text-sidebar-primary" />
          <p className="mt-3 text-xs font-semibold leading-5 text-sidebar-foreground/75">Your meal ticket is always available from My bookings.</p>
        </div>
      </aside>

      <div className="lg:pl-64">
        <header className="sticky top-0 z-20 flex h-[72px] items-center justify-between border-b bg-background/90 px-4 backdrop-blur-xl sm:px-7 lg:px-9">
          <div className="flex items-center gap-3">
            <Sheet>
              <SheetTrigger asChild><Button variant="outline" size="icon" className="rounded-xl lg:hidden"><Menu className="size-5" /></Button></SheetTrigger>
              <SheetContent side="left" className="w-[290px] border-sidebar-border bg-sidebar p-5">
                <div className="mb-8 mt-3"><Brand inverse /></div><Navigation />
              </SheetContent>
            </Sheet>
            <div><p className="hidden text-[10px] font-bold uppercase tracking-[0.18em] text-muted-foreground sm:block">SmartMess workspace</p><h2 className="font-display text-lg font-bold">{title}</h2></div>
          </div>
          <div className="flex items-center gap-2.5">
            <NotificationMenu />
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <button className="flex items-center gap-2 rounded-xl border bg-card p-1.5 pr-2.5 text-left">
                  <span className="grid size-8 place-items-center rounded-lg bg-secondary text-xs font-extrabold text-secondary-foreground">{profile?.full_name.split(" ").map((part) => part[0]).slice(0, 2).join("") || "SM"}</span>
                  <span className="hidden sm:block"><span className="block max-w-28 truncate text-xs font-bold">{profile?.full_name}</span><span className="block text-[10px] capitalize text-muted-foreground">{role === "mess_staff" ? "Mess staff" : role === "admin" ? "Administrator" : categoryLabel(profile?.category ?? null)}</span></span>
                  <ChevronDown className="size-3 text-muted-foreground" />
                </button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="w-56 rounded-xl">
                <DropdownMenuLabel><span className="block truncate text-xs font-normal text-muted-foreground">{profile?.student_id ?? role}</span></DropdownMenuLabel>
                <DropdownMenuItem asChild><Link to="/settings"><Settings className="size-4" />Account settings</Link></DropdownMenuItem>
                <DropdownMenuSeparator />
                <DropdownMenuItem onClick={() => void signOut()} className="text-destructive"><LogOut className="size-4" />Sign out</DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          </div>
        </header>
        <main className="mx-auto max-w-[1500px] px-4 pb-28 pt-7 sm:px-7 lg:px-9 lg:pb-10">{children}</main>
      </div>

      <nav className="fixed inset-x-3 bottom-3 z-30 flex items-center justify-around rounded-2xl border bg-sidebar p-2 shadow-2xl lg:hidden">
        {navItems.filter((item) => role && item.roles.includes(role)).slice(0, 5).map((item) => (
          <Link key={item.to} to={item.to} className={cn("flex min-w-14 flex-col items-center gap-1 rounded-xl px-2.5 py-2 text-[9px] font-bold", location.pathname === item.to ? "bg-sidebar-accent text-sidebar-primary" : "text-sidebar-foreground/65")}>
            <item.icon className="size-[18px]" /><span className="max-w-16 truncate">{item.label}</span>
          </Link>
        ))}
      </nav>
    </div>
  );
}
