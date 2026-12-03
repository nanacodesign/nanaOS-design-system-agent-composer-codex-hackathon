// Runs generator steps in order in one process, the way an npm `a && b` chain
// ran them as separate processes: the first failure logs `[name] FAILED` with
// the error, sets exit code 1, and stops the chain.
export async function runSteps(steps) {
  for (const { name, run } of steps) {
    try {
      await run();
    } catch (error) {
      console.error(`[${name}] FAILED`);
      console.error(error);
      process.exitCode = 1;
      return false;
    }
  }
  return true;
}
