import type { 循环数据 } from '@/@types/循环'

/**
 * @name 凌海诀_悟 计算循环
 * 紫武风澹怒 / CW风澹怒循环2（橙武）两条默认循环。
 * - 循环详情：按 加速 5 档 × 延迟 5 档 分别采样（每档使用对应档位生成的最优序列）；
 * - 多挡位序列：保存 加速 5 段 × 延迟 5 档 共 25 条技能序列，供模拟器按当前设置自动载入。
 */
import 紫武风澹怒 from './紫武风澹怒.json'
import CW风澹怒循环2 from './CW风澹怒循环2.json'

const 计算循环: 循环数据[] = [紫武风澹怒, CW风澹怒循环2] as unknown as 循环数据[]

export default 计算循环
