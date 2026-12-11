CREATE TABLE short_urls (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),

    user_id UUID NOT NULL,

    short_code VARCHAR(64) NOT NULL,
    original_url TEXT NOT NULL,

    custom_alias BOOLEAN NOT NULL DEFAULT FALSE,

    expires_at TIMESTAMPTZ,
    is_active BOOLEAN NOT NULL DEFAULT TRUE,

    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),

    CONSTRAINT fk_short_urls_user
        FOREIGN KEY (user_id)
        REFERENCES users(id)
        ON DELETE CASCADE,

    CONSTRAINT chk_short_code_not_empty
        CHECK (LENGTH(short_code) > 0),

    CONSTRAINT chk_original_url_not_empty
        CHECK (LENGTH(original_url) > 0)
);

-- Every short code must be globally unique
CREATE UNIQUE INDEX idx_short_urls_code_unique
ON short_urls (short_code);

-- Efficiently retrieve URLs belonging to a user
-- ordered by newest first.
CREATE INDEX idx_short_urls_user_created
ON short_urls (user_id, created_at DESC);