import * as NodeServices from "@effect/platform-node/NodeServices";
import { assert, it } from "@effect/vitest";
import { type OzoneDeploymentRow, ProjectId } from "@t3tools/contracts";
import * as Context from "effect/Context";
import * as Effect from "effect/Effect";
import * as FileSystem from "effect/FileSystem";
import { HttpClient, HttpClientResponse } from "effect/http";
import * as Layer from "effect/Layer";
import * as Path from "effect/Path";
import * as Ref from "effect/Ref";

import * as ServerConfig from "../../config.ts";
import * as AppRegistry from "../apps/AppRegistry.ts";
import { testApp, testManifest } from "../ozone.testkit.ts";
import * as AppDeploy from "./AppDeploy.ts";
import * as Notifier from "./Notifier.ts";
import * as ProductionWatch from "./ProductionWatch.ts";

const projectId = ProjectId.make("project-notes");
const HEALTH = "https://notes.example.com/api/health";

const deployment: OzoneDeploymentRow = {
  slug: "notes-a1b2c3",
  appName: "Notes",
  projectId,
  place: { host: null, dokploy: null, hosted: null },
  placeLabel: "This computer",
  serverId: null,
  current: true,
  url: HEALTH,
  domain: null,
  commitSha: null,
  deployedAt: null,
  state: "running",
  detail: null,
  manageUrl: null,
  removable: true,
  whyNot: null,
};

const container = (service: string, state: string) => ({
  service,
  state,
  health: null,
  cpuPercent: null,
  memoryBytes: null,
  memoryLimitBytes: null,
  networkInBytes: null,
  networkOutBytes: null,
});

const makeHarness = Effect.gen(function* () {
  const fs = yield* FileSystem.FileSystem;
  const path = yield* Path.Path;
  const root = yield* fs.makeTempDirectoryScoped({ prefix: "ozone-watch-" });
  const app = testApp({ projectId });
  // What the app answers, why its deployment is not to be asked, and how many channels listen.
  const answer = yield* Ref.make(200);
  const paused = yield* Ref.make<string | null>(null);
  const listening = yield* Ref.make(1);
  const asked = yield* Ref.make(0);
  const notices = yield* Ref.make<ReadonlyArray<string>>([]);
  const http = HttpClient.make((request) =>
    Effect.gen(function* () {
      assert.strictEqual(request.url, HEALTH);
      yield* Ref.update(asked, (count) => count + 1);
      return HttpClientResponse.fromWeb(
        request,
        new Response(null, { status: yield* Ref.get(answer) }),
      );
    }),
  );
  const context = yield* Layer.build(
    ProductionWatch.layer.pipe(
      Layer.provideMerge(ServerConfig.layerTest(root, { prefix: "ozone-watch-home-" })),
      Layer.provide(
        Layer.mergeAll(
          Layer.succeed(HttpClient.HttpClient, http),
          Layer.mock(AppRegistry.AppRegistry)({
            list: Effect.succeed([app]),
            resolve: () => Effect.succeed({ app, workspaceRoot: root, manifest: testManifest() }),
          }),
          Layer.mock(AppDeploy.AppDeploy)({
            watchTarget: () =>
              Effect.map(Ref.get(paused), (why) => ({ name: "Notes", url: HEALTH, paused: why })),
            deployments: () => Effect.succeed({ deployments: [deployment] }),
            // The app crashed and its database still runs.
            metrics: () =>
              Effect.succeed({
                containers: [container("app", "exited"), container("db", "running")],
                measuredAt: "2026-01-01T00:00:00.000Z",
              }),
          }),
          Layer.mock(Notifier.Notifier)({
            list: Effect.succeed({ channels: [] }),
            notify: (notice) =>
              Ref.update(notices, (all) => [...all, notice.event]).pipe(
                Effect.andThen(Ref.get(listening)),
              ),
          }),
        ),
      ),
    ),
  );
  const watch = Context.get(context, ProductionWatch.ProductionWatch);
  const file = path.join(
    Context.get(context, ServerConfig.ServerConfig).stateDir,
    "ozone",
    "watch.json",
  );
  const looks = (times: number) =>
    Effect.forEach(Array.from({ length: times }), () => watch.tick, { discard: true });
  /** Rewrites what is on disk, the way another run of the server or another home would have. */
  const rewrite = (change: (stored: any) => unknown) =>
    fs
      .readFileString(file)
      .pipe(
        Effect.flatMap((json) =>
          fs.writeFileString(file, JSON.stringify(change(JSON.parse(json)))),
        ),
      );
  return { watch, looks, rewrite, answer, paused, listening, asked, notices };
});

