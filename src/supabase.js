import { createClient } from '@supabase/supabase-js';

// Public project URL and publishable key. Never put a sb_secret/service_role key here.
export const supabase = createClient(
  'https://wrpatthzrqckcrdhdllr.supabase.co',
  'sb_publishable_LJX4hBLTKY87dnFPi1GjPw_EIsDs1G6'
);
