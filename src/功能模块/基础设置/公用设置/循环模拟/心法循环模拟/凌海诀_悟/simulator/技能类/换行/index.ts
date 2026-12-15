import 技能统一类 from '../../通用类/技能统一类'

// 换行：仅用于循环展示分行，不产生任何效果
class 换行 extends 技能统一类 {
  constructor(模拟循环) {
    super(模拟循环)
  }

  释放后() {
    this.本次释放记录 = {}
  }
}

export default 换行
