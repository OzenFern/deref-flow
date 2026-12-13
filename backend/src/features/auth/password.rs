use anyhow::{Context, Result};
use argon2::password_hash::{PasswordHasher, PasswordVerifier, phc};

// Use a dummy hash to make login attempts for nonexistent
// emails perform an Argon2 verification too.
pub const DUMMY_PASSWORD_HASH: &str = "$argon2id$v=19$m=19456,t=2,p=1$p4IEE8xGzsep0VPQurOmjg$vKqTq9BtrIlVwIAwcGZHgC4/Qg9RUn84OMLrW8hxuqo";

pub fn hash_password(password: &str) -> Result<String> {
    let argon2 = argon2::Argon2::default();

    let hash = argon2
        .hash_password(password.as_bytes())
        .context("Failed to hash password")?;

    Ok(hash.to_string())
}

pub fn verify_password(password: &str, hash: &str) -> Result<bool> {
    let argon2 = argon2::Argon2::default();
    let parsed_hash = phc::PasswordHash::new(hash).context("Invalid hash")?;

    match argon2.verify_password(password.as_bytes(), &parsed_hash) {
        Ok(()) => Ok(true),
        Err(argon2::password_hash::Error::PasswordInvalid) => Ok(false),
        Err(e) => Err(e).context("Failed to verify password"),
    }
}

#[cfg(test)]
mod tests {
    use super::{DUMMY_PASSWORD_HASH, hash_password, verify_password};

    #[test]
    fn hashed_password_verifies_only_for_the_original_password() {
        let password = "correct horse battery staple";
        let hash = hash_password(password).expect("password should hash");

        assert!(verify_password(password, &hash).expect("hash should verify"));
        assert!(!verify_password("different password", &hash).expect("hash should verify"));
    }

    #[test]
    fn invalid_hash_is_reported_as_an_error() {
        let error = verify_password("password", "not-a-password-hash")
            .expect_err("malformed hashes must not verify");

        assert!(error.to_string().contains("Invalid hash"));
    }

    #[test]
    fn dummy_hash_is_a_valid_argon2_hash() {
        assert!(
            !verify_password("any password", DUMMY_PASSWORD_HASH)
                .expect("dummy hash should be valid")
        );
    }
}
