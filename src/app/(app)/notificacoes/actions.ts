"use server";

import { cookies } from "next/headers";
import { revalidatePath } from "next/cache";
import { COOKIE_VISTO } from "@/lib/notificacoes";

/** Marca tudo como visto (zera o contador do sino). */
export async function marcarVistas() {
  (await cookies()).set(COOKIE_VISTO, new Date().toISOString(), {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    maxAge: 60 * 60 * 24 * 365,
    path: "/",
  });
  revalidatePath("/", "layout");
}
