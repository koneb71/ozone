import * as Effect from "effect/Effect";
import * as Layer from "effect/Layer";

import { forkParked } from "../../serverActivation.ts";
import * as AppDeploy from "./AppDeploy.ts";

/** How often the server looks for a backup that is due. The schedules are hours and days. */
const TICK = "5 minutes";

/**
 * Takes the scheduled backups of production, for apps whose deployment a person asked Ozone to
 * back up. It starts once the server is in use, and a backup missed while Ozone was off is taken
 * on the first look.
 */
export const layer = Layer.effectDiscard(
  Effect.gen(function* () {
    const deploys = yield* AppDeploy.AppDeploy;
    yield* forkParked(
      Effect.sleep(TICK).pipe(Effect.andThen(deploys.runDueBackups), Effect.forever),
    );
  }),
);
