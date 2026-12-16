// @ts-nocheck
import { 取起手前缀, 规划一段, 构建配置 } from './滚动规划'
import { runEngine, fillGaps } from './引擎'

describe('滚动规划（生成循环）', () => {
  const cfg = 构建配置(15 / 16, true)

  it('驭羽流起手：击水三千排在连续溟海之前', () => {
    const prefix = 取起手前缀('yuyu')
    // 振翅 → 澹然 → 驭羽 → 溟海 → 逐波 → 击水 → 溟海…
    expect(prefix.slice(0, 8)).toEqual([
      'zhenchi',
      'danran',
      'yuyu',
      'mings',
      'zhubo',
      'jishui',
      'mings',
      'mings',
    ])
  })

  it('生成段以「第 e 发振翅施放」收尾，序列末尾就是风车本身', () => {
    const flowKey = 'yuyu'
    const 起手振翅数 = runEngine(fillGaps([...取起手前缀(flowKey)], cfg), cfg).rows.filter(
      (r) => r.id === 'zhenchi',
    ).length
    const h = 3
    const e = 3
    const r = 规划一段(取起手前缀(flowKey), cfg, flowKey, h, e)
    const R = runEngine(r.ids, cfg)
    const zs = R.rows.filter((row) => row.id === 'zhenchi')
    // 末尾正好新增 e 发风车
    expect(zs.length).toBe(起手振翅数 + e)
    // 序列最后一个技能就是振翅图南（风车转好并打出），不补击水凑 CD
    expect(r.ids[r.ids.length - 1]).toBe('zhenchi')
    expect(r.振翅数).toBe(e)
  })

  it('清空后从起手生成：前瞻三波、打到第三发风车', () => {
    const flowKey = 'yuyu'
    const r = 规划一段([], cfg, flowKey, 3, 3)
    const R = runEngine(r.ids, cfg)
    const zs = R.rows.filter((row) => row.id === 'zhenchi')
    expect(zs.length).toBe(3)
    expect(r.ids[r.ids.length - 1]).toBe('zhenchi')
  })
})
