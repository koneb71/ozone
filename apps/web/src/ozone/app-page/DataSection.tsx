import { resolveAssetUrl } from "@t3tools/client-runtime/state/assets";
import type {
  EnvironmentId,
  OzoneApp,
  OzoneDataDownloadResult,
  OzoneSnapshot,
} from "@t3tools/contracts";
import { DownloadIcon, EllipsisIcon, PlusIcon } from "lucide-react";
import { useState } from "react";

import {
  SettingsPageContainer,
  SettingsRow,
  SettingsSection,
} from "~/components/settings/settingsLayout";
import { downloadMedia } from "~/components/media/mediaContent";
import { Button } from "~/components/ui/button";
import { Menu, MenuItem, MenuPopup, MenuTrigger } from "~/components/ui/menu";
import { Spinner } from "~/components/ui/spinner";
import { stackedThreadToast, toastManager } from "~/components/ui/toast";
import { formatBytes } from "~/lib/formatBytes";
import { useEnvironmentHttpBaseUrl } from "~/state/environments";
import { useEnvironmentQuery } from "~/state/query";
import { useAtomCommand } from "~/state/use-atom-command";
import { formatRelativeTimeLabel } from "~/timestampFormat";

import { metaLine, productionSnapshots } from "../appPage.logic";
import { ozoneEnvironment } from "../state";
import { BackupSchedule } from "./BackupSchedule";
import { ConfirmDialog } from "../ui/ConfirmDialog";
import { EmptyRow, SectionRows } from "../ui/SectionRows";
import { useOzoneCommand } from "../ui/useOzoneCommand";

const REASON_LABEL: Record<OzoneSnapshot["reason"], string> = {
  manual: "Backed up by you",
  task: "After a build task passed",
  "before-rebuild": "Before a rebuild",
  "before-restore": "Before a restore",
  "before-delete": "Before deleting data",
  "before-migrate": "Before a migration",
  "before-deploy": "Before a deploy",
  scheduled: "Scheduled backup",
};

/**
 * Saves each dump through the server's own link, so it works from whichever machine this window
 * is on. Returns what went wrong, or null.
 */
async function saveDumps(
  httpBaseUrl: string | null,
  files: OzoneDataDownloadResult["files"],
): Promise<string | null> {
  for (const file of files) {
    const url = httpBaseUrl === null ? null : resolveAssetUrl(httpBaseUrl, file.relativeUrl);
    if (url === null) return "Reconnect to this computer and try again.";
    try {
      await downloadMedia(url, file.fileName);
    } catch (cause) {
      return cause instanceof Error ? cause.message : "The file could not be saved.";
    }
  }
  return null;
}

/** The app's snapshots, while building and deployed: take one, or put one back. */
export function DataSection(props: {
  readonly app: OzoneApp;
  readonly environmentId: EnvironmentId;
  readonly deployed: boolean;
}) {
  return (
    <SettingsPageContainer>
      <Snapshots {...props} production={false} />
      <Snapshots {...props} production />
    </SettingsPageContainer>
  );
}

