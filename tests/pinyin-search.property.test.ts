import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import { effectScope, ref } from 'vue'
import {
  PINYIN_SCORE_OFFSET,
  getSearchMatch,
  getSearchTextSegments,
  loadPinyinMatch,
  matchesOption,
} from '@/utils/search'
import { usePinyinSearch } from '@/hooks/usePinyinSearch'
import { forAll } from './property.ts'

describe('pinyin-pro search & usePinyinSearch hook', () => {
  it('supports full pinyin, initials, prefix, v-for-u-umlaut, and reactive lazy loading via usePinyinSearch', async () => {
    const scope = effectScope()
    const items = ref([
      { id: '1', title: '用户管理', desc: '系统权限' },
      { id: '2', title: '智能客服工作流', desc: 'AI 编排' },
      { id: '3', title: '旅游费用报销', desc: '财务审批' },
      { id: '4', title: 'Dashboard 仪表盘', desc: '总览' },
    ])
    const keyword = ref('yhgl')

    const search = scope.run(() =>
      usePinyinSearch({
        items,
        keyword,
        getText: (item) => [item.title, item.desc],
      })
    )!

    await search.preload()
    assert.equal(search.isReady.value, true)

    // 首字母缩写匹配
    assert.equal(search.results.value.length, 1)
    assert.equal(search.results.value[0]?.item.id, '1')
    assert.equal(search.results.value[0]?.match?.source, 'pinyin')
    assert.equal(
      search.results.value[0]?.segments.map((s) => s.text).join(''),
      '用户管理'
    )
    assert.ok(search.results.value[0]?.segments.some((s) => s.matched))

    // 全拼匹配
    keyword.value = 'yonghuguanli'
    assert.equal(search.results.value[0]?.item.id, '1')

    // v 替代 ü 匹配（旅游 -> lvyou）
    keyword.value = 'lvyou'
    assert.equal(search.results.value[0]?.item.id, '3')

    // 补充字段拼音匹配（财务审批 -> cwsp）
    keyword.value = 'cwsp'
    assert.equal(search.results.value.length, 1)
    assert.equal(search.results.value[0]?.item.id, '3')
    assert.ok(search.results.value[0]!.score >= PINYIN_SCORE_OFFSET * 2)

    // 直接文本命中优先级高于拼音命中
    keyword.value = 'dash'
    assert.equal(search.results.value[0]?.item.id, '4')
    assert.equal(search.results.value[0]?.match?.source, 'text')
    assert.ok(search.results.value[0]!.score < PINYIN_SCORE_OFFSET)

    // 空关键词返回完整列表
    keyword.value = '   '
    assert.equal(search.results.value.length, items.value.length)

    scope.stop()
  })

  it('helper mode works for select filterOption & non-contiguous highlight segments reconstruct original text', async () => {
    await loadPinyinMatch()
    const scope = effectScope()
    const helper = scope.run(() =>
      usePinyinSearch({ matchOptions: { continuous: false } })
    )!

    assert.equal(helper.matchValues('znkf', '智能客服工作流', 'ai'), true)
    assert.equal(helper.matchValues('zngzl', '智能客服工作流'), true)
    assert.equal(helper.matchValues('不存在的词', '智能客服工作流'), false)
    assert.equal(matchesOption('kf', '智能客服', 'support'), true)

    // Highlight segments invariant: concatenating segments ALWAYS equals exact original text
    const samples = [
      { text: '用户管理', kw: 'yhgl' },
      { text: '智能客服工作流', kw: 'zngzl' },
      { text: '旅游费用报销', kw: 'lvyou' },
      { text: 'Dashboard 仪表盘', kw: 'dash' },
      { text: 'Dashboard 仪表盘', kw: 'ybp' },
      { text: '系统设置', kw: '设置' },
      { text: '系统设置', kw: 'nomatch' },
    ]

    forAll(
      { name: 'segments-reconstruct-text', seed: 707, trials: 150 },
      (rng) => rng.pick(samples),
      ({ text, kw }) => {
        const match = getSearchMatch(text, kw, { continuous: false })
        const segments = getSearchTextSegments(text, match)
        assert.equal(
          segments.map((s) => s.text).join(''),
          text,
          'Concatenated highlight segments must exactly equal original text'
        )
        if (match) {
          assert.ok(segments.some((s) => s.matched))
        } else {
          assert.deepEqual(segments, [{ text, matched: false }])
        }
      }
    )

    scope.stop()
  })
})
