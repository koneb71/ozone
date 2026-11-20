import type { EnvironmentId, OzoneApp, OzoneBackupInterval } from "@t3tools/contracts";

import { SettingsRow } from "~/components/settings/settingsLayout";
import {
  Select,
  SelectItem,
  SelectPopup,
  SelectTrigger,
  SelectValue,
} from "~/components/ui/select";
import { useClientSettings } from "~/hooks/useSettings";
import { useEnvironmentQuery } from "~/state/query";
import { useAtomCommand } from "~/state/use-atom-command";
import { formatRelativeTimeLabel, formatUpcomingTimestamp } from "~/timestampFormat";

import { metaLine } from "../appPage.logic";
import { ozoneEnvironment } from "../state";
import { PendingRow } from "../ui/SectionRows";
import { useOzoneCommand } from "../ui/useOzoneCommand";

const INTERVALS: ReadonlyArray<OzoneBackupInterval> = ["off", "6h", "daily", "weekly"];
const INTERVAL_LABEL: Record<OzoneBackupInterval, string> = {
  off: "Off",
  "6h": "Every 6 hours",
  daily: "Every day",
  weekly: "Every week",
};
const KEEP_CHOICES = [3, 7, 14, 30];

/** Whether the server backs production up by itself, how often, and how many it keeps. */
export function BackupSchedule(props: {
  readonly app: OzoneApp;
  readonly environmentId: EnvironmentId;
  /** A new schedule can take its first backup at once, which the list below then shows. */
  readonly onChanged: () => void;
}) {
  const target = { environmentId: props.environmentId, input: { projectId: props.app.projectId } };
  const schedule = useEnvironmentQuery(ozoneEnvironment.backupSchedule(target));
  const setSchedule = useAtomCommand(ozoneEnvironment.setBackupSchedule, { reportFailure: false });
  const timestampFormat = useClientSettings((settings) => settings.timestampFormat);
  const { working, run } = useOzoneCommand();
  const status = schedule.data;
  if (status === null) {
    return (
      <PendingRow
        error={schedule.error}
        onRetry={schedule.refresh}
        loadingLabel="Loading the backup schedule"
      />
    );
  }

  const save = async (change: { readonly every?: OzoneBackupInterval; readonly keep?: number }) => {
    await run("schedule", "Could not change the backup schedule", () =>
      setSchedule({
        environmentId: props.environmentId,
        input: {
          projectId: props.app.projectId,
          every: change.every ?? status.every,
          keep: change.keep ?? status.keep,
        },
      }),
    );
    schedule.refresh();
    props.onChanged();
  };
  const disabled = working !== null || !status.available;

  return (
    <SettingsRow
      title="Scheduled backups"
      description={
        <>
          <span>
            {!status.available
              ? status.whyNot
              : status.every === "off"
                ? "Off. Production is backed up before each deploy, and when you press Back up now."
                : metaLine([
                    status.lastAt === null
                      ? "The first is taken within minutes"
                      : `Last ${formatRelativeTimeLabel(status.lastAt)}`,
                    status.nextAt === null
                      ? null
                      : `next ${formatUpcomingTimestamp(status.nextAt, timestampFormat)}`,
                    "only while Ozone is running",
                  ])}
          </span>
          {status.failure === null ? null : (
            <span className="mt-0.5 block text-destructive-foreground">
              The last one failed {formatRelativeTimeLabel(status.failure.at)}:{" "}
              {status.failure.message}
            </span>
          )}
        </>
      }
      control={
        <div className="flex items-center gap-2">
          <Select
            value={status.every}
            onValueChange={(value) => {
              const every = INTERVALS.find((interval) => interval === value);
              if (every !== undefined) void save({ every });
            }}
          >
            <SelectTrigger aria-label="How often" disabled={disabled}>
              <SelectValue>{INTERVAL_LABEL[status.every]}</SelectValue>
            </SelectTrigger>
            <SelectPopup alignItemWithTrigger={false}>
              {INTERVALS.map((interval) => (
                <SelectItem key={interval} hideIndicator value={interval}>
                  {INTERVAL_LABEL[interval]}
                </SelectItem>
              ))}
            </SelectPopup>
          </Select>
          {status.every === "off" ? null : (
            <Select
              value={String(status.keep)}
              onValueChange={(value) => {
                const keep = KEEP_CHOICES.find((count) => String(count) === value);
                if (keep !== undefined) void save({ keep });
              }}
            >
              <SelectTrigger aria-label="How many to keep" disabled={disabled}>
                <SelectValue>Keep {status.keep}</SelectValue>
              </SelectTrigger>
              <SelectPopup alignItemWithTrigger={false}>
                {KEEP_CHOICES.map((count) => (
                  <SelectItem key={count} hideIndicator value={String(count)}>
                    Keep {count}
                  </SelectItem>
                ))}
              </SelectPopup>
            </Select>
          )}
        </div>
      }
    />
  );
}
