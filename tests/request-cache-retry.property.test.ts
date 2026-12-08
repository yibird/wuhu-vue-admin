import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import {
  clearRequestCache,
  getCacheEntry,
  sharedRequest,
} from '@/hooks/http/request/cache'
import { createRetrier } from '@/hooks/http/request/retry'
import { useDeferred } from '@/hooks/useDeferred'
import { isCanceledError } from '@/errors'
import { forAllAsync } from './property.ts'

describe('Request cache, retry & deferred invariants (historical bug fixes)', () => {
  it('Commit 5042800: stale sharedRequest after clearRequestCache never overwrites newer pending slot or cache', async () => {
    await forAllAsync(
      { name: 'sharedRequest-identity', seed: 601, trials: 50 },
      (rng) => ({
        key: `prop-key-${rng.int(1, 5)}`,
        firstResolvesBeforeSecond: rng.bool(),
        firstValue: `stale-${rng.int(1, 999)}`,
        secondValue: `fresh-${rng.int(1, 999)}`,
      }),
      async ({ key, firstResolvesBeforeSecond, firstValue, secondValue }) => {
        clearRequestCache(key)
        let resolveFirst!: (v: string) => void
        let resolveSecond!: (v: string) => void

        const p1 = sharedRequest<string, [string]>({
          key,
          params: ['p1'],
          execute: () =>
            new Promise<string>((resolve) => {
              resolveFirst = resolve
            }),
        })

        // Clear cache while p1 is still in-flight
        clearRequestCache(key)

        const p2 = sharedRequest<string, [string]>({
          key,
          params: ['p2'],
          execute: () =>
            new Promise<string>((resolve) => {
              resolveSecond = resolve
            }),
        })

        // Concurrent caller while p2 is in-flight must share p2, NOT launch a 3rd
        let thirdExecuted = false
        const p2Joined = sharedRequest<string, [string]>({
          key,
          params: ['p2'],
          execute: async () => {
            thirdExecuted = true
            return 'unexpected'
          },
        })

        if (firstResolvesBeforeSecond) {
          resolveFirst(firstValue)
          await p1
          // Stale p1 must NOT pollute cache or wipe p2's pending slot
          assert.equal(getCacheEntry(key, 60_000), undefined)
          resolveSecond(secondValue)
          const [r2, r2Joined] = await Promise.all([p2, p2Joined])
          assert.equal(r2, secondValue)
          assert.equal(r2Joined, secondValue)
          assert.equal(getCacheEntry(key, 60_000)?.data, secondValue)
        } else {
          resolveSecond(secondValue)
          const [r2, r2Joined] = await Promise.all([p2, p2Joined])
          assert.equal(r2, secondValue)
          assert.equal(r2Joined, secondValue)
          resolveFirst(firstValue)
          await p1
          assert.equal(
            getCacheEntry(key, 60_000)?.data,
            secondValue,
            'Stale p1 settling later must NOT overwrite fresh cache entry'
          )
        }

        assert.equal(thirdExecuted, false)
        clearRequestCache(key)
      }
    )
  })

  it('Commit c9f1c28: createRetrier isolates concurrent timers and settles all promises on cancel()', async () => {
    await forAllAsync(
      { name: 'retrier-concurrency', seed: 602, trials: 30 },
      (rng) => ({
        concurrency: rng.int(2, 5),
        cancelMidFlight: rng.bool(),
      }),
      async ({ concurrency, cancelMidFlight }) => {
        const retrier = createRetrier({
          getRetryCount: () => 2,
          getRetryInterval: () => 15,
        })

        const attempts = Array.from({ length: concurrency }, () => 0)
        const promises = attempts.map((_, idx) =>
          retrier.run(async () => {
            attempts[idx] = (attempts[idx] ?? 0) + 1
            if (attempts[idx]! < 2) {
              throw new Error(`transient-${idx}`)
            }
            return `ok-${idx}`
          })
        )

        if (cancelMidFlight) {
          await new Promise((r) => setTimeout(r, 3))
          retrier.cancel()
          const results = await Promise.allSettled(promises)
          for (const res of results) {
            if (res.status === 'rejected') {
              assert.equal(isCanceledError(res.reason), true)
            }
          }
        } else {
          const results = await Promise.all(promises)
          results.forEach((value, idx) => {
            assert.equal(value, `ok-${idx}`)
            assert.equal(attempts[idx], 2)
          })
        }
      }
    )
  })

  it('useDeferred serializes isRunning across overlapping flush() calls without premature false', async () => {
    const resolvers: Array<() => void> = []
    const deferred = useDeferred(
      () =>
        new Promise<void>((resolve) => {
          resolvers.push(resolve)
        }),
      { immediate: false, strategy: 'timeout', timeout: 5 }
    )

    const p1 = deferred.flush()
    const p2 = deferred.flush()
    assert.equal(deferred.isRunning.value, true)
    assert.equal(resolvers.length, 2)

    // First resolves while second is still running -> isRunning must stay true
    resolvers[0]!()
    await p1
    assert.equal(deferred.isRunning.value, true)

    // Second resolves -> now isRunning flips false
    resolvers[1]!()
    await p2
    assert.equal(deferred.isRunning.value, false)
  })
})
