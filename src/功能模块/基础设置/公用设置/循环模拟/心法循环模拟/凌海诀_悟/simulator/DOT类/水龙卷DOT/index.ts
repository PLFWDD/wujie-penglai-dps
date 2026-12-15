import 通用DOT类 from '../../通用类/通用DOT类'

/**
 * 水龙卷（buff:D）
 * 10 秒，每 0.5 秒一跳，共 20 跳；固定跳速、不吃加速
 * 重复施加时从当前时刻重新排满 20 跳
 */
class 水龙卷DOT extends 通用DOT类 {
  constructor(模拟循环) {
    super(模拟循环)
    this.DOT名称 = '水龙卷DOT'
  }

  施加水龙卷() {
    const DOT数据 = this.获取当前DOT数据('水龙卷DOT')
    this.更新待生效数据(1, DOT数据)
    this.模拟循环.添加buff?.({ 名称: '水龙卷DOT', 对象: '自身', 新增层数: 1 })
  }

  结算水龙卷伤害() {
    const 结算数组 = this.结算并更新运行数据()
    结算数组.forEach((数据) => {
      this.触发伤害行为('水龙卷', 1, [], 数据.生效时间, true)
    })
  }
}

export default 水龙卷DOT
export const 水龙卷DOT类型 = typeof 水龙卷DOT
