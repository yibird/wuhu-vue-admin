import test from 'node:test'
import assert from 'node:assert/strict'
import { sanitizeEditorHtml } from '../src/components/editor/src/sanitize.ts'
import { sanitizeHtml } from '../src/views/template/article/editor/utils.ts'

test('sanitizeEditorHtml: strips scripts, event handlers, dangerous/unknown URLs, and disallowed styles', () => {
  const dirty = [
    '<script>alert(1)</script>',
    '<iframe src="https://evil.test"></iframe>',
    '<p onclick="alert(1)" style="color: red; position: fixed; z-index: 9999; font-size: 16px">hello</p>',
    '<a href="javascript:alert(1)" target="_blank">bad-js</a>',
    '<a href="custom:evil">bad-proto</a>',
    '<img src="data:image/svg+xml,<svg onload=alert(1)>">',
    '<img src="data:image/png;base64,iVBORw0KGgo=" alt="ok">',
  ].join('')

  const clean = sanitizeEditorHtml(dirty)

  assert.doesNotMatch(clean, /<script/i)
  assert.doesNotMatch(clean, /alert\(1\)/i)
  assert.doesNotMatch(clean, /<iframe/i)
  assert.doesNotMatch(clean, /onclick/i)
  assert.doesNotMatch(clean, /position/i)
  assert.doesNotMatch(clean, /z-index/i)
  assert.doesNotMatch(clean, /javascript:/i)
  assert.doesNotMatch(clean, /custom:/i)
  assert.doesNotMatch(clean, /image\/svg/i)

  assert.match(clean, /color:\s*red/i)
  assert.match(clean, /font-size:\s*16px/i)
  assert.match(clean, /src="data:image\/png;base64,iVBORw0KGgo="/i)
  assert.match(clean, /alt="ok"/i)
})

test('sanitizeEditorHtml: preserves TipTap task list, table semantics, and data-* attributes', () => {
  const tiptapHtml =
    '<ul data-type="taskList"><li data-type="taskItem" data-checked="true" data-custom="keep"><label><input type="checkbox" checked></label><div><p>Done</p></div></li></ul>' +
    '<table><tbody><tr><td colspan="2" rowspan="1" colwidth="120">Cell</td></tr></tbody></table>'

  const clean = sanitizeEditorHtml(tiptapHtml)

  assert.match(clean, /data-type="taskList"/)
  assert.match(clean, /data-checked="true"/)
  assert.match(clean, /data-custom="keep"/)
  assert.match(clean, /<input[^>]*type="checkbox"[^>]*checked/)
  assert.match(clean, /colspan="2"/)
  assert.match(clean, /colwidth="120"/)
})

test('sanitizeHtml (article editor): strips scripts, data-* attrs, and unknown protocols while preserving safe markup', () => {
  const dirty =
    '<figure data-secret="drop"><img src="https://example.com/a.png" alt="pic" onerror="alert(1)"><figcaption>Cap</figcaption></figure>' +
    '<a href="https://example.com" target="_blank">ok</a>' +
    '<a href="vbscript:msgbox(1)">vb</a>' +
    '<a href="ftp://files.example.com/a.zip">ftp</a>' +
    '<a href="myapp://open">unknown</a>' +
    '<script>evil()</script>'

  const clean = sanitizeHtml(dirty)

  assert.doesNotMatch(clean, /<script/i)
  assert.doesNotMatch(clean, /onerror/i)
  assert.doesNotMatch(clean, /data-secret/i)
  assert.doesNotMatch(clean, /vbscript:/i)
  assert.doesNotMatch(clean, /myapp:/i)

  assert.match(clean, /<figure>/)
  assert.match(clean, /<figcaption>Cap<\/figcaption>/)
  assert.match(clean, /href="https:\/\/example\.com"/)
  assert.match(clean, /target="_blank"/)
  assert.match(clean, /href="ftp:\/\/files\.example\.com\/a\.zip"/)
})

test('sanitizers return empty string for empty input', () => {
  assert.equal(sanitizeEditorHtml(''), '')
  assert.equal(sanitizeHtml(''), '')
})
