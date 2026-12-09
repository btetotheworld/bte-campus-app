import { cache } from "react";
import { getBTESession } from "@/lib/auth/bte-session";
import { createClient } from "@/lib/supabase/server";

export type SessionPerson = {
  id: string;
  full_name: string;
  email: string;
  status: string;
};

export const getSessionPerson = cache(
  async function getSessionPerson(): Promise<SessionPerson | null> {
    const session = await getBTESession();
    if (!session) return null;

    const supabase = await createClient();
    const { data, error } = await supabase
      .from("people")
      .select("id, full_name, email, status")
      .eq("auth_user_id", session.bteSub)
      .maybeSingle();

    if (error) {
      // A query error here is a wiring fault, not an inactive person
      throw new Error(
        `Could not read the person behind BTE ID ${session.bteSub}: ${error.message}`
      );
    }

    if (!data || data.status === "inactive") {
      return null;
    }

    return data;
  }
);
