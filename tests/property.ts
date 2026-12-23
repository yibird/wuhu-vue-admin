export interface Rng {
  next(): number
  int(min: number, max: number): number
  bool(probability?: number): boolean
  pick<T>(items: readonly T[]): T
  string(minLen: number, maxLen: number, alphabet?: string): string
}

const DEFAULT_ALPHABET =
  'abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789-_/'

/**
 * 确定性 PRNG (mulberry32)，保证属性测试反例可 100% 复现
 */
export function createRng(seed: number): Rng {
  let state = seed >>> 0
  const next = () => {
    state = (state + 0x6d2b79f5) >>> 0
    let t = Math.imul(state ^ (state >>> 15), 1 | state)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
  const int = (min: number, max: number) =>
    Math.floor(next() * (max - min + 1)) + min
  const bool = (probability = 0.5) => next() < probability
  const pick = <T>(items: readonly T[]): T => items[int(0, items.length - 1)]!
  const string = (
    minLen: number,
    maxLen: number,
    alphabet = DEFAULT_ALPHABET
  ) => {
    const len = int(minLen, maxLen)
    let out = ''
    for (let i = 0; i < len; i++) {
      out += alphabet[int(0, alphabet.length - 1)]
    }
    return out
  }
  return { next, int, bool, pick, string }
}

/**
 * 同步属性测试运行器：发现反例时直接抛出包含 seed 与具体输入的诊断信息
 */
export function forAll<T>(
  options: { seed?: number; trials?: number; name?: string },
  generate: (rng: Rng, trial: number) => T,
  check: (value: T, trial: number) => void
): void {
  const seed = options.seed ?? 20261208
  const trials = options.trials ?? 200
  const rng = createRng(seed)

  for (let trial = 0; trial < trials; trial++) {
    const value = generate(rng, trial)
    try {
      check(value, trial)
    } catch (error) {
      const label = options.name ?? 'property'
      const detail = error instanceof Error ? error.message : String(error)
      throw new Error(
        `[${label}] Counterexample on trial #${trial} (seed=${seed}): ${JSON.stringify(value)}\n${detail}`
      )
    }
  }
}

/**
 * 异步属性测试运行器
 */
export async function forAllAsync<T>(
  options: { seed?: number; trials?: number; name?: string },
  generate: (rng: Rng, trial: number) => T,
  check: (value: T, trial: number) => Promise<void>
): Promise<void> {
  const seed = options.seed ?? 20261208
  const trials = options.trials ?? 100
  const rng = createRng(seed)

  for (let trial = 0; trial < trials; trial++) {
    const value = generate(rng, trial)
    try {
      await check(value, trial)
    } catch (error) {
      const label = options.name ?? 'async-property'
      const detail = error instanceof Error ? error.message : String(error)
      throw new Error(
        `[${label}] Counterexample on trial #${trial} (seed=${seed}): ${JSON.stringify(value)}\n${detail}`
      )
    }
  }
}
