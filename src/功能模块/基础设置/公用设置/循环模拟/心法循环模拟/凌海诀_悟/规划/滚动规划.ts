// @ts-nocheck
/**
 * 滚动规划（receding horizon）：用「下两波风」做规划，只提交到「下一波风打完」
 *
 * 说明：
 * - 推演用 ./引擎.js（与离线生成器 gen60rh.js 同源的快速引擎），流程度约 2s/段；
 * - 决策起点 = 模拟器当前已有循环（把现有序列原样喂进引擎回放到当前状态）；
 * - 评分窗口推到第 2 次振翅那一波打完，提交只到第 1 波打完，到边界后重规划下一段。
 */
import {
  runEngine,
  fillGaps,
  byId,
  SKILLS,
  GEN_PREFIX,
  genNext,
  GEN_PREFIX2,
  genNextB,
  GEN_PREFIX3,
  genNextC,
} from './引擎'

// 澹然若海 CD 偏移（秒）。引擎已按模拟器口径折算橙武降 CD（-0.2s/次），
// 实测逐帧残余死时间已降到 1~2 帧（≈0.1s），所以「CD 误差校准」= 0。
// 剩下的常量只作为「对齐补偿」：让澹然落在振翅 C 领域窗口里更划算，属于策略参数，不是修 CD。
const 澹然 = SKILLS.find((s) => s.id === 'danran')
const 澹然基准CD = 澹然 ? 澹然.cd : 60
export const 取澹然偏移 = () =>
  typeof window !== 'undefined' ? Number((window as any).__LJ_DANRAN_OFFSET || 0) : 0
const 应用澹然偏移 = () => {
  if (澹然) 澹然.cd = 澹然基准CD + 取澹然偏移()
}
应用澹然偏移()

export const 流派配置 = {
  yuyu: { 名称: '驭羽流', prefix: GEN_PREFIX, next: genNext },
  dingbo: { 名称: '定波流', prefix: GEN_PREFIX2, next: genNextB },
  yuechao: { 名称: '跃潮流', prefix: GEN_PREFIX3, next: genNextC },
}

/** 引擎 id ↔ 游戏技能名 */
export const 技能名表 = {
  jishui: '击水三千·悟',
  mings: '溟海御波·悟',
  zhubo: '逐波灵游·悟',
  zhenchi: '振翅图南·悟',
  yuyu: '驭羽骋风·悟',
  dingbo: '定波砥澜·悟',
  yuechao: '跃潮斩波·悟',
  danran: '澹然若海·悟',
}

const 名称到id = Object.fromEntries(Object.entries(技能名表).map(([id, 名]) => [名, id]))

/** 某条循环里带的是哪个互斥技能 → 用哪套生成策略 */
export const 判断流派 = (技能名称列表) => {
  if (技能名称列表.some((名) => (名 || '').includes('跃潮斩波'))) return 'yuechao'
  if (技能名称列表.some((名) => (名 || '').includes('定波砥澜'))) return 'dingbo'
  return 'yuyu'
}

const 振翅列表 = (R) => R.rows.filter((r) => r.id === 'zhenchi')

// 振翅后续收益窗口：评分终点 = 第 N 次振翅施展 + 8s（C 领域打满 16 跳）
const 振翅收益窗口 = 8.0

const 滚动到第N振翅 = (R, seq, cfg, nextFn, 目标序号, 步数上限 = 64) => {
  let s = [...seq]
  let r = R
  let n = 振翅列表(r).length
  let guard = 0
  while (n < 目标序号 && guard++ < 步数上限) {
    s.push(nextFn(r.finalState, cfg.gcd, s[s.length - 1]))
    s = fillGaps(s, cfg)
    r = runEngine(s, cfg)
    n = 振翅列表(r).length
  }
  if (n < 目标序号) return null
  const row = 振翅列表(r)[目标序号 - 1]
  const 截止 = row.castT + 振翅收益窗口
  let 末 = r.rows[r.rows.length - 1]
  let g2 = 0
  while (末.castT < 截止 - 1e-9 && g2++ < 20) {
    s.push(nextFn(r.finalState, cfg.gcd, s[s.length - 1]))
    s = fillGaps(s, cfg)
    r = runEngine(s, cfg)
    末 = r.rows[r.rows.length - 1]
  }
  return { T: 末.castT, cum: 末.cum, seq: s, R: r }
}

/** 当前就绪的候选技能（按优先级），三技能互斥由流派的 next 逻辑本身约束 */
const 候选列表 = (st, gcd, lastId, flowKey) => {
  const T = st.T
  const act = (n) => st.buffs[n] && st.buffs[n].until >= T - 1e-9
  const rt = (id) => {
    const s = byId[id]
    return s.charge ? Math.min(...st.cdReady[id]) : st.cdReady[id]
  }
  const ready = (id) => rt(id) <= T + 1e-9
  const charges = st.cdReady.mings.filter((v) => v <= T + 1e-9).length

  const out = []
  if (ready('zhenchi')) out.push('zhenchi')
  if (ready('danran')) out.push('danran')
  if (flowKey === 'yuyu' && ready('yuyu') && !ready('danran')) out.push('yuyu')
  if (ready('zhubo')) out.push('zhubo')
  const drem = rt('danran') - T
  const mHold =
    charges === 1 && drem > 1e-9 && Math.max(...st.cdReady.mings) - T - drem > 2 * gcd + 1e-9
  if (!mHold && (act('C') || charges === 2 || act('E')) && (act('E') || charges >= 1)) {
    out.push('mings')
  }
  if (flowKey === 'dingbo' && ready('dingbo')) {
    const dbCharges = st.cdReady.dingbo.filter((v) => v <= T + 1e-9).length
    const frem = act('F') ? st.buffs.F.until - T : 0
    if ((act('C') || dbCharges >= 1) && frem <= gcd + 1e-9) out.push('dingbo')
  }
  if (flowKey === 'yuechao' && ready('yuechao')) out.push('yuechao')
  out.push('jishui')
  return [...new Set(out)]
}

