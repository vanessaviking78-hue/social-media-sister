// deploy: ensure before_after_submissions table 134246
import { sql } from "drizzle-orm";
import { db } from "@workspace/db";
import { logger } from "./logger";

export async function runMigrations(): Promise<void> {
  try {
    await runNameLowerUniqueIndexMigration();
    await normalizeTextPositionValues();
    await addCoverSubheadingColumn();
    await addMetaConnectionColumns();
    await createScheduledPostsTable();
    await addSeamlessLogoConfigColumn();
    await addMusicTrackColumns();
    await addFirstCommentColumns();
    await createDmAutomationsTables();
    await createAboutMeCanvasDraftsTable();
    await addPersonalityProfileColumns();
    await addStickerConfigColumn();
    await addRenderedImageUrlsColumn();
    await backfillFirstCommentDefaults();
    await backfillPersonalityProfileDefaults();
    await createBeforeAfterSubmissionsTable();
    await createClientChecklistTable();
    await createResourceLibraryTable();
    await createRevenueIdeasTable();
    await createClientNewsTable();
    await createHomeworkTables();
    await addHomeworkExtraQuestionColumns();
    await createBonusContentTable();
    await retryFailedPostsAtSevenOnce();
    await createBlogPostsTable();
    await createBroadcastTopicsTable();
await createBroadcastDraftsTable();
    await addPortalPersonalizationColumns();
    await addHomeworkActionedColumn();
    await addCompletedReelsColumn();
    await addBlogVideoAndCommentsSupport();
    await createGoogleCalendarTables();
            await addHookSubheadingStyleColumns();
    await updateShareFriendCommentCTA();
    await createAiCustomPromptsTable();
    await createReelsChallengeCompletionsTable();
    await createReelSubmissionsTable();
    await allowCancelledCalendarPostStatus();
    await createRevenueIdeaPoolTable();
    await createEngagingReelsTable();
    await addTextLayoutToEngagingReels();
    await createCompetitorScoutReportsTable();
    await createIgAuditsTable();
    await addNewsletterColumnsAndTable();
    await createClientQuestionTables();
    await addStylishCoverFontColumns();
    await createContentTicklistsTable();
    await createFreeSamplesTable();
    await createFreeSampleDraftsTable();
    await createReelPlansTable();
  } catch (err) {
    logger.error({ err }, "Migration failed");
    throw err;
  }
}

// Create the engaging_reels table for AI-generated reel content
async function createEngagingReelsTable(): Promise<void> {
  await db.execute(sql`
    CREATE TABLE IF NOT EXISTS engaging_reels (
      id serial PRIMARY KEY,
      batch_id text NOT NULL,
      video_url text NOT NULL,
      text1 text NOT NULL,
      text2 text NOT NULL,
      text3 text NOT NULL,
      hook text NOT NULL,
      second_hook text NOT NULL,
      cta text NOT NULL,
      status text NOT NULL DEFAULT 'assigned',
      rendered_video_url text,
      caption text,
      created_at timestamp NOT NULL DEFAULT now()
    )
  `);
  logger.info("Created engaging_reels table");
}

// Add text_layout jsonb column for storing hook/secondHook/cta positioning
async function addTextLayoutToEngagingReels(): Promise<void> {
  await db.execute(sql`
    ALTER TABLE engaging_reels
    ADD COLUMN IF NOT EXISTS text_layout jsonb
  `);
  logger.info("Added text_layout column to engaging_reels table");
}

// Lets a client's "reject" action on a calendar-sourced post actually
// stick — the original check constraint only allowed draft/scheduled/posted,
// so a rejected calendar post had nowhere valid to go.
async function allowCancelledCalendarPostStatus(): Promise<void> {
  await db.execute(sql`
    ALTER TABLE calendar_posts DROP CONSTRAINT IF EXISTS calendar_posts_status_check
  `);
  await db.execute(sql`
    ALTER TABLE calendar_posts ADD CONSTRAINT calendar_posts_status_check
    CHECK (status IN ('draft', 'scheduled', 'posted', 'cancelled'))
  `);
}

// A shared pool of generic revenue ideas (not tied to one clinic) that
// Vanessa can approve once and have show up on every client's portal at
// the same time, instead of approving the same idea 40 separate times.
async function createRevenueIdeaPoolTable(): Promise<void> {
  await db.execute(sql`
    CREATE TABLE IF NOT EXISTS revenue_idea_pool (
      id SERIAL PRIMARY KEY,
      week_of TEXT NOT NULL,
      title TEXT NOT NULL DEFAULT '',
      instructions TEXT NOT NULL DEFAULT '',
      draft_content TEXT NOT NULL DEFAULT '',
      status TEXT NOT NULL DEFAULT 'draft',
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
      updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    )
  `);
}

async function runNameLowerUniqueIndexMigration(): Promise<void> {
  const alreadyMigrated = await hasClientPresetsNameLowerUnique();
  if (alreadyMigrated) {
    return;
  }
  await deduplicateClientPresets();
  await addClientPresetsNameLowerUniqueIndex();
}

