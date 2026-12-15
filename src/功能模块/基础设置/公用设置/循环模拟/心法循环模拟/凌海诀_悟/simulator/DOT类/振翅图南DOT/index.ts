import 通用DOT类 from '../../通用类/通用DOT类'

/**
 * 振翅图南（buff:C）
 * 8 秒领域，每 0.5 秒一跳，共 16 跳；固定跳速、不吃加速
 * 重复施加时从当前时刻重新排满 16 跳（等同刷新）
 */
class 振翅图南DOT extends 通用DOT类 {
  constructor(模拟循环) {
    super(模拟循环)
    this.DOT名称 = '振翅图南DOT'
  }

  施加振翅图南() {
    const DOT数据 = this.获取当前DOT数据('振翅图南DOT')
    this.更新待生效数据(1, DOT数据)
    this.模拟循环.添加buff?.({ 名称: '振翅图南DOT', 对象: '自身', 新增层数: 1 })
  }

  结算振翅图南伤害() {
    const 结算数组 = this.结算并更新运行数据()
    结算数组.forEach((数据) => {
      this.触发伤害行为('振翅图南·悟', 1, [], 数据.生效时间, true)
    })
  }
}

export default 振翅图南DOT
export const 振翅图南DOT类型 = typeof 振翅图南DOT