/** 单步决策：每个候选都推演到第 N 次振翅，取「窗口内平均秒伤」最高者 */
const 决策一步 = (seq, cfg, nextFn, flowKey, 目标振翅序号) => {
  const R0 = runEngine(seq, cfg)
  const T0 = R0.finalState.T
  const 起点伤害 = R0.totalDmg

  const 候选 = 候选列表(R0.finalState, cfg.gcd, seq[seq.length - 1], flowKey)
  let 最优 = null
  for (const c of 候选) {
    let 试 = [...seq, c]
    试 = fillGaps(试, cfg)
    const Rt = runEngine(试, cfg)
    const 评 = 滚动到第N振翅(Rt, 试, cfg, nextFn, 目标振翅序号)
    if (!评) continue
    const 耗时 = 评.T - T0
    if (耗时 <= 1e-9) continue
    const score = (评.cum - 起点伤害) / 耗时
    if (!最优 || score > 最优.score + 1e-9) {
      最优 = { c, score, 增益: Math.round(评.cum - 起点伤害), 耗时 }
    }
  }
  if (!最优) return nextFn(R0.finalState, cfg.gcd, seq[seq.length - 1])
  return 最优.c
}

/** 单步决策（供离线生成器等复用）：给定序列与评分终点（第 N 次振翅），返回下一步技能 id */
export const 规划一步 = (seq, cfg, flowKey, 目标振翅序号) => {
  const { next } = 流派配置[flowKey] || 流派配置.yuyu
  return 决策一步(seq, cfg, next, flowKey, 目标振翅序号)
}

/**
 * 规划一段：提交到「第 e 次振翅这一波打完」，并继续填充到「再下一发振翅 CD 转好」
 * —— 生成段的末尾正好停在下一发风车就绪前一个 GCD，下一段 / 循环回到开头都能直接接振翅。
 * @returns 追加后的完整 id 序列
 */
export const 规划一段 = (ids, cfg, flowKey, h = 2, e = 1) => {
  应用澹然偏移()
  const { next } = 流派配置[flowKey] || 流派配置.yuyu
  let seq = fillGaps([...ids], cfg)
  const 起始振翅数 = 振翅列表(runEngine(seq, cfg)).length
  const 目标振翅序号 = 起始振翅数 + h
  const 提交振翅序号 = 起始振翅数 + e
  let guard = 0
  while (guard++ < 100) {
    const R = runEngine(seq, cfg)
    const zs = 振翅列表(R)
    if (zs.length >= 提交振翅序号) {
      // 提交波的振翅打完（C 领域 8s 已结算）后不要立刻截断：
      // 继续用同样的评分口径往后排，直到「下一发振翅 CD 转好」为止，
      // 使生成段的终点 = 新的风车 CD 转好（末次施放 GCD 结束时振翅已就绪，可无缝续振翅）。
      const 下一振翅就绪 = R.finalState.cdReady.zhenchi
      if (R.finalState.T >= 下一振翅就绪 - 1e-9) break
    }
    const c = 决策一步(seq, cfg, next, flowKey, 目标振翅序号)
    seq.push(c)
    seq = fillGaps(seq, cfg)
  }
  const R = runEngine(seq, cfg)
  return {
    ids: seq,
    止: R.rows[R.rows.length - 1]?.castT || 0,
    振翅数: 振翅列表(R).length - 起始振翅数,
    总伤害: R.totalDmg,
  }
}

/** 把循环里的技能名转成引擎 id（换行 / 特效腰坠 / 未知技能直接跳过） */
export const 循环转ids = (技能名称列表) =>
  技能名称列表.map((名) => 名称到id[(名 || '').replace(/%\{.*$/, '')]).filter((id) => !!id)

/**
 * 构建推演配置
 * @param gcd 公共CD（秒，含延迟）
 * @param 橙武 是否橙武（决定 eq7 / eq8）
 */
export const 构建配置 = (gcd, 橙武) => ({
  gcd,
  critRate: 0.3123,
  critEff: 1.8059,
  tgtMit: 0.2,
  tgtDef: 6592,
  ignDef: 0.6,
  defConst: 12243.264,
  defRed: (6592 * 0.4) / (6592 * 0.4 + 12243.264),
  apEff: 9425,
  poEff: 0.2,
  wsBase: 0.75,
  wDmg: 155,
  nonxia: 0.9,
  eq: {
    eq1: true,
    eq2: true,
    eq3: false,
    eq4: false,
    eq5: false,
    eq6: false,
    eq7: !!橙武,
    eq8: !橙武,
  },
})

/** 起手前缀：驭羽流按「振翅 → 澹然（开水龙卷 20 跳）→ 驭羽（覆盖水龙卷）」重排 */
export const 取起手前缀 = (flowKey: string) => {
  const 前缀 = [...(流派配置[flowKey]?.prefix || 流派配置.yuyu.prefix)]
  if (flowKey === 'yuyu' && 前缀[0] === 'zhenchi' && 前缀[1] === 'yuyu' && 前缀[2] === 'danran') {
    前缀.splice(0, 3, 'zhenchi', 'danran', 'yuyu')
  }
  return 前缀
}

export const id到技能名 = (id) => 技能名表[id]

export { GEN_PREFIX }
