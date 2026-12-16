import { Button, Space } from 'antd'
import React from 'react'
import { 循环基础技能数据类型, 模拟信息类型, 额外信息类型 } from '../../simulator/type'
import AddCycleSkillBtn from './AddCycleSkillBtn'
import './index.css'
import CycleSimulatorContext from '../../../../context'
import { 获取实际帧数 } from '@/工具函数/data'
import {
  流派配置,
  取起手前缀,
  判断流派,
  循环转ids,
  规划一段,
  构建配置,
  技能名表,
} from '../../规划/滚动规划'
import { 是否默认循环序列 } from '../../constant/按档位默认循环'

interface AddCycleSkillBtnsProps {
  新增循环技能: (data: 循环基础技能数据类型, extra?: 额外信息类型) => void
  批量新增循环: (data: 循环基础技能数据类型[]) => void
  替换循环?: (data: 循环基础技能数据类型[]) => void
  处理循环结果对象: { 完整循环: 循环基础技能数据类型[] }
  模拟信息: 模拟信息类型
  大橙武模拟: boolean
  奇穴信息: string[]
  插入技能?: boolean // 插入技能时不禁用技能
}

// 技能分组展示：阵眼（击水填充） → 掌法 → 绝技 → 九霄 → 通用 → 其他
const 技能分组列表: { 名称: string; 类型: string }[] = [
  { 名称: '阵眼', 类型: '阵眼' },
  { 名称: '掌法', 类型: '掌法' },
  { 名称: '绝技', 类型: '绝技' },
  { 名称: '九霄', 类型: '九霄' },
  { 名称: '通用', 类型: '通用' },
  { 名称: '其他', 类型: '其他' },
]

