// The prototype's extreme-content sample (matrix state `extreme-content`): long names, a 9-digit mile count and a long URL. Shared by every screen.
// The env test is written inline, as in StateSwitch, so a plain build folds it and the sample text never ships.
export const Extreme = ({ on }: { on: boolean }) =>
  on && process.env.NEXT_PUBLIC_STATE_SWITCH === "1" ? (
    <p className="long" data-testid="extreme">
      {"Extreme-content sample: a very long city name, Santa-Clarita-del-Valle-de-las-Montanas-Grandes, 123456789 rider-only miles, https://example.org/a-very-long-source-url/".repeat(2)}
    </p>
  ) : null;
