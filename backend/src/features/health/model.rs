use jiff::Timestamp;
use serde::Serialize;

#[derive(Serialize)]
pub struct HealthResponse {
    status: Status,
    timestamp: Timestamp,
    #[serde(skip_serializing_if = "Option::is_none")]
    database: Option<DatabaseCheck>,
}

#[derive(Serialize)]
#[serde(rename_all = "snake_case")]
pub enum Status {
    Alive,
    Ready,
    NotReady,
}

#[derive(Serialize)]
pub struct DatabaseCheck {
    status: DbStatus,
    latency_ms: u128,
}

#[derive(Serialize)]
#[serde(rename_all = "snake_case")]
pub enum DbStatus {
    Up,
    Down,
}

impl DatabaseCheck {
    pub fn up(latency_ms: u128) -> Self {
        Self {
            status: DbStatus::Up,
            latency_ms,
        }
    }

    pub fn down(latency_ms: u128) -> Self {
        Self {
            status: DbStatus::Down,
            latency_ms,
        }
    }
}

impl HealthResponse {
    pub fn live() -> Self {
        Self {
            status: Status::Alive,
            timestamp: Timestamp::now(),
            database: None,
        }
    }

    pub fn ready(status: Status, check: DatabaseCheck) -> Self {
        Self {
            status,
            timestamp: Timestamp::now(),
            database: Some(check),
        }
    }
}
