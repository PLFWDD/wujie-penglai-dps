import type { 循环数据 } from '@/@types/循环'

/**
 * @name 凌海诀_悟 计算循环
 * 只保留两条手动循环：紫武风澹怒 / CW风澹怒循环2（橙武）。
 * 循环详情由计算器自身模拟器按「加速 5 档 × 延迟 5 档」逐次推演生成。
 */
import 紫武风澹怒 from './紫武风澹怒.json'
import CW风澹怒循环2 from './CW风澹怒循环2.json'

const 计算循环: 循环数据[] = [紫武风澹怒, CW风澹怒循环2] as unknown as 循环数据[]

export default 计算循环
