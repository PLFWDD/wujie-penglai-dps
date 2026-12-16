// 循环模拟器
import React, { useContext, useEffect, useMemo, useState } from 'react'
import { Modal, message } from 'antd'

import { useAppDispatch, useAppSelector } from '@/hooks'
import { 秒伤计算 } from '@/计算模块/计算函数'
import { 每秒郭氏帧 } from '@/数据/常量'

import 循环模拟技能基础数据, { 原始Buff数据 } from './constant/skill'
import { 互斥技能组, 互斥技能提示 } from './constant'

import { getDpsCycle } from './utils'
import {
  循环日志数据类型,
  循环基础技能数据类型,
  ShowCycleSingleSkill,
  模拟信息类型,
} from './simulator/type'
import 保存自定义循环弹窗 from '../通用/通用组件/保存自定义循环弹窗'
import 循环技能容器组件 from '../通用/通用组件/循环技能容器组件'
import 心法配置 from '../通用/通用组件/心法配置'
import DelaySettingModal from '../通用/通用组件/技能延迟弹窗'
import 宏入口 from '../通用/宏解释/界面/入口'
import 模拟器头部组件 from '../通用/通用组件/模拟器头部组件'
import 奇穴设置组件 from '../通用/通用组件/奇穴设置组件'
import { 生成实际技能序列, 获取实际技能数据 } from '../通用/通用函数'

import 模拟循环 from './simulator/index'

import 心法特殊配置 from './components/心法特殊配置'
import StatusBar from './components/StatusBar'
import AddCycleSkillBtns from './components/AddCycleSkillBtns'
import 快速导入默认循环 from './constant/快速导入默认循环'
import {
  取默认循环名称,
  是否默认循环序列,
  当前循环橙武类型,
  默认循环键,
} from './constant/按档位默认循环'
import AddCycleSkillModal from './components/AddCycleSkillModal'
import { 技能伤害详情类型 } from '../../typs'
import './index.css'
import CycleSimulatorContext, { 状态栏快照联动Context, 状态栏快照数据 } from '../../context'
import { 根据奇穴秘籍修改buff数据 } from './utils'
import { 战斗曲线面板 } from '../通用/通用组件/战斗曲线弹窗'
import { use战斗曲线 } from '../通用/通用组件/战斗曲线弹窗/use战斗曲线'
import { 监听增益类型 } from '../通用/通用组件/战斗曲线弹窗/增益泳道'

// 心法监听增益：爆发 buff 作为泳道展示在战斗曲线上
const 监听增益列表: 监听增益类型[] = [
  { 名称: '怒翼', 颜色: '#e8590c' },
  { 名称: '澹然增伤', 颜色: '#2f9e44' },
  { 名称: '大橙武增伤', 颜色: '#4159b4' },
].map((item) => ({
  ...item,
  图标: 原始Buff数据?.[item.名称]?.图标,
}))

