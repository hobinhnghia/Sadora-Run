
import { createClient } from '@supabase/supabase-js';

const supabaseUrl = 'https://spdhwwhmjotvxhndjuax.supabase.co';
const supabaseAnonKey = 'sb_publishable_9eZcWVvKtrQmuK2-0NaVxw_q_MP1mYF';

export const supabase = createClient(supabaseUrl, supabaseAnonKey);

/**
 * DATABASE STRUCTURE (SQL for Reference):
 * 
 * -- Create users table
 * create table public.users (
 *   id uuid references auth.users not null primary key,
 *   name text,
 *   avatar_url text,
 *   target_km float4 default 0,
 *   team text,
 *   created_at timestamptz default now()
 * );
 * 
 * -- Create runs table
 * create table public.runs (
 *   id uuid default gen_random_uuid() primary key,
 *   user_id uuid references public.users not null,
 *   run_date date not null default current_date,
 *   distance_km float4 not null,
 *   pace text,
 *   created_at timestamptz default now()
 * );
 */
