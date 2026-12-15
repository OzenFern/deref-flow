use jiff::Timestamp;
use serde::{Deserialize, Deserializer, Serialize, Serializer, ser::SerializeStruct};
use sqlx::types::time::OffsetDateTime;
use uuid::Uuid;
use validator::Validate;

use crate::features::MAX_URL_LENGTH;

#[derive(Deserialize, Validate)]
pub struct CreateLinkRequest {
    #[validate(length(min = 1, max = MAX_URL_LENGTH))]
    pub url: String,
    pub expires_at: Option<Timestamp>,
}

#[derive(Deserialize, Validate)]
pub struct UpdateLinkRequest {
    #[validate(length(min = 1, max = MAX_URL_LENGTH))]
    pub url: Option<String>,
    // Absent leaves the expiry unchanged, null clears it, a timestamp sets it.
    #[serde(default, deserialize_with = "deserialize_nullable")]
    pub expires_at: Option<Option<Timestamp>>,
    pub is_active: Option<bool>,
}

fn deserialize_nullable<'de, D, T>(deserializer: D) -> Result<Option<Option<T>>, D::Error>
where
    D: Deserializer<'de>,
    T: Deserialize<'de>,
{
    Option::<T>::deserialize(deserializer).map(Some)
}

pub struct ShortLink {
    pub id: Uuid,
    pub code: String,
    pub original_url: String,
    pub expires_at: Option<OffsetDateTime>,
    pub is_active: bool,
}

impl Serialize for ShortLink {
    fn serialize<S>(&self, serializer: S) -> Result<S::Ok, S::Error>
    where
        S: Serializer,
    {
        let mut state = serializer.serialize_struct("ShortLink", 5)?;
        state.serialize_field("id", &self.id)?;
        state.serialize_field("code", &self.code)?;
        state.serialize_field("original_url", &self.original_url)?;
        let expires_at = self.expires_at.and_then(|expires_at| {
            Timestamp::new(expires_at.unix_timestamp(), expires_at.nanosecond() as i32).ok()
        });
        state.serialize_field("expires_at", &expires_at)?;
        state.serialize_field("is_active", &self.is_active)?;
        state.end()
    }
}

#[cfg(test)]
mod tests {
    use super::{CreateLinkRequest, ShortLink, UpdateLinkRequest};
    use jiff::Timestamp;
    use serde_json::json;
    use sqlx::types::time::OffsetDateTime;
    use uuid::Uuid;
    use validator::Validate;

    #[test]
    fn short_link_serializes_all_fields() {
        let link = ShortLink {
            id: Uuid::parse_str("123e4567-e89b-12d3-a456-426614174000").expect("UUID should parse"),
            code: "aB12cd3".into(),
            original_url: "https://example.com/path".into(),
            expires_at: Some(
                OffsetDateTime::from_unix_timestamp(1_767_225_600)
                    .expect("timestamp should be valid"),
            ),
            is_active: true,
        };

        assert_eq!(
            serde_json::to_value(&link).expect("link should serialize"),
            json!({
                "id": "123e4567-e89b-12d3-a456-426614174000",
                "code": "aB12cd3",
                "original_url": "https://example.com/path",
                "expires_at": "2026-01-01T00:00:00Z",
                "is_active": true
            })
        );
    }

    #[test]
    fn link_requests_validate_the_url_length() {
        let too_long = "a".repeat(2049);

        assert!(
            CreateLinkRequest {
                url: too_long.clone(),
                expires_at: None,
            }
            .validate()
            .is_err()
        );
        assert!(
            UpdateLinkRequest {
                url: Some(too_long),
                expires_at: None,
                is_active: None,
            }
            .validate()
            .is_err()
        );
    }

    #[test]
    fn link_requests_accept_optional_expiry_and_active_flag() {
        let create = CreateLinkRequest {
            url: "https://example.com".into(),
            expires_at: Some(
                Timestamp::from_second(4_000_000_000).expect("timestamp should parse"),
            ),
        };
        let update = UpdateLinkRequest {
            url: None,
            expires_at: Some(None),
            is_active: Some(false),
        };

        assert!(create.validate().is_ok());
        assert!(update.validate().is_ok());
    }

    #[test]
    fn update_request_distinguishes_absent_null_and_present_expiry() {
        let absent: UpdateLinkRequest =
            serde_json::from_value(json!({})).expect("empty update should deserialize");
        assert!(absent.expires_at.is_none());

        let cleared: UpdateLinkRequest =
            serde_json::from_value(json!({"expires_at": null})).expect("null should deserialize");
        assert_eq!(cleared.expires_at, Some(None));

        let set: UpdateLinkRequest =
            serde_json::from_value(json!({"expires_at": "2099-01-01T00:00:00Z"}))
                .expect("timestamp should deserialize");
        assert!(matches!(set.expires_at, Some(Some(_))));
    }
}
