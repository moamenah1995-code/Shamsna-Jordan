import { createClient, type SupabaseClient } from '@supabase/supabase-js';

const rawSupabaseUrl = (import.meta.env.VITE_SUPABASE_URL as string | undefined)?.trim() || '';
const rawSupabaseAnonKey = (import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined)?.trim() || '';

function isValidHttpUrl(value: string): boolean {
  if (!value || value === 'undefined' || value === 'null') return false;
  try {
    const parsed = new URL(value);
    return parsed.protocol === 'http:' || parsed.protocol === 'https:';
  } catch {
    return false;
  }
}

let clientInstance: SupabaseClient | null = null;
if (isValidHttpUrl(rawSupabaseUrl) && rawSupabaseAnonKey && rawSupabaseAnonKey !== 'undefined') {
  try {
    clientInstance = createClient(rawSupabaseUrl, rawSupabaseAnonKey);
  } catch (err) {
    console.warn('تعذر تهيئة عميل Supabase:', err);
    clientInstance = null;
  }
} else {
  console.warn('تنبيه: متغيرات البيئة الخاصة بـ Supabase غير مضبوطة أو غير صالحة.');
}

export const supabase: SupabaseClient | null = clientInstance;
export const isSupabaseConfigured = Boolean(clientInstance);

export async function verifyAndConsumeSupabaseCode(
  inputCode: string
): Promise<{ ok: boolean; error?: string }> {
  if (!supabase) {
    return { ok: false, error: 'SUPABASE_NOT_CONFIGURED' };
  }

  const normalized = inputCode.trim().toUpperCase();
  if (!normalized) {
    return { ok: false, error: 'يرجى إدخال رمز تفعيل صالح.' };
  }

  const { data, error } = await supabase.rpc('verify_and_consume_code', {
    input_code: normalized,
  });

  if (error) {
    console.error('Supabase RPC verify_and_consume_code error:', error);
    return { ok: false, error: 'تعذر التحقق من رمز التفعيل حالياً. يرجى المحاولة لاحقاً.' };
  }

  if (data === true) {
    return { ok: true };
  }

  return {
    ok: false,
    error: 'رمز التفعيل غير صالح أو تم استخدامه مسبقاً.',
  };
}
