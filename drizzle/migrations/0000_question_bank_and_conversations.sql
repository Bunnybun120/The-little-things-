CREATE TYPE public.app_role AS ENUM ('admin','user');
CREATE TABLE public.user_roles (id uuid PRIMARY KEY DEFAULT gen_random_uuid(), user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE, role public.app_role NOT NULL, UNIQUE(user_id,role));
GRANT SELECT ON public.user_roles TO authenticated; GRANT ALL ON public.user_roles TO service_role;
ALTER TABLE public.user_roles ENABLE ROW LEVEL SECURITY;
CREATE POLICY "read own roles" ON public.user_roles FOR SELECT TO authenticated USING (user_id = (select auth.uid()));
CREATE OR REPLACE FUNCTION public.has_role(_user_id uuid, _role public.app_role) RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$ select exists (select 1 from public.user_roles where user_id=_user_id and role=_role) $$;
REVOKE EXECUTE ON FUNCTION public.has_role(uuid, public.app_role) FROM public, anon;
GRANT EXECUTE ON FUNCTION public.has_role(uuid, public.app_role) TO authenticated, service_role;

CREATE SCHEMA IF NOT EXISTS private;
REVOKE ALL ON SCHEMA private FROM public, anon, authenticated;
CREATE TABLE private.owner_emails (email text PRIMARY KEY);

