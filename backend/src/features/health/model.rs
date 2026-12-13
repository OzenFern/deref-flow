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

#[cfg(test)]
mod tests {
    use super::{DatabaseCheck, HealthResponse, Status};
    use serde_json::json;

    #[test]
    fn live_response_reports_alive_without_database_details() {
        let response =
            serde_json::to_value(HealthResponse::live()).expect("health response should serialize");

        assert_eq!(response["status"], "alive");
        assert!(response["timestamp"].as_str().is_some());
        assert!(response.get("database").is_none());
    }

    #[test]
    fn ready_response_includes_database_status_and_latency() {
        let response =
            serde_json::to_value(HealthResponse::ready(Status::Ready, DatabaseCheck::up(12)))
                .expect("health response should serialize");

        assert_eq!(response["status"], "ready");
        assert!(response["timestamp"].as_str().is_some());
        assert_eq!(
            response["database"],
            json!({"status": "up", "latency_ms": 12})
        );
    }
}
