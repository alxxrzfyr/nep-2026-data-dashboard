export interface StageTimings {
  [stage: string]: number;
}

const timings: StageTimings = {};

export function startStage(name: string): () => number {
  const start = performance.now();
  return () => {
    const elapsed = Math.round(performance.now() - start);
    timings[name] = elapsed;
    console.log(`  [${name}] completed in ${elapsed}ms`);
    return elapsed;
  };
}

export function getTimings(): StageTimings {
  return { ...timings };
}
