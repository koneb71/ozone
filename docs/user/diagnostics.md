# Maintenance, power, and diagnostics

Control how aggressively Ozone runs background checks, keep your computer awake while agents work, inspect server health, and analyze local trace files.

## Background activity and power

Configure under **Settings → Maintenance** (per environment):

- **Background activity**: Choose **Balanced**, **Performance**, or **Battery saver**—or expand **Advanced** to customize pausing on host lock / low-power / battery, **Git fetch interval**, and provider health check intervals.
- **Keep awake while agents work**: Prevents the host OS from sleeping while an agent turn is running.
- **Continue threads after restarts**: Automatically resumes supported active threads after an update, crash, or reboot ([details](./updating.md#continue-threads-after-restarts)).
- **Provider update checks**: Off by default. Turn it on to check for newer provider CLIs; the model catalog itself ships with Ozone.
- **Artifacts and logs / Delete now**: Manage disk cleanup ([Storage cleanup](./project-settings.md#storage-cleanup)) and database compaction ([Reclaim database space](./background-service.md#reclaim-database-space)).

## Diagnostics view

Open **Settings → Maintenance → Diagnostics** (select an environment) to inspect:

- Live server logs and recent failures
- Trace spans and CPU/memory resource history
- Running child processes (with controls to signal or stop them)
- **OpenTelemetry export** (OTLP HTTP endpoints; see [Export diagnostics](#export-diagnostics-to-your-own-opentelemetry-receiver))

## Inspect local trace files (`ozone trace`)

Summarize latency, rates, interrupts, and failures from the server's rotated trace files directly from the host terminal:

```sh
ozone trace summary                    # Top 25 busiest spans
ozone trace summary --since 30m        # Spans ended in the last 30 minutes
ozone trace summary --since 2h --limit 50
```

Pass `--base-dir <path>` (or set `OZONE_HOME`) for a non-default data directory.

## Export diagnostics to your own OpenTelemetry receiver

Ozone sends no diagnostics anywhere by itself. To send traces, metrics, or logs to an OpenTelemetry receiver you run, open **Settings → Maintenance → Diagnostics**, select an environment, and enter each signal's OTLP HTTP endpoint under **OpenTelemetry export** (e.g. `http://localhost:4318/v1/traces`). Save, then restart that environment's server. The receiver must be reachable from the server's machine.

- **Test** sends an empty export from the server to check an endpoint before or after you save it; saved endpoints are checked when the section opens. Checks send authentication headers only to the signal's currently running endpoint and do not follow redirects. To check a new endpoint that requires authentication, save it and restart the server first.
- **Environment variables**: `OZONE_OTLP_*_URL` and standard `OTEL_EXPORTER_OTLP_*` variables override the saved settings. An overridden signal shows **Set by environment** and names the variable that set it, and its **Test** checks the running endpoint instead of the field.
- **Authentication and protobuf**: For endpoints saved here or set with `OZONE_OTLP_*_URL`, set `OZONE_OTLP_HEADERS` for receivers that need authentication and `OZONE_OTLP_PROTOCOL=http/protobuf` for receivers that do not accept JSON. An endpoint set with `OTEL_EXPORTER_OTLP_*` takes its headers and protocol from `OTEL_EXPORTER_OTLP_HEADERS` and `OTEL_EXPORTER_OTLP_PROTOCOL` instead.
