// 当前角色状态栏，只用来展示
import React from 'react'
import { 当前计算结果类型 } from '@/@types/输出'
import { 循环日志数据类型, ShowCycleSingleSkill, 模拟信息类型 } from '../../simulator/type'
import { 状态栏快照数据 } from '../../../../context'

import Buff from './buff'
import DpsRes from './dpsRes'
import './index.css'

interface StatusBarProps {
  模拟信息: 模拟信息类型
  完整循环: ShowCycleSingleSkill[]
  日志信息: 循环日志数据类型[]
  模拟DPS结果: 当前计算结果类型
  模拟函数: (e: any) => void
  战斗曲线面板展示?: boolean
  切换战斗曲线面板?: (open?: boolean) => void
  hover快照?: 状态栏快照数据 | null
}

function StatusBar(props: StatusBarProps) {
  const {
    模拟信息,
    日志信息,
    模拟DPS结果,
    模拟函数,
    战斗曲线面板展示,
    切换战斗曲线面板,
    hover快照,
  } = props

  // hover 技能卡片时显示那一刻的状态快照；离开后回落到整场结束快照
  const 自身buff列表 = hover快照 ? hover快照.自身buff列表 : 模拟信息?.当前自身buff列表
  const 目标buff列表 = hover快照 ? hover快照.目标buff列表 : 模拟信息?.当前目标buff列表
  const DOT列表 = hover快照 ? hover快照.DOT列表 : 模拟信息?.当前DOT运行状态
  const 当前时间点 = hover快照 ? hover快照.当前时间点 : 模拟信息?.当前时间

  return (
    <div className={'cycle-status-bar'}>
      <Buff title='自身Buff' buff列表={自身buff列表} 当前时间点={当前时间点} />
      <Buff title='目标Buff' buff列表={目标buff列表} 当前时间点={当前时间点} DOT列表={DOT列表} />
      <DpsRes
        模拟信息={模拟信息}
        日志信息={日志信息}
        模拟DPS结果={模拟DPS结果}
        模拟函数={模拟函数}
        战斗曲线面板展示={战斗曲线面板展示}
        切换战斗曲线面板={切换战斗曲线面板}
      />
    </div>
  )
}

export default StatusBar
