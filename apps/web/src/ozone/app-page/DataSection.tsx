import type { EnvironmentId, OzoneApp, OzoneSnapshot } from "@t3tools/contracts";
import { EllipsisIcon, PlusIcon } from "lucide-react";
import { useState } from "react";

import {
  SettingsPageContainer,
  SettingsRow,
  SettingsSection,
} from "~/components/settings/settingsLayout";
import { Button } from "~/components/ui/button";
import { Menu, MenuItem, MenuPopup, MenuTrigger } from "~/components/ui/menu";
import { Spinner } from "~/components/ui/spinner";
import { formatBytes } from "~/lib/formatBytes";
import { useEnvironmentQuery } from "~/state/query";
import { useAtomCommand } from "~/state/use-atom-command";
import { formatRelativeTimeLabel } from "~/timestampFormat";

import { metaLine, productionSnapshots } from "../appPage.logic";
import { ozoneEnvironment } from "../state";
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
};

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
