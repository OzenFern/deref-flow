use crate::AppError;
use rand::{RngExt, distr::Alphanumeric};
use sqlx::PgPool;
use url::Url;
use uuid::Uuid;
use validator::Validate;

use super::model::{ActiveDestination, OriginalUrl};

// Max length of short code
const CODE_LENGTH: usize = 7;
// Maximum attempts to retry on conflict
const MAX_ATTEMPTS: usize = 5;
// Reserved codes not to be used for custom aliases
const RESERVED_CODES: &[&str] = &[
    "api",
    "auth",
    "login",
    "register",
    "health",
    "docs",
    "assets",
    "static",
    "admin",
    "dashboard",
    "favicon.ico",
    "robots.txt",
];

// Returns a base62 string of the required length
fn rand_base62(len: usize) -> String {
    rand::rng()
        .sample_iter(&Alphanumeric)
        .take(len)
        .map(char::from)
        .collect()
}

pub fn normalize_destination_url(destination: &str, base_url: &Url) -> Result<String, AppError> {
    let destination = Url::parse(destination)
        .map_err(|_| AppError::BadRequest("Invalid destination URL".into()))?;
    if !matches!(destination.scheme(), "http" | "https") {
        return Err(AppError::BadRequest(
            "Destination URL must use HTTP or HTTPS".into(),
        ));
    }

    if destination.origin() == base_url.origin() {
        return Err(AppError::BadRequest(
            "Destination URL must not point to this shortener".into(),
        ));
    }

    Ok(destination.to_string())
}

pub fn parse_destination(payload: OriginalUrl, base_url: &Url) -> Result<String, AppError> {
    let payload = OriginalUrl {
        url: payload.url.trim().to_owned(),
    };
    payload.validate()?;
    normalize_destination_url(&payload.url, base_url)
}

pub async fn create_short_url(
    pool: &PgPool,
    user_id: Uuid,
    original_url: &str,
) -> Result<String, AppError> {
    for _ in 0..MAX_ATTEMPTS {
        let short_code = rand_base62(CODE_LENGTH);
        if is_reserved_code(&short_code) {
            continue;
        }

        let result = sqlx::query!(
            "INSERT INTO short_urls (user_id, short_code, original_url) VALUES ($1, $2, $3)",
            user_id,
            short_code.as_str(),
            original_url
        )
        .execute(pool)
        .await;

        match result {
            Ok(_) => return Ok(short_code),
            Err(error) if is_short_code_collision(&error) => {}
            Err(error) => return Err(AppError::DatabaseError(error)),
        }
    }

    Err(AppError::Conflict(
        "Unable to generate a unique short code".into(),
    ))
}

pub async fn get_active_destination(pool: &PgPool, short_code: &str) -> Result<String, AppError> {
    let destination = sqlx::query_as!(
        ActiveDestination,
        r#"SELECT original_url FROM short_urls
         WHERE short_code = $1 AND is_active = TRUE
         AND (expires_at IS NULL OR expires_at > NOW())"#,
        short_code
    )
    .fetch_optional(pool)
    .await?;

    destination
        .map(|destination| destination.original_url)
        .ok_or(AppError::NotFound)
}

fn is_reserved_code(short_code: &str) -> bool {
    RESERVED_CODES
        .iter()
        .any(|reserved_code| reserved_code.eq_ignore_ascii_case(short_code))
}

fn is_short_code_collision(error: &sqlx::Error) -> bool {
    match error {
        sqlx::Error::Database(database_error) => is_short_code_unique_violation(
            database_error.is_unique_violation(),
            database_error.constraint(),
        ),
        _ => false,
    }
}

fn is_short_code_unique_violation(is_unique_violation: bool, constraint: Option<&str>) -> bool {
    is_unique_violation && constraint == Some("idx_short_urls_code_unique")
}

#[cfg(test)]
mod tests {
    use super::{
        is_reserved_code, is_short_code_unique_violation, normalize_destination_url,
        parse_destination, rand_base62,
    };
    use crate::features::OriginalUrl;
    use url::Url;

    fn payload(url: &str) -> OriginalUrl {
        OriginalUrl { url: url.into() }
    }

    #[test]
    fn generated_codes_have_the_requested_length_and_base62_characters() {
        let code = rand_base62(7);

        assert_eq!(code.len(), 7);
        assert!(
            code.chars()
                .all(|character| character.is_ascii_alphanumeric())
        );
    }

    #[test]
    fn destination_urls_are_canonicalized_and_same_origin_is_rejected() {
        let base_url = Url::parse("http://short.test").expect("base URL should parse");

        assert_eq!(
            normalize_destination_url("HTTPS://EXAMPLE.com:443/a%20b", &base_url)
                .expect("valid HTTP(S) destination should normalize"),
            "https://example.com/a%20b"
        );

        assert!(
            normalize_destination_url(
                "https://example.com/path",
                &Url::parse("https://example.com").expect("base URL should parse")
            )
            .is_err()
        );
        assert!(
            normalize_destination_url(
                "https://xn--bcher-kva.example/path",
                &Url::parse("https://bücher.example").expect("base URL should parse")
            )
            .is_err()
        );
        assert!(normalize_destination_url("https://example.com:8443/path", &base_url).is_ok());
    }

    #[test]
    fn destination_urls_reject_invalid_and_non_http_schemes() {
        let base_url = Url::parse("https://short.test").expect("base URL should parse");

        for destination in ["javascript:alert(1)", "file:///tmp/file", "not a URL"] {
            assert!(normalize_destination_url(destination, &base_url).is_err());
        }
    }

    #[test]
    fn reserved_paths_are_excluded_from_generated_codes() {
        assert!(is_reserved_code("API"));
        assert!(is_reserved_code("favicon.ico"));
        assert!(!is_reserved_code("abc1234"));
    }

    #[test]
    fn only_short_code_unique_violations_are_retryable() {
        assert!(is_short_code_unique_violation(
            true,
            Some("idx_short_urls_code_unique")
        ));
        assert!(!is_short_code_unique_violation(true, Some("users_pkey")));
        assert!(!is_short_code_unique_violation(
            false,
            Some("idx_short_urls_code_unique")
        ));
    }

    #[test]
    fn parsed_destination_is_trimmed_and_normalized() {
        let base_url = Url::parse("http://short.test").expect("base URL should parse");

        assert_eq!(
            parse_destination(payload("  HTTPS://EXAMPLE.com/a%20b  "), &base_url)
                .expect("valid destination should parse"),
            "https://example.com/a%20b"
        );
    }

    #[test]
    fn parsed_destination_rejects_invalid_schemes_and_malformed_urls() {
        let base_url = Url::parse("https://short.test").expect("base URL should parse");

        for url in [
            "not a url",
            "javascript:alert(1)",
            "file:///tmp/file",
            "   ",
        ] {
            assert!(
                parse_destination(payload(url), &base_url).is_err(),
                "{url} should be rejected"
            );
        }
    }

    #[test]
    fn parsed_destination_rejects_urls_pointing_back_to_the_shortener() {
        let base_url = Url::parse("https://short.test").expect("base URL should parse");

        assert!(parse_destination(payload("https://short.test/abc"), &base_url).is_err());
    }

    #[test]
    fn parsed_destination_rejects_urls_exceeding_the_length_limit() {
        let base_url = Url::parse("https://short.test").expect("base URL should parse");
        let too_long = format!("https://example.com/{}", "a".repeat(2048));

        assert!(parse_destination(payload(&too_long), &base_url).is_err());
    }
}
