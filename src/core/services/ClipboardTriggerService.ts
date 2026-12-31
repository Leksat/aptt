import { Effect, Ref } from "effect";

export type TriggerAction = "none" | "capture" | "showWindow";

const WINDOW_MS = 500;

interface State {
  readonly count: number;
  readonly lastAt: number | null;
  readonly lastText: string | null;
  readonly captureArmed: boolean;
}

const initial: State = { count: 0, lastAt: null, lastText: null, captureArmed: false };

export class ClipboardTriggerService extends Effect.Service<ClipboardTriggerService>()(
  "ClipboardTriggerService",
  {
    effect: Effect.gen(function* () {
      const state = yield* Ref.make<State>(initial);
      return {
        process: (now: number, text: string) =>
          Ref.modify(state, (s) => {
            const withinWindow = s.lastAt !== null && now - s.lastAt < WINDOW_MS;
            // Dictation apps paste by swapping the clipboard and restoring it: two quick
            // changes, but with different texts.
            const isRepeat = withinWindow && text === s.lastText;
            if (!isRepeat) {
              return ["none", { count: 1, lastAt: now, lastText: text, captureArmed: false }];
            }
            const next = s.count + 1;
            if (next === 2) {
              return ["capture", { count: 2, lastAt: now, lastText: text, captureArmed: false }];
            }
            if (next === 3 && s.captureArmed) {
              return ["showWindow", initial];
            }
            return ["none", { count: next, lastAt: now, lastText: text, captureArmed: false }];
          }),
        armSuccess: Ref.update(state, (s) => ({ ...s, captureArmed: true })),
        reset: Ref.set(state, initial),
      };
    }),
  },
) {}
