import { DOT待生效数据类型, DOT运行数据类型, DotDTO } from '../type'
import 技能统一类 from './技能统一类'

/**
 * 通用 DOT 类
 * 无界端的振翅图南 / 水龙卷 都是「固定 0.5s 一跳、不吃加速」，
 * 因此在 skill.ts 里把 是否吃加速 写成 false，这里的频率就取原始帧数
 */
class 通用DOT类 extends 技能统一类 {
  DOT运行数据: DOT运行数据类型 = {
    待生效数据: [],
  }
  DOT名称 = ''

  constructor(模拟循环) {
    super(模拟循环)
  }

  获取当前DOT数据(DOT名称: string) {
    const DOT数据 = this.模拟循环.Buff和Dot数据?.[DOT名称] as DotDTO
    return DOT数据
  }

  更新DOT运行数据(新数据) {
    this.DOT运行数据 = {
      ...this.DOT运行数据,
      ...新数据,
    }
  }

  当前层数() {
    const 最后一跳 = this.DOT运行数据?.待生效数据?.[this.DOT运行数据?.待生效数据?.length - 1]
    return 最后一跳?.当前层数 || 0
  }

  结算并更新运行数据() {
    const 待生效数据 = this.DOT运行数据?.待生效数据 || []
    const 结算数组: DOT待生效数据类型[] = []
    const 未结算数组: DOT待生效数据类型[] = []
    const 当前时间 = this.模拟循环.当前时间 || 0
    待生效数据.forEach((数据) => {
      if ((数据.生效时间 || 0) <= 当前时间) {
        结算数组.push(数据)
      } else {
        未结算数组.push(数据)
      }
    })
    this.更新DOT运行数据({ 待生效数据: 未结算数组 })
    return 结算数组
  }

  /**
   * 施加/刷新 DOT
   * @param 最大作用次数 本次要排的跳数（默认取 DOT 数据里的最大作用次数）
   */
  更新待生效数据(当前层数: number, DOT数据: DotDTO, 最大作用次数?: number) {
    const 当前时间 = this.模拟循环.当前时间 || 0
    const 频率 = DOT数据.伤害频率
    const 总跳数 = 最大作用次数 || DOT数据.最大作用次数
    // 同一 DOT 重复施加：从当前时刻重新排满（原剩余跳数作废，等价于重新计时）
    const 待生效数据: DOT待生效数据类型[] = []
    for (let i = 0; i < 总跳数; i++) {
      待生效数据.push({
        当前层数,
        生效时间: 当前时间 + 频率 * (i + 1),
      })
    }
    this.更新DOT运行数据({ 待生效数据 })
  }

  清空DOT() {
    this.更新DOT运行数据({ 待生效数据: [] })
  }
}

export default 通用DOT类