function AddCycleSkillBtns(props: AddCycleSkillBtnsProps) {
  const {
    新增循环技能,
    批量新增循环,
    替换循环,
    奇穴信息,
    处理循环结果对象,
    模拟信息,
    大橙武模拟,
    插入技能,
  } = props

  const { 加速值 = 0, 网络延迟 = 0 } = React.useContext(CycleSimulatorContext) || {}
  const [规划中, 设置规划中] = React.useState(false)
  const [规划提示, 设置规划提示] = React.useState('')

  // 公共 CD（秒）= (加速后帧数 + 延迟帧数) / 16
  // 两个坑：
  // 1) 获取实际帧数 收的是「加速值本身」（84 这种点数），不是档位序号，传档位会永远算成 16 帧；
  // 2) 模拟器里的「网络延迟」是档位序号（0~4），直接当帧数加在每次施放后（1 档 = 1 帧 = 0.0625s），
  //    不是 30ms。之前按 0.03s 算，规划每步比实际快 0.5 帧，200 次施放就攒出 6 秒多空等。
  const 计算公共CD = () => {
    // 与模拟器/jx3dps 口径一致：每次施放的间隔 = 加速后 GCD 帧 + 延迟档位帧（1 档 = 1 帧）。
    // 延迟为 0 时与旧的「纯加速帧」完全一致；
    // 延迟 > 0 时必须把延迟帧算进去，否则规划按更快的 GCD 排、模拟器按真实 GCD 打，追加段会整体错位。
    return (获取实际帧数(16, 加速值) + 网络延迟) / 16
  }

  /**
   * 生成循环：以模拟器里已有的循环为起点，前瞻三波风规划，
   * 序列一直打到第三发振翅图南（第三个风车转好并打出）结束。
   * 推演用 规划/滚动规划.ts（与离线生成器同源），推完把新增技能填进编排区。
   */
  const 生成循环 = () => {
    if (规划中) return
    设置规划中(true)
    设置规划提示('推演中…')
    // 让 loading 先渲染出来，再做同步推演（约 2~4s）
    setTimeout(() => {
      try {
        const 现有 = 处理循环结果对象?.完整循环 || []
        const 现有名称 = 现有.map((item) => item?.技能名称).filter(Boolean)
        const flowKey = 判断流派(现有名称)
        const 原ids = 循环转ids(现有名称)
        // 当前循环还是「内置默认循环」（未手动改过）时：它本身已经是打满 180s 的完整循环，
        // 再往后追加会踩到「引擎回放状态 vs 模拟器真实状态」的错位（衔接处会空等 7s、DPS 掉到 49k）。
        // 因此按「从起手重新生成」处理：清掉默认循环，从起手前缀生成一段新的（与清空后点生成一致）。
        const 是未改动默认 = 原ids.length > 0 && 是否默认循环序列(现有名称)
        const 从起手开始 = 原ids.length === 0 || 是未改动默认
        const ids = 从起手开始 ? 取起手前缀(flowKey) : 原ids
        const cfg = 构建配置(计算公共CD(), !!大橙武模拟)
        const r = 规划一段(ids, cfg, flowKey, 3, 3)
        const 新增ids = 从起手开始 ? r.ids : r.ids.slice(原ids.length)
        const 技能数据 = 新增ids
          .map((id) => 模拟信息?.技能基础数据?.find((a) => a.技能名称 === 技能名表[id]))
          .filter(Boolean) as 循环基础技能数据类型[]
        if (技能数据.length) {
          // 起手先插一件风特效腰坠（和内置前瞻循环一致），后续段不再重复
          if (从起手开始) {
            const 腰坠 = 模拟信息?.技能基础数据?.find((a) => a.技能名称 === '特效腰坠')
            if (腰坠) 技能数据.unshift(腰坠)
          }
          const 段技能数 = 技能数据.length
          // 自动换行：一次生成 = 一波风，单独占一行，和内置循环的排版一致
          const 换行数据 = 模拟信息?.技能基础数据?.find((a) => a.技能名称 === '换行')
          if (换行数据) 技能数据.push({ ...换行数据 })
          if (从起手开始 && 替换循环) {
            替换循环(技能数据)
          } else {
            批量新增循环(技能数据)
          }
          设置规划提示(
            从起手开始 && 是未改动默认
              ? `默认循环已是完整 180s 版，已改为从起手重新生成 ${段技能数} 个技能到 ${r.止.toFixed(1)}s`
              : `已补 ${段技能数} 个技能到 ${r.止.toFixed(1)}s（振翅 +${r.振翅数}）`,
          )
        } else {
          设置规划提示('这一轮已经打过完整的振翅波，先接着打或清空再试')
        }
      } catch (e) {
        设置规划提示(`推演失败：${(e as any)?.message || e}`)
      } finally {
        设置规划中(false)
      }
    }, 30)
  }

  const 判断技能依赖buff存在 = (buff名称: string[]) => {
    let 存在 = false
    buff名称.forEach((item) => {
      if (
        模拟信息?.当前目标buff列表?.[item]?.当前层数 ||
        模拟信息?.当前自身buff列表?.[item]?.当前层数
      ) {
        存在 = true
      }
    })
    return 存在
  }

  const 过滤分组技能 = (技能列表: 循环基础技能数据类型[], 类型: string) => {
    return 技能列表
      ?.filter((item) => {
        if (item?.显示类型 === '奇穴技能') {
          const 依赖名称 = item?.依赖奇穴名 || item?.技能名称
          return 奇穴信息?.includes(依赖名称)
        }
        return !item?.创建循环不可选
      })
      ?.filter((item) => {
        if (!大橙武模拟 && item?.显示类型 === '大橙武模拟') {
          return false
        }
        return !item?.创建循环不可选 && item?.技能类型 === 类型
      })
      ?.filter((item) => {
        if (插入技能) {
          return true
        }
        if (item?.释放依赖Buff) {
          return 判断技能依赖buff存在(item?.释放依赖Buff)
        } else if (item?.Buff存在不可释放) {
          return !判断技能依赖buff存在(item?.Buff存在不可释放)
        } else {
          return true
        }
      })
  }

  return (
    <div className={'cycle-simulator-setting-btns fsjw-cycle-simulator-setting-btns'}>
      {技能分组列表.map((分组) => {
        const 分组技能 = 过滤分组技能(模拟信息?.技能基础数据 || [], 分组.类型)
        if (!分组技能?.length) {
          return null
        }
        return (
          <div className={'cycle-simulator-setting-item'} key={分组.类型}>
            <span className={'fsjw-cycle-btn-type'}>{分组.名称}</span>
            <Space className={'cycle-simulator-setting-skills'} size={[10, 14]} align='start' wrap>
              {分组技能.map((item) => {
                return (
                  <AddCycleSkillBtn
                    onClick={(data) => 新增循环技能(data)}
                    key={item?.技能名称}
                    className={'fsjw-cycle-simulator-setting-btn'}
                    完整循环={处理循环结果对象?.完整循环 || []}
                    技能={item}
                    模拟信息={模拟信息}
                    插入技能={插入技能}
                  />
                )
              })}
            </Space>
          </div>
        )
      })}
      <div className={'cycle-simulator-setting-item cycle-simulator-setting-quick-wrap'}>
        <span className={'fsjw-cycle-btn-type'}>循环规划</span>
        <div className={'cycle-plan-wrap'}>
          <Button
            danger
            type='primary'
            loading={规划中}
            onClick={生成循环}
            className={'cycle-plan-btn'}
          >
            生成循环（三波风车）
          </Button>
          <span className={'cycle-plan-tip'}>
            {规划提示 || '前瞻三波风规划，序列一直打到第三个风车（振翅图南）转好并打出'}
          </span>
        </div>
      </div>
    </div>
  )
}

export default AddCycleSkillBtns
