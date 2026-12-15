import type { 循环数据, 循环详情, 循环技能详情 } from '@/@types/循环'

/**
 * @name 循环数据清洗
 * @description 旧版本（澹然增伤作用域修正前）生成的循环详情，会把 buff:104「澹然增伤」、
 * buff:105「水龙卷增伤」写进振翅图南、怒翼附加、击水、溟海、逐波等技能的增益列表里，
 * 主界面直接按循环详情结算，就会凭空多出 20% / 10~30% 增伤。
 * 模拟器每次都是实时判定，所以只在「不进模拟器」的主界面暴露。
 *
 * 这里在读取循环（含本地存档的自定义循环）时按项目2引擎口径清洗一遍：
 * - 澹然增伤：只允许 澹然若海本体 与 水龙卷
 * - 水龙卷增伤·1~3层：只允许 水龙卷
 */

// 旧口径：不做作用域清洗（与模拟器口径保持一致）
const 专属增益作用技能: Record<string, string[]> = {}

const 清洗技能详情 = (技能: 循环技能详情): { 结果: 循环技能详情; 变更: number } => {
  const 增益列表 = 技能?.技能增益列表
  if (!增益列表?.length) return { 结果: 技能, 变更: 0 }
  let 变更 = 0
  const 新列表 = 增益列表
    .map((增益) => {
      const 名称串 = String(增益?.增益名称 || '')
      if (!名称串) return 增益
      const 保留 = 名称串.split(',').filter((名称) => {
        const 键 = 名称?.trim()
        if (!键) return false
        const 限定 = 专属增益作用技能[键]
        if (限定 && !限定.includes(技能?.技能名称)) {
          变更++
          return false
        }
        return true
      })
      if (保留.length === 名称串.split(',').filter(Boolean).length) return 增益
      if (!保留.length) return null
      return { ...增益, 增益名称: 保留.join(',') }
    })
    .filter(Boolean) as 循环技能详情['技能增益列表']
  if (!变更) return { 结果: 技能, 变更: 0 }
  return { 结果: { ...技能, 技能增益列表: 新列表 }, 变更 }
}

const 清洗循环详情 = (详情: 循环详情): { 结果: 循环详情; 变更: number } => {
  if (!详情?.技能详情?.length) return { 结果: 详情, 变更: 0 }
  let 变更 = 0
  const 技能详情 = 详情.技能详情.map((技能) => {
    const { 结果, 变更: c } = 清洗技能详情(技能)
    变更 += c
    return 结果
  })
  if (!变更) return { 结果: 详情, 变更: 0 }
  return { 结果: { ...详情, 技能详情 }, 变更 }
}

const 清洗缓存 = new WeakMap<object, 循环数据>()

/** 清洗单条循环，返回是否有变更 */
export const 清洗循环数据 = (循环: 循环数据): { 循环: 循环数据; 变更: number } => {
  if (!循环 || typeof 循环 !== 'object') return { 循环, 变更: 0 }
  const 命中 = 清洗缓存.get(循环)
  if (命中) return { 循环: 命中, 变更: 0 }
  if (!循环?.循环详情?.length) return { 循环, 变更: 0 }
  let 变更 = 0
  const 循环详情 = 循环.循环详情.map((详情) => {
    const { 结果, 变更: c } = 清洗循环详情(详情)
    变更 += c
    return 结果
  })
  if (!变更) {
    清洗缓存.set(循环, 循环)
    return { 循环, 变更: 0 }
  }
  const 新循环 = { ...循环, 循环详情 }
  清洗缓存.set(循环, 新循环)
  清洗缓存.set(新循环, 新循环)
  return { 循环: 新循环, 变更 }
}