function CycleSimulator() {
  const {
    日志信息,
    更新日志信息,
    模拟DPS结果,
    更新模拟DPS结果,
    模拟器弹窗展示,
    更新模拟器弹窗展示,
    cycle,
    setCycle,
    大橙武模拟: 装备大橙武模拟,
    加速值,
    更新加速值,
    网络延迟,
    更新网络延迟,
    启用团队增益快照,
    更新启用团队增益快照,
    秘籍信息,
    奇穴信息,
    更新奇穴信息,
    奇穴弹窗展示,
    更新奇穴弹窗展示,
    自定义循环保存弹窗,
    设置自定义循环保存弹窗,
    添加技能弹窗显示,
    更新添加技能弹窗显示,
    添加设置,
    更新添加设置,
    起手Buff配置,
    增益启用,
    当前副本事件实例列表,
  } = useContext(CycleSimulatorContext)

  const [模拟信息, 更新模拟信息] = useState<模拟信息类型>({
    角色状态信息: {},
    当前时间: 0,
    当前自身buff列表: {},
    当前目标buff列表: {},
    循环执行结果: '成功',
    循环异常信息: {},
    技能基础数据: [...循环模拟技能基础数据],
    技能释放记录: [],
    当前各技能运行状态: {},
    当前DOT运行状态: {},
    当前GCD组: {},
  })

  // hover 技能卡片时回放那一刻的状态快照
  const [hover快照, 设置hover快照] = useState<状态栏快照数据 | null>(null)
  // 振翅图南覆盖标蓝开关
  const [显示振翅覆盖, 更新显示振翅覆盖] = useState<boolean>(false)

  const [橙武降CD方式, 更新橙武降CD方式] = useState<'概率' | '期望'>('期望')
  const [周期性忽略延迟, 更新周期性忽略延迟] = useState<number>(0)
  const [延迟弹窗设置, 设置延迟弹窗设置] = useState<{
    open: boolean
    index?: number
    默认值?: number | 'GCD'
  }>({
    open: false,
  })

  const 团队增益轴 = useAppSelector((state) => state?.data?.团队增益轴)
  const 副本事件实例列表 = 当前副本事件实例列表

  // 大橙武口径跟随「主页面当前选中的计算循环」：主页面选了紫武循环时，
  // 对应的循环详情是按紫武（无大橙武）采样的，模拟器也要用紫武口径才能和前端 DPS 一致；
  // 自定义循环 / 无选中时回退到装备判定。
  const 当前计算循环名称 = useAppSelector((state) => state?.data?.当前计算循环名称)
  const 循环橙武标记 = 当前循环橙武类型(当前计算循环名称)
  const 大橙武模拟 = 循环橙武标记 ?? 装备大橙武模拟
  const 自定义循环列表 = useAppSelector((state) => state?.data?.自定义循环列表)
  const 当前自定义循环序列 = React.useMemo(() => {
    const 当前循环 = (自定义循环列表 || []).find((item) => item?.名称 === 当前计算循环名称)
    return 当前循环?.技能序列?.length ? 当前循环.技能序列 : undefined
  }, [自定义循环列表, 当前计算循环名称])
  const 取打开时的目标序列 = () =>
    当前自定义循环序列 || 取默认循环名称(大橙武模拟, 加速值, 网络延迟)

  // 按 武器 / 加速 / 延迟 自动载入匹配的默认循环：
  // - 打开模拟器时若循环为空，载入主页面当前循环对应的序列（自定义循环用自身序列，默认循环按档位取）；
  // - 当前循环仍是内置默认循环（未被手动改动）时，切换加速值/延迟会自动换成对应档位的默认循环。
  const 默认循环已初始化 = React.useRef(false)
  const 当前循环名称序列 = React.useRef<string[]>([])
  当前循环名称序列.current = 生成实际技能序列(cycle || [])
  const 转默认技能数据 = (名称列表: string[]) =>
    名称列表
      .map((项目) => {
        const { 实际技能名称, 额外信息 } = 获取实际技能数据(项目)
        const 技能信息 = 循环模拟技能基础数据?.find((a) => a?.技能名称 === 实际技能名称)
        if (!技能信息) return undefined
        return 额外信息 ? { ...技能信息, 额外信息 } : 技能信息
      })
      .filter(Boolean) as 循环基础技能数据类型[]

  useEffect(() => {
    if (!模拟器弹窗展示) {
      默认循环已初始化.current = false
      return
    }
    if (默认循环已初始化.current) return
    默认循环已初始化.current = true
    if (当前循环名称序列.current.length) return
    const 目标名称 = 取打开时的目标序列()
    if (!目标名称?.length) return
    const 技能数据 = 转默认技能数据(目标名称)
    if (技能数据.length) setCycle(技能数据)
  }, [模拟器弹窗展示])

  useEffect(() => {
    if (!模拟器弹窗展示) return
    const 当前 = 当前循环名称序列.current
    if (!当前.length || !是否默认循环序列(当前)) return
    const 目标名称 = 取默认循环名称(大橙武模拟, 加速值, 网络延迟)
    if (!目标名称?.length || 当前.join('\u0001') === 目标名称.join('\u0001')) return
    const 技能数据 = 转默认技能数据(目标名称)
    if (技能数据.length) setCycle(技能数据)
  }, [加速值, 网络延迟, 大橙武模拟])

  const dispatch = useAppDispatch()

  useEffect(() => {
    if (模拟器弹窗展示) {
      simulator({})
    }
  }, [
    模拟器弹窗展示,
    增益启用,
    cycle,
    网络延迟,
    秘籍信息,
    启用团队增益快照,
    加速值,
    橙武降CD方式,
    周期性忽略延迟,
    奇穴信息,
    团队增益轴,
    副本事件实例列表,
    起手Buff配置,
  ])

  const simulator = (props?) => {
    const {
      传入加速 = 加速值,
      传入延迟 = 网络延迟,
      更新展示 = true,
      奇穴,
      实时计算 = false,
      试算序列,
    } = props
    // 本地采样用：可临时强制橙武/紫武口径（正常使用走配装判定）
    const 橙武模拟口径 = (window as any)?.__LJH_FORCE_CW ?? 大橙武模拟
    const res = 模拟循环({
      测试循环: 试算序列 || 生成实际技能序列(cycle),
      加速值: 传入加速 !== undefined ? 传入加速 : 加速值,
      网络延迟: 传入延迟 !== undefined ? 传入延迟 : 网络延迟,
      奇穴: 奇穴 || 奇穴信息,
      秘籍: 秘籍信息,
      大橙武模拟: 橙武模拟口径,
      橙武降CD方式,
      周期性忽略延迟,
      启用团队增益快照,
      团队增益轴,
      副本事件实例列表,
      起手Buff配置,
    })

    const {
      最终日志,
      当前自身buff列表: 处理后自身buff,
      当前目标buff列表: 处理后目标buff,
      角色状态信息: 处理后角色状态信息,
      ...rest
    } = res
    if (更新展示) {
      更新日志信息(最终日志)
      计算dps(最终日志, rest?.当前时间)
      更新模拟信息({
        当前自身buff列表: 处理后自身buff,
        当前目标buff列表: 处理后目标buff,
        角色状态信息: 处理后角色状态信息,
        ...rest,
      })
    }

    if (实时计算) {
      const 技能伤害详情数据 = 获取单技能实时计算函数(最终日志)
      return { 最终日志, 技能伤害详情数据, ...rest }
    }

    return { 最终日志, ...rest }
  }

  // 本地校准用调试出口（需在页面注入 window.__LJHSIM_DEBUG 才生效，正常使用无副作用）
  useEffect(() => {
    const w = window as any
    if (w.__LJHSIM_DEBUG) {
      w.__LJH_SIM = simulator
      w.__LJH_GET_CYCLE = getDpsCycle
      w.__LJH_SEQ = () => 生成实际技能序列(cycle)
      // 对任意推演结果算秒伤：供「前瞻规划」原型使用
      w.__LJH_DPS = (logs, time) => {
        const 循环 = getDpsCycle(logs)
        const 参数: any = {
          更新循环技能列表: 循环,
          更新计算时间: time / 每秒郭氏帧,
          更新奇穴数据: 奇穴信息,
          更新秘籍信息: 秘籍信息,
          更新增益启用: 增益启用,
        }
        const r = dispatch(秒伤计算(参数))
        return { 秒伤: r?.秒伤 || 0, 总伤: r?.总伤 || 0 }
      }
    }
  })

  const 获取单技能实时计算函数 = (data: 循环日志数据类型[]) => {
    const 技能伤害详情数据: 技能伤害详情类型[] = []
    for (let i = 0; i < data.length; i++) {
      const 单伤害数据 = data[i]
      if (单伤害数据.日志类型 === '造成伤害') {
        const 获取用于计算的技能组 = getDpsCycle([data[i]])
        const 计算参数: any = {
          更新循环技能列表: 获取用于计算的技能组,
          更新计算时间: 1,
          更新奇穴数据: 奇穴信息,
          更新秘籍信息: 秘籍信息,
        }
        const { 计算结果技能列表 } = dispatch(秒伤计算(计算参数))
        技能伤害详情数据.push({
          名称: 单伤害数据?.日志,
          增益: 单伤害数据?.buff列表 || [],
          时间: 单伤害数据?.日志时间 || 0,
          伤害: 计算结果技能列表?.[0]?.技能总输出 || 0,
          会心期望: 计算结果技能列表?.[0]?.会心几率 || 0,
        })
      }
    }
    return 技能伤害详情数据
  }

  // 计算DPS日志
  const 计算dps = (data: 循环日志数据类型[], 当前时间) => {
    const 获取用于计算的技能组 = getDpsCycle(data)
    const 计算参数: any = {
      更新循环技能列表: 获取用于计算的技能组,
      更新计算时间: 当前时间 / 每秒郭氏帧,
      更新奇穴数据: 奇穴信息,
      更新秘籍信息: 秘籍信息,
      更新增益启用: 增益启用,
    }
    const { 秒伤, 计算结果技能列表, 秒伤计算时间, 总伤 } = dispatch(秒伤计算(计算参数))
    更新模拟DPS结果({
      秒伤: 当前时间 > 0 ? 秒伤 : 0,
      总伤: 当前时间 > 0 ? 总伤 : 0,
      秒伤计算时间: 秒伤计算时间,
      计算结果技能列表: 计算结果技能列表,
    })
  }

  // 战斗曲线通用逻辑
  const 战斗曲线 = use战斗曲线({
    日志信息,
    总战斗用时帧: 模拟信息?.当前时间 || 0,
    团队增益轴,
    副本事件实例列表,
    启用团队增益快照,
    增益启用,
    监听增益列表,
    日志转循环: getDpsCycle,
    奇穴信息,
    秘籍信息,
  })

  // 根据循环计算更适合展示的多层数组，用于显示
  const 处理循环结果对象 = useMemo(() => {
    const res: ShowCycleSingleSkill[][] = []
    const 是否存在换行技能 = cycle?.find((item) => item?.技能名称 === '换行')

    cycle.forEach((item, index) => {
      const 找到当前技能释放记录 = 模拟信息?.技能释放记录?.[index]
      const data = {
        ...item,
        ...找到当前技能释放记录,
      }

      if (index === 0) {
        res[res?.length] = [{ ...data, index: index || 0 }]
      } else {
        res[res?.length - 1] = [...(res[res?.length - 1] || []), { ...data, index: index || 0 }]
        if (data?.技能名称 === '换行') {
          res[res?.length] = []
        }
      }
      return data
    })

    return { 显示循环: res, 完整循环: cycle }
  }, [cycle, 模拟信息])

  /**
   * 互斥技能守卫：驭羽/定波/跃潮三选一。
   * 合并「现有循环 + 待加入技能」后若同组出现两个及以上，阻止写入并提示。
   */
  const 检查互斥冲突 = (
    待加入: 循环基础技能数据类型[],
    现有循环: 循环基础技能数据类型[] = cycle || [],
  ): boolean => {
    const 合并名称 = [...(现有循环 || []), ...待加入]
      .map((item: any) => (item?.技能名称 || '').split('%')[0])
      .filter((名称: string) => 互斥技能组.includes(名称))
    const 去重 = Array.from(new Set(合并名称)) as string[]
    if (去重.length > 1) {
      message.warning(`${互斥技能提示}（冲突：${去重.join('、')}）`)
      return true
    }
    return false
  }

  // 向循环内新增技能
  const 新增循环技能 = (item: 循环基础技能数据类型, extra?) => {
    if (检查互斥冲突([item])) return
    let newCycle: 循环基础技能数据类型[] = []
    let newSkill: 循环基础技能数据类型 = item
    if (extra) {
      newSkill = { ...item, 额外信息: extra }
    }
    newCycle = [...(cycle || []), newSkill]
    setCycle(newCycle)
  }

  const 向循环内插入技能 = (item: 循环基础技能数据类型[], 插入位置, 插入索引) => {
    if (检查互斥冲突(item)) return
    let newCycle: 循环基础技能数据类型[] = [...(cycle || [])]
    let addCycle: 循环基础技能数据类型[] = []

    if (插入位置 === '前部插入') {
      // 在索引 2 前插入多个元素
      addCycle = newCycle.slice(0, 插入索引).concat(item, newCycle.slice(插入索引))
      更新添加设置({ ...添加设置, 索引: 添加设置.索引 + item.length })
    } else {
      // 在索引 2 后插入多个元素
      addCycle = newCycle
        .slice(0, 插入索引 + item.length)
        .concat(item, newCycle.slice(插入索引 + item.length))
    }

    newCycle = [...addCycle]
    setCycle(newCycle)
  }

  const 批量新增循环 = (item: 循环基础技能数据类型[]) => {
    if (检查互斥冲突(item)) return
    const batchItem = [...item]
    const newCycle = [...(cycle || []), ...batchItem]
    setCycle(newCycle)
  }

  // 替换整个循环（生成循环在默认循环上改为「从起手重新生成」时使用）
  const 替换循环 = (item: 循环基础技能数据类型[]) => {
    if (检查互斥冲突(item, [])) return
    setCycle([...item])
  }

  const 修改技能延迟 = (延迟, 索引) => {
    const newCycle: 循环基础技能数据类型[] = cycle?.map((item, index) => {
      let newItem: 循环基础技能数据类型 = { ...item }
      if (index === 索引) {
        if (延迟) {
          newItem = {
            ...newItem,
            额外信息: {
              延迟,
            },
          }
        } else {
          delete newItem?.额外信息
        }
      }
      return newItem
    })
    setCycle(newCycle)
  }

  const 点击下拉菜单 = (data, index) => {
    if (data?.key === '设置延迟时间') {
      const 当前延迟 = cycle?.[index]?.额外信息?.延迟
      设置延迟弹窗设置({ open: true, index: index, 默认值: 当前延迟 })
    } else {
      更新添加设置({ 位置: data?.key, 索引: index })
      更新添加技能弹窗显示(true)
    }
  }

  // 振翅图南覆盖标蓝：开启后，释放时处于振翅领域（C）内的技能卡片显示蓝色背景
  const 背景容器函数 = (_技能: 循环基础技能数据类型, index: number) => {
    if (!显示振翅覆盖) return null
    const 找到当前技能释放记录 = 模拟信息?.技能释放记录?.[index]
    if (找到当前技能释放记录?.技能释放记录结果?.背景容器) {
      return <div className={'ljhw-cycle-item-background-wrap'}></div>
    }
    return null
  }

  return (
    <>
      <Modal
        className='cycle-simulator-modal simulator-shxj'
        maskClosable={false}
        width={'100%'}
        title={
          <模拟器头部组件
            cycle={cycle}
            大橙武模拟={大橙武模拟}
            设置自定义循环保存弹窗={设置自定义循环保存弹窗}
            清空循环={() => setCycle([])}
            快速导入循环={(循环) => {
              setCycle(循环)
            }}
            更新奇穴信息={更新奇穴信息}
            更新奇穴弹窗展示={更新奇穴弹窗展示}
            加速值={加速值}
            更新加速值={更新加速值}
            网络延迟={网络延迟}
            更新网络延迟={更新网络延迟}
            模拟信息={模拟信息}
            启用团队增益快照={启用团队增益快照}
            更新启用团队增益快照={更新启用团队增益快照}
            快速导入默认循环={快速导入默认循环}
            筛选循环={(列表, 橙武) => {
              const 当前档位键 = 默认循环键(加速值, 网络延迟)
              return 列表.filter((item) => {
                const 武器标记 = item?.武器类型 || item?.标记
                if (!橙武 && 武器标记 === '橙武') return false
                if (item?.来源循环名称) {
                  // 批量默认循环（按档位展开的 25 条）：导入菜单只保留
                  // 「当前武器 + 当前加速段 + 当前延迟档」对应的那一条，
                  // 避免随手选到别的档位后和主页面 DPS 对不上。
                  return (武器标记 === '橙武') === !!橙武 && item?.名称 === 当前档位键
                }
                return true
              })
            }}
            战斗曲线数据={战斗曲线.曲线数据}
            on生成战斗曲线={战斗曲线.计算曲线数据}
          />
        }
        centered
        footer={null}
        open={模拟器弹窗展示}
        onCancel={() => 更新模拟器弹窗展示(false)}
        destroyOnClose
      >
        <状态栏快照联动Context.Provider value={设置hover快照}>
          <div className={'cycle-simulator-setting'}>
            <心法配置
              原始Buff数据={根据奇穴秘籍修改buff数据()}
              配置区={
                <心法特殊配置
                  大橙武模拟={大橙武模拟}
                  橙武降CD方式={橙武降CD方式}
                  更新橙武降CD方式={更新橙武降CD方式}
                  显示振翅覆盖={显示振翅覆盖}
                  更新显示振翅覆盖={更新显示振翅覆盖}
                  周期性忽略延迟={周期性忽略延迟}
                  更新周期性忽略延迟={更新周期性忽略延迟}
                />
              }
            />
            {/* 角色状态栏 */}
            <StatusBar
              模拟信息={模拟信息}
              完整循环={处理循环结果对象?.完整循环 as any}
              日志信息={日志信息}
              模拟DPS结果={模拟DPS结果}
              模拟函数={simulator}
              战斗曲线面板展示={战斗曲线.战斗曲线面板展示}
              切换战斗曲线面板={战斗曲线.切换战斗曲线面板}
              hover快照={hover快照}
            />
            <循环技能容器组件
              处理循环结果对象={处理循环结果对象}
              模拟信息={模拟信息}
              cycle={cycle}
              setCycle={setCycle}
              原始Buff数据={原始Buff数据}
              点击下拉菜单={点击下拉菜单}
              允许操作列表={['插入技能', '删除后续', '设置延迟']}
              背景容器={背景容器函数}
              压缩高度={战斗曲线.战斗曲线面板展示 ? 战斗曲线.压缩高度 : 0}
            />
          </div>
        </状态栏快照联动Context.Provider>
        {/* 添加循环按钮组 */}
        <宏入口
          心法='凌海诀_悟'
          参数={{
            加速值,
            网络延迟,
            奇穴: 奇穴信息,
            秘籍: 秘籍信息,
            大橙武模拟,
            启用团队增益快照,
            团队增益轴,
            副本事件实例列表,
            起手Buff配置,
          }}
          技能数据={循环模拟技能基础数据}
          更新循环={setCycle}
          当前循环={cycle}
        >
          <AddCycleSkillBtns
            新增循环技能={新增循环技能}
            批量新增循环={批量新增循环}
            替换循环={替换循环}
            处理循环结果对象={处理循环结果对象}
            模拟信息={模拟信息}
            大橙武模拟={大橙武模拟}
            奇穴信息={奇穴信息}
          />
        </宏入口>
        {/* 战斗曲线底部滑出面板 */}
        {战斗曲线.战斗曲线面板展示 ? (
          <战斗曲线面板
            open={战斗曲线.战斗曲线面板展示}
            onClose={() => 战斗曲线.切换战斗曲线面板(false)}
            曲线数据={战斗曲线.曲线数据}
            增益泳道列表={战斗曲线.增益泳道列表}
            onRefresh={战斗曲线.计算曲线数据}
            高度={战斗曲线.面板高度}
            on高度变化={战斗曲线.设置面板高度}
          />
        ) : null}
        {/* 保存自定义循环弹窗 */}
        <保存自定义循环弹窗
          自定义循环保存弹窗={自定义循环保存弹窗}
          设置自定义循环保存弹窗={设置自定义循环保存弹窗}
          获取计算循环数据={getDpsCycle}
          奇穴信息={奇穴信息}
          循环模拟={simulator}
          技能序列={cycle}
          启用团队增益快照={启用团队增益快照}
          额外配置信息={{
            大橙武模拟,
            橙武降CD方式,
            周期性忽略延迟,
          }}
        />
        {/* 循环自定义奇穴弹窗 */}
        <奇穴设置组件
          奇穴信息={奇穴信息}
          更新奇穴信息={更新奇穴信息}
          奇穴弹窗展示={奇穴弹窗展示}
          更新奇穴弹窗展示={更新奇穴弹窗展示}
        />
        {/* 添加技能弹窗 */}
        <AddCycleSkillModal
          向循环内插入技能={向循环内插入技能}
          处理循环结果对象={处理循环结果对象}
          模拟信息={模拟信息}
          大橙武模拟={大橙武模拟}
          奇穴信息={奇穴信息}
          添加设置={添加设置}
          添加技能弹窗显示={添加技能弹窗显示}
          关闭弹窗={() => {
            更新添加技能弹窗显示(false)
            更新添加设置({ 位置: '', 索引: 0 })
          }}
        />
        {/* 延迟弹窗 */}
        <DelaySettingModal
          open={延迟弹窗设置?.open}
          等待最大值={48}
          默认值={延迟弹窗设置?.默认值}
          onCancel={() => 设置延迟弹窗设置({ open: false })}
          保存={(延迟) => 修改技能延迟(延迟, 延迟弹窗设置?.index)}
        />
      </Modal>
    </>
  )
}

export default React.memo(CycleSimulator)
