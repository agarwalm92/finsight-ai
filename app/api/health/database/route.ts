import { NextResponse } from "next/server";
import { supabase } from "@/lib/supabase/server";

export const runtime = "nodejs";

export async function GET() {
  const { error } = await supabase
    .from("documents")
    .select("id")
    .limit(1);

  if (error) {
    console.error("Database health check failed:", error);

    return NextResponse.json(
      { status: "error", message: "Database connection failed." },
      { status: 500 }
    );
  }

  return NextResponse.json({
    status: "ok",
    message: "Supabase connection successful.",
  });
}