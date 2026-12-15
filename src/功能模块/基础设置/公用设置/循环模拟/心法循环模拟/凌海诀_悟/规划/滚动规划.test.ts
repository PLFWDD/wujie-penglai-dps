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

  it('生成段以「下一发振翅 CD 转好」收尾，续接振翅无需空等', () => {
    const flowKey = 'yuyu'
    const r = 规划一段(取起手前缀(flowKey), cfg, flowKey, 2, 1)
    const R = runEngine(r.ids, cfg)
    const last = R.rows[R.rows.length - 1]
    const ready = R.finalState.cdReady.zhenchi
    // 末次施放的 GCD 结束时，下一发振翅已经转好
    expect(last.castT + cfg.gcd).toBeGreaterThanOrEqual(ready - 1e-9)
    // 直接续一发振翅：恰好落在末次施放 + 1 GCD，没有额外等待
    const ext = fillGaps([...r.ids, 'zhenchi'], cfg)
    const R2 = runEngine(ext, cfg)
    const zs = R2.rows.filter((row) => row.id === 'zhenchi')
    expect(zs[zs.length - 1].castT).toBeCloseTo(last.castT + cfg.gcd, 6)
  })
})
