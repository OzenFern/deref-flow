use anyhow::{Context, Result};
use axum::routing::MethodRouter;
use std::{sync::Arc, time::Duration};
use tower_governor::{GovernorLayer, governor::GovernorConfigBuilder, key_extractor::KeyExtractor};

pub fn rate_limit_route<S, E, K>(
    route: MethodRouter<S, E>,
    replenish_secs: u64,
    burst_size: u32,
    key_extractor: K,
) -> Result<MethodRouter<S, E>>
where
    S: Clone + Send + Sync + 'static,
    E: 'static,
    K: KeyExtractor + Send + Sync + 'static,
    K::Key: Sync + Send + 'static,
{
    let config = Arc::new(
        GovernorConfigBuilder::default()
            .per_second(replenish_secs)
            .burst_size(burst_size)
            .key_extractor(key_extractor)
            .finish()
            .context("Failed to build the governor")?,
    );

    // Cleanup task so the limiter doesn't grow forever
    let limiter = config.limiter().clone();
    tokio::spawn(async move {
        loop {
            tokio::time::sleep(Duration::from_secs(60)).await;
            tracing::info!("rate limiting storage size: {}", limiter.len());
            limiter.retain_recent();
        }
    });

    Ok(route.layer(GovernorLayer::new(config)))
}
