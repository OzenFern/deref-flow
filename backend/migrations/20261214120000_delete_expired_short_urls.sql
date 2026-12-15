CREATE FUNCTION delete_expired_short_urls()
RETURNS TRIGGER AS $$
BEGIN
    DELETE FROM short_urls
    WHERE expires_at IS NOT NULL
      AND expires_at <= NOW();

    RETURN NULL;
END;
$$ LANGUAGE plpgsql;

-- Opportunistically purge expired links whenever the table is written to,
-- since triggers cannot fire on the passage of time alone.
CREATE TRIGGER short_urls_expired_cleanup
AFTER INSERT OR UPDATE ON short_urls
FOR EACH ROW
EXECUTE FUNCTION delete_expired_short_urls();