async function hasClientPresetsNameLowerUnique(): Promise<boolean> {
  const result = await db.execute(sql`
    SELECT 1 FROM pg_indexes
    WHERE tablename = 'client_presets'
    AND indexname = 'client_presets_name_lower_unique'
  `);
  return ((result as { rows?: unknown[] }).rows?.length ?? 0) > 0;
}

async function deduplicateClientPresets(): Promise<void> {
  const result = await db.execute(sql`
    DELETE FROM client_presets
    WHERE id IN (
      SELECT id FROM (
        SELECT id,
          ROW_NUMBER() OVER (
            PARTITION BY LOWER(name)
            ORDER BY id ASC
          ) AS rn
        FROM client_presets
      ) ranked
      WHERE rn > 1
    )
  `);
  const deleted = (result as { rowCount?: number }).rowCount ?? 0;
  if (deleted > 0) {
    logger.info({ deleted }, "Removed duplicate client_presets rows");
  }
}

async function addClientPresetsNameLowerUniqueIndex(): Promise<void> {
  await db.execute(sql`
    CREATE UNIQUE INDEX IF NOT EXISTS client_presets_name_lower_unique
    ON client_presets (LOWER(name))
  `);
  logger.info("Created unique index client_presets_name_lower_unique");
}

async function addCoverSubheadingColumn(): Promise<void> {
  await db.execute(sql`
    ALTER TABLE client_presets
    ADD COLUMN IF NOT EXISTS cover_subheading text NOT NULL DEFAULT ''
  `);
}
async function addPortalPersonalizationColumns(): Promise<void> {
  await db.execute(sql`ALTER TABLE client_presets ADD COLUMN IF NOT EXISTS client_photo_url text`);
  await db.execute(sql`ALTER TABLE client_presets ADD COLUMN IF NOT EXISTS portal_welcome_message text`);
}
async function addHomeworkActionedColumn(): Promise<void> {
  await db.execute(sql`ALTER TABLE homework_replies ADD COLUMN IF NOT EXISTS actioned boolean NOT NULL DEFAULT false`);
  await db.execute(sql`ALTER TABLE homework_replies ADD COLUMN IF NOT EXISTS actioned_at timestamp`);
}
async function addCompletedReelsColumn(): Promise<void> {
  await db.execute(sql`ALTER TABLE client_presets ADD COLUMN IF NOT EXISTS completed_reels text NOT NULL DEFAULT '{}'`);
}
async function addHookSubheadingStyleColumns(): Promise<void> {
    await db.execute(sql`ALTER TABLE client_presets ADD COLUMN IF NOT EXISTS hook_uppercase boolean NOT NULL DEFAULT false`);
    await db.execute(sql`ALTER TABLE client_presets ADD COLUMN IF NOT EXISTS subheading_color text`);
    await db.execute(sql`ALTER TABLE client_presets ADD COLUMN IF NOT EXISTS subheading_drop_shadow boolean NOT NULL DEFAULT false`);
}
async function addBlogVideoAndCommentsSupport(): Promise<void> {
  await db.execute(sql`ALTER TABLE blog_posts ADD COLUMN IF NOT EXISTS video_url text`);
  await db.execute(sql`CREATE TABLE IF NOT EXISTS blog_comments (
    id serial PRIMARY KEY,
    blog_post_id integer NOT NULL,
    client_name text NOT NULL DEFAULT '',
    comment text NOT NULL DEFAULT '',
    created_at timestamp NOT NULL DEFAULT now()
  )`);
}

async function createGoogleCalendarTables(): Promise<void> {
  await db.execute(sql`CREATE TABLE IF NOT EXISTS google_tokens (
    id serial PRIMARY KEY,
    access_token text NOT NULL,
    refresh_token text,
    expires_at timestamptz,
    google_email text,
    calendar_id text NOT NULL DEFAULT 'primary',
    updated_at timestamp NOT NULL DEFAULT now()
  )`);
  await db.execute(sql`CREATE TABLE IF NOT EXISTS brainstorm_bookings (
    id serial PRIMARY KEY,
    slot_start timestamptz NOT NULL,
    slot_end timestamptz NOT NULL,
    client_name text NOT NULL DEFAULT '',
    client_token text NOT NULL DEFAULT '',
    google_event_id text,
    status text NOT NULL DEFAULT 'confirmed',
    created_at timestamp NOT NULL DEFAULT now()
  )`);
}

async function addMetaConnectionColumns(): Promise<void> {
  await db.execute(sql`ALTER TABLE client_presets ADD COLUMN IF NOT EXISTS meta_page_access_token text`);
  await db.execute(sql`ALTER TABLE client_presets ADD COLUMN IF NOT EXISTS meta_facebook_page_id text`);
  await db.execute(sql`ALTER TABLE client_presets ADD COLUMN IF NOT EXISTS meta_instagram_account_id text`);
}

async function createScheduledPostsTable(): Promise<void> {
  await db.execute(sql`
    CREATE TABLE IF NOT EXISTS scheduled_posts (
      id SERIAL PRIMARY KEY,
      preset_id INTEGER NOT NULL,
      client_name TEXT NOT NULL DEFAULT '',
      post_type TEXT NOT NULL DEFAULT 'carousel',
      content JSONB NOT NULL DEFAULT '{}',
      scheduled_at TIMESTAMPTZ NOT NULL,
      status TEXT NOT NULL DEFAULT 'pending',
      meta_status TEXT NOT NULL DEFAULT 'pending',
      meta_result JSONB,
      meta_posted_at TIMESTAMPTZ,
      is_trial BOOLEAN NOT NULL DEFAULT FALSE,
      notes TEXT NOT NULL DEFAULT '',
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
      updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    )
  `);
}

