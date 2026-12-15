import { 获取实际技能数据 } from '../../../通用/通用函数'
import { 循环基础技能数据类型, 技能释放记录结果 } from '../type'

class 技能统一类 {
  模拟循环: any = {}
  本次释放记录: 技能释放记录结果 = {}
  本次释放延迟: number | 'GCD' = 0

  constructor(模拟循环) {
    this.模拟循环 = 模拟循环
  }

  获取实际GCD(当前技能?: 循环基础技能数据类型) {
    if (!当前技能) {
      return 0
    }
    const 应校验GCD组: string[] = 当前技能?.检测GCD组 || []
    let 最大GCD = 0
    应校验GCD组.forEach((GCD组) => {
      const 实际GCD = this.模拟循环.GCD组?.[GCD组] || 0
      if (实际GCD > 最大GCD) {
        最大GCD = 实际GCD
      }
    })
    return 最大GCD
  }

  检查GCD(索引, 当前技能?: 循环基础技能数据类型) {
    const 后一个技能 = this.模拟循环?.测试循环?.[索引 + 1]
    let GCD = this.获取实际GCD(当前技能)
    let 等待GCD = 0
    if (this.本次释放延迟) {
      if (this.本次释放延迟 === 'GCD' && 后一个技能) {
        const 下一个技能实际数据: any = 获取实际技能数据(后一个技能)
        const 下一个技能 = this?.模拟循环?.技能基础数据?.find(
          (item) => item?.技能名称 === 下一个技能实际数据?.实际技能名称,
        )
        if (下一个技能 && (下一个技能?.检测GCD组 || 下一个技能?.技能GCD组)) {
          const 技能实例 = this?.模拟循环?.技能类实例集合?.[下一个技能?.技能名称]
          const 后一个技能GCD = this.模拟循环?.检查GCD?.(下一个技能, 技能实例, 索引 + 1) || 0
          等待GCD = 后一个技能GCD
        }
      } else if (typeof this.本次释放延迟 === 'number') {
        等待GCD = Number(this.本次释放延迟)
      }
      if (等待GCD) {
        GCD = Math.max(等待GCD, GCD)
      }
    }
    this.本次释放延迟 = 0
    return GCD
  }

  统一初始化(额外信息) {
    if (额外信息?.延迟) {
      this.本次释放延迟 = 额外信息?.延迟
    }
    this.本次释放记录 = {}
  }

  触发伤害行为(
    伤害名称,
    伤害次数 = 1,
    额外增益列表: string[] = [],
    触发伤害时间: number | undefined = undefined,
    DOT伤害 = false,
    技能等级 = 1,
  ) {
    this.模拟循环.技能造成伤害?.(伤害名称, 伤害次数, 额外增益列表, 触发伤害时间, DOT伤害, 技能等级)
  }

  获取技能释放记录结果() {
    return {
      ...this.本次释放记录,
      背景容器: this.判断是否处于振翅覆盖(),
    }
  }

  /**
   * 释放这一刻是否仍处于振翅图南领域（buff C）覆盖内。
   * 判定必须用「刷新时间 + 领域持续时间」按时间算，不能只看 buff 是否还在列表：
   * DOT 标记由运行数据驱动，过期后不一定会被即时清理；
   * 时机也必须用「已推进到的实际释放时间」，不能提前到技能释放前判断。
   */
  判断是否处于振翅覆盖() {
    const c = this.模拟循环?.当前自身buff列表?.['振翅图南DOT']
    if (!c?.当前层数) return false
    const 开始时间 = c.刷新时间 || 0
    const 结束时间 = 开始时间 + (c.最大持续时间 || 0)
    const 当前 = this.模拟循环?.当前时间 || 0
    // 领域严格持续 8s：[刷新, 刷新+持续)，结束时刻即不再覆盖
    return 当前 >= 开始时间 && 当前 < 结束时间
  }

  获取当前重要buff列表(技能依赖自身buff列表: string[] = []) {
    const 重要buff列表: string[] = []
    ;[...new Set(技能依赖自身buff列表)].forEach((buff) => {
      if (this.模拟循环.当前自身buff列表?.[buff]?.当前层数) {
        重要buff列表.push(buff)
      }
    })
    return 重要buff列表
  }

  // 判断某个 buff 当前是否存在（层数 > 0）
  // 振翅图南DOT / 水龙卷DOT 是「领域/持续伤害」标记：触发伤害与附加伤害严格按技能持续时间，
  // 必须在 [刷新时间, 刷新时间+最大持续时间) 窗口内才算存在；DOT 层数要等全部跳完才清，
  // 只看层数会让领域结束后的首个技能误享振翅附加/水龙卷增伤（多 0.5s 一跳）。
  // 注意：双会 BUFF（振翅/水龙卷会心会效）是伤害前刷新 1s、延迟消失，走增益列表判定，不受此处影响。
  存在buff(名称: string) {
    const buff = this.模拟循环?.当前自身buff列表?.[名称]
    if (!buff?.当前层数) return false
    if (名称 === '振翅图南DOT' || 名称 === '水龙卷DOT') {
      const 开始时间 = buff.刷新时间 || 0
      const 结束时间 = 开始时间 + (buff.最大持续时间 || 0)
      const 当前 = this.模拟循环?.当前时间 || 0
      return 当前 >= 开始时间 && 当前 < 结束时间
    }
    return true
  }

  // 读取 buff 的剩余持续时间（帧）
  buff剩余时间(名称: string) {
    const buff = this.模拟循环?.当前自身buff列表?.[名称]
    if (!buff?.当前层数) return 0
    const 消失时间 = (buff.刷新时间 || 0) + (buff.最大持续时间 || 0)
    return Math.max(0, 消失时间 - (this.模拟循环?.当前时间 || 0))
  }
}

export default 技能统一类
