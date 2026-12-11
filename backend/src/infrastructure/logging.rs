use anyhow::{Context, Result};
use tracing_appender::{
    non_blocking,
    rolling::{RollingFileAppender, Rotation},
};
use tracing_subscriber::{
    EnvFilter, fmt::format::FmtSpan, layer::SubscriberExt, registry, util::SubscriberInitExt,
};

pub fn logger(trace_filer: String) -> Result<non_blocking::WorkerGuard> {
    let file_appender = RollingFileAppender::builder()
        .rotation(Rotation::DAILY)
        .max_log_files(14)
        .filename_prefix("defer-flow")
        .filename_suffix("jsonl")
        .build("./logs/")
        .context("Couldn't create log file appender")?;

    let (non_blocking, guard) = non_blocking(file_appender);

    let terminal_layer = tracing_subscriber::fmt::layer()
        .with_target(false)
        .with_file(false)
        .with_line_number(false)
        .with_span_events(FmtSpan::NEW | FmtSpan::CLOSE);

    let log_layer = tracing_subscriber::fmt::layer()
        .json()
        .with_target(true)
        .with_level(true)
        .with_writer(non_blocking)
        .with_ansi(false)
        .with_span_events(FmtSpan::NEW | FmtSpan::CLOSE);

    // Register all layers
    registry()
        .with(EnvFilter::new(trace_filer))
        .with(terminal_layer)
        .with(log_layer)
        .init();

    Ok(guard)
}