async function addSeamlessLogoConfigColumn(): Promise<void> {
  await db.execute(sql`
    ALTER TABLE seamless_carousels
    ADD COLUMN IF NOT EXISTS logo_config jsonb
  `);
}

async function addMusicTrackColumns(): Promise<void> {
  await db.execute(sql`
    ALTER TABLE about_me_posts
    ADD COLUMN IF NOT EXISTS music_track jsonb
  `);
  await db.execute(sql`
    ALTER TABLE seamless_carousels
    ADD COLUMN IF NOT EXISTS music_track jsonb
  `);
}

async function addFirstCommentColumns(): Promise<void> {
  await db.execute(sql`
    ALTER TABLE client_presets
    ADD COLUMN IF NOT EXISTS default_first_comment_carousel text,
    ADD COLUMN IF NOT EXISTS default_first_comment_single text,
    ADD COLUMN IF NOT EXISTS default_first_comment_reel text
  `);
  await db.execute(sql`
    ALTER TABLE about_me_posts
    ADD COLUMN IF NOT EXISTS first_comment text
  `);
  await db.execute(sql`
    ALTER TABLE seamless_carousels
    ADD COLUMN IF NOT EXISTS first_comment text
  `);
}

async function createDmAutomationsTables(): Promise<void> {
  await db.execute(sql`
    CREATE TABLE IF NOT EXISTS dm_automations (
      id SERIAL PRIMARY KEY,
      preset_id INTEGER NOT NULL REFERENCES client_presets(id) ON DELETE CASCADE,
      keyword TEXT NOT NULL,
      reply_template TEXT NOT NULL,
      is_active BOOLEAN NOT NULL DEFAULT TRUE,
      match_exact BOOLEAN NOT NULL DEFAULT FALSE,
      case_sensitive BOOLEAN NOT NULL DEFAULT FALSE,
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
      updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    )
  `);
  await db.execute(sql`
    CREATE TABLE IF NOT EXISTS dm_interactions (
      id SERIAL PRIMARY KEY,
      automation_id INTEGER REFERENCES dm_automations(id) ON DELETE SET NULL,
      preset_id INTEGER,
      sender_id TEXT NOT NULL,
      ig_account_id TEXT NOT NULL,
      message_text TEXT NOT NULL,
      matched_keyword TEXT,
      reply_sent BOOLEAN NOT NULL DEFAULT FALSE,
      reply_text TEXT,
      error_message TEXT,
      received_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    )
  `);
}

async function createAboutMeCanvasDraftsTable(): Promise<void> {
  await db.execute(sql`
    CREATE TABLE IF NOT EXISTS about_me_canvas_drafts (
      id SERIAL PRIMARY KEY,
      client_name TEXT NOT NULL UNIQUE,
      state_json TEXT NOT NULL,
      updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    )
  `);
}

async function addStickerConfigColumn(): Promise<void> {
  await db.execute(sql`
    ALTER TABLE scheduled_posts
    ADD COLUMN IF NOT EXISTS sticker_config jsonb
  `);
}

async function addPersonalityProfileColumns(): Promise<void> {
  await db.execute(sql`
    ALTER TABLE client_presets
    ADD COLUMN IF NOT EXISTS target_audience text,
    ADD COLUMN IF NOT EXISTS content_pillars text,
    ADD COLUMN IF NOT EXISTS brand_notes text
  `);
}

async function addRenderedImageUrlsColumn(): Promise<void> {
  await db.execute(sql`
    ALTER TABLE trial_bundles
    ADD COLUMN IF NOT EXISTS rendered_image_urls jsonb
  `);
}

async function backfillFirstCommentDefaults(): Promise<void> {
  const result = await db.execute(sql`
    UPDATE client_presets
    SET
      default_first_comment_carousel = COALESCE(NULLIF(TRIM(default_first_comment_carousel), ''), 'Share this with a friend'),
      default_first_comment_single = COALESCE(NULLIF(TRIM(default_first_comment_single), ''), 'Save this for later'),
      default_first_comment_reel = COALESCE(NULLIF(TRIM(default_first_comment_reel), ''), 'Save this and share to someone who needs to know')
    WHERE
      default_first_comment_carousel IS NULL OR TRIM(default_first_comment_carousel) = ''
      OR default_first_comment_single IS NULL OR TRIM(default_first_comment_single) = ''
      OR default_first_comment_reel IS NULL OR TRIM(default_first_comment_reel) = ''
  `);
  const updated = (result as { rowCount?: number }).rowCount ?? 0;
  if (updated > 0) {
    logger.info({ updated }, "Backfilled default first-comment CTAs on existing client presets");
  }
}

