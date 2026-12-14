use serde::Serialize;

#[derive(Serialize)]
pub struct ShortLink {
    pub code: String,
    pub original_url: String,
}

#[cfg(test)]
mod tests {
    use super::ShortLink;
    use serde_json::json;

    #[test]
    fn short_link_serializes_code_and_original_url() {
        let link = ShortLink {
            code: "aB12cd3".into(),
            original_url: "https://example.com/path".into(),
        };

        assert_eq!(
            serde_json::to_value(link).expect("link should serialize"),
            json!({"code": "aB12cd3", "original_url": "https://example.com/path"})
        );
    }
}
