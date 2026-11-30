import type { EnvironmentId, OzoneApp, OzoneWatchState } from "@t3tools/contracts";
import { useEffect } from "react";

import { SettingsRow, SettingsSection } from "~/components/settings/settingsLayout";
import { Button } from "~/components/ui/button";
import { Switch } from "~/components/ui/switch";
import { useEnvironmentQuery } from "~/state/query";
import { useAtomCommand } from "~/state/use-atom-command";
import { formatRelativeTimeLabel } from "~/timestampFormat";

import { metaLine, type DotTone } from "../appPage.logic";
import { ozoneEnvironment } from "../state";
import { PendingRow } from "../ui/SectionRows";
import { StatusDot } from "../ui/StatusDot";
import { useOzoneCommand } from "../ui/useOzoneCommand";
import { useOpenAppPage } from "./navigation";

const REFRESH_MS = 30_000;

const WATCH_LABEL: Record<OzoneWatchState, string> = {
  off: "Not watched",
  paused: "Not being asked now",
  checking: "Checking",
  up: "Answering",
  down: "Not answering",
};
const WATCH_TONE: Record<OzoneWatchState, DotTone> = {
  off: "idle",
  paused: "idle",
  checking: "warning",
  up: "success",
  down: "error",
};

/** Whether Ozone keeps asking the deployed app if it answers, and what it last heard. */
export function AvailabilitySection(props: {
  readonly app: OzoneApp;
  readonly environmentId: EnvironmentId;
}) {
  const target = { environmentId: props.environmentId, input: { projectId: props.app.projectId } };
  const watch = useEnvironmentQuery(ozoneEnvironment.watch(target));
  const setWatch = useAtomCommand(ozoneEnvironment.setWatch, { reportFailure: false });
  const openPage = useOpenAppPage();
  const { working, run } = useOzoneCommand();
  const status = watch.data;
  const refresh = watch.refresh;
  // oxlint-disable-next-line t3code/no-unreasoned-state-sync -- the server asks the app once a minute; this shows what it heard while the section is open
  useEffect(() => {
    const timer = window.setInterval(refresh, REFRESH_MS);
    return () => window.clearInterval(timer);
  }, [refresh]);

  const toggle = async (enabled: boolean) => {
    await run("watch", "Could not change this", () =>
      setWatch({
        environmentId: props.environmentId,
        input: { projectId: props.app.projectId, enabled },
      }),
    );
    refresh();
  };

  return (
    <SettingsSection title="Availability">
      {status === null ? (
        <PendingRow
          error={watch.error}
          onRetry={watch.refresh}
          loadingLabel="Loading availability"
        />
      ) : (
        <>
          <SettingsRow
            title="Tell me when it stops answering"
            description={
              status.url === null
                ? "Deploy the app first."
                : `While Ozone is running, it asks ${status.url.replace(/^https?:\/\//, "")} once a minute. Three misses in a row and your notification channels are told, and again when it is back.`
            }
            control={
              <Switch
                aria-label="Tell me when it stops answering"
                checked={status.enabled}
                disabled={working !== null || (status.url === null && !status.enabled)}
                onCheckedChange={(enabled) => void toggle(enabled)}
              />
            }
          />
          {status.enabled ? (
            <SettingsRow
              title={
                <span className="flex items-center gap-2">
                  <StatusDot
                    tone={WATCH_TONE[status.state]}
                    busy={status.state === "checking"}
                    label={WATCH_LABEL[status.state]}
                  />
                  {WATCH_LABEL[status.state]}
                </span>
              }
              description={metaLine([
                status.reason,
                status.since === null || status.state === "paused"
                  ? null
                  : `since ${formatRelativeTimeLabel(status.since)}`,
                status.checkedAt === null
                  ? null
                  : `asked ${formatRelativeTimeLabel(status.checkedAt)}`,
              ])}
            />
          ) : null}
          {status.enabled && status.hears === 0 ? (
            <SettingsRow
              title="No channel hears this yet"
              description="Add a channel, or choose these events on one you already have."
              control={
                <Button
                  size="xs"
                  variant="outline"
                  onClick={() =>
                    void openPage(props.environmentId, props.app.projectId, "notifications")
                  }
                >
                  Notifications
                </Button>
              }
            />
          ) : null}
        </>
      )}
    </SettingsSection>
  );
}
