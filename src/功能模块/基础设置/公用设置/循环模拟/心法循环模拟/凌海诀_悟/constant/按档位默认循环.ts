import 计算循环 from '@/心法模块/心法/凌海诀_悟/计算循环'

/**
 * 凌海诀·悟 默认循环按档位匹配
 * 不同加速/延迟的实际 GCD（加速帧 + 延迟帧）不同，写死一条序列会错位
 * （振翅领域内的击水减不到 CD），所以默认循环按 加速 5 段 × 延迟 5 档 分别生成，
 * 这里负责根据当前模拟器设置取对应的一条。
 */

/** 加速值 → 加速段位 0~4（凌海诀·悟分界：10 / 682 / 1452 / 2340） */
export const 默认循环加速段 = (加速值: number) => {
  const 值 = Number(加速值) || 0
  return Math.min(4, Math.max(0, [10, 682, 1452, 2340].filter((分界) => 值 >= 分界).length))
}

/** 延迟（0~4 帧）→ 延迟档 0~4 */
export const 默认循环延迟档 = (延迟: number) =>
  Math.min(4, Math.max(0, Math.round(Number(延迟) || 0)))

/** 多挡位序列的键名，与 计算循环 JSON 的 多挡位序列 一致 */
export const 默认循环键 = (加速值: number, 延迟: number) =>
  `加速${默认循环加速段(加速值)}段_延迟${默认循环延迟档(延迟)}`

/** 按当前武器 / 加速值 / 延迟取对应档位的默认技能序列（技能名称数组） */
export const 取默认循环名称 = (
  大橙武: boolean,
  加速值: number,
  延迟: number,
): string[] | undefined => {
  const 标记 = 大橙武 ? '橙武' : '紫武'
  const 循环 = (计算循环 as any[])?.find((item) => (item?.武器类型 || item?.标记) === 标记)
  const 序列 = 循环?.多挡位序列?.[默认循环键(加速值, 延迟)]
  return Array.isArray(序列) ? (序列 as string[]) : undefined
}

/** 当前选中的默认循环是否为橙武循环（自定义循环返回 undefined） */
export const 当前循环橙武类型 = (循环名称?: string): boolean | undefined => {
  if (!循环名称) return undefined
  const 循环 = (计算循环 as any[])?.find(
    (item) => item?.名称 === 循环名称 || item?.标题 === 循环名称,
  )
  if (!循环) return undefined
  return (循环?.武器类型 || 循环?.标记) === '橙武'
}

/** 当前循环序列是否仍是某一条内置默认循环（用于判断要不要随加速/延迟自动切换） */
export const 是否默认循环序列 = (技能名称列表: string[]) => {
  if (!技能名称列表?.length) return false
  const 串 = 技能名称列表.join('\u0001')
  return (计算循环 as any[])?.some((循环) =>
    Object.values(循环?.多挡位序列 || {}).some((序列: any) => {
      return Array.isArray(序列) && 序列.join('\u0001') === 串
    }),
  )
}