async function backfillPersonalityProfileDefaults(): Promise<void> {
  const DEFAULT_TARGET_AUDIENCE = "Women over 35, perimenopause, women in the local area, who want to feel good in themselves";
  const DEFAULT_CONTENT_PILLARS = "Set by Vanessa's spreadsheets";
  const DEFAULT_BRAND_NOTES = "Warm, affable, friendly, personality over professionalism. Affable.";

  const result = await db.execute(sql`
    UPDATE client_presets
    SET
      target_audience = COALESCE(NULLIF(TRIM(target_audience), ''), ${DEFAULT_TARGET_AUDIENCE}),
      content_pillars = COALESCE(NULLIF(TRIM(content_pillars), ''), ${DEFAULT_CONTENT_PILLARS}),
      brand_notes = COALESCE(NULLIF(TRIM(brand_notes), ''), ${DEFAULT_BRAND_NOTES})
    WHERE
      target_audience IS NULL OR TRIM(target_audience) = ''
      OR content_pillars IS NULL OR TRIM(content_pillars) = ''
      OR brand_notes IS NULL OR TRIM(brand_notes) = ''
  `);
  const updated = (result as { rowCount?: number }).rowCount ?? 0;
  logger.info({ updated }, "Backfilled default personality profile fields on existing client presets");
}

async function normalizeTextPositionValues(): Promise<void> {
  const result = await db.execute(sql`
    UPDATE client_presets
    SET text_position = CASE
      WHEN text_position LIKE 'top-%' THEN 'top'
      WHEN text_position LIKE 'center-%' THEN 'center'
      WHEN text_position LIKE 'bottom-%' THEN 'bottom'
      ELSE text_position
    END
    WHERE text_position LIKE '%-%'
  `);
  const updated = (result as { rowCount?: number }).rowCount ?? 0;
  if (updated > 0) {
    logger.info({ updated }, "Normalised legacy compound text_position values in client_presets");
  }
}

async function createBeforeAfterSubmissionsTable(): Promise<void> {
  await db.execute(sql`
    CREATE TABLE IF NOT EXISTS before_after_submissions (
      id SERIAL PRIMARY KEY,
      preset_id INTEGER,
      client_name TEXT NOT NULL DEFAULT '',
      before_url TEXT NOT NULL DEFAULT '',
      after_url TEXT NOT NULL DEFAULT '',
      treatment TEXT NOT NULL DEFAULT '',
      story TEXT NOT NULL DEFAULT '',
      submitter_name TEXT NOT NULL DEFAULT '',
      status TEXT NOT NULL DEFAULT 'new',
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    )
  `);
}

async function createClientChecklistTable(): Promise<void> {
  await db.execute(sql`
    CREATE TABLE IF NOT EXISTS client_checklist (
      id SERIAL PRIMARY KEY,
      preset_id INTEGER NOT NULL UNIQUE REFERENCES client_presets(id) ON DELETE CASCADE,
      hex_colours BOOLEAN NOT NULL DEFAULT FALSE,
      images BOOLEAN NOT NULL DEFAULT FALSE,
      bulk_carousels BOOLEAN NOT NULL DEFAULT FALSE,
      seamless_carousels BOOLEAN NOT NULL DEFAULT FALSE,
      quotes BOOLEAN NOT NULL DEFAULT FALSE,
      before_afters BOOLEAN NOT NULL DEFAULT FALSE,
      footnote_logo BOOLEAN NOT NULL DEFAULT FALSE,
      connected_accounts BOOLEAN NOT NULL DEFAULT FALSE,
      notes TEXT NOT NULL DEFAULT '',
      updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    )
  `);
}

async function createResourceLibraryTable(): Promise<void> {
  await db.execute(sql`
    CREATE TABLE IF NOT EXISTS resource_library (
      id SERIAL PRIMARY KEY,
      title TEXT NOT NULL DEFAULT '',
      description TEXT NOT NULL DEFAULT '',
      file_key TEXT NOT NULL,
      file_name TEXT NOT NULL DEFAULT '',
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    )
  `);
}

async function createRevenueIdeasTable(): Promise<void> {
  await db.execute(sql`
    CREATE TABLE IF NOT EXISTS revenue_ideas (
      id SERIAL PRIMARY KEY,
      preset_id INTEGER NOT NULL,
      client_name TEXT NOT NULL DEFAULT '',
      week_of TEXT NOT NULL,
      title TEXT NOT NULL DEFAULT '',
      instructions TEXT NOT NULL DEFAULT '',
      draft_content TEXT NOT NULL DEFAULT '',
      status TEXT NOT NULL DEFAULT 'draft',
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
      updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
      UNIQUE (preset_id, week_of)
    )
  `);
}

async function createCompetitorScoutReportsTable(): Promise<void> {
  await db.execute(sql`
    CREATE TABLE IF NOT EXISTS competitor_scout_reports (
      id SERIAL PRIMARY KEY,
      clinic_name TEXT NOT NULL,
      postcode TEXT NOT NULL,
      research_notes TEXT NOT NULL DEFAULT '',
      report_html TEXT NOT NULL DEFAULT '',
      status TEXT NOT NULL DEFAULT 'ready',
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    )
  `);
}

