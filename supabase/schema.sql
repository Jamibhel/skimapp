-- ==============================================================================
-- SKIM SUPABASE SCHEMA & ROW LEVEL SECURITY (RLS) MIGRATION
-- Project: skimverifyer (rbjtvicrjpszwpxiqgtn)
-- Run this in your Supabase SQL Editor: https://supabase.com/dashboard/project/rbjtvicrjpszwpxiqgtn/sql
-- ==============================================================================

-- 1. Profiles Table (Linked to Supabase Auth)
CREATE TABLE IF NOT EXISTS public.profiles (
  id UUID REFERENCES auth.users ON DELETE CASCADE PRIMARY KEY,
  email TEXT,
  full_name TEXT,
  plan_tier TEXT DEFAULT 'free' CHECK (plan_tier IN ('free', 'pro', 'team')),
  monthly_reviews_count INTEGER DEFAULT 0,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL,
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL
);

ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view their own profile"
  ON public.profiles FOR SELECT
  USING (auth.uid() = id);

CREATE POLICY "Users can update their own profile"
  ON public.profiles FOR UPDATE
  USING (auth.uid() = id);

-- Trigger to automatically create profile on signup
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER AS $$
BEGIN
  INSERT INTO public.profiles (id, email, full_name)
  VALUES (new.id, new.email, new.raw_user_meta_data->>'full_name');
  RETURN new;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE PROCEDURE public.handle_new_user();


-- 2. Contract Reviews Table (User Vault)
CREATE TABLE IF NOT EXISTS public.contract_reviews (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID REFERENCES auth.users ON DELETE CASCADE NOT NULL,
  document_name TEXT,
  document_type TEXT,
  parties TEXT,
  summary TEXT,
  flags JSONB DEFAULT '[]'::jsonb,
  key_points JSONB DEFAULT '[]'::jsonb,
  actionable_checklist JSONB DEFAULT '[]'::jsonb,
  raw_text TEXT,
  role_lens TEXT DEFAULT 'neutral',
  created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL
);

ALTER TABLE public.contract_reviews ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can select own contract reviews"
  ON public.contract_reviews FOR SELECT
  USING (auth.uid() = user_id);

CREATE POLICY "Users can insert own contract reviews"
  ON public.contract_reviews FOR INSERT
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can delete own contract reviews"
  ON public.contract_reviews FOR DELETE
  USING (auth.uid() = user_id);


-- 3. Contract Comparisons Table (Redline Vault)
CREATE TABLE IF NOT EXISTS public.contract_comparisons (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID REFERENCES auth.users ON DELETE CASCADE NOT NULL,
  draft_a_name TEXT,
  draft_b_name TEXT,
  change_summary TEXT,
  risk_shift TEXT,
  risk_shift_explanation TEXT,
  comparison_data JSONB NOT NULL,
  role_lens TEXT DEFAULT 'neutral',
  created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL
);

ALTER TABLE public.contract_comparisons ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can select own contract comparisons"
  ON public.contract_comparisons FOR SELECT
  USING (auth.uid() = user_id);

CREATE POLICY "Users can insert own contract comparisons"
  ON public.contract_comparisons FOR INSERT
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can delete own contract comparisons"
  ON public.contract_comparisons FOR DELETE
  USING (auth.uid() = user_id);