-- Bahasa: dashboard client (dipilih saat pertama login) dan bahasa undangan per acara.
ALTER TABLE users ADD COLUMN locale TEXT CHECK (locale IN ('id', 'en'));
ALTER TABLE events ADD COLUMN invitation_locale TEXT NOT NULL DEFAULT 'id' CHECK (invitation_locale IN ('id', 'en'));
