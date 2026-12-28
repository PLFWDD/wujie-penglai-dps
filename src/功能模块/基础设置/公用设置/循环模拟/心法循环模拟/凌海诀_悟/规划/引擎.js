/**
 * 凌海诀·悟 规划用快速引擎（从 _proj2/engine_core.js 移植，和离线生成器 gen60rh.js 同一份逻辑）
 * 只用于「生成循环」按钮做向前推演 / 候选评分，不参与页面秒伤展示（秒伤仍由 simulator 计算）。
 */
/* ================= 技能定义（凌海诀·悟 v3 规则） ================= */
const SKILLS = [
  {
    id: 'jishui',
    icon: 'https://icon.jx3box.com/icon/102091.png',
    name: '击水三千·悟',
    cd: 0,
    type: 'mustSide',
    note: '无CD·系数22.59%，按 A→B 循环变为25.09%/27.45%；施展前检测C/D：是则施放后溟海/逐波/澹然CD各-1s；每次伤害后推进buff:101(≤2层,每层增伤5%,8s)',
    color: '#7cc7ff',
  },
  {
    id: 'mings',
    icon: 'https://icon.jx3box.com/icon/102103.png',
    name: '溟海御波·悟',
    cd: 10,
    charge: 2,
    note: '2层充能·每层充能10sCD（队列回能：同时仅1层在回能，先消耗的先回能）·系数33.99%；施展前：无102则获102(10s)，有102无E则刷新102；C存在时附加1次23%振翅；澹然CD-1s并获E(5s)；E存在时施放：不消耗充能、系数35.03%且伤害提高+40%、消耗E、不减澹然CD；D存在时叠105',
    color: '#8ff0c0',
  },
  {
    id: 'zhubo',
    icon: 'https://icon.jx3box.com/icon/102104.png',
    name: '逐波灵游·悟',
    cd: 10,
    note: '10sCD·系数39.96%且固定+80%伤害提高；C存在时附加1次23%振翅；澹然CD-2s；伤害后获F(6s:增伤10%+无双18%)，已有F则刷新为6s；D存在时叠105',
    color: '#b39bff',
  },
  {
    id: 'zhenchi',
    icon: 'https://icon.jx3box.com/icon/102105.png',
    name: '振翅图南·悟',
    cd: 12,
    note: '12sCD·获buff:C(8s,每0.5s造成7.16%振翅伤害)；澹然CD-2s；每次振翅伤害后刷新buff:103(1s,增伤10%)',
    color: '#9fe8ff',
  },
  {
    id: 'yuyu',
    icon: 'https://icon.jx3box.com/icon/102106.png',
    name: '驭羽骋风·悟',
    cd: 25,
    note: '25sCD·获buff:怒翼（持续期间每次伤害附加1次4%怒翼伤害，怒翼不触发怒翼）；澹然CD-4s',
    color: '#c9aaff',
  },
  {
    id: 'dingbo',
    icon: 'https://icon.jx3box.com/icon/102113.png',
    name: '定波砥澜·悟',
    cd: 15,
    charge: 2,
    note: '2层充能·每层充能15sCD（队列回能，同溟海御波；不会被任何效果额外降低调息）·系数61.79%·武器伤害系数200%；施展后立即造成伤害并减少澹然若海2sCD；伤害后获F(6s:增伤10%+无双18%)，已有F则刷新为6s',
    color: '#ffd28f',
  },
  {
    id: 'yuechao',
    icon: 'https://icon.jx3box.com/icon/102098.png',
    name: '跃潮斩波·悟',
    cd: 12,
    note: '12sCD·施展后立即同时造成两段伤害（不合并，分别结算）：跃潮斩波·悟（系数40.10%）与跃潮·绝篇（系数34.27%）；减少澹然若海2sCD；造成伤害后获F(6s:增伤10%+无双18%)，已有F则刷新为6s',
    color: '#8fd4ff',
  },
  {
    id: 'danran',
    icon: 'https://icon.jx3box.com/icon/102111.png',
    name: '澹然若海·悟',
    type: 'must',
    cd: 60,
    note: '60sCD·系数59.91%；施展前C存在则获buff:104(10s,澹然/水龙卷增伤+20%)；伤害后获buff:D(10s,每0.5s造成8.97%水龙卷伤害)；D期间溟海/逐波施放叠105(≤3层,每层水龙卷增伤10%)',
    color: '#ff7b8a',
  },
]
const byId = Object.fromEntries(SKILLS.map((s) => [s.id, s]))
const BASE = { ap: 9425, pofang: 0.2, wushuang: 0.75 }
const EQUIPS = [
  { id: 'eq1', label: '<b>①头</b>：破防 +0.85%（已合并至面板属性）', disabled: true },
  { id: 'eq2', label: '<b>②衣</b>：攻击力 +90（已合并至面板属性）', disabled: true },
  {
    id: 'eq3',
    label:
      '<b>③腰</b>：造成伤害后，6%几率获得腰A（最终伤害提高1%）/ 14%几率获得腰B（最终伤害提高5%），持续8s；触发CD 30s。期望结算 → 获得期望腰增益：伤害提高 <b>0.76%</b>（=6%×1%+14%×5%），8s',
  },
  {
    id: 'eq4',
    label:
      '<b>④腕</b>：造成伤害后 10% 概率额外造成 7695 点【昆吾·弦刃】固定伤害；触发CD 10s。期望结算 → 每次 769.5 点固定伤害',
  },
  {
    id: 'eq5',
    label:
      '<b>⑤鞋</b>：造成会心伤害后额外造成 5130 点【刃凌】固定伤害；触发CD 10s。期望结算 → 每次 会心率×5130 点固定伤害（会心0%时不触发）',
  },
  { id: 'eq6', label: '<b>⑥门派四件套</b>：对阵招式的伤害提高5%' },
  {
    id: 'eq7',
    label: '<b>⑦大橙武</b>：施展澹然若海·悟后，立即获得buff:108（30s：增伤+15%）；与雪海散华互斥',
  },
  {
    id: 'eq8',
    label:
      '<b>⑧雪海散华</b>：施展澹然若海·悟后，立即获得buff:109（20s：会心+5%、会效+8%）；与大橙武互斥',
  },
]
function runEngine(loopArr, cfg, truncT = null) {
  const gcd = cfg.gcd,
    critRate = cfg.critRate,
    critEff = cfg.critEff,
    tgtMit = cfg.tgtMit,
    defRed = cfg.defRed,
    eq = cfg.eq,
    apEff = cfg.apEff,
    poEff = cfg.poEff,
    wsBase = cfg.wsBase,
    wDmg = cfg.wDmg
  const nuyiDur = 8 // buff:怒翼 持续时间固定 8s
  const nonxia = cfg.nonxia === undefined ? 1.03 : cfg.nonxia // 【非侠】乘区（可输入，默认103%）

  /* ---- 状态 ---- */
  let T = 0,
    totalDmg = 0
  let jishuiCast = false // 本次伤害结算是否来自击水三千（buff:101 仅由击水获得）
  const dmgByType = {} // 伤害分类统计 {type: {dmg, cnt}}
  const buffs = {} // name -> {stacks, until, nextTick?}
  const cdReady = {} // 常规CD；溟海为充能时刻数组
  SKILLS.forEach((s) => (cdReady[s.id] = s.charge ? [0, 0] : 0))
  const events = [] // {t, txt}
  const rows = []
  let peakDps = 0

  const has = (n) => !!buffs[n]
  const pushEv = (txt) => events.push({ t: T, txt })

  function expire() {
    for (const k of Object.keys(buffs)) if (buffs[k].until < T) delete buffs[k]
    if (!has('D') && buffs['105']) {
      delete buffs['105']
      pushEv('D不存在 → 移除buff:105')
    }
  }
  function getZeng(type) {
    let z = 0
    if (buffs['101']) z += 0.05 * buffs['101'].stacks
    if (has('102')) z += 0.15
    if (has('103')) z += 0.1
    if (has('F')) z += 0.1
    if (has('108')) z += 0.15 // buff:108（大橙武）：增伤+15%，全伤害生效
    if (type === 'danran' || type === 'shuilong') {
      if (has('104')) z += 0.2
      if (buffs['105']) z += 0.1 * buffs['105'].stacks
    }
    /* 门派四件套：六选四技能带来的伤害 增伤+5%（溟海/振翅类含附加/怒翼附加/逐波/定波/跃潮斩波含绝篇） */
    if (
      eq.eq6 &&
      (type === 'mings' ||
        type === 'zhubo' ||
        type === 'dingbo' ||
        type === 'nuyi' ||
        type === 'yuechao' ||
        type === 'yuechao2' ||
        type.startsWith('zhenchi'))
    )
      z += 0.05
    return z
  }
  /* 装备触发CD：腰(30s) / 手(10s) / 脚(10s) */
  const trigCD = { yao: 0, shou: 0, jiao: 0 }
  /* 固定伤害（不受任何影响，不触发怒翼/101/103/其他装备效果） */
  function addFixed(type, amt, note) {
    totalDmg += amt
    if (!dmgByType[type]) dmgByType[type] = { dmg: 0, cnt: 0 }
    dmgByType[type].dmg += amt
    dmgByType[type].cnt++
    pushEv(
      `期望固定伤害[${type}] ${note} → <span class="dmg">${Math.round(amt).toLocaleString()}</span>`,
    )
  }
  /* 装备 ③④⑤ 期望触发（仅真实伤害后结算，怒翼与固定伤害不触发）；critProb=本次伤害的实际会心率 */
  function eqTriggers(critProb) {
    if (eq.eq3 && T >= trigCD.yao) {
      trigCD.yao = T + 30
      gainBuff('yao', 8)
      pushEv(
        `<span class="bf">装备③触发（期望）：获得腰增益（6%×1%+14%×5% → 最终伤害提高+0.76%，8s），进入30s触发CD</span>`,
      )
    }
    if (eq.eq4 && T >= trigCD.shou) {
      trigCD.shou = T + 10
      addFixed('shou', 7695 * 0.1, '10%×7695（期望）')
      pushEv(`<span class="bf">装备④进入10s触发CD</span>`)
    }
    if (eq.eq5 && critProb > 0 && T >= trigCD.jiao) {
      trigCD.jiao = T + 10
      addFixed(
        'jiao',
        5130 * critProb,
        `本次伤害会心期望${(critProb * 100).toFixed(2)}%×5130（期望）`,
      )
      pushEv(`<span class="bf">装备⑤进入10s触发CD</span>`)
    }
  }
  /* 每次造成伤害的统一结算：106/107伤害前获取 → 装备期望触发 → 怒翼附加 → 101推进 → 振翅类刷新103 */
  function dealDamage(type, coeff, tigao = 0, wCoeff = 0) {
    /* buff:106（振翅伤害前）/ buff:107（水龙卷伤害前）：会心+15%、会效+15%，持续1s，伤害前刷新 */
    if (type.startsWith('zhenchi')) {
      if (!buffs['106']) {
        buffs['106'] = { until: T + 1 }
        pushEv(`<span class="bf">伤害前获得buff:106(1s,会心+15%/会效+15%)</span>`)
      } else buffs['106'].until = T + 1
    }
    if (type === 'shuilong') {
      if (!buffs['107']) {
        buffs['107'] = { until: T + 1 }
        pushEv(`<span class="bf">伤害前获得buff:107(1s,会心+15%/会效+15%)</span>`)
      } else buffs['107'].until = T + 1
    }
    const critAdd = (has('106') ? 0.15 : 0) + (has('107') ? 0.15 : 0) + (has('109') ? 0.05 : 0)
    const ceffAdd = (has('106') ? 0.15 : 0) + (has('107') ? 0.15 : 0) + (has('109') ? 0.08 : 0)
    const eCrit = critRate + critAdd // 本次伤害的实际会心（期望）
    const eCeff = critEff + ceffAdd // 本次伤害的实际会效（期望）
    const z = getZeng(type)
    /* 伤害级快照钩子：记录每次伤害真正发生时的 buff 层数，供还原循环 JSON 用 */
    if (globalThis.__dmgLog)
      globalThis.__dmgLog.push({
        t: +T.toFixed(4),
        type,
        buffs: Object.fromEntries(Object.entries(buffs).map(([k, v]) => [k, v.stacks || 1])),
      })
    const ws = wsBase + (has('F') ? 0.18 : 0)
    /* 武器伤害部分：武器伤害系数×武器伤害，与攻击力部分同乘区（最终伤害为二者相加） */
    const wPart =
      wCoeff > 0 ? wCoeff * wDmg * (1 + poEff) * (1 + ws) * (1 + z) * (1 + tigao) * (1 + nonxia) : 0
    const base =
      coeff * apEff * (1 + poEff) * (1 + ws) * (1 + z) * (1 + tigao) * (1 + nonxia) + wPart // ×(1+【非侠】)，攻击力+武器伤害相加
    const yao = has('yao') ? 0.0076 : 0 // 期望腰增益：最终伤害提高0.76%
    /* 防御乘区：破防与目标防御同一乘区（(1+破防)已在base内，此处乘(1−防御减免)） */
    const dmg = base * (1 - defRed) * (1 + eCrit * (eCeff - 1)) * (1 + yao) * (1 - tgtMit) // 防御减免 + 会心期望 + 最终伤害提高 - 目标受伤降低
    totalDmg += dmg
    if (!dmgByType[type]) dmgByType[type] = { dmg: 0, cnt: 0 }
    dmgByType[type].dmg += dmg
    dmgByType[type].cnt++
    /* 会心/会效/无双 增益明细（106/107各+15%会心会效；F +18%无双），均已在计算中，日志中显示来源 */
    const critSrc = [has('106') ? '106' : '', has('107') ? '107' : ''].filter(Boolean).join('/')
    const cd106 = (has('106') ? 0.15 : 0) + (has('107') ? 0.15 : 0)
    pushEv(
      `伤害[${type}] ${(coeff * 100).toFixed(2)}%系数 → <span class="dmg">${Math.round(dmg).toLocaleString()}</span>` +
        (cd106
          ? ` <span class="bf">会心+${Math.round(cd106 * 100)}%/会效+${Math.round(cd106 * 100)}%（buff:${critSrc}叠加）</span>`
          : '') +
        (has('109') ? ` <span class="bf">会心+5%/会效+8%（buff:109）</span>` : '') +
        (has('F') ? ` <span class="bf">无双+18%（buff:F）</span>` : '') +
        (eCrit > 0
          ? ` <span class="bf">会心期望×${(1 + eCrit * (eCeff - 1)).toFixed(4)}</span>`
          : '') +
        (yao ? ` <span class="bf">腰增益×1.0076</span>` : '') +
        (tgtMit ? ` <span class="bf">目标受伤-${Math.round(tgtMit * 100)}%</span>` : '') +
        (defRed > 0 ? ` <span class="bf">防御减免×${(1 - defRed).toFixed(4)}</span>` : '') +
        (wCoeff > 0
          ? ` <span class="bf">武器伤害×${wCoeff.toFixed(2)}（+${Math.round(wPart * (1 + eCrit * (eCeff - 1))).toLocaleString()}）</span>`
          : '') +
        (z ? ` <span class="bf">增伤+${Math.round(z * 100)}%</span>` : '') +
        (tigao ? ` <span class="bf">伤害提高+${Math.round(tigao * 100)}%</span>` : ''),
    )
    eqTriggers(eCrit)
    if (has('nuyi') && type !== 'nuyi') dealDamage('nuyi', 0.04)
    // buff:101（仅击水三千的伤害结算推进：主伤害与击水触发的怒翼附加均计）
    if (jishuiCast) {
      if (!buffs['101']) {
        buffs['101'] = { stacks: 1, until: T + 8 }
        pushEv(`<span class="bf">获得buff:101(1层,8s)</span>`)
      } else {
        const b = buffs['101']
        if (b.stacks === 1) {
          b.stacks = 2
          pushEv(`<span class="bf">buff:101 → 2层</span>`)
        }
        b.until = T + 8
      }
    }
    // 振翅类伤害 → buff:103
    if (type.startsWith('zhenchi')) {
      if (!has('103')) {
        buffs['103'] = { until: T + 1 }
        pushEv(`<span class="bf">获得buff:103(1s)</span>`)
      } else buffs['103'].until = T + 1
    }
    return dmg
  }
  function gainBuff(name, dur, stacksMax) {
    if (!buffs[name]) buffs[name] = { stacks: 1, until: T + dur }
    else {
      if (stacksMax) buffs[name].stacks = Math.min(stacksMax, buffs[name].stacks + 1)
      buffs[name].until = T + dur
    }
    if (name === 'C') buffs.C.nextTick = T + 0.5
    if (name === 'D') buffs.D.nextTick = T + 0.5
    pushEv(
      `<span class="bf">获得buff:${name}${stacksMax ? `(${buffs[name].stacks}层)` : ''} ${dur}s</span>`,
    )
  }
  function reduceCD(id, sec) {
    const s = byId[id]
    if (globalThis.__cdLog)
      globalThis.__cdLog.push({ t: +T.toFixed(3), id, sec, src: globalThis.__cdSrc || '?' })
    if (s.charge) {
      const arr = cdReady[id]
      /* 队列回能：当前正在回能的是最先完成的充能（min 就绪时刻），CD削减作用于它 */
      let idx = -1,
        min = Infinity
      arr.forEach((v, i) => {
        if (v > T && v < min) {
          min = v
          idx = i
        }
      })
      if (idx >= 0) {
        const nv = Math.max(T, arr[idx] - sec)
        arr[idx] = nv
        /* 队列联动：正在回能的充能被削减提前完成后，排队的那层随之提前开始回能（完成时刻=前层完成+10s） */
        arr.forEach((v, i) => {
          if (i !== idx && v > T && v > nv + s.cd) arr[i] = nv + s.cd
        })
        pushEv(`<span class="bf">${s.name}充能回能 -${sec}s</span>`)
      }
    } else if (cdReady[id] > T) {
      cdReady[id] -= sec
      pushEv(`<span class="bf">${s.name} CD -${sec}s</span>`)
    }
  }
  function readyTime(id) {
    const s = byId[id]
    return s.charge ? Math.min(...cdReady[id]) : cdReady[id]
  }
  function consumeReady(id, castT) {
    const s = byId[id]
    if (s.charge) {
      const arr = cdReady[id]
      /* 消耗最先就绪的一层充能；队列回能：同一时刻仅1层在回能，
         后消耗的充能需等先消耗的那层回能完成后才开始回能 */
      let idx = 0
      arr.forEach((v, i) => {
        if (v < arr[idx]) idx = i
      })
      const otherMin = Math.min(...arr.filter((_, i) => i !== idx))
      arr[idx] = Math.max(castT, otherMin) + s.cd
    } else cdReady[id] = castT + s.cd
  }
  /* C/D 跳伤推进：处理 (当前T, target] 内的 0.5s 周期伤害 */
  function advance(target) {
    let guard = 0
    while (guard++ < 100000) {
      let best = null
      if (buffs.C && buffs.C.nextTick <= target && buffs.C.nextTick <= buffs.C.until)
        best = { k: 'C', t: buffs.C.nextTick }
      if (buffs.D && buffs.D.nextTick <= target && buffs.D.nextTick <= buffs.D.until) {
        if (!best || buffs.D.nextTick < best.t) best = { k: 'D', t: buffs.D.nextTick }
      }
      if (!best) break
      T = best.t
      expire()
      if (best.k === 'C') {
        dealDamage('zhenchi_dot', 0.0716)
        buffs.C.nextTick = T + 0.5
      } else {
        dealDamage('shuilong', 0.0897)
        buffs.D.nextTick = T + 0.5
      }
    }
    T = Math.max(T, target)
    expire()
  }

  /* ---- 逐技能施放规则 ---- */
  function doCast(id, castT) {
    T = castT
    expire()
    const evStart = events.length
    const dmgStart = totalDmg
    const s = byId[id]
    let freeECast = false

    if (id === 'jishui') {
      const preCD = has('C') || has('D')
      const hadA = has('A'),
        hadB = has('B')
      const coeff = hadA ? 0.2509 : hadB ? 0.2745 : 0.2259
      jishuiCast = true
      dealDamage('jishui', coeff, 0, 1.0)
      jishuiCast = false
      if (hadA) {
        delete buffs.A
        gainBuff('B', 5)
        pushEv(`击水 A→B 循环`)
      } else if (hadB) {
        delete buffs.B
        pushEv(`击水 B消耗完毕，下次回到基础系数`)
      } else gainBuff('A', 5)
      if (preCD) {
        reduceCD('mings', 1)
        reduceCD('zhubo', 1)
        reduceCD('danran', 1)
      }
    } else if (id === 'mings') {
      const preC = has('C')
      const hadE = has('E')
      if (!has('102')) gainBuff('102', 10)
      else if (!has('E')) {
        buffs['102'].until = T + 10
        pushEv(`<span class="bf">buff:102 持续时间刷新为10s</span>`)
      }
      dealDamage('mings', hadE ? 0.3503 : 0.3399, hadE ? 0.4 : 0, 1.0)
      if (has('D')) gainBuff('105', 10, 3)
      if (preC) dealDamage('zhenchi_extra', 0.23)
      if (hadE) {
        delete buffs.E
        pushEv(`buff:E 已消耗：本次为免充能额外施放（不削减澹然CD）`)
      } else {
        reduceCD('danran', 1)
        gainBuff('E', 5)
      }
      freeECast = hadE
    } else if (id === 'zhubo') {
      const preC = has('C')
      dealDamage('zhubo', 0.3996, 0.8, 1.0)
      if (has('D')) gainBuff('105', 10, 3)
      if (preC) dealDamage('zhenchi_extra', 0.23)
      reduceCD('danran', 2)
      gainBuff('F', 6)
    } else if (id === 'zhenchi') {
      gainBuff('C', 8)
      reduceCD('danran', 2)
    } else if (id === 'yuyu') {
      gainBuff('nuyi', nuyiDur)
      reduceCD('danran', 4)
    } else if (id === 'danran') {
      const preC = has('C')
      if (preC) gainBuff('104', 10)
      dealDamage('danran', 0.5991, 0, 2.0)
      /* 澹然若海视为一次掌法：振翅图南(C)持续期间同样触发1次23%振翅附加 */
      if (preC) dealDamage('zhenchi_extra', 0.23)
      gainBuff('D', 10)
      if (eq.eq7) gainBuff('108', 30) // 大橙武：施展后获得buff:108（30s，增伤+15%）
      if (eq.eq8) gainBuff('109', 20) // 雪海散华：施展后获得buff:109（20s，会心+5%/会效+8%）
    } else if (id === 'dingbo') {
      /* 立即造成伤害（系数61.79%，武器伤害系数200%）→ 减澹然若海2sCD → 伤害后获F(6s)；
         自身充能CD不被任何效果额外降低（jishui preCD 等均不作用于定波砥澜） */
      dealDamage('dingbo', 0.6179, 0, 2.0)
      reduceCD('danran', 2)
      gainBuff('F', 6) // gainBuff 语义：已有F时 until=T+6，即刷新持续时间为6s
    } else if (id === 'yuechao') {
      /* 施展后立即同时造成两段伤害（不合并，分别结算）：跃潮斩波·悟 40.10% ＋ 跃潮·绝篇 34.27%
         → 减少澹然若海2sCD → 造成伤害后获F(6s:增伤10%+无双18%，已有F则刷新为6s) */
      dealDamage('yuechao', 0.401)
      dealDamage('yuechao2', 0.3427)
      reduceCD('danran', 2)
      gainBuff('F', 6)
    }
    const evEnd = events.length
    return { evStart, evEnd, dmgStart, freeECast }
  }

  /* ---- 主时间轴循环 ---- */
  let stepIdx = 0
  while (stepIdx < loopArr.length) {
    const id = loopArr[stepIdx]
    /* 注意：此处不做 expire()——buff 到期时刻的最后一跳（until == 下一advance目标前的跳伤）
       必须先由 advance() 结算，提前过期会把 C/D 的末次跳伤吞掉 */
    let castT
    if (id === 'mings' && buffs.E && buffs.E.until >= T) {
      castT = T // E 存在（时间感知判定）：免充能额外施放，立即可用（T 已含 GCD 间隔）
    } else {
      castT = Math.max(T, readyTime(id))
    }
    advance(castT)
    globalThis.__cdSrc = id
    const r = doCast(id, castT)
    if (!r.freeECast) consumeReady(id, castT)
    /* 大橙武：每次施展对阵招式 20% 概率使澹然若海 CD 减 1s，按期望折算为固定 -0.2s/次
       口径与页面模拟器完全一致（凌海诀_悟/simulator/main.ts: 橙武降CD概率 0.2、期望帧 16*0.2）
       仅当澹然仍在调息中才折算（溢出不浪费）；澹然若海自身不计入「对阵招式」 */
    if (eq.eq7 && id !== 'danran' && cdReady.danran > T + 1e-9) {
      globalThis.__cdSrc = 'cw'
      reduceCD('danran', 0.2)
      cdReady.danran = Math.max(T, Math.round(cdReady.danran * 100) / 100)
    }
    const stepDmg = totalDmg - r.dmgStart
    const dps = totalDmg / (castT + gcd)
    peakDps = Math.max(peakDps, dps)
    rows.push({
      i: stepIdx,
      id,
      castT,
      stepDmg,
      cum: totalDmg,
      dps,
      note:
        events
          .slice(r.evStart, r.evEnd)
          .filter((e) => !e.txt.startsWith('伤害'))
          .map((e) => e.txt.replace(/<[^>]+>/g, ''))
          .join('；') || '—',
    })
    T = castT + gcd
    stepIdx++
  }
  /* 截断规则：truncT（最大序列时间）给定且末端技能施展时刻 ≥ truncT 时，该技能为截断点技能，
     不计其 GCD → 整体施展耗时 = 末端技能施展时刻；C/D 跳伤统计截断口径同步用此时刻 */
  const lastRow = rows[rows.length - 1]
  if (truncT != null && lastRow && lastRow.castT >= truncT - 1e-9) T = lastRow.castT
  /* 尾部：仅结算不超过整体施展耗时（T = 末步施放 + GCD；截断时 = 末端技能施展时刻）的 C/D 跳伤，超出部分不计入统计 */
  advance(T)

  return {
    rows,
    events,
    totalDmg,
    dmgByType,
    totalTime: T,
    peakDps,
    cdReady,
    finalState: {
      T,
      buffs: JSON.parse(JSON.stringify(buffs)),
      cdReady: JSON.parse(JSON.stringify(cdReady)),
    },
  }
}
const GEN_PREFIX = [
  'zhenchi',
  'yuyu',
  'danran',
  'mings',
  'zhubo',
  // 击水在前、溟海在后：击水先把「击水增伤」叠上去（并削减溟海/逐波/澹然 CD），
  // 后面连续三发溟海都能吃到增伤，比原来的「溟海 → 击水」高 ~6k
  'jishui',
  'mings',
  'mings',
  'mings',
  'jishui',
  'jishui',
  'jishui',
  'zhubo',
  'zhenchi',
  'mings',
  'mings',
  'jishui',
  'jishui',
  'jishui',
  'mings',
  'zhubo',
  'mings',
  'jishui',
  'jishui',
  'jishui',
  'jishui',
  'jishui',
]
function genNext(st, gcd, lastId) {
  const T = st.T
  const act = (n) => st.buffs[n] && st.buffs[n].until >= T - 1e-9
  const rt = (id) => {
    const s = byId[id]
    return s.charge ? Math.min(...st.cdReady[id]) : st.cdReady[id]
  }
  const ready = (id) => rt(id) <= T + 1e-9
  const charges = st.cdReady.mings.filter((v) => v <= T + 1e-9).length
  /* ① 驭羽骋风（最高优先级）：好了就放，但绑定【振翅图南-驭羽骋风】——必须衔接在振翅图南之后释放，
     故仅当上一步为振翅图南且驭羽就绪时立即释放（就绪守卫保证GCD紧密衔接） */
  if (lastId === 'zhenchi' && ready('yuyu')) return 'yuyu'
  /* ② 振翅图南：就绪时若驭羽骋风CD剩余∈(GCD,3s)，延后至驭羽CD≤GCD时再放（使振翅后下一步恰可衔接驭羽）；
     延后期间由后续规则/击水填充，保持GCD紧密衔接 */
  if (ready('zhenchi')) {
    const yrem = rt('yuyu') - T
    if (!(yrem > gcd + 1e-9 && yrem < 3)) return 'zhenchi'
  }
  /* ③ 澹然若海：buff:C存在时直接释放；否则以【澹然若海-振翅图南-驭羽骋风】三连释放
     （三连预测与①②自洽：澹然后下一步振翅必然延后窗口外→可放，再下一步驭羽≤2GCD内就绪→①触发衔接） */
  if (ready('danran')) {
    if (act('C')) return 'danran'
    if (rt('zhenchi') <= T + gcd + 1e-9 && rt('yuyu') <= T + 2 * gcd + 1e-9) return 'danran'
  }
  /* ④ 逐波灵游就绪即放（振翅>澹然>逐波 的同时就绪优先级已由上方顺序体现） */
  if (ready('zhubo')) return 'zhubo'
  /* ⑤ 溟海御波：buff:C存在 / 充能2层 / buff:E存在（E可在无C时释放）；F优先由④中逐波先放体现
     就绪守卫：E存在时引擎允许立即免充能施放（视同就绪），否则需≥1层可用充能；
     不满足时本步不选溟海，落至⑥击水三千填充，保证GCD紧密衔接不断档；
     充能节奏约束：充能1层且（剩余充能时间−澹然CD剩余）>2*GCD 时，澹然施展前不施放溟海 */
  const drem = rt('danran') - T
  const mHold =
    charges === 1 && drem > 1e-9 && Math.max(...st.cdReady.mings) - T - drem > 2 * gcd + 1e-9
  if (!mHold && (act('C') || charges === 2 || act('E')) && (act('E') || charges >= 1))
    return 'mings'
  /* ⑥ 填充击水三千 */
  return 'jishui'
}
/* ---- 未携带驭羽骋风时的生成逻辑 ----
   ① 固定开头7步：定波砥澜-振翅图南-澹然若海-溟海御波-逐波灵游-溟海御波-击水三千
   ② 澹然若海只在buff:C存在时释放
   ① 振翅图南最高优先级：一旦就绪就释放（必须立即释放，不被任何技能抢占/延后）
   ② 澹然若海只在buff:C存在时释放
   ③ 优先级：振翅图南 > 澹然若海(受②约束) > 逐波灵游 > 定波砥澜，且 溟海御波 > 定波砥澜
   ④ 溟海御波只在buff:C存在或充能2层时释放（buff:E存在可在无C时释放），且优先在buff:F存在时释放
   ④' 定波砥澜：只在buff:C存在时、或充能2层时释放；
       且避开 buff:F 剩余时间 > GCD 的情形释放（减少无谓的F刷新；确定性引擎下该情形直接跳过）
   ⑤ 其余时间填充击水三千（保证GCD紧密衔接） */
