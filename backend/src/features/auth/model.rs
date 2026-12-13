use serde::{Deserialize, Serialize};
use uuid::Uuid;
use validator::Validate;

#[derive(Debug, Deserialize, Validate)]
pub struct RegisterRequest {
    #[validate(email)]
    #[validate(length(max = 254))]
    pub email: String,

    #[validate(length(min = 8, max = 128))]
    pub password: String,
}

#[derive(Debug, Deserialize, Validate)]
pub struct LoginRequest {
    #[validate(email)]
    #[validate(length(max = 254))]
    pub email: String,

    #[validate(length(max = 128))]
    pub password: String,
}

pub struct UserCredentials {
    pub id: Uuid,
    pub password_hash: String,
}

#[derive(Debug, Serialize, Clone, Copy)]
pub struct CurrentUser {
    pub user_id: Uuid,
}

#[cfg(test)]
mod tests {
    use super::{LoginRequest, RegisterRequest};
    use validator::Validate;

    #[test]
    fn registration_accepts_password_length_boundaries() {
        for password in ["a".repeat(8), "a".repeat(128)] {
            let request = RegisterRequest {
                email: "user@example.com".into(),
                password,
            };

            assert!(request.validate().is_ok());
        }
    }

    #[test]
    fn registration_rejects_invalid_email_and_out_of_range_passwords() {
        for (email, password) in [
            ("not-an-email", "validpass".to_string()),
            ("user@example.com", "short".to_string()),
            ("user@example.com", "a".repeat(129)),
        ] {
            let request = RegisterRequest {
                email: email.into(),
                password,
            };

            assert!(request.validate().is_err());
        }
    }

    #[test]
    fn login_rejects_passwords_longer_than_the_supported_limit() {
        let request = LoginRequest {
            email: "user@example.com".into(),
            password: "a".repeat(129),
        };

        assert!(request.validate().is_err());
    }
}
