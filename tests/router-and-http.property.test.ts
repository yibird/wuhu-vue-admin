import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { describe, it } from 'node:test'
import { createServer } from '../build/server.ts'
import { getSafeRedirect } from '@/router/utils/redirect'
import { isMenu, isMenuPermission, isSearchableMenu } from '@/router/utils/menu'
import { isWhiteListed, normalizeApiPath } from '@/utils/http/util'
import {
  resolveSafeResourceUrl,
  resolveTrustedIframeUrl,
} from '@/utils/url/index'
import { forAll } from './property.ts'
import type { IMenu, MenuType } from '#/config'

describe('Router & HTTP invariants (historical bug fixes + adversarial fuzzing)', () => {
  it('Commit 7603d8e & Invariant B2: normalizeApiPath & isWhiteListed handle all baseUrl formats without prefix confusion', () => {
    const baseUrls = [
      '/api',
      'api',
      '/api/',
      'https://example.com/api',
      'https://example.com/v2/api/',
      '',
    ]
    const whitelisted = ['/auth/login', '/ai', '/ai/chat', '/ai/v1/stream']
    const nonWhitelisted = [
      '/auth/login-evil',
      '/auth/logout',
      '/air',
      '/users/list',
      '/sys/role',
      '/auth',
    ]

    forAll(
      { name: 'isWhiteListed', seed: 101, trials: 250 },
      (rng) => {
        const baseUrl = rng.pick(baseUrls)
        const shouldMatch = rng.bool()
        const tail = rng.pick(shouldMatch ? whitelisted : nonWhitelisted)
        const extraSlashes = rng.bool(0.3) ? '//' : '/'
        const query = rng.bool(0.4) ? `?t=${rng.int(1, 999)}` : ''
        const prefix = baseUrl
          ? baseUrl.startsWith('http')
            ? new URL(baseUrl).pathname.replace(/\/+$/, '')
            : `/${baseUrl.replace(/^\/+|\/+$/g, '')}`
          : ''
        const url = `https://app.test${prefix}${extraSlashes}${tail.slice(1)}${query}`
        return { baseUrl, shouldMatch, tail, url }
      },
      ({ baseUrl, shouldMatch, tail, url }) => {
        const actual = isWhiteListed(url, baseUrl)
        assert.equal(
          actual,
          shouldMatch,
          `Expected isWhiteListed(${url}, ${baseUrl}) === ${shouldMatch}`
        )
        const normalized = normalizeApiPath(new URL(url).pathname, baseUrl)
        assert.equal(normalized, tail)
      }
    )
  })

  it('Commit 3e7e134, 1fa9655 & Invariant A2: getSafeRedirect never returns login loops, external schemes, or protocol-relative URLs', () => {
    const adversarial = [
      '/login',
      '/login?redirect=%2Flogin',
      '/LOGIN?redirect=/dashboard',
      '/login#hash',
      '/login/callback',
      '//evil.com',
      '//evil.com/path',
      '/\\evil.com',
      'https://evil.com',
      'http://evil.com',
      '/https://evil.com',
      '/http://evil.com/steal',
      '/dashboard\r\nSet-Cookie: a=1',
      'javascript:alert(1)',
      '',
      '   ',
      null,
      undefined,
      123,
    ]
    const safePaths = [
      '/',
      '/dashboard/analysis',
      '/sys/user/list?page=2&size=20',
      '/workflow/designer?workflowId=wf-1',
      '/login-history',
    ]

    forAll(
      { name: 'getSafeRedirect', seed: 202, trials: 300 },
      (rng) => {
        if (rng.bool(0.5)) {
          return { input: rng.pick(adversarial), expectSafe: false }
        }
        if (rng.bool(0.5)) {
          return { input: rng.pick(safePaths), expectSafe: true }
        }
        const seg = rng.string(1, 8, 'abcdefghijklmnopqrstuvwxyz0123456789-')
        const path = `/page/${seg}`
        return { input: path, expectSafe: true }
      },
      ({ input, expectSafe }) => {
        const result = getSafeRedirect(input, '/fallback')
        assert.ok(result.startsWith('/'), 'Result must be an absolute path')
        assert.ok(!result.startsWith('//'), 'Must never be protocol-relative')
        assert.ok(!result.includes('\\'), 'Must never contain backslashes')
        assert.ok(
          !/^\/https?:/i.test(result),
          'Must never match externalLink iframe'
        )
        assert.ok(
          !/^\/login(?:[/?#]|$)/i.test(result),
          'Must never redirect back to /login'
        )

        if (!expectSafe) {
          assert.equal(result, '/fallback')
        } else {
          assert.equal(result, String(input).trim())
        }
      }
    )
  })

  it('Commit 3e19634: menu type predicates partition types 1/2/3/4 consistently', () => {
    const types: MenuType[] = [1, 2, 3, 4]
    forAll(
      { name: 'menu-predicates', seed: 303, trials: 250 },
      (rng): IMenu => {
        const type = rng.pick(types)
        const pathKind = rng.pick(['internal', 'external', 'empty'] as const)
        const path =
          pathKind === 'internal'
            ? `/mod/${rng.string(2, 6, 'abcdef')}`
            : pathKind === 'external'
              ? `https://example.com/${rng.string(2, 6, 'abcdef')}`
              : undefined
        return {
          id: String(rng.int(1, 9999)),
          type,
          title: 'Menu',
          path,
          disabled: rng.bool(0.25),
          permission: rng.bool(0.5) ? 'sys:user:read' : undefined,
        }
      },
      (menu) => {
        if (menu.type === 1) {
          assert.equal(isMenu(menu), false)
          assert.equal(isMenuPermission(menu), false)
          assert.equal(isSearchableMenu(menu), false)
        }
        if (menu.type === 4) {
          assert.equal(isMenu(menu), false)
          assert.equal(isSearchableMenu(menu), false)
          assert.equal(isMenuPermission(menu), Boolean(menu.permission))
        }
        if (menu.type === 3) {
          assert.equal(isSearchableMenu(menu), false)
          assert.equal(
            isMenu(menu),
            Boolean(menu.path) && !menu.path!.startsWith('http')
          )
        }
        if (menu.type === 2) {
          assert.equal(
            isSearchableMenu(menu),
            Boolean(menu.path) && !menu.disabled
          )
          assert.equal(
            isMenu(menu),
            Boolean(menu.path) && !menu.path!.startsWith('http')
          )
        }
      }
    )
  })

  it('Iframe & resource URL sanitization rejects executable protocols and unlisted cross-origin URLs', () => {
    const allowedOrigins = ['https://www.trae.ai', 'https://antdv-next.com']
    const baseUrl = 'https://admin.local/dashboard'

    forAll(
      { name: 'iframe-url-guard', seed: 404, trials: 200 },
      (rng) =>
        rng.pick([
          { url: 'javascript:alert(1)', ok: false },
          { url: 'data:text/html,<script>alert(1)</script>', ok: false },
          { url: 'vbscript:msgbox(1)', ok: false },
          { url: 'https://user:pass@www.trae.ai/docs', ok: false },
          { url: 'http://www.trae.ai/docs', ok: false },
          { url: 'https://evil.example.com/phish', ok: false },
          { url: 'https://www.trae.ai/ide', ok: true },
          { url: 'https://antdv-next.com/components', ok: true },
          { url: '/internal/embed', ok: true },
        ]),
      ({ url, ok }) => {
        const resolved = resolveTrustedIframeUrl(url, {
          allowedOrigins,
          baseUrl,
        })
        assert.equal(
          Boolean(resolved),
          ok,
          `Unexpected iframe resolution for ${url}`
        )
        if (
          url.startsWith('javascript:') ||
          url.startsWith('data:') ||
          url.startsWith('vbscript:')
        ) {
          assert.equal(resolveSafeResourceUrl(url, baseUrl), null)
        }
      }
    )
  })

  it('Commit 8bee54f, 6d23dfb, 38016dc, 8999892: structural framework config invariants hold', () => {
    // 1. 404 catch-all stays nested under root Layout route
    const routesSrc = readFileSync(
      resolve(process.cwd(), 'src/router/routes.ts'),
      'utf8'
    )
    assert.match(routesSrc, /children:\s*\[[\s\S]*path:\s*':catchAll\(\.\*\)'/)

    // 2. Dev server defaults host to explicit IPv4 loopback 127.0.0.1
    const serverConfig = createServer({})
    assert.equal(serverConfig.host, '127.0.0.1')

    // 3. Normal production build does not enable VITE_ANALYZE by default
    const envSrc = readFileSync(resolve(process.cwd(), 'env/.env'), 'utf8')
    assert.match(envSrc, /^VITE_ANALYZE=false$/m)

    // 4. UnoCSS preset ignores Antdv prop collisions
    const unoPresetSrc = readFileSync(
      resolve(process.cwd(), 'unocss/preset/index.ts'),
      'utf8'
    )
    for (const attr of ['color', 'name', 'icon', 'avatar']) {
      assert.ok(
        unoPresetSrc.includes(`'${attr}'`),
        `Expected presetAttributify ignoreAttributes to contain '${attr}'`
      )
    }
  })
})