function Snapshots(props: {
  readonly app: OzoneApp;
  readonly environmentId: EnvironmentId;
  readonly deployed: boolean;
  readonly production: boolean;
}) {
  const target = {
    environmentId: props.environmentId,
    input: {
      projectId: props.app.projectId,
      ...(props.production ? { production: true } : {}),
    },
  };
  const snapshots = useEnvironmentQuery(ozoneEnvironment.snapshots(target));
  const takeSnapshot = useAtomCommand(ozoneEnvironment.takeSnapshot, { reportFailure: false });
  const restoreSnapshot = useAtomCommand(ozoneEnvironment.restoreSnapshot, {
    reportFailure: false,
  });
  const deleteSnapshot = useAtomCommand(ozoneEnvironment.deleteSnapshot, { reportFailure: false });
  const downloadSnapshot = useAtomCommand(ozoneEnvironment.downloadSnapshot, {
    reportFailure: false,
  });
  const httpBaseUrl = useEnvironmentHttpBaseUrl(props.environmentId);
  const { working, run } = useOzoneCommand();
  const [restoring, setRestoring] = useState<OzoneSnapshot | null>(null);
  const [deleting, setDeleting] = useState<OzoneSnapshot | null>(null);
  // Taken before an app or a deployment was deleted: nothing else holds that data.
  const lastCopy = deleting?.reason === "before-delete";
  const kept = productionSnapshots({
    deployed: props.deployed,
    count: snapshots.data?.snapshots.length ?? null,
  });
  // While building, there is always a database to back up and to restore into.
  const canChange = !props.production || kept.canChange;

  const backUp = async () => {
    await run("backup", "Could not back up the data", () => takeSnapshot(target));
    snapshots.refresh();
  };
  const restore = async (snapshot: OzoneSnapshot) => {
    await run(snapshot.id, "Could not restore the data", () =>
      restoreSnapshot({
        environmentId: props.environmentId,
        input: { ...target.input, snapshotId: snapshot.id },
      }),
    );
    snapshots.refresh();
  };
  const download = async (snapshot: OzoneSnapshot) => {
    const result = await run(snapshot.id, "Could not download the snapshot", () =>
      downloadSnapshot({
        environmentId: props.environmentId,
        input: { ...target.input, snapshotId: snapshot.id },
      }),
    );
    if (result._tag !== "Success") return;
    const problem = await saveDumps(httpBaseUrl, result.value.files);
    if (problem !== null) {
      toastManager.add(
        stackedThreadToast({
          type: "error",
          title: "Could not download the snapshot",
          description: problem,
        }),
      );
    }
  };
  const remove = async (snapshot: OzoneSnapshot) => {
    await run(snapshot.id, "Could not delete the snapshot", () =>
      deleteSnapshot({
        environmentId: props.environmentId,
        input: {
          ...target.input,
          snapshotId: snapshot.id,
          ...(snapshot.reason === "before-delete" ? { lastCopy: true as const } : {}),
        },
      }),
    );
    snapshots.refresh();
  };

  if (props.production && !kept.show) return null;
  return (
    <SettingsSection
      title={props.production ? "Production" : "While building"}
      headerAction={
        canChange ? (
          <Button
            disabled={working !== null}
            size="xs"
            variant="outline"
            onClick={() => void backUp()}
          >
            {working === "backup" ? <Spinner /> : <PlusIcon />}
            Back up now
          </Button>
        ) : undefined
      }
    >
      {props.production && canChange ? (
        <BackupSchedule
          app={props.app}
          environmentId={props.environmentId}
          onChanged={snapshots.refresh}
        />
      ) : null}
      {canChange ? null : (
        <SettingsRow
          title="Not deployed now"
          description="These are kept. Deploy the app again to restore one of them."
        />
      )}
      <SectionRows
        items={snapshots.data?.snapshots ?? null}
        error={snapshots.error}
        onRetry={snapshots.refresh}
        loadingLabel="Loading snapshots"
        empty={
          <EmptyRow
            title="No snapshots yet"
            description={
              props.production
                ? "Every deploy after the first takes one before its migrations run."
                : "One is taken after every build task that passes."
            }
          />
        }
      >
        {(list) =>
          list.map((snapshot) => (
            <SettingsRow
              key={snapshot.id}
              title={snapshot.label ?? REASON_LABEL[snapshot.reason]}
              description={metaLine([
                formatRelativeTimeLabel(snapshot.createdAt),
                formatBytes(snapshot.sizeBytes),
                snapshot.commitSha === null ? null : `commit ${snapshot.commitSha.slice(0, 7)}`,
              ])}
              control={
                <div className="flex items-center gap-1">
                  <Button
                    disabled={working !== null || !canChange}
                    size="xs"
                    variant="ghost"
                    onClick={() => setRestoring(snapshot)}
                  >
                    {working === snapshot.id ? <Spinner /> : null}
                    Restore
                  </Button>
                  <Menu>
                    <MenuTrigger
                      aria-label={`More for the snapshot from ${formatRelativeTimeLabel(snapshot.createdAt)}`}
                      disabled={working !== null}
                      render={<Button size="icon-xs" variant="ghost" />}
                    >
                      <EllipsisIcon />
                    </MenuTrigger>
                    <MenuPopup align="end">
                      <MenuItem onClick={() => void download(snapshot)}>
                        <DownloadIcon />
                        Download
                      </MenuItem>
                      <MenuItem variant="destructive" onClick={() => setDeleting(snapshot)}>
                        Delete snapshot
                      </MenuItem>
                    </MenuPopup>
                  </Menu>
                </div>
              }
            />
          ))
        }
      </SectionRows>
      <ConfirmDialog
        open={restoring !== null}
        onOpenChange={(open) => {
          if (!open) setRestoring(null);
        }}
        title={`Restore the data from ${restoring === null ? "then" : formatRelativeTimeLabel(restoring.createdAt)}?`}
        description={
          props.production
            ? "The data people use now is backed up first, then replaced. The deployed app stops while it happens."
            : "The data the app has now is backed up first, then replaced. The app restarts."
        }
        confirmLabel="Restore"
        destructive
        onConfirm={() => {
          if (restoring !== null) void restore(restoring);
        }}
      />
      <ConfirmDialog
        open={deleting !== null}
        onOpenChange={(open) => {
          if (!open) setDeleting(null);
        }}
        title={
          lastCopy
            ? "Delete the only copy of this data?"
            : `Delete the snapshot from ${deleting === null ? "then" : formatRelativeTimeLabel(deleting.createdAt)}?`
        }
        description={
          lastCopy
            ? "This snapshot was taken before the data it holds was deleted. Nothing else has that data, and Ozone cannot get it back."
            : "This copy of the data is removed for good. The data the app has now is not touched."
        }
        confirmLabel={lastCopy ? "Delete the only copy" : "Delete snapshot"}
        destructive
        onConfirm={() => {
          if (deleting !== null) void remove(deleting);
        }}
      />
    </SettingsSection>
  );
}
