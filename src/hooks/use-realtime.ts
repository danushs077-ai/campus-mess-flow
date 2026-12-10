import { useEffect } from "react";
import { useQueryClient, type QueryKey } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";

type WatchedTable = "meal_schedules" | "bookings" | "entry_logs" | "payments" | "notifications";

export function useRealtime(queryKey: QueryKey, tables: WatchedTable[], userId?: string) {
  const queryClient = useQueryClient();
  const key = JSON.stringify(queryKey);
  const tableKey = tables.join(",");

  useEffect(() => {
    let timer: ReturnType<typeof setTimeout> | undefined;
    const parsedKey = JSON.parse(key) as QueryKey;
    const channel = supabase.channel(`smartmess-${key}-${Math.random().toString(36).slice(2)}`);
    for (const table of tableKey.split(",") as WatchedTable[]) {
      const events = table === "notifications" || table === "payments" ? (["INSERT", "UPDATE"] as const) : (["INSERT", "UPDATE", "DELETE"] as const);
      for (const event of events) {
        const filter = (table === "notifications" || table === "payments") && userId ? `user_id=eq.${userId}` : table === "bookings" && userId ? `student_id=eq.${userId}` : table === "entry_logs" && userId ? `student_id=eq.${userId}` : undefined;
        channel.on(
          "postgres_changes",
          { event, schema: "public", table, ...(filter ? { filter } : {}) },
          () => {
            clearTimeout(timer);
            timer = setTimeout(() => void queryClient.invalidateQueries({ queryKey: parsedKey }), 150);
          },
        );
      }
    }
    channel.subscribe();
    return () => {
      clearTimeout(timer);
      void supabase.removeChannel(channel);
    };
  }, [key, tableKey, queryClient, userId]);
}