async function createIgAuditsTable(): Promise<void> {
  await db.execute(sql`
    CREATE TABLE IF NOT EXISTS ig_audits (
      id SERIAL PRIMARY KEY,
      handle TEXT NOT NULL,
      display_name TEXT NOT NULL DEFAULT '',
      followers INTEGER NOT NULL DEFAULT 0,
      score INTEGER NOT NULL DEFAULT 0,
      tag TEXT NOT NULL DEFAULT 'prospect',
      notes TEXT NOT NULL DEFAULT '',
      style TEXT NOT NULL DEFAULT 'northern',
      contact_name TEXT NOT NULL DEFAULT '',
      profile JSONB NOT NULL DEFAULT '{}'::jsonb,
      breakdown JSONB NOT NULL DEFAULT '[]'::jsonb,
      metrics JSONB NOT NULL DEFAULT '{}'::jsonb,
      flags JSONB NOT NULL DEFAULT '[]'::jsonb,
      posts JSONB NOT NULL DEFAULT '[]'::jsonb,
      sales_html TEXT NOT NULL DEFAULT '',
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    )
  `);
  await db.execute(sql`CREATE INDEX IF NOT EXISTS ig_audits_handle_idx ON ig_audits (handle, created_at DESC)`);
  // status: 'running' while the scrape + write-up happen in the background, 'ready' once done, 'failed' if it blew up.
  // Lets the run endpoint reply immediately instead of holding the connection open, which was timing out through the Netlify proxy on slower scrapes.
  await db.execute(sql`ALTER TABLE ig_audits ADD COLUMN IF NOT EXISTS status TEXT NOT NULL DEFAULT 'ready'`);
  await db.execute(sql`ALTER TABLE ig_audits ADD COLUMN IF NOT EXISTS error_message TEXT NOT NULL DEFAULT ''`);
  // brand: 'sms' for Social Media Sister audits, 'vvmg' for Very Vanessa Media Group audits (kept apart in History and insights).
  await db.execute(sql`ALTER TABLE ig_audits ADD COLUMN IF NOT EXISTS brand TEXT NOT NULL DEFAULT 'sms'`);
  // The VVMG free audit queue: people Jill introduces fill in the public form at /vvaudit and land here waiting to be run.
  await db.execute(sql`
    CREATE TABLE IF NOT EXISTS vv_audit_requests (
      id SERIAL PRIMARY KEY,
      name TEXT NOT NULL DEFAULT '',
      area TEXT NOT NULL DEFAULT '',
      insta_handle TEXT NOT NULL DEFAULT '',
      facebook_page TEXT NOT NULL DEFAULT '',
      wants TEXT NOT NULL DEFAULT '',
      contact TEXT NOT NULL DEFAULT '',
      source TEXT NOT NULL DEFAULT 'jill',
      status TEXT NOT NULL DEFAULT 'queued',
      audit_id INTEGER,
      notes TEXT NOT NULL DEFAULT '',
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    )
  `);
}

async function createClientNewsTable(): Promise<void> {
  await db.execute(sql`
    CREATE TABLE IF NOT EXISTS client_news (
      id SERIAL PRIMARY KEY,
      preset_id INTEGER NOT NULL REFERENCES client_presets(id) ON DELETE CASCADE,
      client_name TEXT NOT NULL DEFAULT '',
      title TEXT NOT NULL DEFAULT '',
      body TEXT NOT NULL DEFAULT '',
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    )
  `);
}

async function createHomeworkTables(): Promise<void> {
  await db.execute(sql`
    CREATE TABLE IF NOT EXISTS homework_question_sets (
      id SERIAL PRIMARY KEY,
      week_label TEXT NOT NULL DEFAULT '',
      question1 TEXT NOT NULL,
      question2 TEXT NOT NULL,
      question3 TEXT NOT NULL,
      status TEXT NOT NULL DEFAULT 'active',
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    )
  `);
  await db.execute(sql`
    CREATE TABLE IF NOT EXISTS homework_replies (
      id SERIAL PRIMARY KEY,
      set_id INTEGER NOT NULL REFERENCES homework_question_sets(id) ON DELETE CASCADE,
      preset_id INTEGER NOT NULL REFERENCES client_presets(id) ON DELETE CASCADE,
      client_name TEXT NOT NULL DEFAULT '',
      answer1 TEXT NOT NULL DEFAULT '',
      answer2 TEXT NOT NULL DEFAULT '',
      answer3 TEXT NOT NULL DEFAULT '',
      submitted_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
      updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    )
  `);
}

