use serde::{Deserialize, Serialize};
use validator::Validate;

// Max length of url
pub const MAX_URL_LENGTH: u64 = 2048;

#[derive(Deserialize, Validate, Debug)]
pub struct OriginalUrl {
    #[validate(length(min = 1, max = MAX_URL_LENGTH))]
    pub url: String,
}

#[derive(Serialize, Debug, PartialEq, Eq)]
pub struct ShortCode {
    pub code: String,
}

#[derive(Debug)]
pub struct ActiveDestination {
    pub original_url: String,
}

#[cfg(test)]
mod tests {
    use super::{OriginalUrl, ShortCode};
    use serde_json::json;
    use validator::Validate;

    #[test]
    fn destination_request_enforces_the_length_limit() {
        let valid = OriginalUrl {
            url: "https://example.com/path".into(),
        };
        let too_long = OriginalUrl {
            url: format!("https://example.com/{}", "a".repeat(2048)),
        };

        assert!(valid.validate().is_ok());
        assert!(too_long.validate().is_err());
    }

    #[test]
    fn short_code_response_serializes_as_a_json_object() {
        let response = ShortCode {
            code: "aB12cd3".into(),
        };

        assert_eq!(
            serde_json::to_value(response).expect("response should serialize"),
            json!({"code": "aB12cd3"})
        );
    }
}
