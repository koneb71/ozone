import {
  type OzoneApp,
  type OzoneAppError,
  type OzoneWatchSetInput,
  type OzoneWatchStatus,
  type ProjectId,
} from "@t3tools/contracts";
import * as Context from "effect/Context";
import * as DateTime from "effect/DateTime";
import * as Duration from "effect/Duration";
import * as Effect from "effect/Effect";
import * as FileSystem from "effect/FileSystem";
import { HttpClient, HttpClientRequest } from "effect/http";
import * as Layer from "effect/Layer";
import * as Path from "effect/Path";
import * as Schema from "effect/Schema";
import * as Semaphore from "effect/Semaphore";

import * as ServerConfig from "../../config.ts";
import { forkParked } from "../../serverActivation.ts";
import * as AppRegistry from "../apps/AppRegistry.ts";
import { ENV_FILE_MODE } from "../env/envFile.ts";
import { failed } from "../errors.ts";
import * as AppDeploy from "./AppDeploy.ts";
import * as Notifier from "./Notifier.ts";

/** One slow answer is not an outage, and one good answer is not a recovery. */
const DOWN_AFTER = 3;
const UP_AFTER = 2;
const TICK = "1 minute";
const ANSWER_TIMEOUT = Duration.seconds(10);

/**
 * Asks each deployed app a person chose whether it still answers, and tells their notification
 * channels when it stops and when it is back. It calls only the app's own address.
 */
export class ProductionWatch extends Context.Service<
  ProductionWatch,
  {
    readonly status: (projectId: ProjectId) => Effect.Effect<OzoneWatchStatus, OzoneAppError>;
    readonly set: (input: OzoneWatchSetInput) => Effect.Effect<OzoneWatchStatus, OzoneAppError>;
    /** One look at every watched app, for the timer. Never fails. */
    readonly tick: Effect.Effect<void>;
  }
>()("t3/ozone/deploy/ProductionWatch") {}

const Entry = Schema.Struct({
  enabled: Schema.Boolean,
  /** What it was last known to be. Null until the first answer. */
  state: Schema.NullOr(Schema.Literals(["up", "down"])),
  since: Schema.NullOr(Schema.String),
  /** A channel was told it went down, so one is owed the news that it is back. */
  announced: Schema.Boolean,
});
type Entry = typeof Entry.Type;
const OFF: Entry = { enabled: false, state: null, since: null, announced: false };

/**
 * `home` is the state folder that wrote the file. Under any other, such as a dev server seeded
 * from a copy of real data, nothing in it is watched.
 */
const WatchFile = Schema.fromJsonString(
  Schema.Struct({ home: Schema.String, apps: Schema.Record(Schema.String, Entry) }),
);
const decodeFile = Schema.decodeUnknownEffect(WatchFile);
const encodeFile = Schema.encodeEffect(WatchFile);

interface Seen {
  readonly failures: number;
  readonly successes: number;
  readonly checkedAt: string | null;
  readonly reason: string | null;
}
const UNSEEN: Seen = { failures: 0, successes: 0, checkedAt: null, reason: null };

