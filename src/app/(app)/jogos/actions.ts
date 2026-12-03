"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";

export interface GameScoreFormData {
  score: string;
  gameId: string;
}

export async function addGameScore(
  prevState: { error: string | null },
  formData: FormData
): Promise<{ error: string | null }> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { error: "Sessão expirada." };

  const score = parseInt(formData.get("score") as string, 10);
  const gameId = formData.get("gameId") as string;

  if (isNaN(score) || score < 0) return { error: "Pontuação inválida." };

  const { error } = await supabase.from("game_scores").insert([
    { user_id: user.id, game_id: gameId, score, created_at: new Date().toISOString() },
  ]);

  if (error) return { error: error.message };

  revalidatePath("/jogos");
  return { error: null };
}

export async function getGameScores(gameId: string) {
  const supabase = await createClient();
  const { data, error } = await dbQueryScores(supabase, gameId);
  return { data, error };
}

async function dbQueryScores(supabase: any, gameId: string) {
  const { data, error } = await supabase
    .from("game_scores")
    .select("*, profiles(name, avatar_url)")
    .eq("game_id", gameId)
    .order("score", { ascending: false })
    .limit(100);
  return { data, error };
}