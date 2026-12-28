import { supabase, isSupabaseConfigured } from '../lib/supabase';
export { isSupabaseConfigured };
import { useMetaStore, normalizeMeta, saveMetaNow, SAVE_KEY } from './meta';
import type { MetaState } from './types';

let sessionUserId: string | null = null;
let saveTimer: number | null = null;

export function currentUserId(): string | null {
  return sessionUserId;
}

export function isSignedIn(): boolean {
  return Boolean(sessionUserId);
}

export async function initCloudSave(): Promise<void> {
  if (!supabase) return;
  const { data } = await supabase.auth.getSession();
  sessionUserId = data.session?.user?.id ?? null;
  if (sessionUserId) {
    await pullCloudSave();
  }
  supabase.auth.onAuthStateChange(async (_event, session) => {
    const newId = session?.user?.id ?? null;
    if (newId === sessionUserId) return;
    sessionUserId = newId;
    if (newId) {
      await pullCloudSave();
    }
  });
}

async function pullCloudSave(): Promise<void> {
  if (!supabase || !sessionUserId) return;
  const { data, error } = await supabase
    .from('tpd_saves')
    .select('save')
    .eq('user_id', sessionUserId)
    .maybeSingle();
  if (error) {
    console.warn('Cloud save load failed', error);
    return;
  }
  if (data?.save) {
    const normalized = normalizeMeta(data.save);
    useMetaStore.setState(normalized, true);
    saveMetaNow(normalized);
  }
}

export function scheduleCloudSave(meta: MetaState): void {
  if (!supabase || !sessionUserId) return;
  if (saveTimer !== null) window.clearTimeout(saveTimer);
  saveTimer = window.setTimeout(async () => {
    saveTimer = null;
    const client = supabase;
    if (!client) return;
    const { error } = await client
      .from('tpd_saves')
      .upsert({ user_id: sessionUserId, save: meta, updated_at: new Date().toISOString() }, { onConflict: 'user_id' });
    if (error) console.warn('Cloud save failed', error);
  }, 1200);
}

export async function signIn(email: string, password: string): Promise<string | null> {
  if (!supabase) return 'Supabase is not configured.';
  const { error } = await supabase.auth.signInWithPassword({ email, password });
  if (error) return error.message;
  return null;
}

export async function signUp(email: string, password: string): Promise<string | null> {
  if (!supabase) return 'Supabase is not configured.';
  const { data, error } = await supabase.auth.signUp({ email, password });
  if (error) return error.message;
  if (data.session) {
    // Auto-confirm is on: the new account is signed in right away.
    const newId = data.session.user.id;
    if (newId !== sessionUserId) {
      sessionUserId = newId;
      await pullCloudSave();
    }
    return 'Account created. You are signed in.';
  }
  return 'Account created. Check your email to confirm, then sign in.';
}

export async function signOut(): Promise<void> {
  if (!supabase) return;
  await supabase.auth.signOut();
  sessionUserId = null;
}

// Push local changes to the cloud when signed in.
useMetaStore.subscribe((state) => {
  scheduleCloudSave(state);
});
