import { createClient } from '@supabase/supabase-js';

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL || 'https://lrvvtpjnjbfebughhkcp.supabase.co';
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY || 'sb_publishable_91O5tNUHydU6_EjeNjCQjQ_rZategM1';

export const supabase = createClient(supabaseUrl, supabaseAnonKey);
