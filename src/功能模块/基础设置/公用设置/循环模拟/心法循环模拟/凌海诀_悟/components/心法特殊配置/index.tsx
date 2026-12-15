import React from 'react'
import styles from './index.module.less'
import { Checkbox, Select, Tooltip } from 'antd'

interface 心法特殊配制类型 {
  大橙武模拟: boolean
  橙武降CD方式: '概率' | '期望'
  更新橙武降CD方式: (e: '概率' | '期望') => void
  周期性忽略延迟: number
  更新周期性忽略延迟: (e: number) => void
  显示振翅覆盖: boolean
  更新显示振翅覆盖: (e: boolean) => void
}

const 橙武降CD方式选项: { value: '概率' | '期望'; label: string }[] = [
  { value: '期望', label: '期望' },
  { value: '概率', label: '概率' },
]

/**
 * 凌海诀_悟 心法特殊配置
 * - 周期性忽略延迟：按 GCD 衔接周期豁免网络延迟
 * - 橙武降CD：大橙武「释放对阵招式 20% 概率使澹然若海调息 -1s」
 *   · 期望 = 每次对阵招式固定 -0.2s（与 6 条预设循环的推演口径一致，推荐）
 *   · 概率 = 每次掷 20%，同一份循环多次模拟结果会有差异
 */
function 心法特殊配置(props: 心法特殊配制类型) {
  const {
    大橙武模拟,
    橙武降CD方式,
    更新橙武降CD方式,
    周期性忽略延迟,
    更新周期性忽略延迟,
    显示振翅覆盖,
    更新显示振翅覆盖,
  } = props

  return (
    <div className={styles.配置组}>
      <div className={styles.配置项}>
        <Tooltip title='开启后，释放时处于「振翅图南」领域（buff C，8 秒）内的技能卡片显示蓝色背景，便于检查覆盖范围'>
          <Checkbox checked={显示振翅覆盖} onChange={(e) => 更新显示振翅覆盖(e.target.checked)}>
            显示振翅覆盖
          </Checkbox>
        </Tooltip>
      </div>
      <div className={styles.配置项}>
        <span className={styles.label}>周期性忽略延迟</span>
        <Tooltip title='按GCD衔接周期豁免网络延迟：每 N+1 次衔接保留 1 次延迟、其余全部免延迟（选项百分数为保留延迟的衔接占比）'>
          <Select
            size='small'
            className={'cycle-simulator-header-select'}
            value={周期性忽略延迟}
            style={{ width: 90 }}
            placeholder={'关闭'}
            popupMatchSelectWidth={90}
            onChange={(value) => 更新周期性忽略延迟(value ? Number(value) : 0)}
            options={[0, 0.25, 0.5, 1, 2, 3].map((num) => ({
              value: num,
              label: num === 0 ? '关闭' : `${Number((100 / (num + 1)).toFixed(1))}%`,
            }))}
          />
        </Tooltip>
      </div>
      {大橙武模拟 && (
        <div className={styles.配置项}>
          <span className={styles.label}>橙武降CD</span>
          <Tooltip title='大橙武「释放对阵招式有 20% 概率使澹然若海调息时间减少 1 秒」。【期望】每次对阵招式固定降低 0.2 秒（推荐，与预设循环口径一致）。【概率】每次掷 20%，同一份排轴多次模拟的澹然次数可能不同。澹然若海自身不计入对阵招式。'>
            <Select
              size='small'
              className={'cycle-simulator-header-select'}
              value={橙武降CD方式}
              style={{ width: 120 }}
              popupMatchSelectWidth={160}
              onChange={(e) => 更新橙武降CD方式(e)}
              options={橙武降CD方式选项}
            />
          </Tooltip>
        </div>
      )}
    </div>
  )
}

export default 心法特殊配置