const GEN_PREFIX2 = ['dingbo', 'zhenchi', 'danran', 'mings', 'zhubo', 'mings', 'jishui']
function genNextB(st, gcd) {
  const T = st.T
  const act = (n) => st.buffs[n] && st.buffs[n].until >= T - 1e-9
  const rt = (id) => {
    const s = byId[id]
    return s.charge ? Math.min(...st.cdReady[id]) : st.cdReady[id]
  }
  const ready = (id) => rt(id) <= T + 1e-9
  const charges = st.cdReady.mings.filter((v) => v <= T + 1e-9).length
  const dbCharges = st.cdReady.dingbo.filter((v) => v <= T + 1e-9).length
  const frem = act('F') ? st.buffs.F.until - T : 0 // buff:F 剩余时间
  const fBlock = frem > gcd + 1e-9 // F剩余>GCD：跳过定波，减少刷新浪费
  /* ① 振翅图南最高优先级：就绪即放 */
  if (ready('zhenchi')) return 'zhenchi'
  /* ② 澹然若海：C存在时释放 */
  if (ready('danran') && act('C')) return 'danran'
  /* ③ 逐波灵游 */
  if (ready('zhubo')) return 'zhubo'
  /* ④ 溟海御波（就绪守卫：E免充能或≥1层可用充能），优先级高于定波；
     充能节奏约束：充能1层且（剩余充能时间−澹然CD剩余）>2*GCD 时，澹然施展前不施放溟海 */
  const drem = rt('danran') - T
  const mHold =
    charges === 1 && drem > 1e-9 && Math.max(...st.cdReady.mings) - T - drem > 2 * gcd + 1e-9
  if (!mHold && (act('C') || charges === 2 || act('E')) && (act('E') || charges >= 1))
    return 'mings'
  /* ④' 定波砥澜：C存在或充能2层时释放（优先级低于振翅/澹然/逐波/溟海） */
  if (ready('dingbo') && (act('C') || dbCharges === 2) && !fBlock) return 'dingbo'
  /* ⑤ 击水三千填充 */
  return 'jishui'
}
/* ---- 携带跃潮斩波·悟（未携带驭羽骋风/定波砥澜）时的生成逻辑 ----
   ① 固定开头15步：跃潮斩波-振翅图南-澹然若海-溟海御波-逐波灵游-溟海御波-击水三千-溟海御波-溟海御波-击水三千-击水三千-击水三千-逐波灵游-跃潮斩波-振翅图南
   ② 跃潮斩波 绑定在 振翅图南 之前施展（【跃潮斩波-振翅图南】），振翅不会抢在跃潮之前
   ③ 澹然若海只在 buff:C 存在时释放
   ④ 逐波灵游 > 溟海御波（溟海需 buff:C 存在 / 充能2层 / buff:E 存在）
   ⑤ 其余时间填充击水三千（不含定波砥澜） */
