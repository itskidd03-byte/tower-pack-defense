import { create } from 'zustand';
import { supabase, isSupabaseConfigured } from '../lib/supabase';
export { isSupabaseConfigured };
import { useMetaStore, normalizeMeta, saveMetaNow } from './meta';
import type { MetaState } from './types';

export const MIN_PASSWORD_LENGTH = 8;

const OWNER_KEY = 'tower-pack-defense-cloud-owner';
const SAVE_DEBOUNCE_MS = 1200;
const RETRY_DELAYS_MS = [4000, 10000, 20000, 40000, 60000];

export type CloudStatus = 'signed_out' | 'saving' | 'saved' | 'error' | 'offline' | 'conflict';

export interface CloudConflict {
  local: MetaState;
  cloud: MetaState;
  cloudUpdatedAt: string | null;
}

interface CloudStore {
  status: CloudStatus;
  signedIn: boolean;
  email: string | null;
  /** True while the player is setting a new password from an email reset link. */
  recovery: boolean;
  conflict: CloudConflict | null;
  lastError: string | null;
}

export const useCloudStore = create<CloudStore>(() => ({
  status: 'signed_out',
  signedIn: false,
  email: null,
  recovery: false,
  conflict: null,
  lastError: null,
}));

let sessionUserId: string | null = null;
let saveTimer: number | null = null;
let retryTimer: number | null = null;
let retryAttempt = 0;
let applyingCloud = false;
let listening = false;

export function currentUserId(): string | null {
  return sessionUserId;
}

export function isSignedIn(): boolean {
  return Boolean(sessionUserId);
}

function readOwner(): string | null {
  try {
    return window.localStorage.getItem(OWNER_KEY);
  } catch {
    return null;
  }
}

function writeOwner(uid: string): void {
  try {
    window.localStorage.setItem(OWNER_KEY, uid);
  } catch {
    // Storage can be blocked in private mode. The conflict check still works, it just asks again.
  }
}

function clearOwner(): void {
  try {
    window.localStorage.removeItem(OWNER_KEY);
  } catch {
    // Ignore blocked storage.
  }
}

function savedAtOf(raw: unknown): number {
  if (!raw || typeof raw !== 'object') return 0;
  const value = (raw as { savedAt?: unknown }).savedAt;
  return typeof value === 'number' && Number.isFinite(value) ? value : 0;
}

/** True when the save holds something worth keeping: currency, oaths, relics, cards, or a run. */
export function hasProgress(meta: MetaState): boolean {
  if (!meta) return false;
  if (meta.diamonds > 0 || meta.folium > 0 || meta.prestige > 0) return true;
  if (meta.graveDiamonds > 0 || meta.relicPacks > 0) return true;
  if (Object.keys(meta.skillNodes ?? {}).length > 0) return true;
  if (Object.keys(meta.foliumUpgrades ?? {}).length > 0) return true;
  if ((meta.ownedRelics?.length ?? 0) > 0 || (meta.equippedRelics?.length ?? 0) > 0) return true;
  if ((meta.discoveredTroops?.length ?? 0) > 0 || (meta.discoveredEnemies?.length ?? 0) > 0) return true;
  if (meta.stats && (meta.stats.totalPacksOpened > 0 || meta.stats.totalRunsPlayed > 0 || meta.stats.totalEnemiesKilled > 0)) return true;
  if (meta.activeRun) return true;
  return false;
}

/** Copy of the save with a client timestamp, stored both locally and in the cloud. */
function stamp(meta: MetaState): MetaState {
  return { ...meta, savedAt: Date.now() } as MetaState;
}

function setConflict(conflict: CloudConflict | null): void {
  useCloudStore.setState(conflict ? { conflict, status: 'conflict', lastError: null } : { conflict });
}

function clearTimers(): void {
  if (saveTimer !== null) {
    window.clearTimeout(saveTimer);
    saveTimer = null;
  }
  if (retryTimer !== null) {
    window.clearTimeout(retryTimer);
    retryTimer = null;
  }
}

function isOffline(): boolean {
  return typeof navigator !== 'undefined' && navigator.onLine === false;
}