CREATE TABLE public.chapters (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  app text NOT NULL CHECK (app IN ('romantic','friendship','jar')),
  position integer NOT NULL DEFAULT 0,
  number integer,
  title text NOT NULL,
  description text NOT NULL DEFAULT '',
  intro text NOT NULL DEFAULT '',
  is_nosy boolean NOT NULL DEFAULT false,
  hidden boolean NOT NULL DEFAULT false,
  follow_up_prompts text[] NOT NULL DEFAULT '{}',
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX chapters_app_pos_idx ON public.chapters(app, position);

CREATE TABLE public.questions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  chapter_id uuid NOT NULL REFERENCES public.chapters(id) ON DELETE CASCADE,
  position integer NOT NULL DEFAULT 0,
  text text NOT NULL,
  original_text text,
  subsection text,
  source_number integer,
  qtype text NOT NULL DEFAULT 'long',
  options jsonb NOT NULL DEFAULT '[]',
  required boolean NOT NULL DEFAULT false,
  sensitive boolean NOT NULL DEFAULT false,
  hidden boolean NOT NULL DEFAULT false,
  archived_at timestamptz,
  tags text[] NOT NULL DEFAULT '{}',
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX questions_chapter_pos_idx ON public.questions(chapter_id, position);

CREATE TABLE public.reply_drafts (
  question_id uuid PRIMARY KEY REFERENCES public.questions(id) ON DELETE CASCADE,
  body text NOT NULL DEFAULT '',
  reveal_mode text NOT NULL DEFAULT 'default',
  follow_up_prompt text NOT NULL DEFAULT '',
  updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE public.published_replies (
  question_id uuid PRIMARY KEY REFERENCES public.questions(id) ON DELETE CASCADE,
  body text NOT NULL,
  reveal_mode text NOT NULL DEFAULT 'default',
  follow_up_prompt text NOT NULL DEFAULT '',
  published_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE public.interstitials (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  body text NOT NULL,
  app text,
  chapter_id uuid REFERENCES public.chapters(id) ON DELETE CASCADE,
  trigger_type text NOT NULL DEFAULT 'random',
  question_id uuid REFERENCES public.questions(id) ON DELETE CASCADE,
  every_n integer,
  position integer NOT NULL DEFAULT 0,
  published boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX interstitials_chapter_idx ON public.interstitials(chapter_id);
CREATE INDEX interstitials_question_idx ON public.interstitials(question_id);

CREATE TABLE public.site_settings (key text PRIMARY KEY, value jsonb NOT NULL, updated_at timestamptz NOT NULL DEFAULT now());

CREATE TABLE public.respondents (
  user_id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  email text,
  display_name text NOT NULL DEFAULT '',
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE public.answers (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES public.respondents(user_id) ON DELETE CASCADE,
  question_id uuid NOT NULL REFERENCES public.questions(id) ON DELETE CASCADE,
  answer text NOT NULL DEFAULT '',
  follow_up text NOT NULL DEFAULT '',
  status text NOT NULL DEFAULT 'answered',
  is_private boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE(user_id, question_id)
);
CREATE INDEX answers_question_idx ON public.answers(question_id);

GRANT SELECT ON public.chapters, public.questions, public.published_replies, public.interstitials, public.site_settings TO anon;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.chapters, public.questions, public.reply_drafts, public.published_replies, public.interstitials, public.site_settings, public.respondents, public.answers TO authenticated;
GRANT ALL ON public.chapters, public.questions, public.reply_drafts, public.published_replies, public.interstitials, public.site_settings, public.respondents, public.answers TO service_role;

ALTER TABLE public.chapters ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.questions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.reply_drafts ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.published_replies ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.interstitials ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.site_settings ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.respondents ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.answers ENABLE ROW LEVEL SECURITY;

-- chapters
CREATE POLICY "anon read visible chapters" ON public.chapters FOR SELECT TO anon USING (NOT hidden);
CREATE POLICY "auth read chapters" ON public.chapters FOR SELECT TO authenticated USING (NOT hidden OR (select public.has_role((select auth.uid()),'admin')));
CREATE POLICY "admin insert chapters" ON public.chapters FOR INSERT TO authenticated WITH CHECK ((select public.has_role((select auth.uid()),'admin')));
CREATE POLICY "admin update chapters" ON public.chapters FOR UPDATE TO authenticated USING ((select public.has_role((select auth.uid()),'admin')));
CREATE POLICY "admin delete chapters" ON public.chapters FOR DELETE TO authenticated USING ((select public.has_role((select auth.uid()),'admin')));
-- questions
CREATE POLICY "anon read visible questions" ON public.questions FOR SELECT TO anon USING (NOT hidden AND archived_at IS NULL);
CREATE POLICY "auth read questions" ON public.questions FOR SELECT TO authenticated USING ((NOT hidden AND archived_at IS NULL) OR (select public.has_role((select auth.uid()),'admin')));
CREATE POLICY "admin insert questions" ON public.questions FOR INSERT TO authenticated WITH CHECK ((select public.has_role((select auth.uid()),'admin')));
CREATE POLICY "admin update questions" ON public.questions FOR UPDATE TO authenticated USING ((select public.has_role((select auth.uid()),'admin')));
CREATE POLICY "admin delete questions" ON public.questions FOR DELETE TO authenticated USING ((select public.has_role((select auth.uid()),'admin')));
-- drafts: admin only
CREATE POLICY "admin read drafts" ON public.reply_drafts FOR SELECT TO authenticated USING ((select public.has_role((select auth.uid()),'admin')));
CREATE POLICY "admin insert drafts" ON public.reply_drafts FOR INSERT TO authenticated WITH CHECK ((select public.has_role((select auth.uid()),'admin')));
CREATE POLICY "admin update drafts" ON public.reply_drafts FOR UPDATE TO authenticated USING ((select public.has_role((select auth.uid()),'admin')));
CREATE POLICY "admin delete drafts" ON public.reply_drafts FOR DELETE TO authenticated USING ((select public.has_role((select auth.uid()),'admin')));
-- published replies
CREATE POLICY "anon read published" ON public.published_replies FOR SELECT TO anon USING (true);
CREATE POLICY "auth read published" ON public.published_replies FOR SELECT TO authenticated USING (true);
CREATE POLICY "admin insert published" ON public.published_replies FOR INSERT TO authenticated WITH CHECK ((select public.has_role((select auth.uid()),'admin')));
CREATE POLICY "admin update published" ON public.published_replies FOR UPDATE TO authenticated USING ((select public.has_role((select auth.uid()),'admin')));
CREATE POLICY "admin delete published" ON public.published_replies FOR DELETE TO authenticated USING ((select public.has_role((select auth.uid()),'admin')));
-- interstitials
CREATE POLICY "anon read published interstitials" ON public.interstitials FOR SELECT TO anon USING (published);
CREATE POLICY "auth read interstitials" ON public.interstitials FOR SELECT TO authenticated USING (published OR (select public.has_role((select auth.uid()),'admin')));
CREATE POLICY "admin insert interstitials" ON public.interstitials FOR INSERT TO authenticated WITH CHECK ((select public.has_role((select auth.uid()),'admin')));
CREATE POLICY "admin update interstitials" ON public.interstitials FOR UPDATE TO authenticated USING ((select public.has_role((select auth.uid()),'admin')));
CREATE POLICY "admin delete interstitials" ON public.interstitials FOR DELETE TO authenticated USING ((select public.has_role((select auth.uid()),'admin')));
-- settings
CREATE POLICY "anon read settings" ON public.site_settings FOR SELECT TO anon USING (true);
CREATE POLICY "auth read settings" ON public.site_settings FOR SELECT TO authenticated USING (true);
CREATE POLICY "admin insert settings" ON public.site_settings FOR INSERT TO authenticated WITH CHECK ((select public.has_role((select auth.uid()),'admin')));
CREATE POLICY "admin update settings" ON public.site_settings FOR UPDATE TO authenticated USING ((select public.has_role((select auth.uid()),'admin')));
-- respondents
CREATE POLICY "read own or admin respondents" ON public.respondents FOR SELECT TO authenticated USING (user_id = (select auth.uid()) OR (select public.has_role((select auth.uid()),'admin')));
CREATE POLICY "insert own respondent" ON public.respondents FOR INSERT TO authenticated WITH CHECK (user_id = (select auth.uid()));
CREATE POLICY "update own respondent" ON public.respondents FOR UPDATE TO authenticated USING (user_id = (select auth.uid()));
CREATE POLICY "delete own or admin respondent" ON public.respondents FOR DELETE TO authenticated USING (user_id = (select auth.uid()) OR (select public.has_role((select auth.uid()),'admin')));
-- answers
CREATE POLICY "read own or admin answers" ON public.answers FOR SELECT TO authenticated USING (user_id = (select auth.uid()) OR (select public.has_role((select auth.uid()),'admin')));
CREATE POLICY "insert own answers" ON public.answers FOR INSERT TO authenticated WITH CHECK (user_id = (select auth.uid()));
CREATE POLICY "update own answers" ON public.answers FOR UPDATE TO authenticated USING (user_id = (select auth.uid()));
CREATE POLICY "delete own or admin answers" ON public.answers FOR DELETE TO authenticated USING (user_id = (select auth.uid()) OR (select public.has_role((select auth.uid()),'admin')));

CREATE OR REPLACE FUNCTION public.handle_new_user() RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public, private AS $$
BEGIN
  INSERT INTO public.respondents(user_id, email) VALUES (NEW.id, NEW.email) ON CONFLICT DO NOTHING;
  IF EXISTS (SELECT 1 FROM private.owner_emails WHERE lower(email) = lower(NEW.email)) THEN
    INSERT INTO public.user_roles(user_id, role) VALUES (NEW.id, 'admin') ON CONFLICT DO NOTHING;
  END IF;
  RETURN NEW;
END $$;
REVOKE EXECUTE ON FUNCTION public.handle_new_user() FROM public, anon, authenticated;
CREATE TRIGGER on_auth_user_created AFTER INSERT ON auth.users FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

INSERT INTO public.site_settings(key,value) VALUES
('disclaimer', to_jsonb($d$A VERY IMPORTANT DISCLAIMER ♡

Before you begin, I need you to understand something.

I went through HELL AND BACK answering all these damn questions.

Hundreds of questions. Hundreds of answers. So many thoughts. So much typing. Several moments where I genuinely questioned my life choices.

I personally sat down and answered these questions so that you could have an actual conversation with me while going through this application.

So PLEASE appreciate the effort. Take your time. Give me genuine answers. And for the love of everything, don’t make me regret putting myself through all that.

LMAOOOO.

Sincerely,

The person who had to answer all these damn questions first. ♡$d$::text)),
('missing_reply', to_jsonb($d$I haven't written my side of this one yet. Give me a moment — I'm still recovering from answering the other few hundred. ♡$d$::text)),
('reveal', '{"mode":"typing","charDelayMs":22,"indicatorMs":1200}'::jsonb),
('nosy_mode', '{"romantic":true,"friendship":true}'::jsonb),
('apps', $j${"romantic":{"title":"So… You Have a Crush on Me?","intro":"A little curiosity, a little honesty, and hopefully a few answers that make us smile."},"friendship":{"title":"You Seem Lovely. Shall We Be Friends?","intro":"A relaxed little getting-to-know-you conversation for a potential new friend. The best friendships start with being yourself."}}$j$::jsonb);

INSERT INTO public.interstitials(body, trigger_type, every_n, position, published) VALUES
($i$You’re making progress! Meanwhile, I have already fought for my life answering the other side of this conversation.$i$,'random',7,0,true),
($i$Congratulations! Another question conquered. Only a few more existential crises to go.$i$,'random',7,1,true),
($i$Please remember that I answered this question too. We are suffering together.$i$,'random',7,2,true),
($i$Look at us, communicating like emotionally functional adults. How lovely.$i$,'random',7,3,true),
($i$You have officially made it further than some people make it through a terms-and-conditions page.$i$,'random',7,4,true);
INSERT INTO public.chapters(id,app,position,number,title,description,is_nosy) VALUES ('ef223096-beb1-4ab0-b687-82f72c02e09d','romantic',0,1,$q$The Face Behind the Application$q$,$q$Identity, age, appearance, and the basics.$q$,false);
INSERT INTO public.questions(chapter_id,position,text,original_text,subsection,source_number) VALUES
('ef223096-beb1-4ab0-b687-82f72c02e09d',0,$q$What’s your full name?$q$,$q$What’s your full name?$q$,NULL,1),
('ef223096-beb1-4ab0-b687-82f72c02e09d',1,$q$What do you actually like being called?$q$,$q$What do you actually like being called?$q$,NULL,2),
('ef223096-beb1-4ab0-b687-82f72c02e09d',2,$q$Do you have any nicknames?$q$,$q$Do you have any nicknames?$q$,NULL,3),
('ef223096-beb1-4ab0-b687-82f72c02e09d',3,$q$How old are you?$q$,$q$How old are you?$q$,NULL,4),
('ef223096-beb1-4ab0-b687-82f72c02e09d',4,$q$When is your birthday?$q$,$q$When is your birthday?$q$,NULL,5),
('ef223096-beb1-4ab0-b687-82f72c02e09d',5,$q$What’s your zodiac sign, if you know it?$q$,$q$What’s your zodiac sign, if you know it?$q$,NULL,6),
('ef223096-beb1-4ab0-b687-82f72c02e09d',6,$q$Where are you from?$q$,$q$Where are you from?$q$,NULL,7),
('ef223096-beb1-4ab0-b687-82f72c02e09d',7,$q$Where do you currently live? You can keep this general.$q$,$q$Where do you currently live? You can keep this general.$q$,NULL,8),
('ef223096-beb1-4ab0-b687-82f72c02e09d',8,$q$How tall are you?$q$,$q$How tall are you?$q$,NULL,9),
('ef223096-beb1-4ab0-b687-82f72c02e09d',9,$q$How would you describe your body type?$q$,$q$How would you describe your body type?$q$,NULL,10),
('ef223096-beb1-4ab0-b687-82f72c02e09d',10,$q$How would you describe your overall appearance?$q$,$q$How would you describe your overall appearance?$q$,NULL,11),
('ef223096-beb1-4ab0-b687-82f72c02e09d',11,$q$What colour are your eyes?$q$,$q$What colour are your eyes?$q$,NULL,12),
('ef223096-beb1-4ab0-b687-82f72c02e09d',12,$q$What’s your natural hair colour?$q$,$q$What’s your natural hair colour?$q$,NULL,13),
('ef223096-beb1-4ab0-b687-82f72c02e09d',13,$q$Do you currently have a different hair colour or hairstyle?$q$,$q$Do you currently have a different hair colour or hairstyle?$q$,NULL,14),
('ef223096-beb1-4ab0-b687-82f72c02e09d',14,$q$Do you have tattoos or piercings?$q$,$q$Do you have tattoos or piercings?$q$,NULL,15),
('ef223096-beb1-4ab0-b687-82f72c02e09d',15,$q$Do you have any distinguishing features you’d like me to know about?$q$,$q$Do you have any distinguishing features you’d like me to know about?$q$,NULL,16),
('ef223096-beb1-4ab0-b687-82f72c02e09d',16,$q$How would you describe your personal style?$q$,$q$How would you describe your personal style?$q$,NULL,17),
('ef223096-beb1-4ab0-b687-82f72c02e09d',17,$q$Are you someone who enjoys dressing up, dressing comfortably, or both?$q$,$q$Are you someone who enjoys dressing up, dressing comfortably, or both?$q$,NULL,18),
('ef223096-beb1-4ab0-b687-82f72c02e09d',18,$q$What’s something about your appearance you particularly like?$q$,$q$What’s something about your appearance you particularly like?$q$,NULL,19),
('ef223096-beb1-4ab0-b687-82f72c02e09d',19,$q$What’s something people tend to notice about you first?$q$,$q$What’s something people tend to notice about you first?$q$,NULL,20),
('ef223096-beb1-4ab0-b687-82f72c02e09d',20,$q$Do you feel that your personality matches the impression your appearance gives?$q$,$q$Do you feel that your personality matches the impression your appearance gives?$q$,NULL,21),
('ef223096-beb1-4ab0-b687-82f72c02e09d',21,$q$Are you comfortable sharing a recent photograph?$q$,$q$Are you comfortable sharing a recent photograph?$q$,NULL,22),
('ef223096-beb1-4ab0-b687-82f72c02e09d',22,$q$What’s something photographs never quite capture about you?$q$,$q$What’s something photographs never quite capture about you?$q$,NULL,23),
('ef223096-beb1-4ab0-b687-82f72c02e09d',23,$q$Do you have any appearance-related preferences you’d want a potential partner to know?$q$,$q$Do you have any appearance-related preferences you’d want a potential partner to know?$q$,NULL,24),
('ef223096-beb1-4ab0-b687-82f72c02e09d',24,$q$Is there anything else about your appearance or identity you’d like to share?$q$,$q$Is there anything else about your appearance or identity you’d like to share?$q$,NULL,25);
INSERT INTO public.chapters(id,app,position,number,title,description,is_nosy) VALUES ('3f3c36d6-514e-4a60-ac0b-fb45a1deb4fd','romantic',1,2,$q$So, Who Exactly Are You?$q$,$q$Personality, everyday life, habits, and individuality.$q$,false);
INSERT INTO public.questions(chapter_id,position,text,original_text,subsection,source_number) VALUES
('3f3c36d6-514e-4a60-ac0b-fb45a1deb4fd',0,$q$How would you describe yourself to someone who genuinely wanted to know you?$q$,$q$How would you describe yourself to someone who genuinely wanted to know you?$q$,NULL,1),
('3f3c36d6-514e-4a60-ac0b-fb45a1deb4fd',1,$q$What are three words your friends would use to describe you?$q$,$q$What are three words your friends would use to describe you?$q$,NULL,2),
('3f3c36d6-514e-4a60-ac0b-fb45a1deb4fd',2,$q$What are three words you’d use to describe yourself?$q$,$q$What are three words you’d use to describe yourself?$q$,NULL,3),
('3f3c36d6-514e-4a60-ac0b-fb45a1deb4fd',3,$q$Are you introverted, extroverted, or somewhere in between?$q$,$q$Are you introverted, extroverted, or somewhere in between?$q$,NULL,4),
('3f3c36d6-514e-4a60-ac0b-fb45a1deb4fd',4,$q$Are you more of a planner or a spontaneous person?$q$,$q$Are you more of a planner or a spontaneous person?$q$,NULL,5),
('3f3c36d6-514e-4a60-ac0b-fb45a1deb4fd',5,$q$What’s your sense of humour like?$q$,$q$What’s your sense of humour like?$q$,NULL,6),
('3f3c36d6-514e-4a60-ac0b-fb45a1deb4fd',6,$q$What’s something you’re unusually passionate about?$q$,$q$What’s something you’re unusually passionate about?$q$,NULL,7),
('3f3c36d6-514e-4a60-ac0b-fb45a1deb4fd',7,$q$What’s something people misunderstand about you?$q$,$q$What’s something people misunderstand about you?$q$,NULL,8),
('3f3c36d6-514e-4a60-ac0b-fb45a1deb4fd',8,$q$What’s a habit you have that you probably don’t even notice?$q$,$q$What’s a habit you have that you probably don’t even notice?$q$,NULL,9),
('3f3c36d6-514e-4a60-ac0b-fb45a1deb4fd',9,$q$What’s your most noticeable personality trait?$q$,$q$What’s your most noticeable personality trait?$q$,NULL,10),
('3f3c36d6-514e-4a60-ac0b-fb45a1deb4fd',10,$q$What’s something you’re secretly very particular about?$q$,$q$What’s something you’re secretly very particular about?$q$,NULL,11),
('3f3c36d6-514e-4a60-ac0b-fb45a1deb4fd',11,$q$What’s something you’re proud of?$q$,$q$What’s something you’re proud of?$q$,NULL,12),
('3f3c36d6-514e-4a60-ac0b-fb45a1deb4fd',12,$q$What’s something you’re still working on?$q$,$q$What’s something you’re still working on?$q$,NULL,13),
('3f3c36d6-514e-4a60-ac0b-fb45a1deb4fd',13,$q$What does an ordinary weekday look like for you?$q$,$q$What does an ordinary weekday look like for you?$q$,NULL,14),
('3f3c36d6-514e-4a60-ac0b-fb45a1deb4fd',14,$q$What does your ideal weekend look like?$q$,$q$What does your ideal weekend look like?$q$,NULL,15),
('3f3c36d6-514e-4a60-ac0b-fb45a1deb4fd',15,$q$Are you a morning person or a night owl?$q$,$q$Are you a morning person or a night owl?$q$,NULL,16),
('3f3c36d6-514e-4a60-ac0b-fb45a1deb4fd',16,$q$How do you usually spend time alone?$q$,$q$How do you usually spend time alone?$q$,NULL,17),
('3f3c36d6-514e-4a60-ac0b-fb45a1deb4fd',17,$q$What makes you feel most like yourself?$q$,$q$What makes you feel most like yourself?$q$,NULL,18),
('3f3c36d6-514e-4a60-ac0b-fb45a1deb4fd',18,$q$What’s something you could talk about for hours?$q$,$q$What’s something you could talk about for hours?$q$,NULL,19),
('3f3c36d6-514e-4a60-ac0b-fb45a1deb4fd',19,$q$What’s something you’d like me to understand about you?$q$,$q$What’s something you’d like me to understand about you?$q$,NULL,20);
INSERT INTO public.chapters(id,app,position,number,title,description,is_nosy) VALUES ('85370b5d-8932-431a-ac1b-c37f448693e4','romantic',2,3,$q$The Attraction Investigation$q$,$q$What catches their attention, preferences, chemistry, and romantic interest.$q$,false);
INSERT INTO public.questions(chapter_id,position,text,original_text,subsection,source_number) VALUES
('85370b5d-8932-431a-ac1b-c37f448693e4',0,$q$What initially made you interested in me?$q$,$q$What initially made you interested in me?$q$,NULL,1),
('85370b5d-8932-431a-ac1b-c37f448693e4',1,$q$What was the first thing you noticed about me?$q$,$q$What was the first thing you noticed about me?$q$,NULL,2),
('85370b5d-8932-431a-ac1b-c37f448693e4',2,$q$Was there a particular moment that made you curious about me?$q$,$q$Was there a particular moment that made you curious about me?$q$,NULL,3),
('85370b5d-8932-431a-ac1b-c37f448693e4',3,$q$What’s your favourite thing about my personality so far?$q$,$q$What’s your favourite thing about my personality so far?$q$,NULL,4),
('85370b5d-8932-431a-ac1b-c37f448693e4',4,$q$What’s something about me you’d like to know more about?$q$,$q$What’s something about me you’d like to know more about?$q$,NULL,5),
('85370b5d-8932-431a-ac1b-c37f448693e4',5,$q$What physical features do you tend to find attractive?$q$,$q$What physical features do you tend to find attractive?$q$,NULL,6),
('85370b5d-8932-431a-ac1b-c37f448693e4',6,$q$What personality traits attract you?$q$,$q$What personality traits attract you?$q$,NULL,7),
('85370b5d-8932-431a-ac1b-c37f448693e4',7,$q$Do you have a particular type?$q$,$q$Do you have a particular type?$q$,NULL,8),
('85370b5d-8932-431a-ac1b-c37f448693e4',8,$q$Do you usually fall for people who are similar to you or different?$q$,$q$Do you usually fall for people who are similar to you or different?$q$,NULL,9),
('85370b5d-8932-431a-ac1b-c37f448693e4',9,$q$How important is physical attraction in a relationship?$q$,$q$How important is physical attraction in a relationship?$q$,NULL,10),
('85370b5d-8932-431a-ac1b-c37f448693e4',10,$q$How important is emotional chemistry?$q$,$q$How important is emotional chemistry?$q$,NULL,11),
('85370b5d-8932-431a-ac1b-c37f448693e4',11,$q$What makes someone stand out to you?$q$,$q$What makes someone stand out to you?$q$,NULL,12),
('85370b5d-8932-431a-ac1b-c37f448693e4',12,$q$What’s an unexpected quality you find attractive?$q$,$q$What’s an unexpected quality you find attractive?$q$,NULL,13),
('85370b5d-8932-431a-ac1b-c37f448693e4',13,$q$What’s an immediate turn-off?$q$,$q$What’s an immediate turn-off?$q$,NULL,14),
('85370b5d-8932-431a-ac1b-c37f448693e4',14,$q$What’s your biggest romantic weakness?$q$,$q$What’s your biggest romantic weakness?$q$,NULL,15),
('85370b5d-8932-431a-ac1b-c37f448693e4',15,$q$Do you prefer being pursued, doing the pursuing, or a mutual effort?$q$,$q$Do you prefer being pursued, doing the pursuing, or a mutual effort?$q$,NULL,16),
('85370b5d-8932-431a-ac1b-c37f448693e4',16,$q$How do you behave when you have a crush?$q$,$q$How do you behave when you have a crush?$q$,NULL,17),
('85370b5d-8932-431a-ac1b-c37f448693e4',17,$q$Are you obvious when you like someone?$q$,$q$Are you obvious when you like someone?$q$,NULL,18),
('85370b5d-8932-431a-ac1b-c37f448693e4',18,$q$What makes you feel genuinely wanted?$q$,$q$What makes you feel genuinely wanted?$q$,NULL,19),
('85370b5d-8932-431a-ac1b-c37f448693e4',19,$q$What would make you want to take things further with me?$q$,$q$What would make you want to take things further with me?$q$,NULL,20);
INSERT INTO public.chapters(id,app,position,number,title,description,is_nosy) VALUES ('4956cd3f-7dd0-4f17-b584-420b249cb998','romantic',3,4,$q$The Love Language Laboratory$q$,$q$Affection, attention, reassurance, and intimacy.$q$,false);
INSERT INTO public.questions(chapter_id,position,text,original_text,subsection,source_number) VALUES
('4956cd3f-7dd0-4f17-b584-420b249cb998',0,$q$What’s your primary love language?$q$,$q$What’s your primary love language?$q$,NULL,1),
('4956cd3f-7dd0-4f17-b584-420b249cb998',1,$q$What’s your secondary love language?$q$,$q$What’s your secondary love language?$q$,NULL,2),
('4956cd3f-7dd0-4f17-b584-420b249cb998',2,$q$How do you naturally express affection?$q$,$q$How do you naturally express affection?$q$,NULL,3),
('4956cd3f-7dd0-4f17-b584-420b249cb998',3,$q$How do you prefer to receive affection?$q$,$q$How do you prefer to receive affection?$q$,NULL,4),
('4956cd3f-7dd0-4f17-b584-420b249cb998',4,$q$Are you physically affectionate?$q$,$q$Are you physically affectionate?$q$,NULL,5),
('4956cd3f-7dd0-4f17-b584-420b249cb998',5,$q$Are you a cuddler?$q$,$q$Are you a cuddler?$q$,NULL,6),
('4956cd3f-7dd0-4f17-b584-420b249cb998',6,$q$Do you enjoy holding hands in public?$q$,$q$Do you enjoy holding hands in public?$q$,NULL,7),
('4956cd3f-7dd0-4f17-b584-420b249cb998',7,$q$How do you feel about public displays of affection?$q$,$q$How do you feel about public displays of affection?$q$,NULL,8),
('4956cd3f-7dd0-4f17-b584-420b249cb998',8,$q$Do you enjoy frequent compliments?$q$,$q$Do you enjoy frequent compliments?$q$,NULL,9),
('4956cd3f-7dd0-4f17-b584-420b249cb998',9,$q$How important is verbal reassurance?$q$,$q$How important is verbal reassurance?$q$,NULL,10),
('4956cd3f-7dd0-4f17-b584-420b249cb998',10,$q$Do you like good morning and goodnight messages?$q$,$q$Do you like good morning and goodnight messages?$q$,NULL,11),
('4956cd3f-7dd0-4f17-b584-420b249cb998',11,$q$How often do you like communicating throughout the day?$q$,$q$How often do you like communicating throughout the day?$q$,NULL,12),
('4956cd3f-7dd0-4f17-b584-420b249cb998',12,$q$Do you prefer spontaneous calls or planned conversations?$q$,$q$Do you prefer spontaneous calls or planned conversations?$q$,NULL,13),
('4956cd3f-7dd0-4f17-b584-420b249cb998',13,$q$Do you enjoy receiving thoughtful gifts?$q$,$q$Do you enjoy receiving thoughtful gifts?$q$,NULL,14),
('4956cd3f-7dd0-4f17-b584-420b249cb998',14,$q$What’s a small gesture that makes you feel loved?$q$,$q$What’s a small gesture that makes you feel loved?$q$,NULL,15),
('4956cd3f-7dd0-4f17-b584-420b249cb998',15,$q$What’s something that makes you feel neglected?$q$,$q$What’s something that makes you feel neglected?$q$,NULL,16),
('4956cd3f-7dd0-4f17-b584-420b249cb998',16,$q$How do you prefer to be comforted?$q$,$q$How do you prefer to be comforted?$q$,NULL,17),
('4956cd3f-7dd0-4f17-b584-420b249cb998',17,$q$Do you enjoy romantic surprises?$q$,$q$Do you enjoy romantic surprises?$q$,NULL,18),
('4956cd3f-7dd0-4f17-b584-420b249cb998',18,$q$Are you naturally romantic, secretly romantic, or not particularly romantic?$q$,$q$Are you naturally romantic, secretly romantic, or not particularly romantic?$q$,NULL,19),
('4956cd3f-7dd0-4f17-b584-420b249cb998',19,$q$What does feeling cherished look like to you?$q$,$q$What does feeling cherished look like to you?$q$,NULL,20),
('4956cd3f-7dd0-4f17-b584-420b249cb998',20,$q$How much personal space do you need in a relationship?$q$,$q$How much personal space do you need in a relationship?$q$,NULL,21),
('4956cd3f-7dd0-4f17-b584-420b249cb998',21,$q$How do you balance independence and togetherness?$q$,$q$How do you balance independence and togetherness?$q$,NULL,22),
('4956cd3f-7dd0-4f17-b584-420b249cb998',22,$q$What’s your favourite way to spend quality time with someone?$q$,$q$What’s your favourite way to spend quality time with someone?$q$,NULL,23),
('4956cd3f-7dd0-4f17-b584-420b249cb998',23,$q$What kind of affection makes you feel safest?$q$,$q$What kind of affection makes you feel safest?$q$,NULL,24),
('4956cd3f-7dd0-4f17-b584-420b249cb998',24,$q$What’s something you wish a partner understood about your affection needs?$q$,$q$What’s something you wish a partner understood about your affection needs?$q$,NULL,25);
INSERT INTO public.chapters(id,app,position,number,title,description,is_nosy) VALUES ('4cb87e9a-b00b-4107-a392-7d596dcfdfed','romantic',4,5,$q$The Dating History Confessional$q$,$q$Dating experience, habits, romantic expectations, and patterns.$q$,false);
INSERT INTO public.questions(chapter_id,position,text,original_text,subsection,source_number) VALUES
('4cb87e9a-b00b-4107-a392-7d596dcfdfed',0,$q$How many serious relationships have you had?$q$,$q$How many serious relationships have you had?$q$,NULL,1),
('4cb87e9a-b00b-4107-a392-7d596dcfdfed',1,$q$How many people have you dated?$q$,$q$How many people have you dated?$q$,NULL,2),
('4cb87e9a-b00b-4107-a392-7d596dcfdfed',2,$q$When was your first relationship?$q$,$q$When was your first relationship?$q$,NULL,3),
('4cb87e9a-b00b-4107-a392-7d596dcfdfed',3,$q$When was your most recent relationship?$q$,$q$When was your most recent relationship?$q$,NULL,4),
('4cb87e9a-b00b-4107-a392-7d596dcfdfed',4,$q$How long did your longest relationship last?$q$,$q$How long did your longest relationship last?$q$,NULL,5),
('4cb87e9a-b00b-4107-a392-7d596dcfdfed',5,$q$What’s the longest you’ve been single?$q$,$q$What’s the longest you’ve been single?$q$,NULL,6),
('4cb87e9a-b00b-4107-a392-7d596dcfdfed',6,$q$Do you usually date casually or with the intention of finding a relationship?$q$,$q$Do you usually date casually or with the intention of finding a relationship?$q$,NULL,7),
('4cb87e9a-b00b-4107-a392-7d596dcfdfed',7,$q$Do you tend to fall quickly or take your time?$q$,$q$Do you tend to fall quickly or take your time?$q$,NULL,8),
('4cb87e9a-b00b-4107-a392-7d596dcfdfed',8,$q$Have you ever had a crush on someone for years?$q$,$q$Have you ever had a crush on someone for years?$q$,NULL,9),
('4cb87e9a-b00b-4107-a392-7d596dcfdfed',9,$q$Have you ever fallen for a close friend?$q$,$q$Have you ever fallen for a close friend?$q$,NULL,10),
('4cb87e9a-b00b-4107-a392-7d596dcfdfed',10,$q$Have you ever been in a long-distance relationship?$q$,$q$Have you ever been in a long-distance relationship?$q$,NULL,11),
('4cb87e9a-b00b-4107-a392-7d596dcfdfed',11,$q$Have you ever had an online-only relationship?$q$,$q$Have you ever had an online-only relationship?$q$,NULL,12),
('4cb87e9a-b00b-4107-a392-7d596dcfdfed',12,$q$Have you ever been in a relationship that other people didn’t know about?$q$,$q$Have you ever been in a relationship that other people didn’t know about?$q$,NULL,13),
('4cb87e9a-b00b-4107-a392-7d596dcfdfed',13,$q$Have you ever been someone’s secret?$q$,$q$Have you ever been someone’s secret?$q$,NULL,14),
('4cb87e9a-b00b-4107-a392-7d596dcfdfed',14,$q$Have you ever been someone’s rebound?$q$,$q$Have you ever been someone’s rebound?$q$,NULL,15),
('4cb87e9a-b00b-4107-a392-7d596dcfdfed',15,$q$Have you ever rebounded with someone else?$q$,$q$Have you ever rebounded with someone else?$q$,NULL,16),
('4cb87e9a-b00b-4107-a392-7d596dcfdfed',16,$q$Have you ever dated more than one person at the same time?$q$,$q$Have you ever dated more than one person at the same time?$q$,NULL,17),
('4cb87e9a-b00b-4107-a392-7d596dcfdfed',17,$q$What is your usual approach to defining a relationship?$q$,$q$What is your usual approach to defining a relationship?$q$,NULL,18),
('4cb87e9a-b00b-4107-a392-7d596dcfdfed',18,$q$What does exclusivity mean to you?$q$,$q$What does exclusivity mean to you?$q$,NULL,19),
('4cb87e9a-b00b-4107-a392-7d596dcfdfed',19,$q$What does commitment mean to you?$q$,$q$What does commitment mean to you?$q$,NULL,20),
('4cb87e9a-b00b-4107-a392-7d596dcfdfed',20,$q$What dating experience taught you the most?$q$,$q$What dating experience taught you the most?$q$,NULL,21),
('4cb87e9a-b00b-4107-a392-7d596dcfdfed',21,$q$What patterns have you noticed in your dating history?$q$,$q$What patterns have you noticed in your dating history?$q$,NULL,22),
('4cb87e9a-b00b-4107-a392-7d596dcfdfed',22,$q$What’s something you would do differently in your next relationship?$q$,$q$What’s something you would do differently in your next relationship?$q$,NULL,23),
('4cb87e9a-b00b-4107-a392-7d596dcfdfed',23,$q$What’s a relationship mistake you don’t want to repeat?$q$,$q$What’s a relationship mistake you don’t want to repeat?$q$,NULL,24),
('4cb87e9a-b00b-4107-a392-7d596dcfdfed',24,$q$What would your exes probably say about you?$q$,$q$What would your exes probably say about you?$q$,NULL,25);
INSERT INTO public.chapters(id,app,position,number,title,description,is_nosy) VALUES ('d9b191cf-7866-4f13-ba09-156a40bc4dfc','romantic',5,6,$q$The Ex Files$q$,$q$The investigation nobody asked for, but everybody deserves.$q$,false);
INSERT INTO public.questions(chapter_id,position,text,original_text,subsection,source_number) VALUES
('d9b191cf-7866-4f13-ba09-156a40bc4dfc',0,$q$How many exes do you have?$q$,$q$How many exes do you have?$q$,NULL,1),
('d9b191cf-7866-4f13-ba09-156a40bc4dfc',1,$q$How many of those relationships were serious?$q$,$q$How many of those relationships were serious?$q$,NULL,2),
('d9b191cf-7866-4f13-ba09-156a40bc4dfc',2,$q$How did your longest relationship end?$q$,$q$How did your longest relationship end?$q$,NULL,3),
('d9b191cf-7866-4f13-ba09-156a40bc4dfc',3,$q$Who usually ended your relationships: you or the other person?$q$,$q$Who usually ended your relationships: you or the other person?$q$,NULL,4),
('d9b191cf-7866-4f13-ba09-156a40bc4dfc',4,$q$Have you ever been cheated on?$q$,$q$Have you ever been cheated on?$q$,NULL,5),
('d9b191cf-7866-4f13-ba09-156a40bc4dfc',5,$q$Have you ever cheated?$q$,$q$Have you ever cheated?$q$,NULL,6),
('d9b191cf-7866-4f13-ba09-156a40bc4dfc',6,$q$Have you ever emotionally crossed a boundary while in a relationship?$q$,$q$Have you ever emotionally crossed a boundary while in a relationship?$q$,NULL,7),
('d9b191cf-7866-4f13-ba09-156a40bc4dfc',7,$q$Have you ever been the person who hurt someone else?$q$,$q$Have you ever been the person who hurt someone else?$q$,NULL,8),
('d9b191cf-7866-4f13-ba09-156a40bc4dfc',8,$q$Have you ever stayed in a relationship longer than you should have?$q$,$q$Have you ever stayed in a relationship longer than you should have?$q$,NULL,9),
('d9b191cf-7866-4f13-ba09-156a40bc4dfc',9,$q$Have you ever gone back to an ex?$q$,$q$Have you ever gone back to an ex?$q$,NULL,10),
('d9b191cf-7866-4f13-ba09-156a40bc4dfc',10,$q$Has an ex ever tried to come back after you moved on?$q$,$q$Has an ex ever tried to come back after you moved on?$q$,NULL,11),
('d9b191cf-7866-4f13-ba09-156a40bc4dfc',11,$q$Are you currently in contact with any exes?$q$,$q$Are you currently in contact with any exes?$q$,NULL,12),
('d9b191cf-7866-4f13-ba09-156a40bc4dfc',12,$q$Are you friends with any of them?$q$,$q$Are you friends with any of them?$q$,NULL,13),
('d9b191cf-7866-4f13-ba09-156a40bc4dfc',13,$q$Do you follow any exes on social media?$q$,$q$Do you follow any exes on social media?$q$,NULL,14),
('d9b191cf-7866-4f13-ba09-156a40bc4dfc',14,$q$Do you still have photographs or keepsakes from previous relationships?$q$,$q$Do you still have photographs or keepsakes from previous relationships?$q$,NULL,15),
('d9b191cf-7866-4f13-ba09-156a40bc4dfc',15,$q$Have you ever checked an ex’s social media after a breakup?$q$,$q$Have you ever checked an ex’s social media after a breakup?$q$,NULL,16),
('d9b191cf-7866-4f13-ba09-156a40bc4dfc',16,$q$Have you ever compared a new partner to an ex?$q$,$q$Have you ever compared a new partner to an ex?$q$,NULL,17),
('d9b191cf-7866-4f13-ba09-156a40bc4dfc',17,$q$Have you ever been jealous of an ex’s new relationship?$q$,$q$Have you ever been jealous of an ex’s new relationship?$q$,NULL,18),
('d9b191cf-7866-4f13-ba09-156a40bc4dfc',18,$q$Have you ever had an ex interfere with a new relationship?$q$,$q$Have you ever had an ex interfere with a new relationship?$q$,NULL,19),
('d9b191cf-7866-4f13-ba09-156a40bc4dfc',19,$q$Have you ever had a relationship end without proper closure?$q$,$q$Have you ever had a relationship end without proper closure?$q$,NULL,20),
('d9b191cf-7866-4f13-ba09-156a40bc4dfc',20,$q$Have you ever been in love with someone who wasn’t good for you?$q$,$q$Have you ever been in love with someone who wasn’t good for you?$q$,NULL,21),
('d9b191cf-7866-4f13-ba09-156a40bc4dfc',21,$q$Have you ever had a relationship your friends or family strongly disliked?$q$,$q$Have you ever had a relationship your friends or family strongly disliked?$q$,NULL,22),
('d9b191cf-7866-4f13-ba09-156a40bc4dfc',22,$q$What’s the biggest red flag you’ve ignored?$q$,$q$What’s the biggest red flag you’ve ignored?$q$,NULL,23),
('d9b191cf-7866-4f13-ba09-156a40bc4dfc',23,$q$What’s the most ridiculous thing an ex has done?$q$,$q$What’s the most ridiculous thing an ex has done?$q$,NULL,24),
('d9b191cf-7866-4f13-ba09-156a40bc4dfc',24,$q$What’s the worst thing an ex has done to you?$q$,$q$What’s the worst thing an ex has done to you?$q$,NULL,25),
('d9b191cf-7866-4f13-ba09-156a40bc4dfc',25,$q$What’s the worst thing you’ve done in a relationship?$q$,$q$What’s the worst thing you’ve done in a relationship?$q$,NULL,26),
('d9b191cf-7866-4f13-ba09-156a40bc4dfc',26,$q$Have you ever had an ex who was, respectfully, an absolute menace?$q$,$q$Have you ever had an ex who was, respectfully, an absolute menace?$q$,NULL,27),
('d9b191cf-7866-4f13-ba09-156a40bc4dfc',27,$q$Were they actually evil, or were you both just terrible together?$q$,$q$Were they actually evil, or were you both just terrible together?$q$,NULL,28),
('d9b191cf-7866-4f13-ba09-156a40bc4dfc',28,$q$Have you ever discovered something about an ex after the relationship ended?$q$,$q$Have you ever discovered something about an ex after the relationship ended?$q$,NULL,29),
('d9b191cf-7866-4f13-ba09-156a40bc4dfc',29,$q$Have you ever had to block an ex?$q$,$q$Have you ever had to block an ex?$q$,NULL,30),
('d9b191cf-7866-4f13-ba09-156a40bc4dfc',30,$q$Have you ever been blocked by an ex?$q$,$q$Have you ever been blocked by an ex?$q$,NULL,31),
('d9b191cf-7866-4f13-ba09-156a40bc4dfc',31,$q$Have you ever had an ex contact your friends or family?$q$,$q$Have you ever had an ex contact your friends or family?$q$,NULL,32),
('d9b191cf-7866-4f13-ba09-156a40bc4dfc',32,$q$Have you ever kept a relationship going because you felt guilty leaving?$q$,$q$Have you ever kept a relationship going because you felt guilty leaving?$q$,NULL,33),
('d9b191cf-7866-4f13-ba09-156a40bc4dfc',33,$q$Have you ever been someone’s second choice?$q$,$q$Have you ever been someone’s second choice?$q$,NULL,34),
('d9b191cf-7866-4f13-ba09-156a40bc4dfc',34,$q$Have you ever made someone feel like they were your second choice?$q$,$q$Have you ever made someone feel like they were your second choice?$q$,NULL,35),
('d9b191cf-7866-4f13-ba09-156a40bc4dfc',35,$q$Is there an ex you genuinely wish well?$q$,$q$Is there an ex you genuinely wish well?$q$,NULL,36),
('d9b191cf-7866-4f13-ba09-156a40bc4dfc',36,$q$Is there an ex you would never speak to again?$q$,$q$Is there an ex you would never speak to again?$q$,NULL,37),
('d9b191cf-7866-4f13-ba09-156a40bc4dfc',37,$q$Is there anyone from your romantic past who could still cause problems in a future relationship?$q$,$q$Is there anyone from your romantic past who could still cause problems in a future relationship?$q$,NULL,38),
('d9b191cf-7866-4f13-ba09-156a40bc4dfc',38,$q$Are there unresolved feelings from a previous relationship?$q$,$q$Are there unresolved feelings from a previous relationship?$q$,NULL,39),
('d9b191cf-7866-4f13-ba09-156a40bc4dfc',39,$q$What’s something your past relationships taught you that you want to carry forward?$q$,$q$What’s something your past relationships taught you that you want to carry forward?$q$,NULL,40);
UPDATE public.chapters SET follow_up_prompts=ARRAY[$q$Give me the story, because I’m curious.$q$,$q$What happened immediately before things ended?$q$,$q$Did your friends warn you?$q$,$q$Looking back, were there signs you missed?$q$,$q$What would you tell your past self?$q$,$q$Is there any part of that story you haven’t shared yet?$q$] WHERE id='d9b191cf-7866-4f13-ba09-156a40bc4dfc';
INSERT INTO public.chapters(id,app,position,number,title,description,is_nosy) VALUES ('6a7ea522-fb4b-4dcd-93c5-fd0d68d95eeb','romantic',6,7,$q$The Green Flag / Red Flag Department$q$,$q$Boundaries, behaviour, expectations, and compatibility.$q$,false);
INSERT INTO public.questions(chapter_id,position,text,original_text,subsection,source_number) VALUES
('6a7ea522-fb4b-4dcd-93c5-fd0d68d95eeb',0,$q$What’s your biggest green flag?$q$,$q$What’s your biggest green flag?$q$,NULL,1),
('6a7ea522-fb4b-4dcd-93c5-fd0d68d95eeb',1,$q$What’s your biggest red flag?$q$,$q$What’s your biggest red flag?$q$,NULL,2),
('6a7ea522-fb4b-4dcd-93c5-fd0d68d95eeb',2,$q$What’s a red flag you used to overlook?$q$,$q$What’s a red flag you used to overlook?$q$,NULL,3),
('6a7ea522-fb4b-4dcd-93c5-fd0d68d95eeb',3,$q$What’s an immediate dealbreaker?$q$,$q$What’s an immediate dealbreaker?$q$,NULL,4),
('6a7ea522-fb4b-4dcd-93c5-fd0d68d95eeb',4,$q$What’s a harmless quirk you find endearing?$q$,$q$What’s a harmless quirk you find endearing?$q$,NULL,5),
('6a7ea522-fb4b-4dcd-93c5-fd0d68d95eeb',5,$q$What’s something you absolutely cannot tolerate?$q$,$q$What’s something you absolutely cannot tolerate?$q$,NULL,6),
('6a7ea522-fb4b-4dcd-93c5-fd0d68d95eeb',6,$q$How do you respond when someone tells you they’ve been hurt by something you did?$q$,$q$How do you respond when someone tells you they’ve been hurt by something you did?$q$,NULL,7),
('6a7ea522-fb4b-4dcd-93c5-fd0d68d95eeb',7,$q$Are you comfortable apologizing?$q$,$q$Are you comfortable apologizing?$q$,NULL,8),
('6a7ea522-fb4b-4dcd-93c5-fd0d68d95eeb',8,$q$Do you hold grudges?$q$,$q$Do you hold grudges?$q$,NULL,9),
('6a7ea522-fb4b-4dcd-93c5-fd0d68d95eeb',9,$q$How do you handle jealousy?$q$,$q$How do you handle jealousy?$q$,NULL,10),
('6a7ea522-fb4b-4dcd-93c5-fd0d68d95eeb',10,$q$Are you a naturally possessive person?$q$,$q$Are you a naturally possessive person?$q$,NULL,11),
('6a7ea522-fb4b-4dcd-93c5-fd0d68d95eeb',11,$q$What do you consider emotional cheating?$q$,$q$What do you consider emotional cheating?$q$,NULL,12),
('6a7ea522-fb4b-4dcd-93c5-fd0d68d95eeb',12,$q$What do you consider physical cheating?$q$,$q$What do you consider physical cheating?$q$,NULL,13),
('6a7ea522-fb4b-4dcd-93c5-fd0d68d95eeb',13,$q$What boundaries should exist around friendships with exes?$q$,$q$What boundaries should exist around friendships with exes?$q$,NULL,14),
('6a7ea522-fb4b-4dcd-93c5-fd0d68d95eeb',14,$q$What boundaries should exist around flirting?$q$,$q$What boundaries should exist around flirting?$q$,NULL,15),
('6a7ea522-fb4b-4dcd-93c5-fd0d68d95eeb',15,$q$How do you feel about sharing passwords?$q$,$q$How do you feel about sharing passwords?$q$,NULL,16),
('6a7ea522-fb4b-4dcd-93c5-fd0d68d95eeb',16,$q$How do you feel about a partner having close friends of genders they’re attracted to?$q$,$q$How do you feel about a partner having close friends of genders they’re attracted to?$q$,NULL,17),
('6a7ea522-fb4b-4dcd-93c5-fd0d68d95eeb',17,$q$How much privacy should partners maintain?$q$,$q$How much privacy should partners maintain?$q$,NULL,18),
('6a7ea522-fb4b-4dcd-93c5-fd0d68d95eeb',18,$q$What does loyalty mean to you?$q$,$q$What does loyalty mean to you?$q$,NULL,19),
('6a7ea522-fb4b-4dcd-93c5-fd0d68d95eeb',19,$q$What would make you lose trust in someone?$q$,$q$What would make you lose trust in someone?$q$,NULL,20);
INSERT INTO public.chapters(id,app,position,number,title,description,is_nosy) VALUES ('b3b52041-f4a2-46aa-a40a-db61d574d960','romantic',7,8,$q$Communication Is Kind of Important$q$,$q$Conflict, emotional maturity, and communication habits.$q$,false);
INSERT INTO public.questions(chapter_id,position,text,original_text,subsection,source_number) VALUES
('b3b52041-f4a2-46aa-a40a-db61d574d960',0,$q$How do you communicate when something bothers you?$q$,$q$How do you communicate when something bothers you?$q$,NULL,1),
('b3b52041-f4a2-46aa-a40a-db61d574d960',1,$q$Do you prefer talking things out immediately or taking time to process?$q$,$q$Do you prefer talking things out immediately or taking time to process?$q$,NULL,2),
('b3b52041-f4a2-46aa-a40a-db61d574d960',2,$q$Do you shut down when upset?$q$,$q$Do you shut down when upset?$q$,NULL,3),
('b3b52041-f4a2-46aa-a40a-db61d574d960',3,$q$Do you need reassurance after disagreements?$q$,$q$Do you need reassurance after disagreements?$q$,NULL,4),
('b3b52041-f4a2-46aa-a40a-db61d574d960',4,$q$How do you handle difficult conversations?$q$,$q$How do you handle difficult conversations?$q$,NULL,5),
('b3b52041-f4a2-46aa-a40a-db61d574d960',5,$q$Are you comfortable expressing vulnerability?$q$,$q$Are you comfortable expressing vulnerability?$q$,NULL,6),
('b3b52041-f4a2-46aa-a40a-db61d574d960',6,$q$Do you find it difficult to ask for help?$q$,$q$Do you find it difficult to ask for help?$q$,NULL,7),
('b3b52041-f4a2-46aa-a40a-db61d574d960',7,$q$How do you react when you feel misunderstood?$q$,$q$How do you react when you feel misunderstood?$q$,NULL,8),
('b3b52041-f4a2-46aa-a40a-db61d574d960',8,$q$Do you tend to overthink messages?$q$,$q$Do you tend to overthink messages?$q$,NULL,9),
('b3b52041-f4a2-46aa-a40a-db61d574d960',9,$q$How do you prefer someone to bring up a problem?$q$,$q$How do you prefer someone to bring up a problem?$q$,NULL,10),
('b3b52041-f4a2-46aa-a40a-db61d574d960',10,$q$What does a healthy disagreement look like?$q$,$q$What does a healthy disagreement look like?$q$,NULL,11),
('b3b52041-f4a2-46aa-a40a-db61d574d960',11,$q$What behaviour during arguments is unacceptable to you?$q$,$q$What behaviour during arguments is unacceptable to you?$q$,NULL,12),
('b3b52041-f4a2-46aa-a40a-db61d574d960',12,$q$Have you ever given someone the silent treatment?$q$,$q$Have you ever given someone the silent treatment?$q$,NULL,13),
('b3b52041-f4a2-46aa-a40a-db61d574d960',13,$q$Have you ever struggled to communicate your needs?$q$,$q$Have you ever struggled to communicate your needs?$q$,NULL,14),
('b3b52041-f4a2-46aa-a40a-db61d574d960',14,$q$What’s something you wish people understood about the way you communicate?$q$,$q$What’s something you wish people understood about the way you communicate?$q$,NULL,15);
INSERT INTO public.chapters(id,app,position,number,title,description,is_nosy) VALUES ('05a7f745-ea3d-4667-9d0f-50e98a1820b6','romantic',8,9,$q$The Moral Compass$q$,$q$Religion, spirituality, abortion, LGBTQ+ rights, politics, equality, and personal convictions.$q$,false);
INSERT INTO public.questions(chapter_id,position,text,original_text,subsection,source_number) VALUES
('05a7f745-ea3d-4667-9d0f-50e98a1820b6',0,$q$Are you religious, spiritual, both, or neither?$q$,$q$Are you religious, spiritual, both, or neither?$q$,$q$Religion and spirituality$q$,1),
('05a7f745-ea3d-4667-9d0f-50e98a1820b6',1,$q$If you’re religious, which faith or tradition do you follow?$q$,$q$If you’re religious, which faith or tradition do you follow?$q$,$q$Religion and spirituality$q$,2),
('05a7f745-ea3d-4667-9d0f-50e98a1820b6',2,$q$Were you raised with those beliefs?$q$,$q$Were you raised with those beliefs?$q$,$q$Religion and spirituality$q$,3),
('05a7f745-ea3d-4667-9d0f-50e98a1820b6',3,$q$Have your beliefs changed over time?$q$,$q$Have your beliefs changed over time?$q$,$q$Religion and spirituality$q$,4),
('05a7f745-ea3d-4667-9d0f-50e98a1820b6',4,$q$How important is religion in your everyday life?$q$,$q$How important is religion in your everyday life?$q$,$q$Religion and spirituality$q$,5),
('05a7f745-ea3d-4667-9d0f-50e98a1820b6',5,$q$Would you date someone with a different religion?$q$,$q$Would you date someone with a different religion?$q$,$q$Religion and spirituality$q$,6),
('05a7f745-ea3d-4667-9d0f-50e98a1820b6',6,$q$Would you expect a partner to convert?$q$,$q$Would you expect a partner to convert?$q$,$q$Religion and spirituality$q$,7),
('05a7f745-ea3d-4667-9d0f-50e98a1820b6',7,$q$Would you expect a partner to participate in religious practices?$q$,$q$Would you expect a partner to participate in religious practices?$q$,$q$Religion and spirituality$q$,8),
('05a7f745-ea3d-4667-9d0f-50e98a1820b6',8,$q$How would you approach raising children with different religious beliefs?$q$,$q$How would you approach raising children with different religious beliefs?$q$,$q$Religion and spirituality$q$,9),
('05a7f745-ea3d-4667-9d0f-50e98a1820b6',9,$q$Can someone be a good person without being religious?$q$,$q$Can someone be a good person without being religious?$q$,$q$Religion and spirituality$q$,10),
('05a7f745-ea3d-4667-9d0f-50e98a1820b6',10,$q$Do you support LGBTQ+ people’s right to live openly and safely?$q$,$q$Do you support LGBTQ+ people’s right to live openly and safely?$q$,$q$LGBTQ+ rights and acceptance$q$,11),
('05a7f745-ea3d-4667-9d0f-50e98a1820b6',11,$q$What are your views on same-sex relationships and marriage?$q$,$q$What are your views on same-sex relationships and marriage?$q$,$q$LGBTQ+ rights and acceptance$q$,12),
('05a7f745-ea3d-4667-9d0f-50e98a1820b6',12,$q$What are your views on transgender people?$q$,$q$What are your views on transgender people?$q$,$q$LGBTQ+ rights and acceptance$q$,13),
('05a7f745-ea3d-4667-9d0f-50e98a1820b6',13,$q$Do you respect people’s chosen names and pronouns?$q$,$q$Do you respect people’s chosen names and pronouns?$q$,$q$LGBTQ+ rights and acceptance$q$,14),
('05a7f745-ea3d-4667-9d0f-50e98a1820b6',14,$q$How would you respond if a close friend came out to you?$q$,$q$How would you respond if a close friend came out to you?$q$,$q$LGBTQ+ rights and acceptance$q$,15),
('05a7f745-ea3d-4667-9d0f-50e98a1820b6',15,$q$Would you defend someone experiencing discrimination?$q$,$q$Would you defend someone experiencing discrimination?$q$,$q$LGBTQ+ rights and acceptance$q$,16),
('05a7f745-ea3d-4667-9d0f-50e98a1820b6',16,$q$Would you expect a partner to distance themselves from LGBTQ+ friends?$q$,$q$Would you expect a partner to distance themselves from LGBTQ+ friends?$q$,$q$LGBTQ+ rights and acceptance$q$,17),
('05a7f745-ea3d-4667-9d0f-50e98a1820b6',17,$q$How would you handle a family member who expressed discriminatory views?$q$,$q$How would you handle a family member who expressed discriminatory views?$q$,$q$LGBTQ+ rights and acceptance$q$,18),
('05a7f745-ea3d-4667-9d0f-50e98a1820b6',18,$q$Do you believe LGBTQ+ people should have equal legal rights?$q$,$q$Do you believe LGBTQ+ people should have equal legal rights?$q$,$q$LGBTQ+ rights and acceptance$q$,19),
('05a7f745-ea3d-4667-9d0f-50e98a1820b6',19,$q$What does genuine acceptance mean to you?$q$,$q$What does genuine acceptance mean to you?$q$,$q$LGBTQ+ rights and acceptance$q$,20),
('05a7f745-ea3d-4667-9d0f-50e98a1820b6',20,$q$What are your views on abortion?$q$,$q$What are your views on abortion?$q$,$q$Abortion and reproductive autonomy$q$,21),
('05a7f745-ea3d-4667-9d0f-50e98a1820b6',21,$q$Should abortion be legally accessible?$q$,$q$Should abortion be legally accessible?$q$,$q$Abortion and reproductive autonomy$q$,22),
('05a7f745-ea3d-4667-9d0f-50e98a1820b6',22,$q$Who should have the final say in a pregnancy decision?$q$,$q$Who should have the final say in a pregnancy decision?$q$,$q$Abortion and reproductive autonomy$q$,23),
('05a7f745-ea3d-4667-9d0f-50e98a1820b6',23,$q$Should the circumstances of conception affect access to abortion?$q$,$q$Should the circumstances of conception affect access to abortion?$q$,$q$Abortion and reproductive autonomy$q$,24),
('05a7f745-ea3d-4667-9d0f-50e98a1820b6',24,$q$How should serious risks to the pregnant person’s health be considered?$q$,$q$How should serious risks to the pregnant person’s health be considered?$q$,$q$Abortion and reproductive autonomy$q$,25),
('05a7f745-ea3d-4667-9d0f-50e98a1820b6',25,$q$Should government or religious beliefs determine another person’s reproductive choices?$q$,$q$Should government or religious beliefs determine another person’s reproductive choices?$q$,$q$Abortion and reproductive autonomy$q$,26),
('05a7f745-ea3d-4667-9d0f-50e98a1820b6',26,$q$How would you respond if your partner became unexpectedly pregnant?$q$,$q$How would you respond if your partner became unexpectedly pregnant?$q$,$q$Abortion and reproductive autonomy$q$,27),
('05a7f745-ea3d-4667-9d0f-50e98a1820b6',27,$q$Could you respect a partner whose decision differed from yours?$q$,$q$Could you respect a partner whose decision differed from yours?$q$,$q$Abortion and reproductive autonomy$q$,28),
('05a7f745-ea3d-4667-9d0f-50e98a1820b6',28,$q$What are your views on contraception?$q$,$q$What are your views on contraception?$q$,$q$Abortion and reproductive autonomy$q$,29),
('05a7f745-ea3d-4667-9d0f-50e98a1820b6',29,$q$Do you believe parenthood should be a choice?$q$,$q$Do you believe parenthood should be a choice?$q$,$q$Abortion and reproductive autonomy$q$,30),
('05a7f745-ea3d-4667-9d0f-50e98a1820b6',30,$q$How would you describe your political outlook?$q$,$q$How would you describe your political outlook?$q$,$q$Politics, equality, and social issues$q$,31),
('05a7f745-ea3d-4667-9d0f-50e98a1820b6',31,$q$How important are political beliefs in a relationship?$q$,$q$How important are political beliefs in a relationship?$q$,$q$Politics, equality, and social issues$q$,32),
('05a7f745-ea3d-4667-9d0f-50e98a1820b6',32,$q$What social issue matters most to you?$q$,$q$What social issue matters most to you?$q$,$q$Politics, equality, and social issues$q$,33),
('05a7f745-ea3d-4667-9d0f-50e98a1820b6',33,$q$What does equality mean to you?$q$,$q$What does equality mean to you?$q$,$q$Politics, equality, and social issues$q$,34),
('05a7f745-ea3d-4667-9d0f-50e98a1820b6',34,$q$What are your views on racial discrimination?$q$,$q$What are your views on racial discrimination?$q$,$q$Politics, equality, and social issues$q$,35),
('05a7f745-ea3d-4667-9d0f-50e98a1820b6',35,$q$What are your views on gender equality?$q$,$q$What are your views on gender equality?$q$,$q$Politics, equality, and social issues$q$,36),
('05a7f745-ea3d-4667-9d0f-50e98a1820b6',36,$q$What are your views on feminism?$q$,$q$What are your views on feminism?$q$,$q$Politics, equality, and social issues$q$,37),
('05a7f745-ea3d-4667-9d0f-50e98a1820b6',37,$q$What are your views on immigration?$q$,$q$What are your views on immigration?$q$,$q$Politics, equality, and social issues$q$,38),
('05a7f745-ea3d-4667-9d0f-50e98a1820b6',38,$q$What responsibilities do people have toward those less fortunate?$q$,$q$What responsibilities do people have toward those less fortunate?$q$,$q$Politics, equality, and social issues$q$,39),
('05a7f745-ea3d-4667-9d0f-50e98a1820b6',39,$q$What belief would you refuse to compromise on?$q$,$q$What belief would you refuse to compromise on?$q$,$q$Politics, equality, and social issues$q$,40),
('05a7f745-ea3d-4667-9d0f-50e98a1820b6',40,$q$Can a good person hold beliefs you strongly disagree with?$q$,$q$Can a good person hold beliefs you strongly disagree with?$q$,$q$Ethics and personal accountability$q$,41),
('05a7f745-ea3d-4667-9d0f-50e98a1820b6',41,$q$Is loyalty ever more important than doing what’s right?$q$,$q$Is loyalty ever more important than doing what’s right?$q$,$q$Ethics and personal accountability$q$,42),
('05a7f745-ea3d-4667-9d0f-50e98a1820b6',42,$q$How do you respond when someone challenges your beliefs?$q$,$q$How do you respond when someone challenges your beliefs?$q$,$q$Ethics and personal accountability$q$,43),
('05a7f745-ea3d-4667-9d0f-50e98a1820b6',43,$q$Do you believe people can genuinely change?$q$,$q$Do you believe people can genuinely change?$q$,$q$Ethics and personal accountability$q$,44),
('05a7f745-ea3d-4667-9d0f-50e98a1820b6',44,$q$What does accountability mean to you?$q$,$q$What does accountability mean to you?$q$,$q$Ethics and personal accountability$q$,45),
('05a7f745-ea3d-4667-9d0f-50e98a1820b6',45,$q$Is there a moral issue on which you’ve changed your mind?$q$,$q$Is there a moral issue on which you’ve changed your mind?$q$,$q$Ethics and personal accountability$q$,46),
('05a7f745-ea3d-4667-9d0f-50e98a1820b6',46,$q$What behaviour would make you lose respect for someone?$q$,$q$What behaviour would make you lose respect for someone?$q$,$q$Ethics and personal accountability$q$,47),
('05a7f745-ea3d-4667-9d0f-50e98a1820b6',47,$q$Would you defend someone you love if they did something wrong?$q$,$q$Would you defend someone you love if they did something wrong?$q$,$q$Ethics and personal accountability$q$,48),
('05a7f745-ea3d-4667-9d0f-50e98a1820b6',48,$q$What does treating people with dignity mean to you?$q$,$q$What does treating people with dignity mean to you?$q$,$q$Ethics and personal accountability$q$,49),
('05a7f745-ea3d-4667-9d0f-50e98a1820b6',49,$q$What is one conviction you would never abandon for a relationship?$q$,$q$What is one conviction you would never abandon for a relationship?$q$,$q$Ethics and personal accountability$q$,50);
INSERT INTO public.chapters(id,app,position,number,title,description,is_nosy) VALUES ('439b35ec-68ba-4163-90c9-d751dd3ac570','romantic',9,10,$q$The Family, Friends & Inner Circle Investigation$q$,$q$Family dynamics, friendships, and the people already in their life.$q$,false);
INSERT INTO public.questions(chapter_id,position,text,original_text,subsection,source_number) VALUES
('439b35ec-68ba-4163-90c9-d751dd3ac570',0,$q$Are you close with your family?$q$,$q$Are you close with your family?$q$,NULL,1),
('439b35ec-68ba-4163-90c9-d751dd3ac570',1,$q$Who are you closest to?$q$,$q$Who are you closest to?$q$,NULL,2),
('439b35ec-68ba-4163-90c9-d751dd3ac570',2,$q$Do you have siblings?$q$,$q$Do you have siblings?$q$,NULL,3),
('439b35ec-68ba-4163-90c9-d751dd3ac570',3,$q$What was your childhood household like?$q$,$q$What was your childhood household like?$q$,NULL,4),
('439b35ec-68ba-4163-90c9-d751dd3ac570',4,$q$Are there family relationships that are complicated?$q$,$q$Are there family relationships that are complicated?$q$,NULL,5),
('439b35ec-68ba-4163-90c9-d751dd3ac570',5,$q$How often do you see or speak to family?$q$,$q$How often do you see or speak to family?$q$,NULL,6),
('439b35ec-68ba-4163-90c9-d751dd3ac570',6,$q$Would you describe your family as supportive?$q$,$q$Would you describe your family as supportive?$q$,NULL,7),
('439b35ec-68ba-4163-90c9-d751dd3ac570',7,$q$What role does family play in your decisions?$q$,$q$What role does family play in your decisions?$q$,NULL,8),
('439b35ec-68ba-4163-90c9-d751dd3ac570',8,$q$Do you want a partner to be close with your family?$q$,$q$Do you want a partner to be close with your family?$q$,NULL,9),
('439b35ec-68ba-4163-90c9-d751dd3ac570',9,$q$How would you handle a partner who didn’t get along with your family?$q$,$q$How would you handle a partner who didn’t get along with your family?$q$,NULL,10),
('439b35ec-68ba-4163-90c9-d751dd3ac570',10,$q$Do your friends know about your romantic life?$q$,$q$Do your friends know about your romantic life?$q$,NULL,11),
('439b35ec-68ba-4163-90c9-d751dd3ac570',11,$q$Do you ask friends for relationship advice?$q$,$q$Do you ask friends for relationship advice?$q$,NULL,12),
('439b35ec-68ba-4163-90c9-d751dd3ac570',12,$q$Have your friends ever disliked someone you dated?$q$,$q$Have your friends ever disliked someone you dated?$q$,NULL,13),
('439b35ec-68ba-4163-90c9-d751dd3ac570',13,$q$Have you ever chosen a relationship over a friendship?$q$,$q$Have you ever chosen a relationship over a friendship?$q$,NULL,14),
('439b35ec-68ba-4163-90c9-d751dd3ac570',14,$q$Do you have friendships that have lasted many years?$q$,$q$Do you have friendships that have lasted many years?$q$,NULL,15),
('439b35ec-68ba-4163-90c9-d751dd3ac570',15,$q$How do you handle a partner’s close friendships?$q$,$q$How do you handle a partner’s close friendships?$q$,NULL,16),
('439b35ec-68ba-4163-90c9-d751dd3ac570',16,$q$Would you tell a partner if your friends were behaving disrespectfully toward them?$q$,$q$Would you tell a partner if your friends were behaving disrespectfully toward them?$q$,NULL,17),
('439b35ec-68ba-4163-90c9-d751dd3ac570',17,$q$How much involvement should friends have in a relationship?$q$,$q$How much involvement should friends have in a relationship?$q$,NULL,18),
('439b35ec-68ba-4163-90c9-d751dd3ac570',18,$q$Are there people in your life whose opinions carry a lot of weight?$q$,$q$Are there people in your life whose opinions carry a lot of weight?$q$,NULL,19),
('439b35ec-68ba-4163-90c9-d751dd3ac570',19,$q$Is there anything about your family or social circle a partner should understand?$q$,$q$Is there anything about your family or social circle a partner should understand?$q$,NULL,20);
INSERT INTO public.chapters(id,app,position,number,title,description,is_nosy) VALUES ('a610a865-299d-423a-b296-263ff9888fd2','romantic',10,11,$q$The Future & The Big Life Questions$q$,$q$Goals, marriage, children, lifestyle, and long-term compatibility.$q$,false);
INSERT INTO public.questions(chapter_id,position,text,original_text,subsection,source_number) VALUES
('a610a865-299d-423a-b296-263ff9888fd2',0,$q$Do you want a long-term relationship?$q$,$q$Do you want a long-term relationship?$q$,NULL,1),
('a610a865-299d-423a-b296-263ff9888fd2',1,$q$Do you want to get married someday?$q$,$q$Do you want to get married someday?$q$,NULL,2),
('a610a865-299d-423a-b296-263ff9888fd2',2,$q$Do you want children?$q$,$q$Do you want children?$q$,NULL,3),
('a610a865-299d-423a-b296-263ff9888fd2',3,$q$If you want children, how many would you ideally like?$q$,$q$If you want children, how many would you ideally like?$q$,NULL,4),
('a610a865-299d-423a-b296-263ff9888fd2',4,$q$Are you open to adoption?$q$,$q$Are you open to adoption?$q$,NULL,5),
('a610a865-299d-423a-b296-263ff9888fd2',5,$q$How do you feel about being child-free?$q$,$q$How do you feel about being child-free?$q$,NULL,6),
('a610a865-299d-423a-b296-263ff9888fd2',6,$q$Where would you ideally like to live?$q$,$q$Where would you ideally like to live?$q$,NULL,7),
('a610a865-299d-423a-b296-263ff9888fd2',7,$q$Would you relocate for a relationship?$q$,$q$Would you relocate for a relationship?$q$,NULL,8),
('a610a865-299d-423a-b296-263ff9888fd2',8,$q$How important is career ambition?$q$,$q$How important is career ambition?$q$,NULL,9),
('a610a865-299d-423a-b296-263ff9888fd2',9,$q$What are your biggest personal goals?$q$,$q$What are your biggest personal goals?$q$,NULL,10),
('a610a865-299d-423a-b296-263ff9888fd2',10,$q$What does financial stability mean to you?$q$,$q$What does financial stability mean to you?$q$,NULL,11),
('a610a865-299d-423a-b296-263ff9888fd2',11,$q$How should couples approach shared finances?$q$,$q$How should couples approach shared finances?$q$,NULL,12),
('a610a865-299d-423a-b296-263ff9888fd2',12,$q$What are your views on splitting household responsibilities?$q$,$q$What are your views on splitting household responsibilities?$q$,NULL,13),
('a610a865-299d-423a-b296-263ff9888fd2',13,$q$What does a successful partnership look like?$q$,$q$What does a successful partnership look like?$q$,NULL,14),
('a610a865-299d-423a-b296-263ff9888fd2',14,$q$What kind of life do you hope to build?$q$,$q$What kind of life do you hope to build?$q$,NULL,15),
('a610a865-299d-423a-b296-263ff9888fd2',15,$q$What are your non-negotiables for the future?$q$,$q$What are your non-negotiables for the future?$q$,NULL,16),
('a610a865-299d-423a-b296-263ff9888fd2',16,$q$What would make you feel ready for commitment?$q$,$q$What would make you feel ready for commitment?$q$,NULL,17),
('a610a865-299d-423a-b296-263ff9888fd2',17,$q$How do you imagine handling major life changes together?$q$,$q$How do you imagine handling major life changes together?$q$,NULL,18),
('a610a865-299d-423a-b296-263ff9888fd2',18,$q$What would you want your everyday life with a partner to look like?$q$,$q$What would you want your everyday life with a partner to look like?$q$,NULL,19),
('a610a865-299d-423a-b296-263ff9888fd2',19,$q$What would make you feel that you’ve found your person?$q$,$q$What would make you feel that you’ve found your person?$q$,NULL,20);
INSERT INTO public.chapters(id,app,position,number,title,description,is_nosy) VALUES ('2e7d5b8c-968f-411c-8e48-be87943d67c1','romantic',11,12,$q$The Intimacy & Personal Boundaries Room$q$,$q$Comfort, consent, closeness, and expectations.$q$,false);
INSERT INTO public.questions(chapter_id,position,text,original_text,subsection,source_number) VALUES
('2e7d5b8c-968f-411c-8e48-be87943d67c1',0,$q$What does intimacy mean to you?$q$,$q$What does intimacy mean to you?$q$,NULL,1),
('2e7d5b8c-968f-411c-8e48-be87943d67c1',1,$q$How important is physical intimacy in a relationship?$q$,$q$How important is physical intimacy in a relationship?$q$,NULL,2),
('2e7d5b8c-968f-411c-8e48-be87943d67c1',2,$q$How comfortable are you discussing intimacy?$q$,$q$How comfortable are you discussing intimacy?$q$,NULL,3),
('2e7d5b8c-968f-411c-8e48-be87943d67c1',3,$q$What helps you feel comfortable and respected?$q$,$q$What helps you feel comfortable and respected?$q$,NULL,4),
('2e7d5b8c-968f-411c-8e48-be87943d67c1',4,$q$How important is enthusiastic consent to you?$q$,$q$How important is enthusiastic consent to you?$q$,NULL,5),
('2e7d5b8c-968f-411c-8e48-be87943d67c1',5,$q$How do you communicate boundaries?$q$,$q$How do you communicate boundaries?$q$,NULL,6),
('2e7d5b8c-968f-411c-8e48-be87943d67c1',6,$q$How do you respond when someone says no?$q$,$q$How do you respond when someone says no?$q$,NULL,7),
('2e7d5b8c-968f-411c-8e48-be87943d67c1',7,$q$How do you prefer to discuss changes in comfort or desire?$q$,$q$How do you prefer to discuss changes in comfort or desire?$q$,NULL,8),
('2e7d5b8c-968f-411c-8e48-be87943d67c1',8,$q$How important is emotional intimacy?$q$,$q$How important is emotional intimacy?$q$,NULL,9),
('2e7d5b8c-968f-411c-8e48-be87943d67c1',9,$q$Do you find vulnerability difficult?$q$,$q$Do you find vulnerability difficult?$q$,NULL,10),
('2e7d5b8c-968f-411c-8e48-be87943d67c1',10,$q$What makes you feel emotionally close to someone?$q$,$q$What makes you feel emotionally close to someone?$q$,NULL,11),
('2e7d5b8c-968f-411c-8e48-be87943d67c1',11,$q$What would make you feel pressured or uncomfortable?$q$,$q$What would make you feel pressured or uncomfortable?$q$,NULL,12),
('2e7d5b8c-968f-411c-8e48-be87943d67c1',12,$q$What should a partner understand about your boundaries?$q$,$q$What should a partner understand about your boundaries?$q$,NULL,13),
('2e7d5b8c-968f-411c-8e48-be87943d67c1',13,$q$How should partners handle differences in intimacy needs?$q$,$q$How should partners handle differences in intimacy needs?$q$,NULL,14),
('2e7d5b8c-968f-411c-8e48-be87943d67c1',14,$q$Is there anything you would prefer to discuss only once trust has developed?$q$,$q$Is there anything you would prefer to discuss only once trust has developed?$q$,NULL,15);
INSERT INTO public.chapters(id,app,position,number,title,description,is_nosy) VALUES ('25fcdcb1-9847-47f3-b769-e1f6c2a4f610','romantic',12,13,$q$The Socials Directory$q$,$q$Where else can I find you?$q$,false);
INSERT INTO public.questions(chapter_id,position,text,original_text,subsection,source_number) VALUES
('25fcdcb1-9847-47f3-b769-e1f6c2a4f610',0,$q$Which platform do you use most?$q$,$q$Which platform do you use most?$q$,$q$Additional questions$q$,1),
('25fcdcb1-9847-47f3-b769-e1f6c2a4f610',1,$q$Which platform do you prefer for messaging?$q$,$q$Which platform do you prefer for messaging?$q$,$q$Additional questions$q$,2),
('25fcdcb1-9847-47f3-b769-e1f6c2a4f610',2,$q$Are you active on social media?$q$,$q$Are you active on social media?$q$,$q$Additional questions$q$,3),
('25fcdcb1-9847-47f3-b769-e1f6c2a4f610',3,$q$Do you post frequently or mostly lurk?$q$,$q$Do you post frequently or mostly lurk?$q$,$q$Additional questions$q$,4),
('25fcdcb1-9847-47f3-b769-e1f6c2a4f610',4,$q$Are your profiles public or private?$q$,$q$Are your profiles public or private?$q$,$q$Additional questions$q$,5),
('25fcdcb1-9847-47f3-b769-e1f6c2a4f610',5,$q$Are you comfortable with a potential partner following you?$q$,$q$Are you comfortable with a potential partner following you?$q$,$q$Additional questions$q$,6),
('25fcdcb1-9847-47f3-b769-e1f6c2a4f610',6,$q$Do you prefer keeping your relationship private online?$q$,$q$Do you prefer keeping your relationship private online?$q$,$q$Additional questions$q$,7),
('25fcdcb1-9847-47f3-b769-e1f6c2a4f610',7,$q$Do you enjoy posting about your relationships?$q$,$q$Do you enjoy posting about your relationships?$q$,$q$Additional questions$q$,8),
('25fcdcb1-9847-47f3-b769-e1f6c2a4f610',8,$q$Are there any platforms you prefer not to share?$q$,$q$Are there any platforms you prefer not to share?$q$,$q$Additional questions$q$,9),
('25fcdcb1-9847-47f3-b769-e1f6c2a4f610',9,$q$Is there anything about your online presence you’d like me to know?$q$,$q$Is there anything about your online presence you’d like me to know?$q$,$q$Additional questions$q$,10);
INSERT INTO public.chapters(id,app,position,number,title,description,is_nosy) VALUES ('4d426232-d9f8-4b8b-92f0-7b118028dcea','romantic',13,14,$q$The Completely Unnecessary Nosiness Department$q$,$q$The questions that are none of my business, yet somehow I need answers.$q$,false);
INSERT INTO public.questions(chapter_id,position,text,original_text,subsection,source_number) VALUES
('4d426232-d9f8-4b8b-92f0-7b118028dcea',0,$q$What’s your most irrational pet peeve?$q$,$q$What’s your most irrational pet peeve?$q$,NULL,1),
('4d426232-d9f8-4b8b-92f0-7b118028dcea',1,$q$What’s your biggest ick?$q$,$q$What’s your biggest ick?$q$,NULL,2),
('4d426232-d9f8-4b8b-92f0-7b118028dcea',2,$q$What’s the most embarrassing thing you’ve done to impress someone?$q$,$q$What’s the most embarrassing thing you’ve done to impress someone?$q$,NULL,3),
('4d426232-d9f8-4b8b-92f0-7b118028dcea',3,$q$Have you ever stalked someone’s social media a little too thoroughly?$q$,$q$Have you ever stalked someone’s social media a little too thoroughly?$q$,NULL,4),
('4d426232-d9f8-4b8b-92f0-7b118028dcea',4,$q$Have you ever accidentally liked an old photograph while investigating someone’s profile?$q$,$q$Have you ever accidentally liked an old photograph while investigating someone’s profile?$q$,NULL,5),
('4d426232-d9f8-4b8b-92f0-7b118028dcea',5,$q$Have you ever sent a message and immediately regretted it?$q$,$q$Have you ever sent a message and immediately regretted it?$q$,NULL,6),
('4d426232-d9f8-4b8b-92f0-7b118028dcea',6,$q$Have you ever rehearsed a conversation before having it?$q$,$q$Have you ever rehearsed a conversation before having it?$q$,NULL,7),
('4d426232-d9f8-4b8b-92f0-7b118028dcea',7,$q$Have you ever pretended not to notice someone you liked?$q$,$q$Have you ever pretended not to notice someone you liked?$q$,NULL,8),
('4d426232-d9f8-4b8b-92f0-7b118028dcea',8,$q$Have you ever had a crush on someone completely inappropriate for you?$q$,$q$Have you ever had a crush on someone completely inappropriate for you?$q$,NULL,9),
('4d426232-d9f8-4b8b-92f0-7b118028dcea',9,$q$What’s the most ridiculous reason you’ve rejected someone?$q$,$q$What’s the most ridiculous reason you’ve rejected someone?$q$,NULL,10),
('4d426232-d9f8-4b8b-92f0-7b118028dcea',10,$q$What’s the most ridiculous reason someone has rejected you?$q$,$q$What’s the most ridiculous reason someone has rejected you?$q$,NULL,11),
('4d426232-d9f8-4b8b-92f0-7b118028dcea',11,$q$Have you ever had a secret relationship?$q$,$q$Have you ever had a secret relationship?$q$,NULL,12),
('4d426232-d9f8-4b8b-92f0-7b118028dcea',12,$q$Have you ever had a crush on a friend’s ex?$q$,$q$Have you ever had a crush on a friend’s ex?$q$,NULL,13),
('4d426232-d9f8-4b8b-92f0-7b118028dcea',13,$q$Have you ever had a friend secretly like the same person as you?$q$,$q$Have you ever had a friend secretly like the same person as you?$q$,NULL,14),
('4d426232-d9f8-4b8b-92f0-7b118028dcea',14,$q$Have you ever lied about being busy to avoid a date?$q$,$q$Have you ever lied about being busy to avoid a date?$q$,NULL,15),
('4d426232-d9f8-4b8b-92f0-7b118028dcea',15,$q$Have you ever cancelled plans because you simply didn’t feel like going?$q$,$q$Have you ever cancelled plans because you simply didn’t feel like going?$q$,NULL,16),
('4d426232-d9f8-4b8b-92f0-7b118028dcea',16,$q$What’s the most embarrassing thing in your search history that you’d be comfortable admitting?$q$,$q$What’s the most embarrassing thing in your search history that you’d be comfortable admitting?$q$,NULL,17),
('4d426232-d9f8-4b8b-92f0-7b118028dcea',17,$q$What’s something you own that you’d be embarrassed for a date to discover?$q$,$q$What’s something you own that you’d be embarrassed for a date to discover?$q$,NULL,18),
('4d426232-d9f8-4b8b-92f0-7b118028dcea',18,$q$What’s your most questionable habit?$q$,$q$What’s your most questionable habit?$q$,NULL,19),
('4d426232-d9f8-4b8b-92f0-7b118028dcea',19,$q$What’s something you judge people for despite knowing you shouldn’t?$q$,$q$What’s something you judge people for despite knowing you shouldn’t?$q$,NULL,20),
('4d426232-d9f8-4b8b-92f0-7b118028dcea',20,$q$What’s a completely harmless opinion you’d defend with your life?$q$,$q$What’s a completely harmless opinion you’d defend with your life?$q$,NULL,21),
('4d426232-d9f8-4b8b-92f0-7b118028dcea',21,$q$What’s the pettiest thing you’ve ever done?$q$,$q$What’s the pettiest thing you’ve ever done?$q$,NULL,22),
('4d426232-d9f8-4b8b-92f0-7b118028dcea',22,$q$Have you ever held a grudge over something incredibly minor?$q$,$q$Have you ever held a grudge over something incredibly minor?$q$,NULL,23),
('4d426232-d9f8-4b8b-92f0-7b118028dcea',23,$q$What’s the most ridiculous argument you’ve ever had?$q$,$q$What’s the most ridiculous argument you’ve ever had?$q$,NULL,24),
('4d426232-d9f8-4b8b-92f0-7b118028dcea',24,$q$What’s a secret talent you rarely show people?$q$,$q$What’s a secret talent you rarely show people?$q$,NULL,25),
('4d426232-d9f8-4b8b-92f0-7b118028dcea',25,$q$What’s something you pretend to dislike but secretly enjoy?$q$,$q$What’s something you pretend to dislike but secretly enjoy?$q$,NULL,26),
('4d426232-d9f8-4b8b-92f0-7b118028dcea',26,$q$What’s your most irrational fear?$q$,$q$What’s your most irrational fear?$q$,NULL,27),
('4d426232-d9f8-4b8b-92f0-7b118028dcea',27,$q$What’s the strangest thing you’ve ever Googled?$q$,$q$What’s the strangest thing you’ve ever Googled?$q$,NULL,28),
('4d426232-d9f8-4b8b-92f0-7b118028dcea',28,$q$What’s the weirdest thing you’ve done when you thought nobody was watching?$q$,$q$What’s the weirdest thing you’ve done when you thought nobody was watching?$q$,NULL,29),
('4d426232-d9f8-4b8b-92f0-7b118028dcea',29,$q$What’s a confession you can make without getting yourself arrested?$q$,$q$What’s a confession you can make without getting yourself arrested?$q$,NULL,30);
INSERT INTO public.chapters(id,app,position,number,title,description,is_nosy) VALUES ('2707d257-284a-4b1c-b473-66d133855a1e','romantic',14,15,$q$The Hypothetical Nonsense Department$q$,$q$Unnecessary scenarios that may reveal far too much.$q$,false);
INSERT INTO public.questions(chapter_id,position,text,original_text,subsection,source_number) VALUES
('2707d257-284a-4b1c-b473-66d133855a1e',0,$q$We get stranded somewhere together. Who panics first?$q$,$q$We get stranded somewhere together. Who panics first?$q$,NULL,1),
('2707d257-284a-4b1c-b473-66d133855a1e',1,$q$We have a completely free Saturday. What are we doing?$q$,$q$We have a completely free Saturday. What are we doing?$q$,NULL,2),
('2707d257-284a-4b1c-b473-66d133855a1e',2,$q$We get lost in a new city. Who takes charge?$q$,$q$We get lost in a new city. Who takes charge?$q$,NULL,3),
('2707d257-284a-4b1c-b473-66d133855a1e',3,$q$I have a terrible day. What’s your response?$q$,$q$I have a terrible day. What’s your response?$q$,NULL,4),
('2707d257-284a-4b1c-b473-66d133855a1e',4,$q$We disagree about something silly. Are you arguing your case or laughing?$q$,$q$We disagree about something silly. Are you arguing your case or laughing?$q$,NULL,5),
('2707d257-284a-4b1c-b473-66d133855a1e',5,$q$We have to cook dinner together. What’s your role?$q$,$q$We have to cook dinner together. What’s your role?$q$,NULL,6),
('2707d257-284a-4b1c-b473-66d133855a1e',6,$q$We spontaneously decide to take a road trip. Where are we going?$q$,$q$We spontaneously decide to take a road trip. Where are we going?$q$,NULL,7),
('2707d257-284a-4b1c-b473-66d133855a1e',7,$q$We accidentally wear matching outfits. Are we embracing it?$q$,$q$We accidentally wear matching outfits. Are we embracing it?$q$,NULL,8),
('2707d257-284a-4b1c-b473-66d133855a1e',8,$q$We have to spend an entire day without our phones. How do we survive?$q$,$q$We have to spend an entire day without our phones. How do we survive?$q$,NULL,9),
('2707d257-284a-4b1c-b473-66d133855a1e',9,$q$We adopt a pet together. What are we naming it?$q$,$q$We adopt a pet together. What are we naming it?$q$,NULL,10),
('2707d257-284a-4b1c-b473-66d133855a1e',10,$q$We have to decorate a home together. What’s your aesthetic?$q$,$q$We have to decorate a home together. What’s your aesthetic?$q$,NULL,11),
('2707d257-284a-4b1c-b473-66d133855a1e',11,$q$We get caught in the rain. What’s the plan?$q$,$q$We get caught in the rain. What’s the plan?$q$,NULL,12),
('2707d257-284a-4b1c-b473-66d133855a1e',12,$q$We have one thousand dollars to spend on a ridiculous date. What are we doing?$q$,$q$We have one thousand dollars to spend on a ridiculous date. What are we doing?$q$,NULL,13),
('2707d257-284a-4b1c-b473-66d133855a1e',13,$q$We are on a reality show together. What gets us eliminated?$q$,$q$We are on a reality show together. What gets us eliminated?$q$,NULL,14),
('2707d257-284a-4b1c-b473-66d133855a1e',14,$q$We have to compete as a team. What would our biggest weakness be?$q$,$q$We have to compete as a team. What would our biggest weakness be?$q$,NULL,15);
INSERT INTO public.chapters(id,app,position,number,title,description,is_nosy) VALUES ('a480c98d-3358-48db-ac55-f867ff7b9959','romantic',15,16,$q$The Emotional Deep End$q$,$q$Vulnerability, fears, attachment, and personal growth.$q$,false);
INSERT INTO public.questions(chapter_id,position,text,original_text,subsection,source_number) VALUES
('a480c98d-3358-48db-ac55-f867ff7b9959',0,$q$What are you most afraid of in a relationship?$q$,$q$What are you most afraid of in a relationship?$q$,NULL,1),
('a480c98d-3358-48db-ac55-f867ff7b9959',1,$q$What makes you feel emotionally safe?$q$,$q$What makes you feel emotionally safe?$q$,NULL,2),
('a480c98d-3358-48db-ac55-f867ff7b9959',2,$q$What makes you feel rejected?$q$,$q$What makes you feel rejected?$q$,NULL,3),
('a480c98d-3358-48db-ac55-f867ff7b9959',3,$q$Do you struggle with trusting people?$q$,$q$Do you struggle with trusting people?$q$,NULL,4),
('a480c98d-3358-48db-ac55-f867ff7b9959',4,$q$Do you find it easy to ask for reassurance?$q$,$q$Do you find it easy to ask for reassurance?$q$,NULL,5),
('a480c98d-3358-48db-ac55-f867ff7b9959',5,$q$How do you respond when you feel overwhelmed?$q$,$q$How do you respond when you feel overwhelmed?$q$,NULL,6),
('a480c98d-3358-48db-ac55-f867ff7b9959',6,$q$Do you tend to withdraw or seek closeness when upset?$q$,$q$Do you tend to withdraw or seek closeness when upset?$q$,NULL,7),
('a480c98d-3358-48db-ac55-f867ff7b9959',7,$q$What does abandonment mean to you?$q$,$q$What does abandonment mean to you?$q$,NULL,8),
('a480c98d-3358-48db-ac55-f867ff7b9959',8,$q$What is something you’ve never felt comfortable telling people?$q$,$q$What is something you’ve never felt comfortable telling people?$q$,NULL,9),
('a480c98d-3358-48db-ac55-f867ff7b9959',9,$q$What experience changed the way you approach relationships?$q$,$q$What experience changed the way you approach relationships?$q$,NULL,10),
('a480c98d-3358-48db-ac55-f867ff7b9959',10,$q$What do you need when you’re having a difficult time?$q$,$q$What do you need when you’re having a difficult time?$q$,NULL,11),
('a480c98d-3358-48db-ac55-f867ff7b9959',11,$q$What is something you’re still healing from, if you’re comfortable sharing?$q$,$q$What is something you’re still healing from, if you’re comfortable sharing?$q$,NULL,12),
('a480c98d-3358-48db-ac55-f867ff7b9959',12,$q$What do you wish people understood about your emotional world?$q$,$q$What do you wish people understood about your emotional world?$q$,NULL,13),
('a480c98d-3358-48db-ac55-f867ff7b9959',13,$q$What is something you are afraid a partner might misunderstand about you?$q$,$q$What is something you are afraid a partner might misunderstand about you?$q$,NULL,14),
('a480c98d-3358-48db-ac55-f867ff7b9959',14,$q$What does emotional maturity look like to you?$q$,$q$What does emotional maturity look like to you?$q$,NULL,15);
INSERT INTO public.chapters(id,app,position,number,title,description,is_nosy) VALUES ('30d7753a-b614-45b1-81e1-50fbf2b11d16','romantic',16,17,$q$The Two-Person Compatibility Check$q$,$q$Questions that invite both people to compare their answers.$q$,false);
INSERT INTO public.questions(chapter_id,position,text,original_text,subsection,source_number) VALUES
('30d7753a-b614-45b1-81e1-50fbf2b11d16',0,$q$What would you want our first proper date to look like?$q$,$q$What would you want our first proper date to look like?$q$,NULL,1),
('30d7753a-b614-45b1-81e1-50fbf2b11d16',1,$q$What would you want us to do together regularly?$q$,$q$What would you want us to do together regularly?$q$,NULL,2),
('30d7753a-b614-45b1-81e1-50fbf2b11d16',2,$q$How much communication would feel right for you?$q$,$q$How much communication would feel right for you?$q$,NULL,3),
('30d7753a-b614-45b1-81e1-50fbf2b11d16',3,$q$How would you want us to handle disagreements?$q$,$q$How would you want us to handle disagreements?$q$,NULL,4),
('30d7753a-b614-45b1-81e1-50fbf2b11d16',4,$q$What would you want to learn about me before committing?$q$,$q$What would you want to learn about me before committing?$q$,NULL,5),
('30d7753a-b614-45b1-81e1-50fbf2b11d16',5,$q$What differences do you think are healthy in a relationship?$q$,$q$What differences do you think are healthy in a relationship?$q$,NULL,6),
('30d7753a-b614-45b1-81e1-50fbf2b11d16',6,$q$What differences might be difficult for you?$q$,$q$What differences might be difficult for you?$q$,NULL,7),
('30d7753a-b614-45b1-81e1-50fbf2b11d16',7,$q$What would you consider a shared responsibility?$q$,$q$What would you consider a shared responsibility?$q$,NULL,8),
('30d7753a-b614-45b1-81e1-50fbf2b11d16',8,$q$What would you want us to experience together?$q$,$q$What would you want us to experience together?$q$,NULL,9),
('30d7753a-b614-45b1-81e1-50fbf2b11d16',9,$q$What would make you feel appreciated by me?$q$,$q$What would make you feel appreciated by me?$q$,NULL,10),
('30d7753a-b614-45b1-81e1-50fbf2b11d16',10,$q$What would you want me to be honest about?$q$,$q$What would you want me to be honest about?$q$,NULL,11),
('30d7753a-b614-45b1-81e1-50fbf2b11d16',11,$q$What would you find difficult to compromise on?$q$,$q$What would you find difficult to compromise on?$q$,NULL,12),
('30d7753a-b614-45b1-81e1-50fbf2b11d16',12,$q$What do you think we might have in common?$q$,$q$What do you think we might have in common?$q$,NULL,13),
('30d7753a-b614-45b1-81e1-50fbf2b11d16',13,$q$Where do you think we might be different?$q$,$q$Where do you think we might be different?$q$,NULL,14),
('30d7753a-b614-45b1-81e1-50fbf2b11d16',14,$q$What would you want to ask me that you haven’t asked yet?$q$,$q$What would you want to ask me that you haven’t asked yet?$q$,NULL,15);
INSERT INTO public.chapters(id,app,position,number,title,description,is_nosy) VALUES ('af181248-1978-4d6a-936e-9f82009bf013','romantic',17,18,$q$The Final Interview$q$,$q$The last few things, and anything we forgot to ask.$q$,false);
INSERT INTO public.questions(chapter_id,position,text,original_text,subsection,source_number) VALUES
('af181248-1978-4d6a-936e-9f82009bf013',0,$q$Which question made you think the most?$q$,$q$Which question made you think the most?$q$,NULL,1),
('af181248-1978-4d6a-936e-9f82009bf013',1,$q$Which question was the hardest to answer?$q$,$q$Which question was the hardest to answer?$q$,NULL,2),
('af181248-1978-4d6a-936e-9f82009bf013',2,$q$Was there anything you were surprised I asked?$q$,$q$Was there anything you were surprised I asked?$q$,NULL,3),
('af181248-1978-4d6a-936e-9f82009bf013',3,$q$Was there anything you wanted me to ask but didn’t?$q$,$q$Was there anything you wanted me to ask but didn’t?$q$,NULL,4),
('af181248-1978-4d6a-936e-9f82009bf013',4,$q$Is there anything you want to clarify?$q$,$q$Is there anything you want to clarify?$q$,NULL,5),
('af181248-1978-4d6a-936e-9f82009bf013',5,$q$Is there anything about your past I should understand?$q$,$q$Is there anything about your past I should understand?$q$,NULL,6),
('af181248-1978-4d6a-936e-9f82009bf013',6,$q$Is there anything about your future you want me to know?$q$,$q$Is there anything about your future you want me to know?$q$,NULL,7),
('af181248-1978-4d6a-936e-9f82009bf013',7,$q$What’s something you hope I remember about you?$q$,$q$What’s something you hope I remember about you?$q$,NULL,8),
('af181248-1978-4d6a-936e-9f82009bf013',8,$q$What question would you like to ask me?$q$,$q$What question would you like to ask me?$q$,NULL,9),
('af181248-1978-4d6a-936e-9f82009bf013',9,$q$If you could leave me with one honest thought, what would it be?$q$,$q$If you could leave me with one honest thought, what would it be?$q$,NULL,10);
INSERT INTO public.chapters(id,app,position,number,title,description,is_nosy) VALUES ('e6b45b88-8efa-47c9-af4c-2f0a5ea5f097','friendship',0,1,$q$The Introduction$q$,$q$Who you are and how to find you.$q$,false);
INSERT INTO public.questions(chapter_id,position,text,original_text,subsection,source_number) VALUES
('e6b45b88-8efa-47c9-af4c-2f0a5ea5f097',0,$q$What’s your name?$q$,$q$What’s your name?$q$,NULL,1),
('e6b45b88-8efa-47c9-af4c-2f0a5ea5f097',1,$q$What do you prefer to be called?$q$,$q$What do you prefer to be called?$q$,NULL,2),
('e6b45b88-8efa-47c9-af4c-2f0a5ea5f097',2,$q$Do you have any nicknames?$q$,$q$Do you have any nicknames?$q$,NULL,3),
('e6b45b88-8efa-47c9-af4c-2f0a5ea5f097',3,$q$How old are you?$q$,$q$How old are you?$q$,NULL,4),
('e6b45b88-8efa-47c9-af4c-2f0a5ea5f097',4,$q$When is your birthday?$q$,$q$When is your birthday?$q$,NULL,5),
('e6b45b88-8efa-47c9-af4c-2f0a5ea5f097',5,$q$Where are you from?$q$,$q$Where are you from?$q$,NULL,6),
('e6b45b88-8efa-47c9-af4c-2f0a5ea5f097',6,$q$Where do you currently live? You can keep this general.$q$,$q$Where do you currently live? You can keep this general.$q$,NULL,7),
('e6b45b88-8efa-47c9-af4c-2f0a5ea5f097',7,$q$How would you describe yourself?$q$,$q$How would you describe yourself?$q$,NULL,8),
('e6b45b88-8efa-47c9-af4c-2f0a5ea5f097',8,$q$How would your friends describe you?$q$,$q$How would your friends describe you?$q$,NULL,9),
('e6b45b88-8efa-47c9-af4c-2f0a5ea5f097',9,$q$What’s something people misunderstand about you?$q$,$q$What’s something people misunderstand about you?$q$,NULL,10);
INSERT INTO public.chapters(id,app,position,number,title,description,is_nosy) VALUES ('e8f2aed6-d531-44dd-9139-c20a532eeab8','friendship',1,2,$q$The Face Behind the Friendship$q$,$q$Appearance and personal style.$q$,false);
INSERT INTO public.questions(chapter_id,position,text,original_text,subsection,source_number) VALUES
('e8f2aed6-d531-44dd-9139-c20a532eeab8',0,$q$How tall are you?$q$,$q$How tall are you?$q$,NULL,1),
('e8f2aed6-d531-44dd-9139-c20a532eeab8',1,$q$How would you describe your body type?$q$,$q$How would you describe your body type?$q$,NULL,2),
('e8f2aed6-d531-44dd-9139-c20a532eeab8',2,$q$How would you describe your appearance?$q$,$q$How would you describe your appearance?$q$,NULL,3),
('e8f2aed6-d531-44dd-9139-c20a532eeab8',3,$q$What’s your eye colour?$q$,$q$What’s your eye colour?$q$,NULL,4),
('e8f2aed6-d531-44dd-9139-c20a532eeab8',4,$q$What’s your natural hair colour?$q$,$q$What’s your natural hair colour?$q$,NULL,5),
('e8f2aed6-d531-44dd-9139-c20a532eeab8',5,$q$Do you have tattoos or piercings?$q$,$q$Do you have tattoos or piercings?$q$,NULL,6),
('e8f2aed6-d531-44dd-9139-c20a532eeab8',6,$q$How would you describe your style?$q$,$q$How would you describe your style?$q$,NULL,7),
('e8f2aed6-d531-44dd-9139-c20a532eeab8',7,$q$What’s something people notice about you?$q$,$q$What’s something people notice about you?$q$,NULL,8),
('e8f2aed6-d531-44dd-9139-c20a532eeab8',8,$q$Are you comfortable sharing a photograph?$q$,$q$Are you comfortable sharing a photograph?$q$,NULL,9),
('e8f2aed6-d531-44dd-9139-c20a532eeab8',9,$q$What’s something about you that pictures don’t capture?$q$,$q$What’s something about you that pictures don’t capture?$q$,NULL,10);
INSERT INTO public.chapters(id,app,position,number,title,description,is_nosy) VALUES ('113ea493-e568-4452-82f6-ca1bdd42714f','friendship',2,3,$q$Your Particular Brand of Chaos$q$,$q$Personality, humour, habits, and interests.$q$,false);
INSERT INTO public.questions(chapter_id,position,text,original_text,subsection,source_number) VALUES
('113ea493-e568-4452-82f6-ca1bdd42714f',0,$q$Are you introverted, extroverted, or somewhere in between?$q$,$q$Are you introverted, extroverted, or somewhere in between?$q$,NULL,1),
('113ea493-e568-4452-82f6-ca1bdd42714f',1,$q$What’s your sense of humour?$q$,$q$What’s your sense of humour?$q$,NULL,2),
('113ea493-e568-4452-82f6-ca1bdd42714f',2,$q$What’s a topic you could talk about forever?$q$,$q$What’s a topic you could talk about forever?$q$,NULL,3),
('113ea493-e568-4452-82f6-ca1bdd42714f',3,$q$What’s your most irrational pet peeve?$q$,$q$What’s your most irrational pet peeve?$q$,NULL,4),
('113ea493-e568-4452-82f6-ca1bdd42714f',4,$q$What’s a tiny thing that makes you happy?$q$,$q$What’s a tiny thing that makes you happy?$q$,NULL,5),
('113ea493-e568-4452-82f6-ca1bdd42714f',5,$q$What’s something you’re passionate about?$q$,$q$What’s something you’re passionate about?$q$,NULL,6),
('113ea493-e568-4452-82f6-ca1bdd42714f',6,$q$What’s something you’re unusually good at?$q$,$q$What’s something you’re unusually good at?$q$,NULL,7),
('113ea493-e568-4452-82f6-ca1bdd42714f',7,$q$What’s something you’re terrible at?$q$,$q$What’s something you’re terrible at?$q$,NULL,8),
('113ea493-e568-4452-82f6-ca1bdd42714f',8,$q$What’s a habit your friends tease you about?$q$,$q$What’s a habit your friends tease you about?$q$,NULL,9),
('113ea493-e568-4452-82f6-ca1bdd42714f',9,$q$What’s something you’re quietly proud of?$q$,$q$What’s something you’re quietly proud of?$q$,NULL,10);
INSERT INTO public.chapters(id,app,position,number,title,description,is_nosy) VALUES ('c02a277d-14f8-49c6-82b7-f61fde8ae4a1','friendship',3,4,$q$So, Why Do You Want to Be Friends?$q$,$q$What brought you here?$q$,false);
INSERT INTO public.questions(chapter_id,position,text,original_text,subsection,source_number) VALUES
('c02a277d-14f8-49c6-82b7-f61fde8ae4a1',0,$q$What made you want to get to know me?$q$,$q$What made you want to get to know me?$q$,NULL,1),
('c02a277d-14f8-49c6-82b7-f61fde8ae4a1',1,$q$What was your first impression of me?$q$,$q$What was your first impression of me?$q$,NULL,2),
('c02a277d-14f8-49c6-82b7-f61fde8ae4a1',2,$q$What caught your attention?$q$,$q$What caught your attention?$q$,NULL,3),
('c02a277d-14f8-49c6-82b7-f61fde8ae4a1',3,$q$What do you think we might have in common?$q$,$q$What do you think we might have in common?$q$,NULL,4),
('c02a277d-14f8-49c6-82b7-f61fde8ae4a1',4,$q$What would you like to talk about together?$q$,$q$What would you like to talk about together?$q$,NULL,5),
('c02a277d-14f8-49c6-82b7-f61fde8ae4a1',5,$q$What kind of friendship are you hoping for?$q$,$q$What kind of friendship are you hoping for?$q$,NULL,6),
('c02a277d-14f8-49c6-82b7-f61fde8ae4a1',6,$q$Do you prefer making friends online or in person?$q$,$q$Do you prefer making friends online or in person?$q$,NULL,7),
('c02a277d-14f8-49c6-82b7-f61fde8ae4a1',7,$q$What makes you comfortable around someone new?$q$,$q$What makes you comfortable around someone new?$q$,NULL,8),
('c02a277d-14f8-49c6-82b7-f61fde8ae4a1',8,$q$What makes you want to keep getting to know someone?$q$,$q$What makes you want to keep getting to know someone?$q$,NULL,9),
('c02a277d-14f8-49c6-82b7-f61fde8ae4a1',9,$q$What’s something you’d like us to do together?$q$,$q$What’s something you’d like us to do together?$q$,NULL,10);
INSERT INTO public.chapters(id,app,position,number,title,description,is_nosy) VALUES ('4365a0c9-a21b-4e55-8d8a-0cf3bdba1cae','friendship',4,5,$q$The Friendship History Files$q$,$q$Past friendships, falling-outs, and lessons learned.$q$,false);
INSERT INTO public.questions(chapter_id,position,text,original_text,subsection,source_number) VALUES
('4365a0c9-a21b-4e55-8d8a-0cf3bdba1cae',0,$q$Do you have a lot of close friends or a small circle?$q$,$q$Do you have a lot of close friends or a small circle?$q$,NULL,1),
('4365a0c9-a21b-4e55-8d8a-0cf3bdba1cae',1,$q$How long have you known your closest friend?$q$,$q$How long have you known your closest friend?$q$,NULL,2),
('4365a0c9-a21b-4e55-8d8a-0cf3bdba1cae',2,$q$Have you ever had a friendship end painfully?$q$,$q$Have you ever had a friendship end painfully?$q$,NULL,3),
('4365a0c9-a21b-4e55-8d8a-0cf3bdba1cae',3,$q$Have you ever ended a friendship?$q$,$q$Have you ever ended a friendship?$q$,NULL,4),
('4365a0c9-a21b-4e55-8d8a-0cf3bdba1cae',4,$q$Have you ever been ghosted by a friend?$q$,$q$Have you ever been ghosted by a friend?$q$,NULL,5),
('4365a0c9-a21b-4e55-8d8a-0cf3bdba1cae',5,$q$Have you ever ghosted a friend?$q$,$q$Have you ever ghosted a friend?$q$,NULL,6),
('4365a0c9-a21b-4e55-8d8a-0cf3bdba1cae',6,$q$Have you ever fallen out with someone over a misunderstanding?$q$,$q$Have you ever fallen out with someone over a misunderstanding?$q$,NULL,7),
('4365a0c9-a21b-4e55-8d8a-0cf3bdba1cae',7,$q$Have you ever had a friend betray your trust?$q$,$q$Have you ever had a friend betray your trust?$q$,NULL,8),
('4365a0c9-a21b-4e55-8d8a-0cf3bdba1cae',8,$q$Have you ever been the friend who made a mistake?$q$,$q$Have you ever been the friend who made a mistake?$q$,NULL,9),
('4365a0c9-a21b-4e55-8d8a-0cf3bdba1cae',9,$q$Have you ever reconciled with someone after a falling-out?$q$,$q$Have you ever reconciled with someone after a falling-out?$q$,NULL,10),
('4365a0c9-a21b-4e55-8d8a-0cf3bdba1cae',10,$q$Are you still in contact with former friends?$q$,$q$Are you still in contact with former friends?$q$,NULL,11),
('4365a0c9-a21b-4e55-8d8a-0cf3bdba1cae',11,$q$Have you ever had a friendship become one-sided?$q$,$q$Have you ever had a friendship become one-sided?$q$,NULL,12),
('4365a0c9-a21b-4e55-8d8a-0cf3bdba1cae',12,$q$Have you ever felt excluded by a friend group?$q$,$q$Have you ever felt excluded by a friend group?$q$,NULL,13),
('4365a0c9-a21b-4e55-8d8a-0cf3bdba1cae',13,$q$What’s the biggest friendship lesson you’ve learned?$q$,$q$What’s the biggest friendship lesson you’ve learned?$q$,NULL,14),
('4365a0c9-a21b-4e55-8d8a-0cf3bdba1cae',14,$q$What behaviour would make you end a friendship?$q$,$q$What behaviour would make you end a friendship?$q$,NULL,15);
INSERT INTO public.chapters(id,app,position,number,title,description,is_nosy) VALUES ('88197fac-7591-4cf3-9e10-5e3a1e4d68b7','friendship',5,6,$q$What Kind of Friend Are You?$q$,$q$Loyalty, support, communication, and everyday friendship.$q$,false);
INSERT INTO public.questions(chapter_id,position,text,original_text,subsection,source_number) VALUES
('88197fac-7591-4cf3-9e10-5e3a1e4d68b7',0,$q$Are you someone who checks in regularly?$q$,$q$Are you someone who checks in regularly?$q$,NULL,1),
('88197fac-7591-4cf3-9e10-5e3a1e4d68b7',1,$q$Do you prefer frequent messages or occasional catch-ups?$q$,$q$Do you prefer frequent messages or occasional catch-ups?$q$,NULL,2),
('88197fac-7591-4cf3-9e10-5e3a1e4d68b7',2,$q$Are you comfortable with spontaneous calls?$q$,$q$Are you comfortable with spontaneous calls?$q$,NULL,3),
('88197fac-7591-4cf3-9e10-5e3a1e4d68b7',3,$q$How do you show friends you care?$q$,$q$How do you show friends you care?$q$,NULL,4),
('88197fac-7591-4cf3-9e10-5e3a1e4d68b7',4,$q$How do you like friends to show they care?$q$,$q$How do you like friends to show they care?$q$,NULL,5),
('88197fac-7591-4cf3-9e10-5e3a1e4d68b7',5,$q$Are you good at remembering little details?$q$,$q$Are you good at remembering little details?$q$,NULL,6),
('88197fac-7591-4cf3-9e10-5e3a1e4d68b7',6,$q$Do you enjoy celebrating your friends’ achievements?$q$,$q$Do you enjoy celebrating your friends’ achievements?$q$,NULL,7),
('88197fac-7591-4cf3-9e10-5e3a1e4d68b7',7,$q$How do you support someone having a bad day?$q$,$q$How do you support someone having a bad day?$q$,NULL,8),
('88197fac-7591-4cf3-9e10-5e3a1e4d68b7',8,$q$Are you comfortable giving honest advice?$q$,$q$Are you comfortable giving honest advice?$q$,NULL,9),
('88197fac-7591-4cf3-9e10-5e3a1e4d68b7',9,$q$Do you prefer advice, comfort, or distraction when upset?$q$,$q$Do you prefer advice, comfort, or distraction when upset?$q$,NULL,10),
('88197fac-7591-4cf3-9e10-5e3a1e4d68b7',10,$q$What does loyalty mean to you?$q$,$q$What does loyalty mean to you?$q$,NULL,11),
('88197fac-7591-4cf3-9e10-5e3a1e4d68b7',11,$q$How do you handle misunderstandings?$q$,$q$How do you handle misunderstandings?$q$,NULL,12),
('88197fac-7591-4cf3-9e10-5e3a1e4d68b7',12,$q$How do you respond when a friend needs space?$q$,$q$How do you respond when a friend needs space?$q$,NULL,13),
('88197fac-7591-4cf3-9e10-5e3a1e4d68b7',13,$q$What makes you feel appreciated in a friendship?$q$,$q$What makes you feel appreciated in a friendship?$q$,NULL,14),
('88197fac-7591-4cf3-9e10-5e3a1e4d68b7',14,$q$What kind of friend do you hope to be?$q$,$q$What kind of friend do you hope to be?$q$,NULL,15);
INSERT INTO public.chapters(id,app,position,number,title,description,is_nosy) VALUES ('fc652a84-3a2e-4162-8d81-279ffc9f05d2','friendship',6,7,$q$The Social Battery & Boundaries Department$q$,$q$Personal space, social preferences, and communication boundaries.$q$,false);
INSERT INTO public.questions(chapter_id,position,text,original_text,subsection,source_number) VALUES
('fc652a84-3a2e-4162-8d81-279ffc9f05d2',0,$q$How much social interaction do you usually enjoy?$q$,$q$How much social interaction do you usually enjoy?$q$,NULL,1),
('fc652a84-3a2e-4162-8d81-279ffc9f05d2',1,$q$Do you need time alone after socializing?$q$,$q$Do you need time alone after socializing?$q$,NULL,2),
('fc652a84-3a2e-4162-8d81-279ffc9f05d2',2,$q$Do you enjoy group settings or one-on-one conversations?$q$,$q$Do you enjoy group settings or one-on-one conversations?$q$,NULL,3),
('fc652a84-3a2e-4162-8d81-279ffc9f05d2',3,$q$Are you comfortable making plans in advance?$q$,$q$Are you comfortable making plans in advance?$q$,NULL,4),
('fc652a84-3a2e-4162-8d81-279ffc9f05d2',4,$q$How do you feel about last-minute invitations?$q$,$q$How do you feel about last-minute invitations?$q$,NULL,5),
('fc652a84-3a2e-4162-8d81-279ffc9f05d2',5,$q$How do you communicate when you need space?$q$,$q$How do you communicate when you need space?$q$,NULL,6),
('fc652a84-3a2e-4162-8d81-279ffc9f05d2',6,$q$What friendship boundaries matter most to you?$q$,$q$What friendship boundaries matter most to you?$q$,NULL,7),
('fc652a84-3a2e-4162-8d81-279ffc9f05d2',7,$q$How do you feel about friends borrowing your belongings?$q$,$q$How do you feel about friends borrowing your belongings?$q$,NULL,8),
('fc652a84-3a2e-4162-8d81-279ffc9f05d2',8,$q$How do you feel about friends sharing personal information you’ve told them?$q$,$q$How do you feel about friends sharing personal information you’ve told them?$q$,NULL,9),
('fc652a84-3a2e-4162-8d81-279ffc9f05d2',9,$q$What would make you feel disrespected in a friendship?$q$,$q$What would make you feel disrespected in a friendship?$q$,NULL,10),
('fc652a84-3a2e-4162-8d81-279ffc9f05d2',10,$q$Do you prefer direct communication?$q$,$q$Do you prefer direct communication?$q$,NULL,11),
('fc652a84-3a2e-4162-8d81-279ffc9f05d2',11,$q$How do you handle a friend who overwhelms you?$q$,$q$How do you handle a friend who overwhelms you?$q$,NULL,12),
('fc652a84-3a2e-4162-8d81-279ffc9f05d2',12,$q$What does a healthy friendship look like?$q$,$q$What does a healthy friendship look like?$q$,NULL,13),
('fc652a84-3a2e-4162-8d81-279ffc9f05d2',13,$q$How much independence should friends have?$q$,$q$How much independence should friends have?$q$,NULL,14),
('fc652a84-3a2e-4162-8d81-279ffc9f05d2',14,$q$What should friends never expect from each other?$q$,$q$What should friends never expect from each other?$q$,NULL,15);
INSERT INTO public.chapters(id,app,position,number,title,description,is_nosy) VALUES ('871dbc75-0718-4263-9c71-515c755c8134','friendship',7,8,$q$The Moral Compass$q$,$q$Religion, LGBTQ+ acceptance, equality, politics, and values.$q$,false);
INSERT INTO public.questions(chapter_id,position,text,original_text,subsection,source_number) VALUES
('871dbc75-0718-4263-9c71-515c755c8134',0,$q$Are you religious, spiritual, both, or neither?$q$,$q$Are you religious, spiritual, both, or neither?$q$,NULL,1),
('871dbc75-0718-4263-9c71-515c755c8134',1,$q$Which faith or belief system, if any, do you follow?$q$,$q$Which faith or belief system, if any, do you follow?$q$,NULL,2),
('871dbc75-0718-4263-9c71-515c755c8134',2,$q$How important are your beliefs to your everyday life?$q$,$q$How important are your beliefs to your everyday life?$q$,NULL,3),
('871dbc75-0718-4263-9c71-515c755c8134',3,$q$Can people with different beliefs maintain a close friendship?$q$,$q$Can people with different beliefs maintain a close friendship?$q$,NULL,4),
('871dbc75-0718-4263-9c71-515c755c8134',4,$q$Would you expect a friend to adopt your religious beliefs?$q$,$q$Would you expect a friend to adopt your religious beliefs?$q$,NULL,5),
('871dbc75-0718-4263-9c71-515c755c8134',5,$q$Do you support LGBTQ+ people’s right to live openly?$q$,$q$Do you support LGBTQ+ people’s right to live openly?$q$,NULL,6),
('871dbc75-0718-4263-9c71-515c755c8134',6,$q$What are your views on same-sex relationships and marriage?$q$,$q$What are your views on same-sex relationships and marriage?$q$,NULL,7),
('871dbc75-0718-4263-9c71-515c755c8134',7,$q$What are your views on transgender people?$q$,$q$What are your views on transgender people?$q$,NULL,8),
('871dbc75-0718-4263-9c71-515c755c8134',8,$q$Would you stand up for a friend experiencing discrimination?$q$,$q$Would you stand up for a friend experiencing discrimination?$q$,NULL,9),
('871dbc75-0718-4263-9c71-515c755c8134',9,$q$What are your views on racial equality?$q$,$q$What are your views on racial equality?$q$,NULL,10),
('871dbc75-0718-4263-9c71-515c755c8134',10,$q$What are your views on feminism and gender equality?$q$,$q$What are your views on feminism and gender equality?$q$,NULL,11),
('871dbc75-0718-4263-9c71-515c755c8134',11,$q$What are your views on abortion and reproductive rights?$q$,$q$What are your views on abortion and reproductive rights?$q$,NULL,12),
('871dbc75-0718-4263-9c71-515c755c8134',12,$q$How would you describe your political outlook?$q$,$q$How would you describe your political outlook?$q$,NULL,13),
('871dbc75-0718-4263-9c71-515c755c8134',13,$q$Can you maintain a friendship with someone who disagrees with you politically?$q$,$q$Can you maintain a friendship with someone who disagrees with you politically?$q$,NULL,14),
('871dbc75-0718-4263-9c71-515c755c8134',14,$q$What belief or value would make a friendship difficult to maintain?$q$,$q$What belief or value would make a friendship difficult to maintain?$q$,NULL,15);
INSERT INTO public.chapters(id,app,position,number,title,description,is_nosy) VALUES ('238b6a82-0cce-45d0-8d79-ce3d1401e36d','friendship',8,9,$q$The Family & Personal Life Files$q$,$q$The people, places, and experiences that shape you.$q$,false);
INSERT INTO public.questions(chapter_id,position,text,original_text,subsection,source_number) VALUES
('238b6a82-0cce-45d0-8d79-ce3d1401e36d',0,$q$Are you close with your family?$q$,$q$Are you close with your family?$q$,NULL,1),
('238b6a82-0cce-45d0-8d79-ce3d1401e36d',1,$q$Do you have siblings?$q$,$q$Do you have siblings?$q$,NULL,2),
('238b6a82-0cce-45d0-8d79-ce3d1401e36d',2,$q$What was your childhood like?$q$,$q$What was your childhood like?$q$,NULL,3),
('238b6a82-0cce-45d0-8d79-ce3d1401e36d',3,$q$Are there family relationships that are complicated?$q$,$q$Are there family relationships that are complicated?$q$,NULL,4),
('238b6a82-0cce-45d0-8d79-ce3d1401e36d',4,$q$What role does family play in your life?$q$,$q$What role does family play in your life?$q$,NULL,5),
('238b6a82-0cce-45d0-8d79-ce3d1401e36d',5,$q$Do you enjoy spending time with family?$q$,$q$Do you enjoy spending time with family?$q$,NULL,6),
('238b6a82-0cce-45d0-8d79-ce3d1401e36d',6,$q$Do you have pets?$q$,$q$Do you have pets?$q$,NULL,7),
('238b6a82-0cce-45d0-8d79-ce3d1401e36d',7,$q$What does your living situation look like?$q$,$q$What does your living situation look like?$q$,NULL,8),
('238b6a82-0cce-45d0-8d79-ce3d1401e36d',8,$q$What does a normal week look like?$q$,$q$What does a normal week look like?$q$,NULL,9),
('238b6a82-0cce-45d0-8d79-ce3d1401e36d',9,$q$What’s something about your everyday life you’d like me to understand?$q$,$q$What’s something about your everyday life you’d like me to understand?$q$,NULL,10);
INSERT INTO public.chapters(id,app,position,number,title,description,is_nosy) VALUES ('c2a9a95b-e126-49c3-a375-c10ca4715de1','friendship',9,10,$q$The Socials Directory$q$,$q$Where else can we find you?$q$,false);
INSERT INTO public.questions(chapter_id,position,text,original_text,subsection,source_number) VALUES
('c2a9a95b-e126-49c3-a375-c10ca4715de1',0,$q$Which platform do you use most?$q$,$q$Which platform do you use most?$q$,$q$Questions$q$,1),
('c2a9a95b-e126-49c3-a375-c10ca4715de1',1,$q$Where do you prefer messaging?$q$,$q$Where do you prefer messaging?$q$,$q$Questions$q$,2),
('c2a9a95b-e126-49c3-a375-c10ca4715de1',2,$q$Are you active online?$q$,$q$Are you active online?$q$,$q$Questions$q$,3),
('c2a9a95b-e126-49c3-a375-c10ca4715de1',3,$q$Do you post often or mostly browse?$q$,$q$Do you post often or mostly browse?$q$,$q$Questions$q$,4),
('c2a9a95b-e126-49c3-a375-c10ca4715de1',4,$q$Are your accounts public or private?$q$,$q$Are your accounts public or private?$q$,$q$Questions$q$,5),
('c2a9a95b-e126-49c3-a375-c10ca4715de1',5,$q$Are you comfortable with a new friend following you?$q$,$q$Are you comfortable with a new friend following you?$q$,$q$Questions$q$,6),
('c2a9a95b-e126-49c3-a375-c10ca4715de1',6,$q$Do you prefer sharing social media early or after getting to know someone?$q$,$q$Do you prefer sharing social media early or after getting to know someone?$q$,$q$Questions$q$,7),
('c2a9a95b-e126-49c3-a375-c10ca4715de1',7,$q$Is there a platform you prefer not to share?$q$,$q$Is there a platform you prefer not to share?$q$,$q$Questions$q$,8);
INSERT INTO public.chapters(id,app,position,number,title,description,is_nosy) VALUES ('f369f1e5-d94a-4a37-925f-75ca5e91be40','friendship',10,11,$q$The Friendship Red Flag Department$q$,$q$The nosy questions about how you behave as a friend.$q$,false);
INSERT INTO public.questions(chapter_id,position,text,original_text,subsection,source_number) VALUES
('f369f1e5-d94a-4a37-925f-75ca5e91be40',0,$q$Have you ever been jealous of a friend’s other friendships?$q$,$q$Have you ever been jealous of a friend’s other friendships?$q$,NULL,1),
('f369f1e5-d94a-4a37-925f-75ca5e91be40',1,$q$Have you ever felt replaced by a friend?$q$,$q$Have you ever felt replaced by a friend?$q$,NULL,2),
('f369f1e5-d94a-4a37-925f-75ca5e91be40',2,$q$Have you ever competed with a friend?$q$,$q$Have you ever competed with a friend?$q$,NULL,3),
('f369f1e5-d94a-4a37-925f-75ca5e91be40',3,$q$Have you ever talked behind a friend’s back?$q$,$q$Have you ever talked behind a friend’s back?$q$,NULL,4),
('f369f1e5-d94a-4a37-925f-75ca5e91be40',4,$q$Have you ever kept a friend’s secret that was difficult to keep?$q$,$q$Have you ever kept a friend’s secret that was difficult to keep?$q$,NULL,5),
('f369f1e5-d94a-4a37-925f-75ca5e91be40',5,$q$Have you ever broken someone’s trust?$q$,$q$Have you ever broken someone’s trust?$q$,NULL,6),
('f369f1e5-d94a-4a37-925f-75ca5e91be40',6,$q$Have you ever been the person who made a friendship one-sided?$q$,$q$Have you ever been the person who made a friendship one-sided?$q$,NULL,7),
('f369f1e5-d94a-4a37-925f-75ca5e91be40',7,$q$Have you ever avoided a difficult conversation?$q$,$q$Have you ever avoided a difficult conversation?$q$,NULL,8),
('f369f1e5-d94a-4a37-925f-75ca5e91be40',8,$q$Have you ever stayed friends with someone you didn’t particularly like?$q$,$q$Have you ever stayed friends with someone you didn’t particularly like?$q$,NULL,9),
('f369f1e5-d94a-4a37-925f-75ca5e91be40',9,$q$Have you ever maintained a friendship out of obligation?$q$,$q$Have you ever maintained a friendship out of obligation?$q$,NULL,10),
('f369f1e5-d94a-4a37-925f-75ca5e91be40',10,$q$What’s something you struggle with as a friend?$q$,$q$What’s something you struggle with as a friend?$q$,NULL,11),
('f369f1e5-d94a-4a37-925f-75ca5e91be40',11,$q$What’s your biggest friendship red flag?$q$,$q$What’s your biggest friendship red flag?$q$,NULL,12),
('f369f1e5-d94a-4a37-925f-75ca5e91be40',12,$q$What’s your biggest friendship green flag?$q$,$q$What’s your biggest friendship green flag?$q$,NULL,13),
('f369f1e5-d94a-4a37-925f-75ca5e91be40',13,$q$What behaviour makes you lose respect for a friend?$q$,$q$What behaviour makes you lose respect for a friend?$q$,NULL,14),
('f369f1e5-d94a-4a37-925f-75ca5e91be40',14,$q$What would make you walk away from a friendship?$q$,$q$What would make you walk away from a friendship?$q$,NULL,15);
INSERT INTO public.chapters(id,app,position,number,title,description,is_nosy) VALUES ('2cae2622-d421-4c1c-b1f7-15c21fe86abf','friendship',11,12,$q$The Completely Unnecessary Nosiness Department$q$,$q$Because friendship requires a little harmless investigation.$q$,false);
INSERT INTO public.questions(chapter_id,position,text,original_text,subsection,source_number) VALUES
('2cae2622-d421-4c1c-b1f7-15c21fe86abf',0,$q$What’s the most embarrassing thing you’ve done in public?$q$,$q$What’s the most embarrassing thing you’ve done in public?$q$,NULL,1),
('2cae2622-d421-4c1c-b1f7-15c21fe86abf',1,$q$What’s the strangest thing you’ve ever Googled?$q$,$q$What’s the strangest thing you’ve ever Googled?$q$,NULL,2),
('2cae2622-d421-4c1c-b1f7-15c21fe86abf',2,$q$Have you ever accidentally liked an old social media post?$q$,$q$Have you ever accidentally liked an old social media post?$q$,NULL,3),
('2cae2622-d421-4c1c-b1f7-15c21fe86abf',3,$q$Have you ever snooped through someone’s profile?$q$,$q$Have you ever snooped through someone’s profile?$q$,NULL,4),
('2cae2622-d421-4c1c-b1f7-15c21fe86abf',4,$q$What’s your most irrational fear?$q$,$q$What’s your most irrational fear?$q$,NULL,5),
('2cae2622-d421-4c1c-b1f7-15c21fe86abf',5,$q$What’s your most controversial harmless opinion?$q$,$q$What’s your most controversial harmless opinion?$q$,NULL,6),
('2cae2622-d421-4c1c-b1f7-15c21fe86abf',6,$q$What’s your biggest ick?$q$,$q$What’s your biggest ick?$q$,NULL,7),
('2cae2622-d421-4c1c-b1f7-15c21fe86abf',7,$q$What’s the pettiest thing you’ve ever done?$q$,$q$What’s the pettiest thing you’ve ever done?$q$,NULL,8),
('2cae2622-d421-4c1c-b1f7-15c21fe86abf',8,$q$What’s something you pretend not to enjoy?$q$,$q$What’s something you pretend not to enjoy?$q$,NULL,9),
('2cae2622-d421-4c1c-b1f7-15c21fe86abf',9,$q$What’s a secret talent you have?$q$,$q$What’s a secret talent you have?$q$,NULL,10),
('2cae2622-d421-4c1c-b1f7-15c21fe86abf',10,$q$What’s the weirdest thing you own?$q$,$q$What’s the weirdest thing you own?$q$,NULL,11),
('2cae2622-d421-4c1c-b1f7-15c21fe86abf',11,$q$What’s something you judge people for?$q$,$q$What’s something you judge people for?$q$,NULL,12),
('2cae2622-d421-4c1c-b1f7-15c21fe86abf',12,$q$What’s the most ridiculous argument you’ve had?$q$,$q$What’s the most ridiculous argument you’ve had?$q$,NULL,13),
('2cae2622-d421-4c1c-b1f7-15c21fe86abf',13,$q$What’s a confession you can make without getting yourself into trouble?$q$,$q$What’s a confession you can make without getting yourself into trouble?$q$,NULL,14),
('2cae2622-d421-4c1c-b1f7-15c21fe86abf',14,$q$What’s something people would never guess about you?$q$,$q$What’s something people would never guess about you?$q$,NULL,15);
INSERT INTO public.chapters(id,app,position,number,title,description,is_nosy) VALUES ('d4e22026-42d2-4592-b192-c69fa8a9f3af','friendship',12,13,$q$The Final Friendship Interview$q$,$q$The last few things.$q$,false);
INSERT INTO public.questions(chapter_id,position,text,original_text,subsection,source_number) VALUES
('d4e22026-42d2-4592-b192-c69fa8a9f3af',0,$q$What’s your favourite thing about a good friendship?$q$,$q$What’s your favourite thing about a good friendship?$q$,NULL,1),
('d4e22026-42d2-4592-b192-c69fa8a9f3af',1,$q$What’s something you’ve always wanted to do with a friend?$q$,$q$What’s something you’ve always wanted to do with a friend?$q$,NULL,2),
('d4e22026-42d2-4592-b192-c69fa8a9f3af',2,$q$What makes you feel genuinely appreciated?$q$,$q$What makes you feel genuinely appreciated?$q$,NULL,3),
('d4e22026-42d2-4592-b192-c69fa8a9f3af',3,$q$What kind of memories would you like to make?$q$,$q$What kind of memories would you like to make?$q$,NULL,4),
('d4e22026-42d2-4592-b192-c69fa8a9f3af',4,$q$What’s something you wish more people understood about friendship?$q$,$q$What’s something you wish more people understood about friendship?$q$,NULL,5),
('d4e22026-42d2-4592-b192-c69fa8a9f3af',5,$q$Which question made you think the most?$q$,$q$Which question made you think the most?$q$,NULL,6),
('d4e22026-42d2-4592-b192-c69fa8a9f3af',6,$q$Was there anything you found difficult to answer?$q$,$q$Was there anything you found difficult to answer?$q$,NULL,7),
('d4e22026-42d2-4592-b192-c69fa8a9f3af',7,$q$Is there anything you wish I’d asked?$q$,$q$Is there anything you wish I’d asked?$q$,NULL,8),
('d4e22026-42d2-4592-b192-c69fa8a9f3af',8,$q$What’s something you’d like to ask me?$q$,$q$What’s something you’d like to ask me?$q$,NULL,9),
('d4e22026-42d2-4592-b192-c69fa8a9f3af',9,$q$What would you like me to remember about you?$q$,$q$What would you like me to remember about you?$q$,NULL,10);
INSERT INTO public.chapters(id,app,position,number,title,description,is_nosy) VALUES ('8ae2d5ea-14ef-41f7-8953-fdcbe6e8a424','jar',0,1,$q$The Midnight Conversation Jar$q$,$q$$q$,false);
INSERT INTO public.questions(chapter_id,position,text,original_text,subsection,source_number) VALUES
('8ae2d5ea-14ef-41f7-8953-fdcbe6e8a424',0,$q$What’s something you think about more often than you admit?$q$,$q$What’s something you think about more often than you admit?$q$,NULL,1),
('8ae2d5ea-14ef-41f7-8953-fdcbe6e8a424',1,$q$What’s a memory you wish you could revisit?$q$,$q$What’s a memory you wish you could revisit?$q$,NULL,2),
('8ae2d5ea-14ef-41f7-8953-fdcbe6e8a424',2,$q$What’s something you miss about being younger?$q$,$q$What’s something you miss about being younger?$q$,NULL,3),
('8ae2d5ea-14ef-41f7-8953-fdcbe6e8a424',3,$q$What’s a dream you haven’t told many people about?$q$,$q$What’s a dream you haven’t told many people about?$q$,NULL,4),
('8ae2d5ea-14ef-41f7-8953-fdcbe6e8a424',4,$q$When do you feel most understood?$q$,$q$When do you feel most understood?$q$,NULL,5),
('8ae2d5ea-14ef-41f7-8953-fdcbe6e8a424',5,$q$What’s something you’re afraid of losing?$q$,$q$What’s something you’re afraid of losing?$q$,NULL,6),
('8ae2d5ea-14ef-41f7-8953-fdcbe6e8a424',6,$q$What’s a moment that changed your perspective?$q$,$q$What’s a moment that changed your perspective?$q$,NULL,7),
('8ae2d5ea-14ef-41f7-8953-fdcbe6e8a424',7,$q$What’s something you wish you could tell your younger self?$q$,$q$What’s something you wish you could tell your younger self?$q$,NULL,8),
('8ae2d5ea-14ef-41f7-8953-fdcbe6e8a424',8,$q$What’s a question you wish someone would ask you?$q$,$q$What’s a question you wish someone would ask you?$q$,NULL,9),
('8ae2d5ea-14ef-41f7-8953-fdcbe6e8a424',9,$q$What’s something you hope happens in your future?$q$,$q$What’s something you hope happens in your future?$q$,NULL,10);
INSERT INTO public.chapters(id,app,position,number,title,description,is_nosy) VALUES ('1406413c-2a67-4cce-8334-ae2315557915','jar',1,2,$q$The Unnecessarily Specific Questions$q$,$q$$q$,false);
INSERT INTO public.questions(chapter_id,position,text,original_text,subsection,source_number) VALUES
('1406413c-2a67-4cce-8334-ae2315557915',0,$q$What’s your most irrational food opinion?$q$,$q$What’s your most irrational food opinion?$q$,NULL,1),
('1406413c-2a67-4cce-8334-ae2315557915',1,$q$What’s a completely harmless thing you refuse to compromise on?$q$,$q$What’s a completely harmless thing you refuse to compromise on?$q$,NULL,2),
('1406413c-2a67-4cce-8334-ae2315557915',2,$q$What’s the weirdest thing you’ve ever eaten?$q$,$q$What’s the weirdest thing you’ve ever eaten?$q$,NULL,3),
('1406413c-2a67-4cce-8334-ae2315557915',3,$q$What’s something you do when nobody is watching?$q$,$q$What’s something you do when nobody is watching?$q$,NULL,4),
('1406413c-2a67-4cce-8334-ae2315557915',4,$q$What’s your most ridiculous purchase?$q$,$q$What’s your most ridiculous purchase?$q$,NULL,5),
('1406413c-2a67-4cce-8334-ae2315557915',5,$q$What’s a habit you know is annoying?$q$,$q$What’s a habit you know is annoying?$q$,NULL,6),
('1406413c-2a67-4cce-8334-ae2315557915',6,$q$What’s the strangest compliment you’ve received?$q$,$q$What’s the strangest compliment you’ve received?$q$,NULL,7),
('1406413c-2a67-4cce-8334-ae2315557915',7,$q$What’s something you are embarrassingly competitive about?$q$,$q$What’s something you are embarrassingly competitive about?$q$,NULL,8),
('1406413c-2a67-4cce-8334-ae2315557915',8,$q$What’s a hill you’ll die on even though it doesn’t matter?$q$,$q$What’s a hill you’ll die on even though it doesn’t matter?$q$,NULL,9),
('1406413c-2a67-4cce-8334-ae2315557915',9,$q$What’s the most chaotic thing you’ve done on impulse?$q$,$q$What’s the most chaotic thing you’ve done on impulse?$q$,NULL,10);
INSERT INTO public.chapters(id,app,position,number,title,description,is_nosy) VALUES ('93b68008-f90c-4183-9323-99c9140877c4','jar',2,3,$q$The Little Things That Matter$q$,$q$$q$,false);
INSERT INTO public.questions(chapter_id,position,text,original_text,subsection,source_number) VALUES
('93b68008-f90c-4183-9323-99c9140877c4',0,$q$What’s your favourite smell?$q$,$q$What’s your favourite smell?$q$,NULL,1),
('93b68008-f90c-4183-9323-99c9140877c4',1,$q$What’s a sound that makes you happy?$q$,$q$What’s a sound that makes you happy?$q$,NULL,2),
('93b68008-f90c-4183-9323-99c9140877c4',2,$q$What’s your comfort food?$q$,$q$What’s your comfort food?$q$,NULL,3),
('93b68008-f90c-4183-9323-99c9140877c4',3,$q$What’s your favourite time of day?$q$,$q$What’s your favourite time of day?$q$,NULL,4),
('93b68008-f90c-4183-9323-99c9140877c4',4,$q$What’s a tiny luxury you enjoy?$q$,$q$What’s a tiny luxury you enjoy?$q$,NULL,5),
('93b68008-f90c-4183-9323-99c9140877c4',5,$q$What’s your ideal rainy day?$q$,$q$What’s your ideal rainy day?$q$,NULL,6),
('93b68008-f90c-4183-9323-99c9140877c4',6,$q$What’s a small gesture that makes you feel appreciated?$q$,$q$What’s a small gesture that makes you feel appreciated?$q$,NULL,7),
('93b68008-f90c-4183-9323-99c9140877c4',7,$q$What’s something you collect?$q$,$q$What’s something you collect?$q$,NULL,8),
('93b68008-f90c-4183-9323-99c9140877c4',8,$q$What’s a place that makes you feel peaceful?$q$,$q$What’s a place that makes you feel peaceful?$q$,NULL,9),
('93b68008-f90c-4183-9323-99c9140877c4',9,$q$What’s a little thing that can instantly improve your mood?$q$,$q$What’s a little thing that can instantly improve your mood?$q$,NULL,10);
INSERT INTO public.chapters(id,app,position,number,title,description,is_nosy) VALUES ('c1d71e4f-3ff8-4a27-a754-a7ec2f19bbc0','jar',3,4,$q$The Relationship Reality Check$q$,$q$$q$,false);
INSERT INTO public.questions(chapter_id,position,text,original_text,subsection,source_number) VALUES
('c1d71e4f-3ff8-4a27-a754-a7ec2f19bbc0',0,$q$What does commitment mean to you?$q$,$q$What does commitment mean to you?$q$,NULL,1),
('c1d71e4f-3ff8-4a27-a754-a7ec2f19bbc0',1,$q$What does loyalty look like in practice?$q$,$q$What does loyalty look like in practice?$q$,NULL,2),
('c1d71e4f-3ff8-4a27-a754-a7ec2f19bbc0',2,$q$What does forgiveness mean to you?$q$,$q$What does forgiveness mean to you?$q$,NULL,3),
('c1d71e4f-3ff8-4a27-a754-a7ec2f19bbc0',3,$q$What is something you could never forgive?$q$,$q$What is something you could never forgive?$q$,NULL,4),
('c1d71e4f-3ff8-4a27-a754-a7ec2f19bbc0',4,$q$What should never be used as leverage in a relationship?$q$,$q$What should never be used as leverage in a relationship?$q$,NULL,5),
('c1d71e4f-3ff8-4a27-a754-a7ec2f19bbc0',5,$q$What do you believe partners owe each other?$q$,$q$What do you believe partners owe each other?$q$,NULL,6),
('c1d71e4f-3ff8-4a27-a754-a7ec2f19bbc0',6,$q$What does a fair compromise look like?$q$,$q$What does a fair compromise look like?$q$,NULL,7),
('c1d71e4f-3ff8-4a27-a754-a7ec2f19bbc0',7,$q$What would you do if you realized you were incompatible with someone you loved?$q$,$q$What would you do if you realized you were incompatible with someone you loved?$q$,NULL,8),
('c1d71e4f-3ff8-4a27-a754-a7ec2f19bbc0',8,$q$What should a partner never have to sacrifice to keep a relationship?$q$,$q$What should a partner never have to sacrifice to keep a relationship?$q$,NULL,9),
('c1d71e4f-3ff8-4a27-a754-a7ec2f19bbc0',9,$q$What would make you feel proud of the relationship you built?$q$,$q$What would make you feel proud of the relationship you built?$q$,NULL,10);
INSERT INTO public.chapters(id,app,position,number,title,description,is_nosy) VALUES ('d40e307e-b0ca-4be6-a39d-5d65bc001a82','jar',4,5,$q$The Confession Booth$q$,$q$$q$,false);
INSERT INTO public.questions(chapter_id,position,text,original_text,subsection,source_number) VALUES
('d40e307e-b0ca-4be6-a39d-5d65bc001a82',0,$q$What’s something you’ve never admitted out loud?$q$,$q$What’s something you’ve never admitted out loud?$q$,NULL,1),
('d40e307e-b0ca-4be6-a39d-5d65bc001a82',1,$q$What’s a harmless secret you’ve kept for years?$q$,$q$What’s a harmless secret you’ve kept for years?$q$,NULL,2),
('d40e307e-b0ca-4be6-a39d-5d65bc001a82',2,$q$Have you ever pretended to like something to impress someone?$q$,$q$Have you ever pretended to like something to impress someone?$q$,NULL,3),
('d40e307e-b0ca-4be6-a39d-5d65bc001a82',3,$q$Have you ever lied to avoid an awkward situation?$q$,$q$Have you ever lied to avoid an awkward situation?$q$,NULL,4),
('d40e307e-b0ca-4be6-a39d-5d65bc001a82',4,$q$What’s something you regret saying?$q$,$q$What’s something you regret saying?$q$,NULL,5),
('d40e307e-b0ca-4be6-a39d-5d65bc001a82',5,$q$What’s something you regret not saying?$q$,$q$What’s something you regret not saying?$q$,NULL,6),
('d40e307e-b0ca-4be6-a39d-5d65bc001a82',6,$q$What’s a decision you made that surprised everyone?$q$,$q$What’s a decision you made that surprised everyone?$q$,NULL,7),
('d40e307e-b0ca-4be6-a39d-5d65bc001a82',7,$q$What’s something you wish you could do over?$q$,$q$What’s something you wish you could do over?$q$,NULL,8),
('d40e307e-b0ca-4be6-a39d-5d65bc001a82',8,$q$What’s something you are embarrassed to admit you care about?$q$,$q$What’s something you are embarrassed to admit you care about?$q$,NULL,9),
('d40e307e-b0ca-4be6-a39d-5d65bc001a82',9,$q$What’s one thing you want to be completely honest about?$q$,$q$What’s one thing you want to be completely honest about?$q$,NULL,10);
INSERT INTO public.chapters(id,app,position,number,title,description,is_nosy) VALUES ('05ee3d14-7b30-4581-b238-c2f677dfd6ae','romantic',18,19,$q$The Financial Situation$q$,$q$Money, spending habits, financial expectations, and the things people awkwardly avoid discussing.$q$,true);
INSERT INTO public.questions(chapter_id,position,text,original_text,subsection,source_number) VALUES
('05ee3d14-7b30-4581-b238-c2f677dfd6ae',0,$q$Are you generally a saver or a spender?$q$,$q$Are you generally a saver or a spender?$q$,NULL,1),
('05ee3d14-7b30-4581-b238-c2f677dfd6ae',1,$q$Are you good at managing your money?$q$,$q$Are you good at managing your money?$q$,NULL,2),
('05ee3d14-7b30-4581-b238-c2f677dfd6ae',2,$q$Do you tend to plan purchases or buy things impulsively?$q$,$q$Do you tend to plan purchases or buy things impulsively?$q$,NULL,3),
('05ee3d14-7b30-4581-b238-c2f677dfd6ae',3,$q$What’s something you happily spend money on?$q$,$q$What’s something you happily spend money on?$q$,NULL,4),
('05ee3d14-7b30-4581-b238-c2f677dfd6ae',4,$q$What’s something you refuse to spend too much money on?$q$,$q$What’s something you refuse to spend too much money on?$q$,NULL,5),
('05ee3d14-7b30-4581-b238-c2f677dfd6ae',5,$q$Do you consider yourself financially responsible?$q$,$q$Do you consider yourself financially responsible?$q$,NULL,6),
('05ee3d14-7b30-4581-b238-c2f677dfd6ae',6,$q$Do you have any significant financial goals?$q$,$q$Do you have any significant financial goals?$q$,NULL,7),
('05ee3d14-7b30-4581-b238-c2f677dfd6ae',7,$q$How important is financial stability to you?$q$,$q$How important is financial stability to you?$q$,NULL,8),
('05ee3d14-7b30-4581-b238-c2f677dfd6ae',8,$q$How do you feel about discussing finances with a partner?$q$,$q$How do you feel about discussing finances with a partner?$q$,NULL,9),
('05ee3d14-7b30-4581-b238-c2f677dfd6ae',9,$q$Do you believe couples should combine finances?$q$,$q$Do you believe couples should combine finances?$q$,NULL,10),
('05ee3d14-7b30-4581-b238-c2f677dfd6ae',10,$q$Would you prefer shared accounts, separate accounts, or a combination?$q$,$q$Would you prefer shared accounts, separate accounts, or a combination?$q$,NULL,11),
('05ee3d14-7b30-4581-b238-c2f677dfd6ae',11,$q$How should couples divide shared expenses?$q$,$q$How should couples divide shared expenses?$q$,NULL,12),
('05ee3d14-7b30-4581-b238-c2f677dfd6ae',12,$q$Should expenses be split equally or proportionally to income?$q$,$q$Should expenses be split equally or proportionally to income?$q$,NULL,13),
('05ee3d14-7b30-4581-b238-c2f677dfd6ae',13,$q$How would you feel if your partner earned significantly more than you?$q$,$q$How would you feel if your partner earned significantly more than you?$q$,NULL,14),
('05ee3d14-7b30-4581-b238-c2f677dfd6ae',14,$q$How would you feel if your partner earned significantly less?$q$,$q$How would you feel if your partner earned significantly less?$q$,NULL,15),
('05ee3d14-7b30-4581-b238-c2f677dfd6ae',15,$q$Would you be comfortable dating someone who was temporarily unemployed?$q$,$q$Would you be comfortable dating someone who was temporarily unemployed?$q$,NULL,16),
('05ee3d14-7b30-4581-b238-c2f677dfd6ae',16,$q$How do you feel about debt?$q$,$q$How do you feel about debt?$q$,NULL,17),
('05ee3d14-7b30-4581-b238-c2f677dfd6ae',17,$q$Do you think financial circumstances should affect someone’s dating prospects?$q$,$q$Do you think financial circumstances should affect someone’s dating prospects?$q$,NULL,18),
('05ee3d14-7b30-4581-b238-c2f677dfd6ae',18,$q$What does financial generosity mean to you?$q$,$q$What does financial generosity mean to you?$q$,NULL,19),
('05ee3d14-7b30-4581-b238-c2f677dfd6ae',19,$q$Would you ever financially support a partner through a difficult period?$q$,$q$Would you ever financially support a partner through a difficult period?$q$,NULL,20),
('05ee3d14-7b30-4581-b238-c2f677dfd6ae',20,$q$What financial expectations would you have of a long-term partner?$q$,$q$What financial expectations would you have of a long-term partner?$q$,NULL,21),
('05ee3d14-7b30-4581-b238-c2f677dfd6ae',21,$q$How important is home ownership to you?$q$,$q$How important is home ownership to you?$q$,NULL,22),
('05ee3d14-7b30-4581-b238-c2f677dfd6ae',22,$q$Do you have any financial circumstances a serious partner should eventually know about?$q$,$q$Do you have any financial circumstances a serious partner should eventually know about?$q$,NULL,23),
('05ee3d14-7b30-4581-b238-c2f677dfd6ae',23,$q$What would constitute financial dishonesty in a relationship?$q$,$q$What would constitute financial dishonesty in a relationship?$q$,NULL,24),
('05ee3d14-7b30-4581-b238-c2f677dfd6ae',24,$q$What’s your biggest financial pet peeve?$q$,$q$What’s your biggest financial pet peeve?$q$,NULL,25);
INSERT INTO public.chapters(id,app,position,number,title,description,is_nosy) VALUES ('840bf1fe-db68-4a0a-b20b-ef525ca422d8','romantic',19,20,$q$The Digital Footprint Investigation$q$,$q$Your online personality, secret accounts, social-media habits, and digital boundaries.$q$,true);
INSERT INTO public.questions(chapter_id,position,text,original_text,subsection,source_number) VALUES
('840bf1fe-db68-4a0a-b20b-ef525ca422d8',0,$q$Are you the same person online as you are in real life?$q$,$q$Are you the same person online as you are in real life?$q$,NULL,1),
('840bf1fe-db68-4a0a-b20b-ef525ca422d8',1,$q$Do you have more than one account on any social platform?$q$,$q$Do you have more than one account on any social platform?$q$,NULL,2),
('840bf1fe-db68-4a0a-b20b-ef525ca422d8',2,$q$Do you have private or secondary accounts?$q$,$q$Do you have private or secondary accounts?$q$,NULL,3),
('840bf1fe-db68-4a0a-b20b-ef525ca422d8',3,$q$Do you use social media to keep up with people you no longer speak to?$q$,$q$Do you use social media to keep up with people you no longer speak to?$q$,NULL,4),
('840bf1fe-db68-4a0a-b20b-ef525ca422d8',4,$q$Have you ever used an anonymous account to look at someone’s profile?$q$,$q$Have you ever used an anonymous account to look at someone’s profile?$q$,NULL,5),
('840bf1fe-db68-4a0a-b20b-ef525ca422d8',5,$q$Have you ever checked someone’s following list to investigate a situation?$q$,$q$Have you ever checked someone’s following list to investigate a situation?$q$,NULL,6),
('840bf1fe-db68-4a0a-b20b-ef525ca422d8',6,$q$Have you ever looked through someone’s tagged photographs?$q$,$q$Have you ever looked through someone’s tagged photographs?$q$,NULL,7),
('840bf1fe-db68-4a0a-b20b-ef525ca422d8',7,$q$Have you ever searched for information about someone before meeting them?$q$,$q$Have you ever searched for information about someone before meeting them?$q$,NULL,8),
('840bf1fe-db68-4a0a-b20b-ef525ca422d8',8,$q$Have you ever accidentally exposed yourself while investigating someone’s account?$q$,$q$Have you ever accidentally exposed yourself while investigating someone’s account?$q$,NULL,9),
('840bf1fe-db68-4a0a-b20b-ef525ca422d8',9,$q$Do you delete old posts?$q$,$q$Do you delete old posts?$q$,NULL,10),
('840bf1fe-db68-4a0a-b20b-ef525ca422d8',10,$q$Do you archive photographs or posts?$q$,$q$Do you archive photographs or posts?$q$,NULL,11),
('840bf1fe-db68-4a0a-b20b-ef525ca422d8',11,$q$Are you comfortable with a partner seeing your online presence?$q$,$q$Are you comfortable with a partner seeing your online presence?$q$,NULL,12),
('840bf1fe-db68-4a0a-b20b-ef525ca422d8',12,$q$Would you want a partner to post about you?$q$,$q$Would you want a partner to post about you?$q$,NULL,13),
('840bf1fe-db68-4a0a-b20b-ef525ca422d8',13,$q$Would you post your partner regularly?$q$,$q$Would you post your partner regularly?$q$,NULL,14),
('840bf1fe-db68-4a0a-b20b-ef525ca422d8',14,$q$Do you believe couples should share their relationship status publicly?$q$,$q$Do you believe couples should share their relationship status publicly?$q$,NULL,15),
('840bf1fe-db68-4a0a-b20b-ef525ca422d8',15,$q$How do you feel about liking attractive people’s photographs while in a relationship?$q$,$q$How do you feel about liking attractive people’s photographs while in a relationship?$q$,NULL,16),
('840bf1fe-db68-4a0a-b20b-ef525ca422d8',16,$q$What counts as inappropriate online flirting?$q$,$q$What counts as inappropriate online flirting?$q$,NULL,17),
('840bf1fe-db68-4a0a-b20b-ef525ca422d8',17,$q$Do you think private messages can constitute cheating?$q$,$q$Do you think private messages can constitute cheating?$q$,NULL,18),
('840bf1fe-db68-4a0a-b20b-ef525ca422d8',18,$q$How do you feel about partners maintaining private social-media accounts?$q$,$q$How do you feel about partners maintaining private social-media accounts?$q$,NULL,19),
('840bf1fe-db68-4a0a-b20b-ef525ca422d8',19,$q$Would you ever ask a partner to unfollow someone?$q$,$q$Would you ever ask a partner to unfollow someone?$q$,NULL,20),
('840bf1fe-db68-4a0a-b20b-ef525ca422d8',20,$q$Would you expect access to a partner’s phone?$q$,$q$Would you expect access to a partner’s phone?$q$,NULL,21),
('840bf1fe-db68-4a0a-b20b-ef525ca422d8',21,$q$Have you ever hidden an online interaction from a partner?$q$,$q$Have you ever hidden an online interaction from a partner?$q$,NULL,22),
('840bf1fe-db68-4a0a-b20b-ef525ca422d8',22,$q$Have you ever had an online interaction cause relationship problems?$q$,$q$Have you ever had an online interaction cause relationship problems?$q$,NULL,23),
('840bf1fe-db68-4a0a-b20b-ef525ca422d8',23,$q$What’s something you would never want a partner posting about you?$q$,$q$What’s something you would never want a partner posting about you?$q$,NULL,24),
('840bf1fe-db68-4a0a-b20b-ef525ca422d8',24,$q$What’s your biggest social-media-related relationship pet peeve?$q$,$q$What’s your biggest social-media-related relationship pet peeve?$q$,NULL,25);
INSERT INTO public.chapters(id,app,position,number,title,description,is_nosy) VALUES ('3739db7b-5bd2-461f-9965-63ac893bed73','romantic',20,21,$q$The Jealousy & Insecurity Files$q$,$q$What makes you uncomfortable, how you react, and what reassurance means to you.$q$,true);
INSERT INTO public.questions(chapter_id,position,text,original_text,subsection,source_number) VALUES
('3739db7b-5bd2-461f-9965-63ac893bed73',0,$q$Would you describe yourself as a jealous person?$q$,$q$Would you describe yourself as a jealous person?$q$,NULL,1),
('3739db7b-5bd2-461f-9965-63ac893bed73',1,$q$What tends to make you jealous?$q$,$q$What tends to make you jealous?$q$,NULL,2),
('3739db7b-5bd2-461f-9965-63ac893bed73',2,$q$Are you comfortable admitting when you’re jealous?$q$,$q$Are you comfortable admitting when you’re jealous?$q$,NULL,3),
('3739db7b-5bd2-461f-9965-63ac893bed73',3,$q$How do you behave when you feel insecure?$q$,$q$How do you behave when you feel insecure?$q$,NULL,4),
('3739db7b-5bd2-461f-9965-63ac893bed73',4,$q$Do you tend to overthink changes in someone’s communication?$q$,$q$Do you tend to overthink changes in someone’s communication?$q$,NULL,5),
('3739db7b-5bd2-461f-9965-63ac893bed73',5,$q$Do delayed replies bother you?$q$,$q$Do delayed replies bother you?$q$,NULL,6),
('3739db7b-5bd2-461f-9965-63ac893bed73',6,$q$Do you ever compare yourself to a partner’s previous relationships?$q$,$q$Do you ever compare yourself to a partner’s previous relationships?$q$,NULL,7),
('3739db7b-5bd2-461f-9965-63ac893bed73',7,$q$Would you feel uncomfortable if a partner remained close to an ex?$q$,$q$Would you feel uncomfortable if a partner remained close to an ex?$q$,NULL,8),
('3739db7b-5bd2-461f-9965-63ac893bed73',8,$q$Would you feel uncomfortable if a partner had a close friend who was attracted to them?$q$,$q$Would you feel uncomfortable if a partner had a close friend who was attracted to them?$q$,NULL,9),
('3739db7b-5bd2-461f-9965-63ac893bed73',9,$q$How do you feel about a partner receiving flirtatious attention?$q$,$q$How do you feel about a partner receiving flirtatious attention?$q$,NULL,10),
('3739db7b-5bd2-461f-9965-63ac893bed73',10,$q$Have you ever snooped because you felt insecure?$q$,$q$Have you ever snooped because you felt insecure?$q$,NULL,11),
('3739db7b-5bd2-461f-9965-63ac893bed73',11,$q$Have you ever accused someone of something without evidence?$q$,$q$Have you ever accused someone of something without evidence?$q$,NULL,12),
('3739db7b-5bd2-461f-9965-63ac893bed73',12,$q$Have you ever been accused of something unfairly?$q$,$q$Have you ever been accused of something unfairly?$q$,NULL,13),
('3739db7b-5bd2-461f-9965-63ac893bed73',13,$q$Do you need frequent reassurance?$q$,$q$Do you need frequent reassurance?$q$,NULL,14),
('3739db7b-5bd2-461f-9965-63ac893bed73',14,$q$What makes you feel secure in a relationship?$q$,$q$What makes you feel secure in a relationship?$q$,NULL,15),
('3739db7b-5bd2-461f-9965-63ac893bed73',15,$q$What makes you feel replaceable?$q$,$q$What makes you feel replaceable?$q$,NULL,16),
('3739db7b-5bd2-461f-9965-63ac893bed73',16,$q$How do you distinguish intuition from insecurity?$q$,$q$How do you distinguish intuition from insecurity?$q$,NULL,17),
('3739db7b-5bd2-461f-9965-63ac893bed73',17,$q$How should a partner respond when you’re feeling jealous?$q$,$q$How should a partner respond when you’re feeling jealous?$q$,NULL,18),
('3739db7b-5bd2-461f-9965-63ac893bed73',18,$q$What would be an unreasonable demand caused by jealousy?$q$,$q$What would be an unreasonable demand caused by jealousy?$q$,NULL,19),
('3739db7b-5bd2-461f-9965-63ac893bed73',19,$q$Have you ever let jealousy damage a relationship?$q$,$q$Have you ever let jealousy damage a relationship?$q$,NULL,20),
('3739db7b-5bd2-461f-9965-63ac893bed73',20,$q$Have you ever been with someone who was excessively jealous?$q$,$q$Have you ever been with someone who was excessively jealous?$q$,NULL,21),
('3739db7b-5bd2-461f-9965-63ac893bed73',21,$q$What boundaries help you feel comfortable without controlling another person?$q$,$q$What boundaries help you feel comfortable without controlling another person?$q$,NULL,22),
('3739db7b-5bd2-461f-9965-63ac893bed73',22,$q$What do you find difficult to admit about your insecurities?$q$,$q$What do you find difficult to admit about your insecurities?$q$,NULL,23),
('3739db7b-5bd2-461f-9965-63ac893bed73',23,$q$What reassurance works best for you?$q$,$q$What reassurance works best for you?$q$,NULL,24),
('3739db7b-5bd2-461f-9965-63ac893bed73',24,$q$What’s something you would like a partner to understand about your insecurities?$q$,$q$What’s something you would like a partner to understand about your insecurities?$q$,NULL,25);
INSERT INTO public.chapters(id,app,position,number,title,description,is_nosy) VALUES ('f1ca3dac-7816-4688-bba3-a3095c447b86','romantic',21,22,$q$The Lifestyle Compatibility Audit$q$,$q$Everyday habits that can become surprisingly important.$q$,true);
INSERT INTO public.questions(chapter_id,position,text,original_text,subsection,source_number) VALUES
('f1ca3dac-7816-4688-bba3-a3095c447b86',0,$q$Are you naturally tidy or messy?$q$,$q$Are you naturally tidy or messy?$q$,NULL,1),
('f1ca3dac-7816-4688-bba3-a3095c447b86',1,$q$How clean do you like your living space?$q$,$q$How clean do you like your living space?$q$,NULL,2),
('f1ca3dac-7816-4688-bba3-a3095c447b86',2,$q$How often do you clean?$q$,$q$How often do you clean?$q$,NULL,3),
('f1ca3dac-7816-4688-bba3-a3095c447b86',3,$q$Are you comfortable sharing household responsibilities?$q$,$q$Are you comfortable sharing household responsibilities?$q$,NULL,4),
('f1ca3dac-7816-4688-bba3-a3095c447b86',4,$q$Are you a light sleeper or a heavy sleeper?$q$,$q$Are you a light sleeper or a heavy sleeper?$q$,NULL,5),
('f1ca3dac-7816-4688-bba3-a3095c447b86',5,$q$What time do you usually go to bed?$q$,$q$What time do you usually go to bed?$q$,NULL,6),
('f1ca3dac-7816-4688-bba3-a3095c447b86',6,$q$Are you a morning person?$q$,$q$Are you a morning person?$q$,NULL,7),
('f1ca3dac-7816-4688-bba3-a3095c447b86',7,$q$Do you snore?$q$,$q$Do you snore?$q$,NULL,8),
('f1ca3dac-7816-4688-bba3-a3095c447b86',8,$q$Are you particular about sleeping arrangements?$q$,$q$Are you particular about sleeping arrangements?$q$,NULL,9),
('f1ca3dac-7816-4688-bba3-a3095c447b86',9,$q$Do you prefer a quiet home or a lively one?$q$,$q$Do you prefer a quiet home or a lively one?$q$,NULL,10),
('f1ca3dac-7816-4688-bba3-a3095c447b86',10,$q$Do you enjoy cooking?$q$,$q$Do you enjoy cooking?$q$,NULL,11),
('f1ca3dac-7816-4688-bba3-a3095c447b86',11,$q$Can you cook?$q$,$q$Can you cook?$q$,NULL,12),
('f1ca3dac-7816-4688-bba3-a3095c447b86',12,$q$Do you have dietary preferences or restrictions you’d like a partner to know about?$q$,$q$Do you have dietary preferences or restrictions you’d like a partner to know about?$q$,NULL,13),
('f1ca3dac-7816-4688-bba3-a3095c447b86',13,$q$Do you smoke or vape?$q$,$q$Do you smoke or vape?$q$,NULL,14),
('f1ca3dac-7816-4688-bba3-a3095c447b86',14,$q$Do you drink alcohol?$q$,$q$Do you drink alcohol?$q$,NULL,15),
('f1ca3dac-7816-4688-bba3-a3095c447b86',15,$q$Do you use recreational substances?$q$,$q$Do you use recreational substances?$q$,NULL,16),
('f1ca3dac-7816-4688-bba3-a3095c447b86',16,$q$How do you feel about a partner who does?$q$,$q$How do you feel about a partner who does?$q$,NULL,17),
('f1ca3dac-7816-4688-bba3-a3095c447b86',17,$q$Do you enjoy nightlife and partying?$q$,$q$Do you enjoy nightlife and partying?$q$,NULL,18),
('f1ca3dac-7816-4688-bba3-a3095c447b86',18,$q$How often do you like going out?$q$,$q$How often do you like going out?$q$,NULL,19),
('f1ca3dac-7816-4688-bba3-a3095c447b86',19,$q$Are you more of a homebody?$q$,$q$Are you more of a homebody?$q$,NULL,20),
('f1ca3dac-7816-4688-bba3-a3095c447b86',20,$q$Do you have pets?$q$,$q$Do you have pets?$q$,NULL,21),
('f1ca3dac-7816-4688-bba3-a3095c447b86',21,$q$Would you want pets in the future?$q$,$q$Would you want pets in the future?$q$,NULL,22),
('f1ca3dac-7816-4688-bba3-a3095c447b86',22,$q$How do you feel about animals sleeping in the bed?$q$,$q$How do you feel about animals sleeping in the bed?$q$,NULL,23),
('f1ca3dac-7816-4688-bba3-a3095c447b86',23,$q$Do you enjoy travelling?$q$,$q$Do you enjoy travelling?$q$,NULL,24),
('f1ca3dac-7816-4688-bba3-a3095c447b86',24,$q$Are you spontaneous when travelling or do you plan everything?$q$,$q$Are you spontaneous when travelling or do you plan everything?$q$,NULL,25),
('f1ca3dac-7816-4688-bba3-a3095c447b86',25,$q$Would you relocate for a relationship?$q$,$q$Would you relocate for a relationship?$q$,NULL,26),
('f1ca3dac-7816-4688-bba3-a3095c447b86',26,$q$How important is having your own space?$q$,$q$How important is having your own space?$q$,NULL,27),
('f1ca3dac-7816-4688-bba3-a3095c447b86',27,$q$How do you feel about guests visiting your home?$q$,$q$How do you feel about guests visiting your home?$q$,NULL,28),
('f1ca3dac-7816-4688-bba3-a3095c447b86',28,$q$Are you comfortable with a partner having hobbies that take up significant time?$q$,$q$Are you comfortable with a partner having hobbies that take up significant time?$q$,NULL,29),
('f1ca3dac-7816-4688-bba3-a3095c447b86',29,$q$What’s an everyday habit that might be difficult for someone else to live with?$q$,$q$What’s an everyday habit that might be difficult for someone else to live with?$q$,NULL,30);
INSERT INTO public.chapters(id,app,position,number,title,description,is_nosy) VALUES ('45afc874-0b6e-478e-8a74-2b4313894d20','romantic',22,23,$q$The Past Mistakes & Accountability Archive$q$,$q$The things you’ve done, the people you’ve hurt, and what you’ve learned.$q$,true);
INSERT INTO public.questions(chapter_id,position,text,original_text,subsection,source_number) VALUES
('45afc874-0b6e-478e-8a74-2b4313894d20',0,$q$What’s a decision you deeply regret?$q$,$q$What’s a decision you deeply regret?$q$,NULL,1),
('45afc874-0b6e-478e-8a74-2b4313894d20',1,$q$Have you ever hurt someone who genuinely cared about you?$q$,$q$Have you ever hurt someone who genuinely cared about you?$q$,NULL,2),
('45afc874-0b6e-478e-8a74-2b4313894d20',2,$q$Have you ever apologized without initially understanding what you did wrong?$q$,$q$Have you ever apologized without initially understanding what you did wrong?$q$,NULL,3),
('45afc874-0b6e-478e-8a74-2b4313894d20',3,$q$Have you ever refused to apologize because of pride?$q$,$q$Have you ever refused to apologize because of pride?$q$,NULL,4),
('45afc874-0b6e-478e-8a74-2b4313894d20',4,$q$Have you ever blamed someone else for something that was your responsibility?$q$,$q$Have you ever blamed someone else for something that was your responsibility?$q$,NULL,5),
('45afc874-0b6e-478e-8a74-2b4313894d20',5,$q$Have you ever manipulated a situation to get what you wanted?$q$,$q$Have you ever manipulated a situation to get what you wanted?$q$,NULL,6),
('45afc874-0b6e-478e-8a74-2b4313894d20',6,$q$Have you ever lied to avoid consequences?$q$,$q$Have you ever lied to avoid consequences?$q$,NULL,7),
('45afc874-0b6e-478e-8a74-2b4313894d20',7,$q$Have you ever broken someone’s trust?$q$,$q$Have you ever broken someone’s trust?$q$,NULL,8),
('45afc874-0b6e-478e-8a74-2b4313894d20',8,$q$Have you ever betrayed a friend’s confidence?$q$,$q$Have you ever betrayed a friend’s confidence?$q$,NULL,9),
('45afc874-0b6e-478e-8a74-2b4313894d20',9,$q$Have you ever treated someone poorly because you were going through something difficult?$q$,$q$Have you ever treated someone poorly because you were going through something difficult?$q$,NULL,10),
('45afc874-0b6e-478e-8a74-2b4313894d20',10,$q$Have you ever taken someone for granted?$q$,$q$Have you ever taken someone for granted?$q$,NULL,11),
('45afc874-0b6e-478e-8a74-2b4313894d20',11,$q$Have you ever been unfair to a romantic partner?$q$,$q$Have you ever been unfair to a romantic partner?$q$,NULL,12),
('45afc874-0b6e-478e-8a74-2b4313894d20',12,$q$Have you ever knowingly crossed someone’s boundaries?$q$,$q$Have you ever knowingly crossed someone’s boundaries?$q$,NULL,13),
('45afc874-0b6e-478e-8a74-2b4313894d20',13,$q$Have you ever failed to stand up for someone?$q$,$q$Have you ever failed to stand up for someone?$q$,NULL,14),
('45afc874-0b6e-478e-8a74-2b4313894d20',14,$q$Have you ever realized you were the problem in a situation?$q$,$q$Have you ever realized you were the problem in a situation?$q$,NULL,15),
('45afc874-0b6e-478e-8a74-2b4313894d20',15,$q$Was there a time you had to make amends?$q$,$q$Was there a time you had to make amends?$q$,NULL,16),
('45afc874-0b6e-478e-8a74-2b4313894d20',16,$q$Have you ever tried to repair a relationship after causing harm?$q$,$q$Have you ever tried to repair a relationship after causing harm?$q$,NULL,17),
('45afc874-0b6e-478e-8a74-2b4313894d20',17,$q$Is there someone you owe an apology to?$q$,$q$Is there someone you owe an apology to?$q$,NULL,18),
('45afc874-0b6e-478e-8a74-2b4313894d20',18,$q$What’s a behaviour you’ve consciously worked to change?$q$,$q$What’s a behaviour you’ve consciously worked to change?$q$,NULL,19),
('45afc874-0b6e-478e-8a74-2b4313894d20',19,$q$What’s something you would never do again?$q$,$q$What’s something you would never do again?$q$,NULL,20),
('45afc874-0b6e-478e-8a74-2b4313894d20',20,$q$How do you react when someone points out your mistakes?$q$,$q$How do you react when someone points out your mistakes?$q$,NULL,21),
('45afc874-0b6e-478e-8a74-2b4313894d20',21,$q$Do you find it difficult to admit when you’re wrong?$q$,$q$Do you find it difficult to admit when you’re wrong?$q$,NULL,22),
('45afc874-0b6e-478e-8a74-2b4313894d20',22,$q$What does genuine accountability look like to you?$q$,$q$What does genuine accountability look like to you?$q$,NULL,23),
('45afc874-0b6e-478e-8a74-2b4313894d20',23,$q$What is something you’ve learned about yourself through making mistakes?$q$,$q$What is something you’ve learned about yourself through making mistakes?$q$,NULL,24),
('45afc874-0b6e-478e-8a74-2b4313894d20',24,$q$What would someone from your past say you’ve improved upon?$q$,$q$What would someone from your past say you’ve improved upon?$q$,NULL,25);
INSERT INTO public.chapters(id,app,position,number,title,description,is_nosy) VALUES ('74ebea3a-419a-41a5-98d1-961cc86f04be','romantic',23,24,$q$The Family Baggage & Boundaries Department$q$,$q$Family expectations, complicated relationships, and how much influence relatives have.$q$,true);
INSERT INTO public.questions(chapter_id,position,text,original_text,subsection,source_number) VALUES
('74ebea3a-419a-41a5-98d1-961cc86f04be',0,$q$How would you describe your relationship with your parents or caregivers?$q$,$q$How would you describe your relationship with your parents or caregivers?$q$,NULL,1),
('74ebea3a-419a-41a5-98d1-961cc86f04be',1,$q$Are there family members you are not in contact with?$q$,$q$Are there family members you are not in contact with?$q$,NULL,2),
('74ebea3a-419a-41a5-98d1-961cc86f04be',2,$q$Are there family relationships you find difficult?$q$,$q$Are there family relationships you find difficult?$q$,NULL,3),
('74ebea3a-419a-41a5-98d1-961cc86f04be',3,$q$Does your family have strong expectations about relationships?$q$,$q$Does your family have strong expectations about relationships?$q$,NULL,4),
('74ebea3a-419a-41a5-98d1-961cc86f04be',4,$q$Would your family have a significant say in your choice of partner?$q$,$q$Would your family have a significant say in your choice of partner?$q$,NULL,5),
('74ebea3a-419a-41a5-98d1-961cc86f04be',5,$q$Would you defend your partner if your family treated them poorly?$q$,$q$Would you defend your partner if your family treated them poorly?$q$,NULL,6),
('74ebea3a-419a-41a5-98d1-961cc86f04be',6,$q$How would you handle a partner who didn’t get along with your family?$q$,$q$How would you handle a partner who didn’t get along with your family?$q$,NULL,7),
('74ebea3a-419a-41a5-98d1-961cc86f04be',7,$q$Do you expect a partner to attend family gatherings?$q$,$q$Do you expect a partner to attend family gatherings?$q$,NULL,8),
('74ebea3a-419a-41a5-98d1-961cc86f04be',8,$q$How frequently would you want to spend time with each other’s families?$q$,$q$How frequently would you want to spend time with each other’s families?$q$,NULL,9),
('74ebea3a-419a-41a5-98d1-961cc86f04be',9,$q$Do you have family traditions you’d want to maintain?$q$,$q$Do you have family traditions you’d want to maintain?$q$,NULL,10),
('74ebea3a-419a-41a5-98d1-961cc86f04be',10,$q$Are there cultural or religious expectations that affect your relationships?$q$,$q$Are there cultural or religious expectations that affect your relationships?$q$,NULL,11),
('74ebea3a-419a-41a5-98d1-961cc86f04be',11,$q$How do you feel about parents becoming involved in relationship disagreements?$q$,$q$How do you feel about parents becoming involved in relationship disagreements?$q$,NULL,12),
('74ebea3a-419a-41a5-98d1-961cc86f04be',12,$q$Would you share private relationship problems with family?$q$,$q$Would you share private relationship problems with family?$q$,NULL,13),
('74ebea3a-419a-41a5-98d1-961cc86f04be',13,$q$How do you feel about setting boundaries with relatives?$q$,$q$How do you feel about setting boundaries with relatives?$q$,NULL,14),
('74ebea3a-419a-41a5-98d1-961cc86f04be',14,$q$Have you ever had to distance yourself from a family member?$q$,$q$Have you ever had to distance yourself from a family member?$q$,NULL,15),
('74ebea3a-419a-41a5-98d1-961cc86f04be',15,$q$Do you want children to have a close relationship with extended family?$q$,$q$Do you want children to have a close relationship with extended family?$q$,NULL,16),
('74ebea3a-419a-41a5-98d1-961cc86f04be',16,$q$How would you handle a family member who disrespected your partner?$q$,$q$How would you handle a family member who disrespected your partner?$q$,NULL,17),
('74ebea3a-419a-41a5-98d1-961cc86f04be',17,$q$Would you expect your partner to forgive a family member who hurt them?$q$,$q$Would you expect your partner to forgive a family member who hurt them?$q$,NULL,18),
('74ebea3a-419a-41a5-98d1-961cc86f04be',18,$q$What family patterns would you want to avoid repeating?$q$,$q$What family patterns would you want to avoid repeating?$q$,NULL,19),
('74ebea3a-419a-41a5-98d1-961cc86f04be',19,$q$What should a partner understand about your family dynamics?$q$,$q$What should a partner understand about your family dynamics?$q$,NULL,20);
INSERT INTO public.chapters(id,app,position,number,title,description,is_nosy) VALUES ('cf08d247-7433-4d97-a393-9ee29c7c4647','romantic',24,25,$q$The Awkward but Necessary Conversation$q$,$q$The practical things that matter before things become serious.$q$,true);
INSERT INTO public.questions(chapter_id,position,text,original_text,subsection,source_number) VALUES
('cf08d247-7433-4d97-a393-9ee29c7c4647',0,$q$What are your expectations around exclusivity?$q$,$q$What are your expectations around exclusivity?$q$,NULL,1),
('cf08d247-7433-4d97-a393-9ee29c7c4647',1,$q$How do you define cheating?$q$,$q$How do you define cheating?$q$,NULL,2),
('cf08d247-7433-4d97-a393-9ee29c7c4647',2,$q$What does emotional fidelity mean to you?$q$,$q$What does emotional fidelity mean to you?$q$,NULL,3),
('cf08d247-7433-4d97-a393-9ee29c7c4647',3,$q$What would you consider a betrayal of trust?$q$,$q$What would you consider a betrayal of trust?$q$,NULL,4),
('cf08d247-7433-4d97-a393-9ee29c7c4647',4,$q$How important is marriage to you?$q$,$q$How important is marriage to you?$q$,NULL,5),
('cf08d247-7433-4d97-a393-9ee29c7c4647',5,$q$Are you comfortable with the possibility of never marrying?$q$,$q$Are you comfortable with the possibility of never marrying?$q$,NULL,6),
('cf08d247-7433-4d97-a393-9ee29c7c4647',6,$q$Do you want children?$q$,$q$Do you want children?$q$,NULL,7),
('cf08d247-7433-4d97-a393-9ee29c7c4647',7,$q$What if a partner changed their mind about having children?$q$,$q$What if a partner changed their mind about having children?$q$,NULL,8),
('cf08d247-7433-4d97-a393-9ee29c7c4647',8,$q$What if one partner could not have biological children?$q$,$q$What if one partner could not have biological children?$q$,NULL,9),
('cf08d247-7433-4d97-a393-9ee29c7c4647',9,$q$How do you feel about adoption?$q$,$q$How do you feel about adoption?$q$,NULL,10),
('cf08d247-7433-4d97-a393-9ee29c7c4647',10,$q$What are your views on contraception?$q$,$q$What are your views on contraception?$q$,NULL,11),
('cf08d247-7433-4d97-a393-9ee29c7c4647',11,$q$How would you handle an unexpected pregnancy?$q$,$q$How would you handle an unexpected pregnancy?$q$,NULL,12),
('cf08d247-7433-4d97-a393-9ee29c7c4647',12,$q$What are your expectations around shared finances?$q$,$q$What are your expectations around shared finances?$q$,NULL,13),
('cf08d247-7433-4d97-a393-9ee29c7c4647',13,$q$What are your expectations around household labour?$q$,$q$What are your expectations around household labour?$q$,NULL,14),
('cf08d247-7433-4d97-a393-9ee29c7c4647',14,$q$How important is career ambition?$q$,$q$How important is career ambition?$q$,NULL,15),
('cf08d247-7433-4d97-a393-9ee29c7c4647',15,$q$Would you move for a partner’s career?$q$,$q$Would you move for a partner’s career?$q$,NULL,16),
('cf08d247-7433-4d97-a393-9ee29c7c4647',16,$q$How much independence should each person maintain?$q$,$q$How much independence should each person maintain?$q$,NULL,17),
('cf08d247-7433-4d97-a393-9ee29c7c4647',17,$q$How should couples handle friendships that make one partner uncomfortable?$q$,$q$How should couples handle friendships that make one partner uncomfortable?$q$,NULL,18),
('cf08d247-7433-4d97-a393-9ee29c7c4647',18,$q$What should happen if a partner’s family is disrespectful?$q$,$q$What should happen if a partner’s family is disrespectful?$q$,NULL,19),
('cf08d247-7433-4d97-a393-9ee29c7c4647',19,$q$What is an absolute incompatibility for you?$q$,$q$What is an absolute incompatibility for you?$q$,NULL,20),
('cf08d247-7433-4d97-a393-9ee29c7c4647',20,$q$What would you need to know before living with someone?$q$,$q$What would you need to know before living with someone?$q$,NULL,21),
('cf08d247-7433-4d97-a393-9ee29c7c4647',21,$q$What would you need to know before getting engaged?$q$,$q$What would you need to know before getting engaged?$q$,NULL,22),
('cf08d247-7433-4d97-a393-9ee29c7c4647',22,$q$What would you want discussed before having children?$q$,$q$What would you want discussed before having children?$q$,NULL,23),
('cf08d247-7433-4d97-a393-9ee29c7c4647',23,$q$What is something you think couples should discuss much earlier?$q$,$q$What is something you think couples should discuss much earlier?$q$,NULL,24),
('cf08d247-7433-4d97-a393-9ee29c7c4647',24,$q$What’s a difficult conversation you believe is worth having?$q$,$q$What’s a difficult conversation you believe is worth having?$q$,NULL,25);
INSERT INTO public.chapters(id,app,position,number,title,description,is_nosy) VALUES ('8e2dabb0-7ab8-4407-aa31-b8234b3b8987','friendship',13,14,$q$The Money & Plans Department$q$,$q$How you handle money, outings, generosity, and shared expenses.$q$,true);
INSERT INTO public.questions(chapter_id,position,text,original_text,subsection,source_number) VALUES
('8e2dabb0-7ab8-4407-aa31-b8234b3b8987',0,$q$Are you a saver or a spender?$q$,$q$Are you a saver or a spender?$q$,NULL,1),
('8e2dabb0-7ab8-4407-aa31-b8234b3b8987',1,$q$Do you prefer inexpensive hangouts or occasional special outings?$q$,$q$Do you prefer inexpensive hangouts or occasional special outings?$q$,NULL,2),
('8e2dabb0-7ab8-4407-aa31-b8234b3b8987',2,$q$Are you comfortable splitting bills?$q$,$q$Are you comfortable splitting bills?$q$,NULL,3),
('8e2dabb0-7ab8-4407-aa31-b8234b3b8987',3,$q$Do you prefer taking turns paying?$q$,$q$Do you prefer taking turns paying?$q$,NULL,4),
('8e2dabb0-7ab8-4407-aa31-b8234b3b8987',4,$q$How do you feel about friends borrowing money?$q$,$q$How do you feel about friends borrowing money?$q$,NULL,5),
('8e2dabb0-7ab8-4407-aa31-b8234b3b8987',5,$q$Would you lend money to a close friend?$q$,$q$Would you lend money to a close friend?$q$,NULL,6),
('8e2dabb0-7ab8-4407-aa31-b8234b3b8987',6,$q$Would you expect a friend to repay even a small amount?$q$,$q$Would you expect a friend to repay even a small amount?$q$,NULL,7),
('8e2dabb0-7ab8-4407-aa31-b8234b3b8987',7,$q$How do you feel about friends who earn significantly more or less than you?$q$,$q$How do you feel about friends who earn significantly more or less than you?$q$,NULL,8),
('8e2dabb0-7ab8-4407-aa31-b8234b3b8987',8,$q$Do you prefer planning activities around a budget?$q$,$q$Do you prefer planning activities around a budget?$q$,NULL,9),
('8e2dabb0-7ab8-4407-aa31-b8234b3b8987',9,$q$What’s your ideal low-cost hangout?$q$,$q$What’s your ideal low-cost hangout?$q$,NULL,10),
('8e2dabb0-7ab8-4407-aa31-b8234b3b8987',10,$q$What’s something you’d happily spend money doing with a friend?$q$,$q$What’s something you’d happily spend money doing with a friend?$q$,NULL,11),
('8e2dabb0-7ab8-4407-aa31-b8234b3b8987',11,$q$Do you tend to be generous with gifts?$q$,$q$Do you tend to be generous with gifts?$q$,NULL,12),
('8e2dabb0-7ab8-4407-aa31-b8234b3b8987',12,$q$Do you enjoy exchanging birthday gifts?$q$,$q$Do you enjoy exchanging birthday gifts?$q$,NULL,13),
('8e2dabb0-7ab8-4407-aa31-b8234b3b8987',13,$q$How do you feel about friends cancelling plans because of money?$q$,$q$How do you feel about friends cancelling plans because of money?$q$,NULL,14),
('8e2dabb0-7ab8-4407-aa31-b8234b3b8987',14,$q$What’s your biggest financial pet peeve in a friendship?$q$,$q$What’s your biggest financial pet peeve in a friendship?$q$,NULL,15);
INSERT INTO public.chapters(id,app,position,number,title,description,is_nosy) VALUES ('0e763390-6433-4022-97a3-4a459a718767','friendship',14,15,$q$The Online Behaviour Files$q$,$q$Social-media habits and digital friendship boundaries.$q$,true);
INSERT INTO public.questions(chapter_id,position,text,original_text,subsection,source_number) VALUES
('0e763390-6433-4022-97a3-4a459a718767',0,$q$Are you the same online as you are in person?$q$,$q$Are you the same online as you are in person?$q$,NULL,1),
('0e763390-6433-4022-97a3-4a459a718767',1,$q$Do you have private or secondary accounts?$q$,$q$Do you have private or secondary accounts?$q$,NULL,2),
('0e763390-6433-4022-97a3-4a459a718767',2,$q$Do you have an account you rarely tell people about?$q$,$q$Do you have an account you rarely tell people about?$q$,NULL,3),
('0e763390-6433-4022-97a3-4a459a718767',3,$q$Do you prefer messaging or voice calls?$q$,$q$Do you prefer messaging or voice calls?$q$,NULL,4),
('0e763390-6433-4022-97a3-4a459a718767',4,$q$Do you send memes as a form of affection?$q$,$q$Do you send memes as a form of affection?$q$,NULL,5),
('0e763390-6433-4022-97a3-4a459a718767',5,$q$Are you someone who replies immediately or disappears for hours?$q$,$q$Are you someone who replies immediately or disappears for hours?$q$,NULL,6),
('0e763390-6433-4022-97a3-4a459a718767',6,$q$Do you leave messages unread when overwhelmed?$q$,$q$Do you leave messages unread when overwhelmed?$q$,NULL,7),
('0e763390-6433-4022-97a3-4a459a718767',7,$q$Have you ever accidentally liked an old post while looking through someone’s profile?$q$,$q$Have you ever accidentally liked an old post while looking through someone’s profile?$q$,NULL,8),
('0e763390-6433-4022-97a3-4a459a718767',8,$q$Have you ever looked through a friend’s following list?$q$,$q$Have you ever looked through a friend’s following list?$q$,NULL,9),
('0e763390-6433-4022-97a3-4a459a718767',9,$q$Do you post your friendships online?$q$,$q$Do you post your friendships online?$q$,NULL,10),
('0e763390-6433-4022-97a3-4a459a718767',10,$q$Would you be comfortable being tagged in photographs?$q$,$q$Would you be comfortable being tagged in photographs?$q$,NULL,11),
('0e763390-6433-4022-97a3-4a459a718767',11,$q$Do you prefer keeping your personal life private?$q$,$q$Do you prefer keeping your personal life private?$q$,NULL,12),
('0e763390-6433-4022-97a3-4a459a718767',12,$q$What online behaviour do you consider disrespectful?$q$,$q$What online behaviour do you consider disrespectful?$q$,NULL,13),
('0e763390-6433-4022-97a3-4a459a718767',13,$q$Have social-media misunderstandings ever affected a friendship?$q$,$q$Have social-media misunderstandings ever affected a friendship?$q$,NULL,14),
('0e763390-6433-4022-97a3-4a459a718767',14,$q$What digital boundaries matter to you?$q$,$q$What digital boundaries matter to you?$q$,NULL,15);
INSERT INTO public.chapters(id,app,position,number,title,description,is_nosy) VALUES ('8b6e76e5-2431-42db-99d2-fe10bbfdc800','friendship',15,16,$q$The Jealousy & Friendship Insecurity Files$q$,$q$Friend groups, feeling left out, and the fear of being replaced.$q$,true);
INSERT INTO public.questions(chapter_id,position,text,original_text,subsection,source_number) VALUES
('8b6e76e5-2431-42db-99d2-fe10bbfdc800',0,$q$Have you ever felt replaced by a friend?$q$,$q$Have you ever felt replaced by a friend?$q$,NULL,1),
('8b6e76e5-2431-42db-99d2-fe10bbfdc800',1,$q$Have you ever felt jealous of a friend’s other friendships?$q$,$q$Have you ever felt jealous of a friend’s other friendships?$q$,NULL,2),
('8b6e76e5-2431-42db-99d2-fe10bbfdc800',2,$q$Do you find it difficult when close friends make new friends?$q$,$q$Do you find it difficult when close friends make new friends?$q$,NULL,3),
('8b6e76e5-2431-42db-99d2-fe10bbfdc800',3,$q$Have you ever felt excluded from a group?$q$,$q$Have you ever felt excluded from a group?$q$,NULL,4),
('8b6e76e5-2431-42db-99d2-fe10bbfdc800',4,$q$Have you ever excluded someone unintentionally?$q$,$q$Have you ever excluded someone unintentionally?$q$,NULL,5),
('8b6e76e5-2431-42db-99d2-fe10bbfdc800',5,$q$Do you prefer being part of a close group or having individual friendships?$q$,$q$Do you prefer being part of a close group or having individual friendships?$q$,NULL,6),
('8b6e76e5-2431-42db-99d2-fe10bbfdc800',6,$q$How do you respond when a friend spends less time with you?$q$,$q$How do you respond when a friend spends less time with you?$q$,NULL,7),
('8b6e76e5-2431-42db-99d2-fe10bbfdc800',7,$q$Do you need reassurance that a friendship is still important?$q$,$q$Do you need reassurance that a friendship is still important?$q$,NULL,8),
('8b6e76e5-2431-42db-99d2-fe10bbfdc800',8,$q$Have you ever compared your friendships to someone else’s?$q$,$q$Have you ever compared your friendships to someone else’s?$q$,NULL,9),
('8b6e76e5-2431-42db-99d2-fe10bbfdc800',9,$q$Have you ever felt like you were someone’s backup friend?$q$,$q$Have you ever felt like you were someone’s backup friend?$q$,NULL,10),
('8b6e76e5-2431-42db-99d2-fe10bbfdc800',10,$q$Have you ever been someone’s backup friend?$q$,$q$Have you ever been someone’s backup friend?$q$,NULL,11),
('8b6e76e5-2431-42db-99d2-fe10bbfdc800',11,$q$How do you handle changing friendship dynamics?$q$,$q$How do you handle changing friendship dynamics?$q$,NULL,12),
('8b6e76e5-2431-42db-99d2-fe10bbfdc800',12,$q$What makes you feel appreciated?$q$,$q$What makes you feel appreciated?$q$,NULL,13),
('8b6e76e5-2431-42db-99d2-fe10bbfdc800',13,$q$What makes you feel overlooked?$q$,$q$What makes you feel overlooked?$q$,NULL,14),
('8b6e76e5-2431-42db-99d2-fe10bbfdc800',14,$q$How can friends reassure each other without becoming possessive?$q$,$q$How can friends reassure each other without becoming possessive?$q$,NULL,15);
INSERT INTO public.chapters(id,app,position,number,title,description,is_nosy) VALUES ('04388d61-e346-454a-a886-b0ce5a8f2cd5','friendship',16,17,$q$The Lifestyle & Everyday Habits Audit$q$,$q$The practical details of spending time together.$q$,true);
INSERT INTO public.questions(chapter_id,position,text,original_text,subsection,source_number) VALUES
('04388d61-e346-454a-a886-b0ce5a8f2cd5',0,$q$Are you a homebody or someone who enjoys going out?$q$,$q$Are you a homebody or someone who enjoys going out?$q$,NULL,1),
('04388d61-e346-454a-a886-b0ce5a8f2cd5',1,$q$Are you a morning person or a night owl?$q$,$q$Are you a morning person or a night owl?$q$,NULL,2),
('04388d61-e346-454a-a886-b0ce5a8f2cd5',2,$q$Do you enjoy spontaneous plans?$q$,$q$Do you enjoy spontaneous plans?$q$,NULL,3),
('04388d61-e346-454a-a886-b0ce5a8f2cd5',3,$q$Do you prefer having plans scheduled in advance?$q$,$q$Do you prefer having plans scheduled in advance?$q$,NULL,4),
('04388d61-e346-454a-a886-b0ce5a8f2cd5',4,$q$Are you comfortable with long periods of silence?$q$,$q$Are you comfortable with long periods of silence?$q$,NULL,5),
('04388d61-e346-454a-a886-b0ce5a8f2cd5',5,$q$Do you enjoy travelling with friends?$q$,$q$Do you enjoy travelling with friends?$q$,NULL,6),
('04388d61-e346-454a-a886-b0ce5a8f2cd5',6,$q$Are you tidy or messy?$q$,$q$Are you tidy or messy?$q$,NULL,7),
('04388d61-e346-454a-a886-b0ce5a8f2cd5',7,$q$Do you enjoy cooking with other people?$q$,$q$Do you enjoy cooking with other people?$q$,NULL,8),
('04388d61-e346-454a-a886-b0ce5a8f2cd5',8,$q$Do you have pets?$q$,$q$Do you have pets?$q$,NULL,9),
('04388d61-e346-454a-a886-b0ce5a8f2cd5',9,$q$Do you enjoy spending time around other people’s pets?$q$,$q$Do you enjoy spending time around other people’s pets?$q$,NULL,10),
('04388d61-e346-454a-a886-b0ce5a8f2cd5',10,$q$Do you smoke or vape?$q$,$q$Do you smoke or vape?$q$,NULL,11),
('04388d61-e346-454a-a886-b0ce5a8f2cd5',11,$q$Do you drink alcohol?$q$,$q$Do you drink alcohol?$q$,NULL,12),
('04388d61-e346-454a-a886-b0ce5a8f2cd5',12,$q$Do you enjoy nightlife?$q$,$q$Do you enjoy nightlife?$q$,NULL,13),
('04388d61-e346-454a-a886-b0ce5a8f2cd5',13,$q$How do you prefer to spend a day off?$q$,$q$How do you prefer to spend a day off?$q$,NULL,14),
('04388d61-e346-454a-a886-b0ce5a8f2cd5',14,$q$What’s an activity you’d love to do with a friend?$q$,$q$What’s an activity you’d love to do with a friend?$q$,NULL,15);
INSERT INTO public.chapters(id,app,position,number,title,description,is_nosy) VALUES ('960f2589-8f68-481a-af57-8e2ada5a8214','friendship',17,18,$q$The Friendship Confession Archive$q$,$q$Past mistakes, difficult experiences, and personal accountability.$q$,true);
INSERT INTO public.questions(chapter_id,position,text,original_text,subsection,source_number) VALUES
('960f2589-8f68-481a-af57-8e2ada5a8214',0,$q$Have you ever hurt a friend without realizing it?$q$,$q$Have you ever hurt a friend without realizing it?$q$,NULL,1),
('960f2589-8f68-481a-af57-8e2ada5a8214',1,$q$Have you ever betrayed someone’s trust?$q$,$q$Have you ever betrayed someone’s trust?$q$,NULL,2),
('960f2589-8f68-481a-af57-8e2ada5a8214',2,$q$Have you ever shared something that wasn’t yours to share?$q$,$q$Have you ever shared something that wasn’t yours to share?$q$,NULL,3),
('960f2589-8f68-481a-af57-8e2ada5a8214',3,$q$Have you ever talked about a friend behind their back?$q$,$q$Have you ever talked about a friend behind their back?$q$,NULL,4),
('960f2589-8f68-481a-af57-8e2ada5a8214',4,$q$Have you ever been unfair during a disagreement?$q$,$q$Have you ever been unfair during a disagreement?$q$,NULL,5),
('960f2589-8f68-481a-af57-8e2ada5a8214',5,$q$Have you ever avoided apologizing because of pride?$q$,$q$Have you ever avoided apologizing because of pride?$q$,NULL,6),
('960f2589-8f68-481a-af57-8e2ada5a8214',6,$q$Have you ever taken a friend for granted?$q$,$q$Have you ever taken a friend for granted?$q$,NULL,7),
('960f2589-8f68-481a-af57-8e2ada5a8214',7,$q$Have you ever stayed in a friendship out of obligation?$q$,$q$Have you ever stayed in a friendship out of obligation?$q$,NULL,8),
('960f2589-8f68-481a-af57-8e2ada5a8214',8,$q$Have you ever realized you were the problem?$q$,$q$Have you ever realized you were the problem?$q$,NULL,9),
('960f2589-8f68-481a-af57-8e2ada5a8214',9,$q$Have you ever tried to repair a friendship you damaged?$q$,$q$Have you ever tried to repair a friendship you damaged?$q$,NULL,10),
('960f2589-8f68-481a-af57-8e2ada5a8214',10,$q$What’s a mistake that changed how you treat friends?$q$,$q$What’s a mistake that changed how you treat friends?$q$,NULL,11),
('960f2589-8f68-481a-af57-8e2ada5a8214',11,$q$What’s something you have worked on improving?$q$,$q$What’s something you have worked on improving?$q$,NULL,12),
('960f2589-8f68-481a-af57-8e2ada5a8214',12,$q$What’s something you wish you had handled differently?$q$,$q$What’s something you wish you had handled differently?$q$,NULL,13),
('960f2589-8f68-481a-af57-8e2ada5a8214',13,$q$Is there someone you wish you could apologize to?$q$,$q$Is there someone you wish you could apologize to?$q$,NULL,14),
('960f2589-8f68-481a-af57-8e2ada5a8214',14,$q$What does being a good friend require from you?$q$,$q$What does being a good friend require from you?$q$,NULL,15);
INSERT INTO public.chapters(id,app,position,number,title,description,is_nosy) VALUES ('f581849e-038f-431a-aa09-4b2be7a816b5','friendship',18,19,$q$The Family & Personal Boundaries Files$q$,$q$Family dynamics and the things that shape your friendships.$q$,true);
INSERT INTO public.questions(chapter_id,position,text,original_text,subsection,source_number) VALUES
('f581849e-038f-431a-aa09-4b2be7a816b5',0,$q$Are you close with your family?$q$,$q$Are you close with your family?$q$,NULL,1),
('f581849e-038f-431a-aa09-4b2be7a816b5',1,$q$Does your family influence your friendships?$q$,$q$Does your family influence your friendships?$q$,NULL,2),
('f581849e-038f-431a-aa09-4b2be7a816b5',2,$q$Are there family members you avoid?$q$,$q$Are there family members you avoid?$q$,NULL,3),
('f581849e-038f-431a-aa09-4b2be7a816b5',3,$q$Do you prefer keeping family and friends separate?$q$,$q$Do you prefer keeping family and friends separate?$q$,NULL,4),
('f581849e-038f-431a-aa09-4b2be7a816b5',4,$q$Do you enjoy introducing friends to your family?$q$,$q$Do you enjoy introducing friends to your family?$q$,NULL,5),
('f581849e-038f-431a-aa09-4b2be7a816b5',5,$q$Would you expect a friend to attend family events?$q$,$q$Would you expect a friend to attend family events?$q$,NULL,6),
('f581849e-038f-431a-aa09-4b2be7a816b5',6,$q$Are there family expectations that affect your social life?$q$,$q$Are there family expectations that affect your social life?$q$,NULL,7),
('f581849e-038f-431a-aa09-4b2be7a816b5',7,$q$Do you find it easy to set boundaries with relatives?$q$,$q$Do you find it easy to set boundaries with relatives?$q$,NULL,8),
('f581849e-038f-431a-aa09-4b2be7a816b5',8,$q$How do you respond when family members criticize your friends?$q$,$q$How do you respond when family members criticize your friends?$q$,NULL,9),
('f581849e-038f-431a-aa09-4b2be7a816b5',9,$q$Have family dynamics ever affected a friendship?$q$,$q$Have family dynamics ever affected a friendship?$q$,NULL,10),
('f581849e-038f-431a-aa09-4b2be7a816b5',10,$q$Do you feel responsible for maintaining family relationships?$q$,$q$Do you feel responsible for maintaining family relationships?$q$,NULL,11),
('f581849e-038f-431a-aa09-4b2be7a816b5',11,$q$What family traditions are important to you?$q$,$q$What family traditions are important to you?$q$,NULL,12),
('f581849e-038f-431a-aa09-4b2be7a816b5',12,$q$What do you prefer to keep private about your family?$q$,$q$What do you prefer to keep private about your family?$q$,NULL,13),
('f581849e-038f-431a-aa09-4b2be7a816b5',13,$q$What should a friend understand about your home life?$q$,$q$What should a friend understand about your home life?$q$,NULL,14),
('f581849e-038f-431a-aa09-4b2be7a816b5',14,$q$What boundaries do you need respected?$q$,$q$What boundaries do you need respected?$q$,NULL,15);
INSERT INTO public.chapters(id,app,position,number,title,description,is_nosy) VALUES ('94dc0be2-01d9-4049-869f-9301f7139237','jar',5,6,$q$The Secret Preferences Collection$q$,$q$$q$,true);
INSERT INTO public.questions(chapter_id,position,text,original_text,subsection,source_number) VALUES
('94dc0be2-01d9-4049-869f-9301f7139237',0,$q$What’s an opinion you keep to yourself because people tend to disagree?$q$,$q$What’s an opinion you keep to yourself because people tend to disagree?$q$,NULL,1),
('94dc0be2-01d9-4049-869f-9301f7139237',1,$q$What’s a preference you feel embarrassed admitting?$q$,$q$What’s a preference you feel embarrassed admitting?$q$,NULL,2),
('94dc0be2-01d9-4049-869f-9301f7139237',2,$q$What’s something you secretly find attractive?$q$,$q$What’s something you secretly find attractive?$q$,NULL,3),
('94dc0be2-01d9-4049-869f-9301f7139237',3,$q$What’s something you find unattractive that other people seem to love?$q$,$q$What’s something you find unattractive that other people seem to love?$q$,NULL,4),
('94dc0be2-01d9-4049-869f-9301f7139237',4,$q$What’s a habit you find endearing?$q$,$q$What’s a habit you find endearing?$q$,NULL,5),
('94dc0be2-01d9-4049-869f-9301f7139237',5,$q$What’s a habit you cannot stand?$q$,$q$What’s a habit you cannot stand?$q$,NULL,6),
('94dc0be2-01d9-4049-869f-9301f7139237',6,$q$What’s something you wish people would stop assuming about you?$q$,$q$What’s something you wish people would stop assuming about you?$q$,NULL,7),
('94dc0be2-01d9-4049-869f-9301f7139237',7,$q$What’s something you enjoy but rarely mention?$q$,$q$What’s something you enjoy but rarely mention?$q$,NULL,8),
('94dc0be2-01d9-4049-869f-9301f7139237',8,$q$What’s a guilty pleasure you don’t feel guilty about?$q$,$q$What’s a guilty pleasure you don’t feel guilty about?$q$,NULL,9),
('94dc0be2-01d9-4049-869f-9301f7139237',9,$q$What’s a personal preference you refuse to apologize for?$q$,$q$What’s a personal preference you refuse to apologize for?$q$,NULL,10);
INSERT INTO public.chapters(id,app,position,number,title,description,is_nosy) VALUES ('c2106a93-12d5-4214-8cc2-fc562c7115d9','jar',6,7,$q$The Personal History Collection$q$,$q$$q$,true);
INSERT INTO public.questions(chapter_id,position,text,original_text,subsection,source_number) VALUES
('c2106a93-12d5-4214-8cc2-fc562c7115d9',0,$q$What’s the biggest misconception people have about your past?$q$,$q$What’s the biggest misconception people have about your past?$q$,NULL,1),
('c2106a93-12d5-4214-8cc2-fc562c7115d9',1,$q$Have you ever completely reinvented yourself?$q$,$q$Have you ever completely reinvented yourself?$q$,NULL,2),
('c2106a93-12d5-4214-8cc2-fc562c7115d9',2,$q$What’s a chapter of your life you rarely discuss?$q$,$q$What’s a chapter of your life you rarely discuss?$q$,NULL,3),
('c2106a93-12d5-4214-8cc2-fc562c7115d9',3,$q$What’s something you experienced that made you grow up quickly?$q$,$q$What’s something you experienced that made you grow up quickly?$q$,NULL,4),
('c2106a93-12d5-4214-8cc2-fc562c7115d9',4,$q$Have you ever made a major decision that surprised everyone?$q$,$q$Have you ever made a major decision that surprised everyone?$q$,NULL,5),
('c2106a93-12d5-4214-8cc2-fc562c7115d9',5,$q$What’s a moment you wish you could experience again?$q$,$q$What’s a moment you wish you could experience again?$q$,NULL,6),
('c2106a93-12d5-4214-8cc2-fc562c7115d9',6,$q$What’s something you used to believe that you no longer do?$q$,$q$What’s something you used to believe that you no longer do?$q$,NULL,7),
('c2106a93-12d5-4214-8cc2-fc562c7115d9',7,$q$What’s a past version of yourself you miss?$q$,$q$What’s a past version of yourself you miss?$q$,NULL,8),
('c2106a93-12d5-4214-8cc2-fc562c7115d9',8,$q$What’s something you are glad you outgrew?$q$,$q$What’s something you are glad you outgrew?$q$,NULL,9),
('c2106a93-12d5-4214-8cc2-fc562c7115d9',9,$q$What part of your history deserves more understanding?$q$,$q$What part of your history deserves more understanding?$q$,NULL,10);
INSERT INTO public.chapters(id,app,position,number,title,description,is_nosy) VALUES ('4d68bf5d-a2cb-4d7d-91b5-e43e71df0e37','jar',7,8,$q$The Hypothetical Trouble Collection$q$,$q$$q$,true);
INSERT INTO public.questions(chapter_id,position,text,original_text,subsection,source_number) VALUES
('4d68bf5d-a2cb-4d7d-91b5-e43e71df0e37',0,$q$If someone offered you a million dollars to reveal one harmless secret, would you?$q$,$q$If someone offered you a million dollars to reveal one harmless secret, would you?$q$,NULL,1),
('4d68bf5d-a2cb-4d7d-91b5-e43e71df0e37',1,$q$If your friends could read your mind for a day, how doomed would you be?$q$,$q$If your friends could read your mind for a day, how doomed would you be?$q$,NULL,2),
('4d68bf5d-a2cb-4d7d-91b5-e43e71df0e37',2,$q$If you had to let someone choose your outfit for a week, who would you trust?$q$,$q$If you had to let someone choose your outfit for a week, who would you trust?$q$,NULL,3),
('4d68bf5d-a2cb-4d7d-91b5-e43e71df0e37',3,$q$If you could erase one embarrassing memory, would you?$q$,$q$If you could erase one embarrassing memory, would you?$q$,NULL,4),
('4d68bf5d-a2cb-4d7d-91b5-e43e71df0e37',4,$q$If your search history became public, how concerned would you be?$q$,$q$If your search history became public, how concerned would you be?$q$,NULL,5),
('4d68bf5d-a2cb-4d7d-91b5-e43e71df0e37',5,$q$If you had to describe yourself as a warning label, what would it say?$q$,$q$If you had to describe yourself as a warning label, what would it say?$q$,NULL,6),
('4d68bf5d-a2cb-4d7d-91b5-e43e71df0e37',6,$q$If your exes or former friends held a meeting about you, what would the main topic be?$q$,$q$If your exes or former friends held a meeting about you, what would the main topic be?$q$,NULL,7),
('4d68bf5d-a2cb-4d7d-91b5-e43e71df0e37',7,$q$If someone who knows you well wrote your biography, what would the title be?$q$,$q$If someone who knows you well wrote your biography, what would the title be?$q$,NULL,8),
('4d68bf5d-a2cb-4d7d-91b5-e43e71df0e37',8,$q$If you had to reveal one unpopular opinion right now, what would it be?$q$,$q$If you had to reveal one unpopular opinion right now, what would it be?$q$,NULL,9),
('4d68bf5d-a2cb-4d7d-91b5-e43e71df0e37',9,$q$If you could ask me one question and receive a completely honest answer, what would you ask?$q$,$q$If you could ask me one question and receive a completely honest answer, what would you ask?$q$,NULL,10);
INSERT INTO public.chapters(id,app,position,number,title,description,is_nosy) VALUES ('1a8ad25e-1c68-4649-971e-bf6baa4c6ecc','jar',8,9,$q$The Original Little Jar$q$,$q$The ten little questions from the first prototype.$q$,false);
INSERT INTO public.questions(chapter_id,position,text,original_text,subsection,source_number) VALUES
('1a8ad25e-1c68-4649-971e-bf6baa4c6ecc',0,$q$What's a tiny thing that can instantly make your day better?$q$,$q$What's a tiny thing that can instantly make your day better?$q$,NULL,1),
('1a8ad25e-1c68-4649-971e-bf6baa4c6ecc',1,$q$What's a food opinion you'll defend forever?$q$,$q$What's a food opinion you'll defend forever?$q$,NULL,2),
('1a8ad25e-1c68-4649-971e-bf6baa4c6ecc',2,$q$What's a random fact you bring up far too often?$q$,$q$What's a random fact you bring up far too often?$q$,NULL,3),
('1a8ad25e-1c68-4649-971e-bf6baa4c6ecc',3,$q$If we could teleport somewhere for an afternoon, where are we going?$q$,$q$If we could teleport somewhere for an afternoon, where are we going?$q$,NULL,4),
('1a8ad25e-1c68-4649-971e-bf6baa4c6ecc',4,$q$What's a song that feels like you?$q$,$q$What's a song that feels like you?$q$,NULL,5),
('1a8ad25e-1c68-4649-971e-bf6baa4c6ecc',5,$q$What's something you loved as a kid that you still love?$q$,$q$What's something you loved as a kid that you still love?$q$,NULL,6),
('1a8ad25e-1c68-4649-971e-bf6baa4c6ecc',6,$q$What's the funniest thing that's happened to you recently?$q$,$q$What's the funniest thing that's happened to you recently?$q$,NULL,7),
('1a8ad25e-1c68-4649-971e-bf6baa4c6ecc',7,$q$What's your ideal completely unproductive afternoon?$q$,$q$What's your ideal completely unproductive afternoon?$q$,NULL,8),
('1a8ad25e-1c68-4649-971e-bf6baa4c6ecc',8,$q$What fictional world would you happily visit?$q$,$q$What fictional world would you happily visit?$q$,NULL,9),
('1a8ad25e-1c68-4649-971e-bf6baa4c6ecc',9,$q$What's a small kindness you still remember?$q$,$q$What's a small kindness you still remember?$q$,NULL,10);