const GEN_PREFIX3 = [
  'yuechao',
  'zhenchi',
  'danran',
  'mings',
  'zhubo',
  'mings',
  'jishui',
  'mings',
  'mings',
  'jishui',
  'jishui',
  'jishui',
  'zhubo',
  'yuechao',
  'zhenchi',
]
function genNextC(st, gcd, lastId) {
  const T = st.T
  const act = (n) => st.buffs[n] && st.buffs[n].until >= T - 1e-9
  const rt = (id) => {
    const s = byId[id]
    return s.charge ? Math.min(...st.cdReady[id]) : st.cdReady[id]
  }
  const ready = (id) => rt(id) <= T + 1e-9
  const charges = st.cdReady.mings.filter((v) => v <= T + 1e-9).length
  /* ① 上一步为跃潮斩波 → 立即振翅图南（补全【跃潮斩波-振翅图南】绑定） */
  if (lastId === 'yuechao' && ready('zhenchi')) return 'zhenchi'
  /* ② 跃潮与振翅同时就绪 → 先跃潮（跃潮固定在振翅前） */
  if (ready('yuechao') && ready('zhenchi')) return 'yuechao'
  /* ③ 振翅图南：就绪即放；若跃潮剩余CD∈(GCD,3s)则延后，待跃潮就绪后一起放（保证跃潮在振翅前） */
  if (ready('zhenchi')) {
    const yrem = rt('yuechao') - T
    if (!(yrem > gcd + 1e-9 && yrem < 3)) return 'zhenchi'
  }
  /* ④ 跃潮斩波：振翅剩余CD≤GCD（即将就绪）时先放跃潮 */
  if (ready('yuechao') && rt('zhenchi') - T <= gcd + 1e-9) return 'yuechao'
  /* ⑤ 澹然若海：buff:C 存在时释放 */
  if (ready('danran') && act('C')) return 'danran'
  /* ⑥ 逐波灵游就绪即放 */
  if (ready('zhubo')) return 'zhubo'
  /* ⑦ 溟海御波（就绪守卫：E免充能或≥1层可用充能；充能节奏约束同其他逻辑） */
  const drem = rt('danran') - T
  const mHold =
    charges === 1 && drem > 1e-9 && Math.max(...st.cdReady.mings) - T - drem > 2 * gcd + 1e-9
  if (!mHold && (act('C') || charges === 2 || act('E')) && (act('E') || charges >= 1))
    return 'mings'
  /* ⑧ 填充击水三千 */
  return 'jishui'
}
/* ---- 无缝衔接填充（三条生成路径通用）----
   若相邻两步之间存在等待时间（上一步 GCD 结束时刻 < 下一步施展时刻），
   则在该处插入｛击水三千·悟｝并重算，直到不存在等待（击水三千 无CD，逐跳填满 GCD）。 */
function fillGaps(seq, cfg) {
  const eps = 1e-6
  let guard = 0
  while (guard++ < 600) {
    const R = runEngine(seq, cfg)
    let at = -1
    for (let i = 0; i < R.rows.length - 1; i++) {
      if (R.rows[i + 1].castT > R.rows[i].castT + cfg.gcd + eps) {
        at = i
        break
      }
    }
    if (at < 0) return seq
    seq.splice(at + 1, 0, 'jishui')
  }
  return seq
}

export {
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
}
