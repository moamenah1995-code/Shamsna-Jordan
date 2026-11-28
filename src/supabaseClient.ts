import { createClient, type SupabaseClient } from '@supabase/supabase-js';

const supabaseUrl = (import.meta.env.VITE_SUPABASE_URL as string | undefined)?.trim() || '';
const supabaseAnonKey = (import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined)?.trim() || '';

export const isSupabaseConfigured = Boolean(supabaseUrl && supabaseAnonKey);

if (!isSupabaseConfigured) {
  console.warn('تنبيه: متغيرات البيئة الخاصة بـ Supabase غير مضبوطة.');
}

export const supabase: SupabaseClient | null = isSupabaseConfigured
  ? createClient(supabaseUrl, supabaseAnonKey)
  : null;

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