async function addHomeworkExtraQuestionColumns(): Promise<void> {
  await db.execute(sql`ALTER TABLE homework_question_sets ADD COLUMN IF NOT EXISTS question4 text NOT NULL DEFAULT ''`);
  await db.execute(sql`ALTER TABLE homework_question_sets ADD COLUMN IF NOT EXISTS question5 text NOT NULL DEFAULT ''`);
  await db.execute(sql`ALTER TABLE homework_question_sets ADD COLUMN IF NOT EXISTS question6 text NOT NULL DEFAULT ''`);
  await db.execute(sql`ALTER TABLE homework_question_sets ADD COLUMN IF NOT EXISTS question7 text NOT NULL DEFAULT ''`);
  await db.execute(sql`ALTER TABLE homework_question_sets ADD COLUMN IF NOT EXISTS question8 text NOT NULL DEFAULT ''`);
  await db.execute(sql`ALTER TABLE homework_question_sets ADD COLUMN IF NOT EXISTS question9 text NOT NULL DEFAULT ''`);
  await db.execute(sql`ALTER TABLE homework_question_sets ADD COLUMN IF NOT EXISTS question10 text NOT NULL DEFAULT ''`);
  await db.execute(sql`ALTER TABLE homework_replies ADD COLUMN IF NOT EXISTS answer4 text NOT NULL DEFAULT ''`);
  await db.execute(sql`ALTER TABLE homework_replies ADD COLUMN IF NOT EXISTS answer5 text NOT NULL DEFAULT ''`);
  await db.execute(sql`ALTER TABLE homework_replies ADD COLUMN IF NOT EXISTS answer6 text NOT NULL DEFAULT ''`);
  await db.execute(sql`ALTER TABLE homework_replies ADD COLUMN IF NOT EXISTS answer7 text NOT NULL DEFAULT ''`);
  await db.execute(sql`ALTER TABLE homework_replies ADD COLUMN IF NOT EXISTS answer8 text NOT NULL DEFAULT ''`);
  await db.execute(sql`ALTER TABLE homework_replies ADD COLUMN IF NOT EXISTS answer9 text NOT NULL DEFAULT ''`);
  await db.execute(sql`ALTER TABLE homework_replies ADD COLUMN IF NOT EXISTS answer10 text NOT NULL DEFAULT ''`);
}

async function createAiCustomPromptsTable(): Promise<void> {
  await db.execute(sql`
    CREATE TABLE IF NOT EXISTS ai_custom_prompts (
      id SERIAL PRIMARY KEY,
      name TEXT NOT NULL,
      prompt_text TEXT NOT NULL,
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    )
  `);
}

async function createReelsChallengeCompletionsTable(): Promise<void> {
  await db.execute(sql`
    CREATE TABLE IF NOT EXISTS reels_challenge_completions (
      id SERIAL PRIMARY KEY,
      client_name TEXT NOT NULL,
      item_index INTEGER NOT NULL,
      completed_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
      UNIQUE(client_name, item_index)
    )
  `);
}

async function createReelSubmissionsTable(): Promise<void> {
  await db.execute(sql`
    CREATE TABLE IF NOT EXISTS reel_submissions (
      id SERIAL PRIMARY KEY,
      client_name TEXT NOT NULL,
      video_url TEXT NOT NULL,
      status TEXT NOT NULL DEFAULT 'pending',
      transcript JSON,
      captioned_video_url TEXT,
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    )
  `);
}

async function createBonusContentTable(): Promise<void> {
  await db.execute(sql`
    CREATE TABLE IF NOT EXISTS bonus_content (
      id SERIAL PRIMARY KEY,
      preset_id INTEGER NOT NULL REFERENCES client_presets(id) ON DELETE CASCADE,
      client_name TEXT NOT NULL DEFAULT '',
      title TEXT NOT NULL DEFAULT '',
      note TEXT NOT NULL DEFAULT '',
      media_url TEXT,
      media_type TEXT NOT NULL DEFAULT 'none',
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    )
  `);
}

async function createBlogPostsTable(): Promise<void> {
  await db.execute(sql`
    CREATE TABLE IF NOT EXISTS blog_posts (
      id SERIAL PRIMARY KEY,
      title TEXT NOT NULL DEFAULT '',
      body TEXT NOT NULL DEFAULT '',
      image_urls JSONB NOT NULL DEFAULT '[]',
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    )
  `);
}

async function createBroadcastTopicsTable(): Promise<void> {
  await db.execute(sql`
    CREATE TABLE IF NOT EXISTS broadcast_topics (
      id SERIAL PRIMARY KEY,
      slide1_hook TEXT NOT NULL DEFAULT '',
      slide1_subtitle TEXT NOT NULL DEFAULT '',
      slide2_body TEXT NOT NULL DEFAULT '',
      slide3_body TEXT NOT NULL DEFAULT '',
      slide4_cta TEXT NOT NULL DEFAULT '',
      category TEXT NOT NULL DEFAULT '',
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    )
  `);
  await db.execute(sql`ALTER TABLE broadcast_topics ADD COLUMN IF NOT EXISTS image_url TEXT NOT NULL DEFAULT ''`);
}

async function createBroadcastDraftsTable(): Promise<void> {
await db.execute(sql`
CREATE TABLE IF NOT EXISTS broadcast_drafts (
id SERIAL PRIMARY KEY,
preset_id INTEGER NOT NULL,
client_name TEXT NOT NULL DEFAULT '',
topic_id INTEGER,
image_urls JSONB NOT NULL DEFAULT '[]',
caption TEXT NOT NULL DEFAULT '',
title TEXT NOT NULL DEFAULT '',
created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
)
`);
}


async function updateShareFriendCommentCTA(): Promise<void> {
  const result = await db.execute(sql`
    UPDATE client_presets
    SET default_first_comment_carousel = 'I''d love to know your thoughts'
    WHERE default_first_comment_carousel = 'Share this with a friend'
  `);
  const updated = (result as { rowCount?: number }).rowCount ?? 0;
  if (updated > 0) {
    logger.info({ updated }, "Updated default first-comment carousel CTA to new wording");
  }
}

