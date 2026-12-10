import { useMemo, useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { GraduationCap, Search, UserCheck, Users, WalletCards } from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { categoryLabel, type Profile, type StudentCategory } from "@/lib/mess";
import { PageHeader, StatCard, EmptyState, StatusBadge } from "@/components/PageElements";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { Card, CardContent } from "@/components/ui/card";

export const Route = createFileRoute("/_authenticated/students")({
  head: () => ({ meta: [
    { title: "Student management — SmartMess admin" }, { name: "description", content: "Manage SmartMess student IDs, hostel and day-scholar categories, departments, years, and account access." },
    { property: "og:title", content: "SmartMess student management" }, { property: "og:description", content: "Manage student categories and food access records." },
    { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary_large_image" },
  ] }), component: StudentsPage,
});

function StudentsPage() {
  const queryClient = useQueryClient();
  const [search, setSearch] = useState("");
  const [category, setCategory] = useState("all");
  const queryKey = ["admin-students"];
  const { data: students = [], isLoading } = useQuery({ queryKey, queryFn: async () => {
    const { data, error } = await supabase.from("profiles").select("*").not("student_id", "is", null).order("full_name").limit(1000); if (error) throw error; return data;
  } });
  const filtered = useMemo(() => students.filter((student) => {
    const matchesSearch = `${student.full_name} ${student.student_id} ${student.roll_number} ${student.department}`.toLowerCase().includes(search.toLowerCase());
    return matchesSearch && (category === "all" || student.category === category);
  }), [students, search, category]);
  const update = async (student: Profile, values: { category?: StudentCategory; is_active?: boolean }) => {
    const { error } = await supabase.from("profiles").update(values).eq("id", student.id);
    if (error) { toast.error(error.message); return; }
    toast.success(`${student.full_name} updated`); await queryClient.invalidateQueries({ queryKey });
  };
  return <>
    <PageHeader eyebrow="Student records" title="Students & food access" description="Review unique student IDs, roll numbers, departments, and categories. Category changes immediately affect future meal bills." />
    <div className="grid gap-4 sm:grid-cols-3"><StatCard label="Total students" value={students.length} detail="Registered student accounts" icon={Users} /><StatCard label="Hostel students" value={students.filter((s) => s.category === "hostel").length} detail="Food included under hostel rules" icon={GraduationCap} tone="success" /><StatCard label="Day scholars" value={students.filter((s) => s.category === "day_scholar").length} detail="Pay-per-meal billing" icon={WalletCards} tone="accent" /></div>
    <Card className="mt-6 rounded-3xl"><CardContent className="p-5"><div className="mb-5 flex flex-col gap-3 sm:flex-row"><div className="relative flex-1"><Search className="absolute left-3.5 top-3 size-4 text-muted-foreground" /><Input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search name, ID, roll number, or department…" className="h-11 rounded-xl pl-10" /></div><Select value={category} onValueChange={setCategory}><SelectTrigger className="h-11 w-full rounded-xl sm:w-52"><SelectValue /></SelectTrigger><SelectContent><SelectItem value="all">All categories</SelectItem><SelectItem value="hostel">Hostel students</SelectItem><SelectItem value="day_scholar">Day scholars</SelectItem></SelectContent></Select></div>
      {isLoading ? <div className="h-64 animate-pulse rounded-2xl bg-muted" /> : filtered.length === 0 ? <EmptyState icon={UserCheck} title="No matching students" description={students.length === 0 ? "Student profiles appear after registration." : "Try a different search or category filter."} /> : <div className="overflow-x-auto"><table className="w-full min-w-[850px] text-left"><thead><tr className="border-b text-[10px] uppercase tracking-wider text-muted-foreground"><th className="pb-3 font-bold">Student</th><th className="pb-3 font-bold">Roll & department</th><th className="pb-3 font-bold">Year</th><th className="pb-3 font-bold">Food category</th><th className="pb-3 font-bold">Status</th><th className="pb-3 text-right font-bold">Access</th></tr></thead><tbody>{filtered.map((student) => <tr key={student.id} className="border-b last:border-0"><td className="py-4"><div className="flex items-center gap-3"><span className="grid size-9 place-items-center rounded-xl bg-secondary text-xs font-bold text-secondary-foreground">{student.full_name.split(" ").map((p) => p[0]).slice(0, 2).join("")}</span><div><p className="text-sm font-bold">{student.full_name}</p><p className="mt-0.5 text-[10px] font-semibold text-muted-foreground">{student.student_id}</p></div></div></td><td><p className="text-xs font-semibold">{student.roll_number}</p><p className="mt-1 text-[10px] text-muted-foreground">{student.department}</p></td><td className="text-xs font-semibold">Year {student.year}</td><td><Select value={student.category ?? "day_scholar"} onValueChange={(value: StudentCategory) => void update(student, { category: value })}><SelectTrigger className="h-9 w-40 rounded-lg text-xs"><SelectValue /></SelectTrigger><SelectContent><SelectItem value="hostel">Hostel student</SelectItem><SelectItem value="day_scholar">Day scholar</SelectItem></SelectContent></Select></td><td><StatusBadge status={student.is_active ? "active" : "inactive"} /></td><td className="text-right"><div className="flex items-center justify-end gap-2"><span className="text-[10px] text-muted-foreground">Booking access</span><Switch checked={student.is_active} onCheckedChange={(checked) => void update(student, { is_active: checked })} /></div></td></tr>)}</tbody></table></div>}
    </CardContent></Card>
  </>;
}