function scheduleRetry(): void {
  if (retryTimer !== null) return;
  const delay = RETRY_DELAYS_MS[Math.min(retryAttempt, RETRY_DELAYS_MS.length - 1)];
  retryAttempt += 1;
  retryTimer = window.setTimeout(() => {
    retryTimer = null;
    if (!sessionUserId || useCloudStore.getState().conflict) return;
    void pushCloudNow(useMetaStore.getState());
  }, delay);
}

function handlePushError(error: { message?: string } | null): void {
  const offline = isOffline();
  if (error?.message) console.warn('Cloud save failed', error.message);
  useCloudStore.setState({
    status: offline ? 'offline' : 'error',
    lastError: offline
      ? 'Offline. Changes are kept on this device and sync when the network returns.'
      : 'Cloud save failed. Retrying…',
  });
  scheduleRetry();
}

async function pushCloudNow(meta: MetaState): Promise<boolean> {
  const client = supabase;
  if (!client || !sessionUserId) return false;
  const uid = sessionUserId;
  if (saveTimer !== null) {
    window.clearTimeout(saveTimer);
    saveTimer = null;
  }
  if (retryTimer !== null) {
    window.clearTimeout(retryTimer);
    retryTimer = null;
  }
  useCloudStore.setState({ status: 'saving' });
  const payload = stamp(meta);
  const { error } = await client
    .from('tpd_saves')
    .upsert({ user_id: uid, save: payload, updated_at: new Date().toISOString() }, { onConflict: 'user_id' });
  if (uid !== sessionUserId) return false;
  if (error) {
    handlePushError(error);
    return false;
  }
  retryAttempt = 0;
  writeOwner(uid);
  if (!useCloudStore.getState().conflict) {
    useCloudStore.setState({ status: 'saved', lastError: null });
  }
  return true;
}

function applyCloud(cloud: MetaState, uid: string): void {
  applyingCloud = true;
  useMetaStore.setState(normalizeMeta(cloud), true);
  applyingCloud = false;
  saveMetaNow(useMetaStore.getState());
  writeOwner(uid);
  useCloudStore.setState({ status: 'saved', conflict: null, lastError: null });
}

function localLooksFresh(meta: MetaState): boolean {
  return Boolean(meta && hasProgress(meta));
}

async function pullCloudSave(): Promise<void> {
  const client = supabase;
  if (!client || !sessionUserId) return;
  const uid = sessionUserId;
  useCloudStore.setState({ status: 'saving' });
  const { data, error } = await client
    .from('tpd_saves')
    .select('save, updated_at')
    .eq('user_id', uid)
    .maybeSingle();
  if (uid !== sessionUserId) return;
  if (error) {
    handlePushError(error);
    return;
  }
  const local = useMetaStore.getState();
  if (!data?.save) {
    // First sign in for this account: upload this device's save.
    await pushCloudNow(local);
    return;
  }
  const cloud = normalizeMeta(data.save);
  if (!hasProgress(cloud)) {
    await pushCloudNow(local);
    return;
  }
  if (!localLooksFresh(local)) {
    applyCloud(cloud, uid);
    return;
  }
  const localStamp = savedAtOf(local);
  const cloudStamp = savedAtOf(data.save);
  if (readOwner() === uid) {
    // This device already holds this account's save, so the newest copy wins.
    if (cloudStamp > localStamp) applyCloud(cloud, uid);
    else if (localStamp > cloudStamp) await pushCloudNow(local);
    else useCloudStore.setState({ status: 'saved', lastError: null });
    return;
  }
  // Another device or an unsynced local save: let the player choose.
  setConflict({ local, cloud, cloudUpdatedAt: data.updated_at ?? null });
}

/** Apply the player's choice when both this device and the account have progress. */
export function resolveConflict(choice: 'cloud' | 'local'): void {
  const conflict = useCloudStore.getState().conflict;
  const uid = sessionUserId;
  if (!conflict || !uid) return;
  if (choice === 'cloud') {
    applyCloud(normalizeMeta(conflict.cloud), uid);
    return;
  }
  useCloudStore.setState({ conflict: null, status: 'saving', lastError: null });
  void pushCloudNow(useMetaStore.getState());
}

function flushNow(): void {
  saveMetaNow(useMetaStore.getState());
  if (!sessionUserId || useCloudStore.getState().conflict) return;
  void pushCloudNow(useMetaStore.getState());
}