// Newsletter Maker: booking link, newsletter name and address live on the
// clinic profile; each generated issue is kept so the tool can steer away
// from repeating last month's topics.
async function addNewsletterColumnsAndTable(): Promise<void> {
  await db.execute(sql`ALTER TABLE client_presets ADD COLUMN IF NOT EXISTS booking_link text`);
  await db.execute(sql`ALTER TABLE client_presets ADD COLUMN IF NOT EXISTS newsletter_name text`);
  await db.execute(sql`ALTER TABLE client_presets ADD COLUMN IF NOT EXISTS clinic_address text`);
  await db.execute(sql`ALTER TABLE client_presets ADD COLUMN IF NOT EXISTS website_url text`);
  await db.execute(sql`ALTER TABLE client_presets ADD COLUMN IF NOT EXISTS seo_area text`);
  await db.execute(sql`
    CREATE TABLE IF NOT EXISTS newsletters (
      id SERIAL PRIMARY KEY,
      preset_id INTEGER NOT NULL,
      client_name TEXT NOT NULL DEFAULT '',
      month_label TEXT NOT NULL DEFAULT '',
      topics JSONB NOT NULL DEFAULT '[]'::jsonb,
      content JSONB NOT NULL DEFAULT '{}'::jsonb,
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
      updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    )
  `);
  await db.execute(sql`CREATE INDEX IF NOT EXISTS newsletters_preset_idx ON newsletters (preset_id, created_at DESC)`);
}

// Stylish: a client's own headline + subtitle font for the cover slide, bought and
// uploaded by Vanessa, so they follow the client rather than living in her browser.
async function addStylishCoverFontColumns(): Promise<void> {
  await db.execute(sql`ALTER TABLE client_presets ADD COLUMN IF NOT EXISTS stylish_cover_headline_font text`);
  await db.execute(sql`ALTER TABLE client_presets ADD COLUMN IF NOT EXISTS stylish_cover_subtitle_font text`);
}

// The one evergreen /clientquestion link: whichever row has active = true is
// the question the public page shows. Answers point back at their question.
async function createClientQuestionTables(): Promise<void> {
  await db.execute(sql`
    CREATE TABLE IF NOT EXISTS client_questions (
      id SERIAL PRIMARY KEY,
      question TEXT NOT NULL,
      active BOOLEAN NOT NULL DEFAULT TRUE,
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    )
  `);
  await db.execute(sql`
    CREATE TABLE IF NOT EXISTS client_question_answers (
      id SERIAL PRIMARY KEY,
      question_id INTEGER NOT NULL REFERENCES client_questions(id) ON DELETE CASCADE,
      answer TEXT NOT NULL,
      respondent_name TEXT NOT NULL DEFAULT '',
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    )
  `);
  await db.execute(sql`ALTER TABLE client_question_answers ADD COLUMN IF NOT EXISTS seen BOOLEAN NOT NULL DEFAULT FALSE`);
  await db.execute(sql`CREATE INDEX IF NOT EXISTS client_question_answers_question_idx ON client_question_answers (question_id, created_at DESC)`);
}

// Shared tick lists (Ryder Clinic content list). Created here because the
// schema sync step is switched off on deploy.
async function createContentTicklistsTable(): Promise<void> {
  await db.execute(sql`
    CREATE TABLE IF NOT EXISTS content_ticklists (
      id text PRIMARY KEY,
      state json NOT NULL DEFAULT '{}',
      updated_at timestamp NOT NULL DEFAULT now()
    )
  `);
}

async function createFreeSamplesTable(): Promise<void> {
  await db.execute(sql`
    CREATE TABLE IF NOT EXISTS free_samples (
      slug text PRIMARY KEY,
      clinic_name text NOT NULL,
      data json NOT NULL DEFAULT '{}',
      created_at timestamp NOT NULL DEFAULT now()
    )
  `);
}

async function createFreeSampleDraftsTable(): Promise<void> {
  await db.execute(sql`
    CREATE TABLE IF NOT EXISTS free_sample_drafts (
      id text PRIMARY KEY,
      status text NOT NULL DEFAULT 'submitted',
      source text NOT NULL DEFAULT 'tool',
      clinic_name text NOT NULL,
      handle text NOT NULL DEFAULT '',
      area text NOT NULL DEFAULT '',
      clinician_name text NOT NULL DEFAULT '',
      credentials text NOT NULL DEFAULT '',
      treatments text NOT NULL DEFAULT '',
      email text NOT NULL DEFAULT '',
      logo_url text NOT NULL DEFAULT '',
      input json NOT NULL DEFAULT '{}',
      data json NOT NULL DEFAULT '{}',
      error text NOT NULL DEFAULT '',
      slug text NOT NULL DEFAULT '',
      created_at timestamp NOT NULL DEFAULT now(),
      updated_at timestamp NOT NULL DEFAULT now()
    )
  `);
}