const make = Effect.gen(function* () {
  const fs = yield* FileSystem.FileSystem;
  const path = yield* Path.Path;
  const config = yield* ServerConfig.ServerConfig;
  const http = yield* HttpClient.HttpClient;
  const registry = yield* AppRegistry.AppRegistry;
  const deploys = yield* AppDeploy.AppDeploy;
  const notifier = yield* Notifier.Notifier;
  const file = path.join(config.stateDir, "ozone", "watch.json");
  const writing = yield* Semaphore.make(1);
  /** What the checks since the server started have seen, by app slug. Not kept across restarts. */
  const seen = new Map<string, Seen>();

  const read = fs.readFileString(file).pipe(
    Effect.flatMap(decodeFile),
    Effect.map((stored): Readonly<Record<string, Entry>> =>
      stored.home === config.stateDir ? stored.apps : {},
    ),
    Effect.orElseSucceed((): Readonly<Record<string, Entry>> => ({})),
  );
  const update = Effect.fn("ProductionWatch.update")(function* (
    slug: string,
    change: (entry: Entry) => Entry,
  ) {
    return yield* writing
      .withPermits(1)(
        Effect.gen(function* () {
          const apps = yield* read;
          const entry = change(apps[slug] ?? OFF);
          const json = yield* encodeFile({
            home: config.stateDir,
            apps: { ...apps, [slug]: entry },
          });
          yield* fs.makeDirectory(path.dirname(file), { recursive: true });
          yield* fs.writeFileString(`${file}.tmp`, json, { mode: ENV_FILE_MODE });
          yield* fs.rename(`${file}.tmp`, file);
          return entry;
        }),
      )
      .pipe(Effect.mapError(() => failed("Ozone could not save what it watches.")));
  });

  const answers = (url: string) =>
    http.execute(HttpClientRequest.get(url)).pipe(
      Effect.map((response) => response.status >= 200 && response.status < 300),
      Effect.timeout(ANSWER_TIMEOUT),
      Effect.orElseSucceed(() => false),
    );

  const stoppedServices = (projectId: ProjectId) =>
    deploys.metrics(projectId).pipe(
      Effect.map(({ containers }) =>
        containers
          .filter(({ service, state }) => service !== "migrate" && state !== "running")
          .map(({ service }) => service),
      ),
      Effect.orElseSucceed(() => []),
    );

  /** What the machine says about a deployment that stopped answering, where Ozone runs it. */
  const whyDown = (projectId: ProjectId) =>
    deploys.deployments({ projectId }).pipe(
      Effect.bindTo("listed"),
      Effect.bind("stopped", () => stoppedServices(projectId)),
      Effect.map(({ listed, stopped }) => {
        const row = listed.deployments.find((entry) => entry.current);
        switch (row?.state) {
          // Any running container counts, such as the database of an app that crashed.
          case "running":
            return stopped.length > 0
              ? `Its ${stopped.join(" and ")} container has stopped.`
              : "Its containers are running, so look at its address or the proxy.";
          case "stopped":
            return "Its containers are stopped.";
          case "data-only":
          case "gone":
            return "Its containers are gone.";
          case "unreachable":
            return row.detail ?? "Ozone cannot reach the machine it runs on.";
          default:
            return null;
        }
      }),
      Effect.orElseSucceed(() => null),
    );

  const look = Effect.fn("ProductionWatch.look")(function* (app: OzoneApp, entry: Entry) {
    const target = yield* deploys.watchTarget(app.projectId);
    // Being deployed, restored or deleted, or stopped by a person: silence there is expected.
    if (target === null || target.paused !== null) {
      seen.delete(app.slug);
      return;
    }
    const ok = yield* answers(target.url);
    const now = DateTime.formatIso(yield* DateTime.now);
    const before = seen.get(app.slug) ?? UNSEEN;
    const next: Seen = ok
      ? { ...before, failures: 0, successes: before.successes + 1, checkedAt: now, reason: null }
      : { ...before, successes: 0, failures: before.failures + 1, checkedAt: now };
    seen.set(app.slug, next);

    if (!ok && next.failures === DOWN_AFTER && entry.state !== "down") {
      const reason = yield* whyDown(app.projectId);
      seen.set(app.slug, { ...next, reason });
      const told = yield* notifier.notify({
        event: "app.down",
        app: target.name,
        title: `${target.name} is not answering.`,
        detail: [`${target.url} did not answer ${DOWN_AFTER} times in a row.`, reason]
          .filter((line) => line !== null)
          .join(" "),
        url: null,
        commitSha: null,
      });
      yield* update(app.slug, (stored) => ({
        ...stored,
        state: "down",
        since: now,
        announced: told > 0,
      }));
    } else if (ok && entry.state === "down" && next.successes >= UP_AFTER) {
      // Nobody heard it go down, so nobody is told it is back.
      if (entry.announced) {
        yield* notifier.notify({
          event: "app.recovered",
          app: target.name,
          title: `${target.name} is answering again.`,
          detail: entry.since === null ? null : `It had not answered since ${entry.since}.`,
          url: null,
          commitSha: null,
        });
      }
      yield* update(app.slug, (stored) => ({
        ...stored,
        state: "up",
        since: now,
        announced: false,
      }));
    } else if (ok && entry.state === null) {
      yield* update(app.slug, (stored) => ({ ...stored, state: "up", since: now }));
    }
  });

  const statusOf = Effect.fn("ProductionWatch.statusOf")(function* (projectId: ProjectId) {
    const app = yield* registry.resolve(projectId);
    const entry = (yield* read)[app.app.slug] ?? OFF;
    const target = yield* deploys.watchTarget(projectId);
    const last = seen.get(app.app.slug) ?? UNSEEN;
    const channels = yield* notifier.list.pipe(Effect.orElseSucceed(() => ({ channels: [] })));
    const waiting = target === null ? "Nothing is deployed." : target.paused;
    const state = !entry.enabled
      ? ("off" as const)
      : waiting !== null
        ? ("paused" as const)
        : (entry.state ?? ("checking" as const));
    return {
      enabled: entry.enabled,
      state,
      url: target?.url ?? null,
      since: entry.enabled ? entry.since : null,
      checkedAt: last.checkedAt,
      reason: !entry.enabled ? null : (waiting ?? (state === "down" ? last.reason : null)),
      hears: channels.channels.filter((channel) => channel.events.includes("app.down")).length,
    } satisfies OzoneWatchStatus;
  });

  return ProductionWatch.of({
    status: statusOf,
    set: Effect.fn("ProductionWatch.set")(function* (input) {
      const app = yield* registry.resolve(input.projectId);
      if (input.enabled && (yield* deploys.watchTarget(input.projectId)) === null) {
        return yield* failed("Deploy the app first.");
      }
      // Turning it on or off starts from nothing known: no stale outage, and no notice owed.
      seen.delete(app.app.slug);
      yield* update(app.app.slug, () => ({ ...OFF, enabled: input.enabled }));
      return yield* statusOf(input.projectId);
    }),
    tick: Effect.gen(function* () {
      const watched = yield* read;
      const apps = yield* registry.list.pipe(Effect.orElseSucceed(() => []));
      yield* Effect.forEach(
        apps,
        (app) => {
          const entry = watched[app.slug];
          return entry?.enabled === true
            ? look(app, entry).pipe(
                Effect.catchCause((cause) =>
                  Effect.logWarning("Ozone could not check a deployed app", cause),
                ),
              )
            : Effect.void;
        },
        { concurrency: 8, discard: true },
      );
    }),
  });
});

export const layer = Layer.effect(ProductionWatch, make);

/** Starts once the server is in use, so a server that only just came up alarms nobody. */
export const layerTimer = Layer.effectDiscard(
  Effect.gen(function* () {
    const watch = yield* ProductionWatch;
    yield* forkParked(Effect.sleep(TICK).pipe(Effect.andThen(watch.tick), Effect.forever));
  }),
);
