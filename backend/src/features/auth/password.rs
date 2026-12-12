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