// One-off, 12 Nov 2026: Vanessa asked for the posts that failed on 11 Nov to be retried at 7am the next morning (GMT, so 07:00 UTC).
// Runs once only (the marker row stops a later restart doing it again). Failed posts from 11 Nov onwards are put back to pending,
// staggered a minute apart from 07:00 so Meta is not hit with them all at once. A post that already went out on one platform
// (its error only names the other platform) is left alone, so nothing gets posted twice.
async function retryFailedPostsAtSevenOnce(): Promise<void> {
  try {
    await db.execute(sql`CREATE TABLE IF NOT EXISTS one_shot_jobs (name TEXT PRIMARY KEY, ran_at TIMESTAMPTZ NOT NULL DEFAULT now(), note TEXT NOT NULL DEFAULT '')`);
    // Never run once the 7am slot has passed, otherwise the posts would go out straight away at some random restart.
    if (Date.now() >= Date.parse("2026-11-12T06:50:00Z")) return;
    // A job that claimed its row but never finished (note still empty) is allowed to try again on the next start.
    const claimed = await db.execute(sql`INSERT INTO one_shot_jobs (name) VALUES ('retry-failed-posts-2026-11-12-0700')
      ON CONFLICT (name) DO UPDATE SET ran_at = now() WHERE one_shot_jobs.note = '' RETURNING name`);
    if (claimed.rows.length === 0) return;
    const retried = await db.execute(sql`
      WITH due AS (
        SELECT id, ROW_NUMBER() OVER (ORDER BY scheduled_at, id) - 1 AS n
        FROM scheduled_posts
        WHERE status = 'failed'
          AND updated_at >= TIMESTAMPTZ '2026-11-11T00:00:00Z'
          AND (NOT ((content::jsonb)->'platforms' IS NULL OR (content::jsonb)->'platforms' = 'null'::jsonb OR (content::jsonb)->'platforms' @> '["instagram"]'::jsonb) OR COALESCE(meta_result->>'error','') LIKE '%IG:%')
          AND (NOT ((content::jsonb)->'platforms' IS NULL OR (content::jsonb)->'platforms' = 'null'::jsonb OR (content::jsonb)->'platforms' @> '["facebook"]'::jsonb) OR COALESCE(meta_result->>'error','') LIKE '%FB:%')
      )
      UPDATE scheduled_posts p
      SET status = 'pending', meta_status = 'pending', meta_result = NULL, meta_posted_at = NULL,
          scheduled_at = TIMESTAMPTZ '2026-11-12T07:00:00Z' + (due.n * INTERVAL '1 minute'), updated_at = now()
      FROM due WHERE p.id = due.id
      RETURNING p.id`);
    const left = await db.execute(sql`SELECT COUNT(*)::int AS n FROM scheduled_posts WHERE status = 'failed' AND updated_at >= TIMESTAMPTZ '2026-11-11T00:00:00Z'`);
    const note = `retried ${retried.rows.length} failed post(s) for 07:00 UTC, ${Number((left.rows[0] as { n?: number })?.n ?? 0)} failed post(s) from 11 Nov left alone`;
    await db.execute(sql`UPDATE one_shot_jobs SET note = ${note} WHERE name = 'retry-failed-posts-2026-11-12-0700'`);
    logger.warn({ retried: retried.rows.map((r) => (r as { id: number }).id) }, `7am retry: ${note}`);
  } catch (err) {
    logger.error({ err }, `7am retry of failed posts did not run: ${err instanceof Error ? err.message : String(err)}`);
  }
}

// Reel Planner: plans clients submit from their own link, waiting in the Reel Review queue for Vanessa to tweak.
async function createReelPlansTable(): Promise<void> {
  await db.execute(sql`
    CREATE TABLE IF NOT EXISTS reel_plans (
      id SERIAL PRIMARY KEY,
      preset_id INTEGER NOT NULL,
      client_name TEXT NOT NULL DEFAULT '',
      purpose TEXT NOT NULL,
      topic TEXT NOT NULL DEFAULT '',
      length_secs INTEGER NOT NULL DEFAULT 30,
      area TEXT NOT NULL DEFAULT '',
      hook TEXT NOT NULL DEFAULT '',
      hook_alternatives JSON NOT NULL DEFAULT '[]',
      second_hook TEXT NOT NULL DEFAULT '',
      beats JSON NOT NULL DEFAULT '[]',
      caption TEXT NOT NULL DEFAULT '',
      comment_word TEXT NOT NULL DEFAULT '',
      hashtags JSON NOT NULL DEFAULT '[]',
      client_note TEXT NOT NULL DEFAULT '',
      submitter_name TEXT NOT NULL DEFAULT '',
      status TEXT NOT NULL DEFAULT 'new',
      video_url TEXT NOT NULL DEFAULT '',
      seen BOOLEAN NOT NULL DEFAULT FALSE,
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
      updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    )
  `);
  await db.execute(sql`CREATE INDEX IF NOT EXISTS reel_plans_created_idx ON reel_plans (created_at DESC)`);
  // The raw video a client filmed and uploaded on their reel link. video_url stays the finished edit.
  await db.execute(sql`ALTER TABLE reel_plans ADD COLUMN IF NOT EXISTS raw_video_url TEXT NOT NULL DEFAULT ''`);
}
