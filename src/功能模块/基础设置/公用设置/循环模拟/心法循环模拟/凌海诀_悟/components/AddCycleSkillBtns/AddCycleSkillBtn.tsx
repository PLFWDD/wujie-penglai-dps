import React, { useMemo } from 'react'
import { 循环基础技能数据类型, 技能GCD组, 模拟信息类型 } from '../../simulator/type'
import { 每秒郭氏帧 } from '@/数据/常量'
import { ERROR_ACTION } from '../../simulator/utils'
import { 互斥技能组, 互斥技能提示 } from '../../constant'
import CommonAddCycleSkillBtn from '../../../通用/通用组件/循环技能添加按钮'

interface AddCycleSkillBtnProps {
  技能: 循环基础技能数据类型
  完整循环: 循环基础技能数据类型[]
  onClick?: any
  className?: string
  模拟信息: 模拟信息类型
  style?: any
  插入技能?: boolean // 插入技能时不禁用技能
}

interface 异常信息数据 {
  是否禁用?: boolean
  角标数字?: number
  异常描述?: string
}

// 添加循环技能按钮组件
const AddCycleSkillBtn: React.FC<AddCycleSkillBtnProps> = (props) => {
  // className 不解构，随 ...rest 透传给共享按钮（技能栏宽度样式依赖该类）
  // 完整循环解构出来用于互斥判断，随后显式透传（共享按钮 props 要求该字段）
  const { 技能, 模拟信息, 完整循环, onClick: propsClick, 插入技能, ...rest } = props

  const 释放等待CD = 计算可以释放时技能CD(模拟信息, 技能)
  const 技能当前层数 = 计算技能当前层数(模拟信息, 技能)

  const 异常信息: 异常信息数据 = useMemo(() => {
    // 互斥技能：驭羽/定波/跃潮三选一。完整循环里已有同组其他技能时禁用当前按钮
    if (互斥技能组.includes(技能?.技能名称)) {
      const 循环技能列表 = (完整循环 || []).map((item: any) => {
        const 名称 = item?.技能名称 || ''
        // 兼容带额外信息分隔符(%)的名称
        return 名称.split('%')[0]
      })
      const 同组已有 = 互斥技能组.filter(
        (名称) => 名称 !== 技能?.技能名称 && 循环技能列表.includes(名称),
      )
      if (同组已有.length) {
        return {
          是否禁用: true,
          异常描述: `${互斥技能提示}（循环中已有：${同组已有.join('、')}）`,
        }
      }
    }
    if (释放等待CD > 0 && 技能?.最大充能层数 && 技能?.最大充能层数 > 1) {
      return {
        角标数字: 释放等待CD,
        异常描述: `当前技能处于充能中，剩余${释放等待CD}秒`,
      }
    } else if (释放等待CD > 0) {
      return {
        角标数字: 释放等待CD,
        异常描述: `当前技能处于冷却中，剩余${释放等待CD}秒`,
      }
    }
    return {}
  }, [释放等待CD, 技能, 完整循环])

  const onClick = (额外信息) => {
    if (异常信息?.是否禁用) {
      return
    }
    propsClick?.({
      ...技能,
      额外信息: {
        ...技能.额外信息,
        ...额外信息,
      },
    })
  }

  const 技能图标 = useMemo(() => {
    return 技能?.图标
  }, [技能])

  return (
    <CommonAddCycleSkillBtn
      {...rest}
      完整循环={完整循环}
      模拟信息={模拟信息 as any}
      技能={{ ...技能, 图标: 技能图标 }}
      技能当前层数={技能当前层数}
      onClick={onClick}
      异常信息={异常信息}
    />
  )
}

export default AddCycleSkillBtn

const 计算可以释放时技能CD = (模拟信息: 模拟信息类型, 技能: 循环基础技能数据类型) => {
  const 技能运行状态 = 模拟信息?.当前各技能运行状态?.[技能?.技能名称]
  const 待充能时间点 = 技能运行状态?.待充能时间点

  if (待充能时间点?.length) {
    const GCD = 检查GCD(技能, 模拟信息.当前GCD组)
    // 当前技能可以释放时间当前时间（为上一个技能释放结束时间）加上本技能释放前结算GCD
    const 可以释放时间 = (模拟信息?.当前时间 || 0) + (GCD || 0)
    const 下次预估释放时间 = 待充能时间点?.[0]
    if (下次预估释放时间 > 可以释放时间) {
      const 技能CD = 下次预估释放时间 - 可以释放时间
      // 把帧转成秒，保留两位小数
      const 剩余秒 = Math.round((技能CD / 每秒郭氏帧) * 100) / 100
      return 剩余秒
    } else {
      return 0
    }
  } else {
    return 0
  }
}

const 计算技能当前层数 = (模拟信息: 模拟信息类型, 技能: 循环基础技能数据类型) => {
  const 技能运行状态 = 模拟信息?.当前各技能运行状态?.[技能?.技能名称]
  return (技能?.最大充能层数 || 1) - (技能运行状态?.待充能时间点?.length || 0)
}

const 检查GCD = (技能: 循环基础技能数据类型, GCD组: 技能GCD组) => {
  const 校验GCD组: string[] = 技能.检测GCD组 || []
  let 最大GCD = 0
  校验GCD组.forEach((组名) => {
    const 待校验组 = 组名 === '自身' ? 技能?.技能名称 : 组名
    const GCD = GCD组?.[待校验组] || 0
    if (GCD > 最大GCD) 最大GCD = GCD
  })
  return 最大GCD
}