export async function initCloudSave(): Promise<void> {
  if (!supabase) return;
  if (!listening) {
    listening = true;
    window.addEventListener('online', () => {
      if (!sessionUserId) return;
      if (useCloudStore.getState().conflict) return;
      if (useCloudStore.getState().status === 'offline' || useCloudStore.getState().status === 'error') {
        void pushCloudNow(useMetaStore.getState());
      }
    });
    window.addEventListener('offline', () => {
      if (!sessionUserId) return;
      if (useCloudStore.getState().status === 'saved' || useCloudStore.getState().status === 'saving') {
        useCloudStore.setState({
          status: 'offline',
          lastError: 'Offline. Changes are kept on this device and sync when the network returns.',
        });
      }
    });
    window.addEventListener('pagehide', flushNow);
    document.addEventListener('visibilitychange', () => {
      if (document.visibilityState === 'hidden') flushNow();
    });
  }
  const { data } = await supabase.auth.getSession();
  const session = data.session;
  sessionUserId = session?.user?.id ?? null;
  if (sessionUserId) {
    useCloudStore.setState({ signedIn: true, email: session?.user?.email ?? null });
    await pullCloudSave();
  }
  supabase.auth.onAuthStateChange((event, nextSession) => {
    if (event === 'PASSWORD_RECOVERY') {
      sessionUserId = nextSession?.user?.id ?? sessionUserId;
      useCloudStore.setState({
        recovery: true,
        signedIn: Boolean(sessionUserId),
        email: nextSession?.user?.email ?? useCloudStore.getState().email,
      });
      return;
    }
    const newId = nextSession?.user?.id ?? null;
    if (newId === sessionUserId) {
      if (nextSession?.user?.email) useCloudStore.setState({ email: nextSession.user.email });
      return;
    }
    sessionUserId = newId;
    clearTimers();
    if (newId) {
      useCloudStore.setState({ signedIn: true, email: nextSession?.user?.email ?? null, conflict: null });
      void pullCloudSave();
    } else {
      useCloudStore.setState({ signedIn: false, email: null, status: 'signed_out', conflict: null, recovery: false, lastError: null });
    }
  });
}

export function scheduleCloudSave(meta: MetaState): void {
  if (!supabase || !sessionUserId || applyingCloud) return;
  if (useCloudStore.getState().conflict) return;
  if (saveTimer !== null) window.clearTimeout(saveTimer);
  useCloudStore.setState({ status: 'saving' });
  saveTimer = window.setTimeout(() => {
    saveTimer = null;
    const current = useMetaStore.getState();
    void pushCloudNow(current);
  }, SAVE_DEBOUNCE_MS);
}

function validateEmail(email: string): string | null {
  const value = email.trim();
  if (!value) return 'Enter your email address.';
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value)) return 'Enter a valid email address.';
  return null;
}

function validateNewPassword(password: string, confirm?: string): string | null {
  if (!password) return 'Enter a password.';
  if (password.length < MIN_PASSWORD_LENGTH) return `Use at least ${MIN_PASSWORD_LENGTH} characters for the password.`;
  if (confirm !== undefined && password !== confirm) return 'The passwords do not match.';
  return null;
}

/** Turn Supabase auth errors into short, plain messages. */
function mapAuthError(raw: string): string {
  const m = (raw ?? '').toLowerCase();
  if (m.includes('is not configured')) return 'Cloud save is not set up.';
  if (m.includes('invalid login credentials')) return 'Wrong email or password.';
  if (m.includes('email not confirmed')) return 'Check your email and confirm the account first.';
  if (m.includes('already registered') || m.includes('already been registered') || m.includes('user already exists')) {
    return 'An account with this email already exists. Sign in instead.';
  }
  if (m.includes('password should be at least') || m.includes('password is too short') || m.includes('weak password')) {
    return `Use at least ${MIN_PASSWORD_LENGTH} characters for the password.`;
  }
  if (m.includes('same password') || m.includes('different from the old')) {
    return 'Choose a new password that is different from the old one.';
  }
  if (
    m.includes('unable to validate email') ||
    m.includes('invalid email') ||
    m.includes('email address is invalid') ||
    m.includes('email_address_invalid') ||
    (m.includes('email') && m.includes('is invalid'))
  ) {
    return 'Enter a valid email address. This site cannot send mail to that address.';
  }
  if (m.includes('error sending') || m.includes('smtp') || m.includes('email could not be sent')) {
    return 'The reset email could not be sent right now. Try again later.';
  }
  if (m.includes('rate limit') || m.includes('too many')) {
    return 'Too many emails sent. Wait a minute and try again.';
  }
  if (m.includes('signups not allowed') || m.includes('signup is disabled')) {
    return 'New sign ups are closed right now.';
  }
  if (m.includes('failed to fetch') || m.includes('network') || m.includes('fetch failed')) {
    return 'No network connection. Check your internet and try again.';
  }
  if (m.includes('function') && m.includes('does not exist')) {
    return 'Account deletion is not ready on the server. Try again later.';
  }
  if (raw) console.warn('Account request failed', raw);
  return 'Something went wrong. Try again.';
}