it.effect(
  "tells the channels once when a deployed app stops answering, and once when it is back",
  () =>
    Effect.gen(function* () {
      const { watch, looks, answer, asked, notices } = yield* makeHarness;
      // Off until a person turns it on: the app is never called.
      yield* looks(2);
      assert.strictEqual(yield* Ref.get(asked), 0);
      assert.strictEqual((yield* watch.status(projectId)).state, "off");

      assert.strictEqual((yield* watch.set({ projectId, enabled: true })).state, "checking");
      yield* looks(1);
      assert.include(yield* watch.status(projectId), { state: "up", url: HEALTH });

      // Two missed answers and then a good one is a slow moment, not an outage.
      yield* Ref.set(answer, 503);
      yield* looks(2);
      yield* Ref.set(answer, 200);
      yield* looks(1);
      assert.deepStrictEqual(yield* Ref.get(notices), []);

      yield* Ref.set(answer, 503);
      yield* looks(3);
      assert.deepStrictEqual(yield* Ref.get(notices), ["app.down"]);
      assert.include(yield* watch.status(projectId), {
        state: "down",
        reason: "Its app container has stopped.",
      });
      // Still down: said once.
      yield* looks(4);
      assert.deepStrictEqual(yield* Ref.get(notices), ["app.down"]);

      // One good answer is not a recovery. Two are.
      yield* Ref.set(answer, 200);
      yield* looks(1);
      assert.deepStrictEqual(yield* Ref.get(notices), ["app.down"]);
      yield* looks(1);
      assert.deepStrictEqual(yield* Ref.get(notices), ["app.down", "app.recovered"]);
      assert.strictEqual((yield* watch.status(projectId)).state, "up");

      // Turned off, the app is left alone again.
      yield* watch.set({ projectId, enabled: false });
      const before = yield* Ref.get(asked);
      yield* looks(2);
      assert.strictEqual(yield* Ref.get(asked), before);
    }).pipe(Effect.scoped, Effect.provide(NodeServices.layer)),
);

it.effect("stays quiet when silence is expected, when nobody heard, and under another home", () =>
  Effect.gen(function* () {
    const { watch, looks, rewrite, answer, paused, listening, asked, notices } = yield* makeHarness;
    yield* watch.set({ projectId, enabled: true });

    // Being deployed, or stopped by a person: it is not asked, and its silence is no outage.
    yield* Ref.set(answer, 503);
    yield* Ref.set(paused, "You stopped production.");
    yield* looks(4);
    assert.strictEqual(yield* Ref.get(asked), 0);
    assert.include(yield* watch.status(projectId), {
      state: "paused",
      reason: "You stopped production.",
    });
    yield* Ref.set(paused, null);

    // No channel took the news that it went down, so none is told that it is back.
    yield* Ref.set(listening, 0);
    yield* looks(3);
    yield* Ref.set(answer, 200);
    yield* looks(2);
    assert.deepStrictEqual(yield* Ref.get(notices), ["app.down"]);

    // The server comes back up while the app is still down: it was already said.
    yield* Ref.set(listening, 1);
    yield* rewrite((stored) => ({
      ...stored,
      apps: {
        "notes-a1b2c3": {
          enabled: true,
          state: "down",
          since: "2026-01-01T00:00:00.000Z",
          announced: true,
        },
      },
    }));
    yield* Ref.set(answer, 503);
    yield* looks(4);
    assert.deepStrictEqual(yield* Ref.get(notices), ["app.down"]);
    yield* Ref.set(answer, 200);
    yield* looks(2);
    assert.deepStrictEqual(yield* Ref.get(notices), ["app.down", "app.recovered"]);

    // A copy of this file under another Ozone home, such as a dev server's, watches nothing.
    yield* rewrite((stored) => ({ ...stored, home: "/another/ozone/home" }));
    const before = yield* Ref.get(asked);
    yield* looks(3);
    assert.strictEqual(yield* Ref.get(asked), before);
    assert.strictEqual((yield* watch.status(projectId)).state, "off");
  }).pipe(Effect.scoped, Effect.provide(NodeServices.layer)),
);
