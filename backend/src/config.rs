use anyhow::{Context, Result, bail};
use std::{env, net::SocketAddr};
use url::Url;

pub struct Config {
    pub server_addr: SocketAddr,
    pub database_url: String,
    pub base_url: Url,
    pub rust_log: String,
    pub cookie_secure: bool,
}

impl Config {
    pub fn load() -> Result<Self> {
        // Load environment variables
        dotenvy::dotenv().ok();

        let server_addr = env::var("SERVER_ADDRESS")
            .unwrap_or_else(|_| "127.0.0.1:3000".to_string())
            .parse::<SocketAddr>()
            .context("failed to parse SERVER_ADDRESS")?;

        let base_url = resolve_base_url(
            env::var("BASE_URL").ok(),
            env::var("VERCEL_PROJECT_PRODUCTION_URL").ok(),
        )?;

        let database_url = env::var("DATABASE_URL").context("DATABASE_URL must be set")?;
        let rust_log = env::var("RUST_LOG").unwrap_or_else(|_| "debug,sqlx=info".to_string());
        let cookie_secure = env::var("COOKIE_SECURE")
            .context("COOKIE_SECURE must be set")?
            .parse::<bool>()
            .context("COOKIE_SECURE must be a bool")?;

        Ok(Self {
            server_addr,
            database_url,
            base_url,
            rust_log,
            cookie_secure,
        })
    }
}

fn resolve_base_url(
    base_url: Option<String>,
    vercel_project_production_url: Option<String>,
) -> Result<Url> {
    let value = base_url
        .or_else(|| vercel_project_production_url.map(|url| format!("https://{url}")))
        .context("BASE_URL or VERCEL_PROJECT_PRODUCTION_URL must be set")?;
    if !is_valid_base_url(&value) {
        bail!("BASE_URL must be an HTTP(S) origin without a path");
    }
    Url::parse(&value).context("Configured BASE_URL is invalid")
}

fn is_valid_base_url(value: &str) -> bool {
    let value = value.trim();
    let Some((_, remainder)) = value.split_once("://") else {
        return false;
    };

    let authority_end = remainder.find(['/', '?', '#']).unwrap_or(remainder.len());

    if remainder[..authority_end].contains('@') {
        return false;
    }

    let Ok(url) = Url::parse(value) else {
        return false;
    };

    matches!(url.scheme(), "http" | "https")
        && url.host().is_some()
        && url.username().is_empty()
        && url.password().is_none()
        && url.path() == "/"
        && url.query().is_none()
        && url.fragment().is_none()
}

#[cfg(test)]
mod tests {
    use super::{is_valid_base_url, resolve_base_url};

    #[test]
    fn explicit_base_url_takes_precedence_over_vercel_production_url() {
        let base_url = resolve_base_url(
            Some("https://custom.example".to_string()),
            Some("project.vercel.app".to_string()),
        )
        .expect("explicit base URL should be used");

        assert_eq!(base_url.host_str(), Some("custom.example"));
    }

    #[test]
    fn base_url_defaults_to_vercel_production_url() {
        let base_url = resolve_base_url(None, Some("project.vercel.app".to_string()))
            .expect("Vercel production URL should be used");

        assert_eq!(base_url.as_str(), "https://project.vercel.app/");
    }

    #[test]
    fn base_url_requires_an_explicit_or_vercel_value() {
        assert!(resolve_base_url(None, None).is_err());
    }

    #[test]
    fn base_url_must_be_a_public_http_origin() {
        for value in [
            "http://localhost:3000",
            "https://example.com/",
            "https://[::1]:8443",
        ] {
            assert!(is_valid_base_url(value), "{value} should be accepted");
        }

        for value in [
            "ftp://example.com",
            "https://user@example.com",
            "https://@example.com",
            "https://example.com/path",
            "https://example.com?query=1",
            "https://example.com:invalid",
        ] {
            assert!(!is_valid_base_url(value), "{value} should be rejected");
        }
    }
}
