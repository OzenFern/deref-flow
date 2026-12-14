use serde::Serialize;
use uuid::Uuid;

#[derive(Serialize)]
pub struct ShortLink {
    pub id: Uuid,
    pub code: String,
    pub original_url: String,
}

#[cfg(test)]
mod tests {
    use super::ShortLink;
    use serde_json::json;
    use uuid::Uuid;

    #[test]
    fn short_link_serializes_id_code_and_original_url() {
        let link = ShortLink {
            id: Uuid::parse_str("123e4567-e89b-12d3-a456-426614174000").expect("UUID should parse"),
            code: "aB12cd3".into(),
            original_url: "https://example.com/path".into(),
        };

        assert_eq!(
            serde_json::to_value(link).expect("link should serialize"),
            json!({
                "id": "123e4567-e89b-12d3-a456-426614174000",
                "code": "aB12cd3",
                "original_url": "https://example.com/path"
            })
        );
    }
}
