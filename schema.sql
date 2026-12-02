-- TOPICGENERATOR AI
-- SUPABASE DATABASE SCHEMA

-- Create topics table

CREATE TABLE IF NOT EXISTS public.topics (

    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),

    user_id UUID NOT NULL REFERENCES auth.users(id),

    generation_id UUID DEFAULT gen_random_uuid(),

    keyword TEXT NOT NULL,

    category TEXT,

    tone TEXT,

    title TEXT NOT NULL,

    description TEXT,

    keywords TEXT[],

    is_favorite BOOLEAN DEFAULT FALSE,

    history_hidden BOOLEAN DEFAULT FALSE,

    created_at TIMESTAMPTZ DEFAULT NOW()

);


-- Update existing table

ALTER TABLE public.topics
ADD COLUMN IF NOT EXISTS generation_id UUID
DEFAULT gen_random_uuid();

ALTER TABLE public.topics
ADD COLUMN IF NOT EXISTS history_hidden BOOLEAN
DEFAULT FALSE;


-- Enable Row Level Security

ALTER TABLE public.topics
ENABLE ROW LEVEL SECURITY;


-- Remove previous policy

DROP POLICY IF EXISTS
"Users manage their own topics"
ON public.topics;


-- Create secure access policy

CREATE POLICY "Users manage their own topics"

ON public.topics

FOR ALL

TO authenticated

USING (auth.uid() = user_id)

WITH CHECK (auth.uid() = user_id);


-- Database permissions

GRANT USAGE ON SCHEMA public
TO authenticated;

GRANT SELECT, INSERT, UPDATE, DELETE

ON public.topics

TO authenticated;


-- Create indexes

CREATE INDEX IF NOT EXISTS topics_user_id_idx

ON public.topics(user_id);


CREATE INDEX IF NOT EXISTS topics_generation_id_idx

ON public.topics(generation_id);


CREATE INDEX IF NOT EXISTS topics_created_at_idx

ON public.topics(created_at);


-- End of database schema