export async function signIn(email: string, password: string): Promise<string | null> {
  if (!supabase) return 'Cloud save is not set up.';
  const emailProblem = validateEmail(email);
  if (emailProblem) return emailProblem;
  if (!password) return 'Enter your password.';
  const { data, error } = await supabase.auth.signInWithPassword({ email: email.trim(), password });
  if (error) return mapAuthError(error.message);
  if (data.session) {
    sessionUserId = data.session.user.id;
    useCloudStore.setState({ signedIn: true, email: data.session.user.email ?? email.trim(), recovery: false, conflict: null });
    await pullCloudSave();
  }
  return null;
}

export async function signUp(email: string, password: string): Promise<string | null> {
  if (!supabase) return 'Cloud save is not set up.';
  const emailProblem = validateEmail(email);
  if (emailProblem) return emailProblem;
  const passwordProblem = validateNewPassword(password);
  if (passwordProblem) return passwordProblem;
  const { data, error } = await supabase.auth.signUp({ email: email.trim(), password });
  if (error) return mapAuthError(error.message);
  if (data.session) {
    // Auto-confirm is on: the new account is signed in right away.
    sessionUserId = data.session.user.id;
    useCloudStore.setState({ signedIn: true, email: data.session.user.email ?? email.trim(), recovery: false, conflict: null });
    await pullCloudSave();
    return 'Account created. You are signed in.';
  }
  return 'Account created. Check your email to confirm, then sign in.';
}

export async function resetPassword(email: string): Promise<string | null> {
  if (!supabase) return 'Cloud save is not set up.';
  const emailProblem = validateEmail(email);
  if (emailProblem) return emailProblem;
  const redirectTo = `${window.location.origin}${window.location.pathname}`;
  const { error } = await supabase.auth.resetPasswordForEmail(email.trim(), { redirectTo });
  if (error) return mapAuthError(error.message);
  return 'If an account exists for that email, a reset link is on its way. Open the link to set a new password.';
}

export async function updatePassword(password: string, confirm: string): Promise<string | null> {
  if (!supabase) return 'Cloud save is not set up.';
  const passwordProblem = validateNewPassword(password, confirm);
  if (passwordProblem) return passwordProblem;
  const { error } = await supabase.auth.updateUser({ password });
  if (error) return mapAuthError(error.message);
  useCloudStore.setState({ recovery: false });
  return 'Password updated. You are signed in.';
}

export async function signOut(): Promise<void> {
  if (!supabase) return;
  clearTimers();
  await supabase.auth.signOut();
  sessionUserId = null;
  useCloudStore.setState({ signedIn: false, email: null, status: 'signed_out', conflict: null, recovery: false, lastError: null });
}

export async function deleteAccount(): Promise<string | null> {
  if (!supabase) return 'Cloud save is not set up.';
  if (!sessionUserId) return 'Sign in first.';
  const { error } = await supabase.rpc('delete_own_account');
  if (error) return mapAuthError(error.message);
  clearTimers();
  sessionUserId = null;
  clearOwner();
  try {
    await supabase.auth.signOut({ scope: 'local' });
  } catch {
    // The account is already deleted on the server. The local session is cleared next.
  }
  useCloudStore.setState({ signedIn: false, email: null, status: 'signed_out', conflict: null, recovery: false, lastError: null });
  return null;
}

// Push local changes to the cloud when signed in.
useMetaStore.subscribe((state) => {
  scheduleCloudSave(state);
});
