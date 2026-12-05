-- Links made until now were granted what the bridge asked for then: who the Google account is,
-- its contacts and its calendars (`SCOPE_BEFORE_DRIVE`). New links store what Google grants.
ALTER TABLE `google_connections` ADD `scope` text DEFAULT 'openid email https://www.googleapis.com/auth/contacts https://www.googleapis.com/auth/calendar' NOT NULL;
