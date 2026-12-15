import { 技能伤害结果列表类型 } from '@/@types/dps'

// 将一个技能从释放到释放结束的各阶段定义类型
export interface 技能类类型 {
  释放前?: () => void
  释放: () => void
  命中?: () => void
  造成伤害?: () => void
  造成伤害后?: () => void
  释放后?: () => void
}

export interface 技能类实例集合 {
  '击水三千·悟'?: any
  '溟海御波·悟'?: any
  '逐波灵游·悟'?: any
  '振翅图南·悟'?: any
  '驭羽骋风·悟'?: any
  '定波砥澜·悟'?: any
  '跃潮斩波·悟'?: any
  '澹然若海·悟'?: any
  特效腰坠?: any
  换行?: any
  振翅图南DOT?: any
  水龙卷DOT?: any
}

export interface 技能GCD组 {
  公共?: number
  [key: string]: number | undefined
}

export interface 技能运行数据类型 {
  待充能时间点: number[]
}

export interface DOT运行数据类型 {
  待生效数据: DOT待生效数据类型[]
}

export interface DOT列表 {
  [key: string]: DOT运行数据类型
}

export interface DOT待生效数据类型 {
  当前层数?: number
  生效时间?: number
  快照buff列表?: string[]
}

export interface 检查运行数据实例类型 {
  技能运行数据: 技能运行数据类型
  更新技能运行数据: (新数据: Partial<技能运行数据类型>) => void
}

// 循环模拟器type文件
/**
 * @name 循环基础技能
 */
export interface 循环基础技能数据类型 {
  /**
   * @name 技能名称
   */
  技能名称: string
  /**
   * @name 技能类型
   * 无界凌海的招式分类：阵眼（击水填充）/ 掌法 / 绝技 / 九霄 / 通用 / 其他
   */
  技能类型: '阵眼' | '掌法' | '绝技' | '九霄' | '通用' | '其他'
  /**
   * @name 技能释放后添加GCD(帧)
   */
  技能释放后添加GCD: number
  /**
   * 技能GCD组
   */
  技能GCD组?: '公共' | '自身'
  检测GCD组?: Array<'公共' | '自身'>
  触发GCD组?: Array<'公共' | '自身'>
  /**
   * 显示类型
   */
  显示类型?: '大橙武模拟' | '奇穴技能'
  /**
   * 依赖奇穴名
   */
  依赖奇穴名?: string
  /**
   * 最大充能层数
   */
  最大充能层数?: number
  /**
   * 技能CD(帧)
   */
  技能CD?: number
  /**
   * 创建循环不可选
   */
  创建循环不可选?: boolean
  /**
   * 图标
   */
  图标?: string
  /**
   * 技能原始名称
   */
  技能原始名称?: string
  /**
   * 说明
   */
  说明?: string
  /**
   * 额外信息
   */
  额外信息?: 额外信息类型
  释放依赖Buff?: string[]
  Buff存在不可释放?: string[]
  可中断倒读条最大跳数?: number
  最小GCD?: number
}

export interface 额外信息类型 {
  延迟?: number | 'GCD'
}

export interface 角色状态信息类型 {}

export interface Buff枚举 {
  [key: string]: BuffDTO | DotDTO
}

// Dot数据
export interface DotDTO extends BuffDTO {
  /**
   * 伤害频率
   * @单位 帧
   */
  伤害频率: number
  /**
   * 初次伤害频率
   * @单位 帧
   */
  初次频率?: number
  /**
   * 是否吃加速
   * 默认吃；无界的振翅图南 / 水龙卷固定 0.5s 一跳，写 false
   */
  是否吃加速?: boolean
  /**
   * 最大作用次数
   */
  最大作用次数: number
}

// buff数据
export interface BuffDTO {
  /**
   * 名称
   */
  名称: string
  /**
   * 最大层数
   */
  最大层数: number
  /**
   * 类型
   */
  类型: '自身' | '目标'
  /**
   * 最大持续时间
   * buff添加后的持续时间
   * 如果没有传入就是永久buff
   */
  最大持续时间?: number
  /**
   * 当前层数
   */
  当前层数?: number
  /**
   * 自然消失失去层数
   * 默认为最大层数
   */
  自然消失失去层数?: number
  /**
   * 刷新时间
   * 第一次添加或刷新持续时间的时间点
   */
  刷新时间?: number
  /**
   * 图标
   */
  图标?: string
  /**
   * 备注
   */
  备注?: string
}

// 用来显示的循环技能类型类型
export interface ShowCycleSingleSkill extends 循环基础技能数据类型, 技能释放记录数据 {
  /**
   * 计划释放时间
   */
  计划释放时间?: number
  /**
   * 实际释放时间
   */
  实际释放时间?: number
  /**
   * 开始读条时间
   */
  开始读条时间?: number
  /**
   * index
   */
  index?: number // 总技能序列索引
}

// 用来显示的循环类型
export interface ShowCycle {
  /**
   * 循环具体技能
   */
  循环: ShowCycleSingleSkill[]
  /**
   * 本轮总用时
   */
  本轮总用时: number
}

export interface 循环日志数据类型 {
  /**
   * 日志
   */
  日志: string
  /**
   * 战斗日志描述
   */
  战斗日志描述?: string
  /**
   * 造成伤害
   */
  造成伤害?: number
  /**
   * 造成总伤害
   */
  造成总伤害?: number
  /**
   * 秒伤
   */
  秒伤?: number
  /**
   * 日志类型
   */
  日志类型?: 日志类型
  /**
   * 日志时间
   */
  日志时间?: number
  /**
   * buff携带
   */
  buff列表?: string[]
  /**
   * 其他数据
   */
  其他数据?: {
    伤害次数?: number
    技能等级?: number
  }
}

export type 日志类型 =
  | '释放技能'
  | '自身buff变动'
  | '目标buff变动'
  | '造成伤害'
  | '技能释放结果'
  | '等CD'
  | '循环异常'

export interface 模拟信息类型 {
  角色状态信息: 角色状态信息类型
  当前自身buff列表: Buff枚举
  当前目标buff列表: Buff枚举
  当前时间: number
  循环执行结果: '成功' | '异常'
  循环异常信息: { 异常索引?: number; 异常信息?: any }
  技能释放记录: 技能释放记录数据[]
  当前各技能运行状态: { [key: string]: 技能运行数据类型 }
  当前DOT运行状态: { [key: string]: DOT运行数据类型 }
  当前GCD组: 技能GCD组
  技能基础数据: 循环基础技能数据类型[]
}

export interface 技能释放记录数据 {
  技能名称: string
  计划释放时间: number
  实际释放时间: number
  是否为读条技能: boolean
  开始读条时间?: number
  技能释放记录结果: 技能释放记录结果
  // 释放那一刻的状态快照，供状态栏随时间轴回放（hover 技能时显示当刻 buff）
  自身buff快照?: Buff枚举
  目标buff快照?: Buff枚举
  DOT快照?: DOT列表
  快照时间?: number
}

export interface 技能释放记录结果 {
  实际伤害技能?: string // 针对造成伤害的实际名称
  伤害段数?: number
  特殊标记?: number | string
  实际图标?: string
  重要buff列表?: string[] // 影响技能结果的重要buff列表
  底部标识?: boolean | number // 用于标识技能结果展示在底部
  背景容器?: boolean // 用于标识技能外层需要背景高亮
  右上角标记?: string // 卡片右上角小标（如「溟海1」「溟海2」）
  造成buff数据?: {
    buff名称: string
    buff开始时间: number
    buff结束时间: number
  }
}

export interface 模拟DPS结果 {
  dps: number
  total: number
  战斗时间: number
  技能列表: 技能伤害结果列表类型[]
}

export interface 待生效事件 {
  事件时间: number
  事件名称: string
  事件备注?: any
}

export type { 技能伤害结果列表类型 }
