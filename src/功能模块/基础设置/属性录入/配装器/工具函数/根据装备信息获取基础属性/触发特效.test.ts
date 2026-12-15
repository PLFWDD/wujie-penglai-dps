declare const describe: any
declare const test: any
declare const expect: any

import { 获取角色默认基础属性 } from '@/工具函数/init/默认数据'
import { 初始化心法数据 } from '@/数据/数据工具/获取当前数据'
import 根据装备信息获取基础属性 from './index'
import 获取当前数据 from '@/数据/数据工具/获取当前数据'

describe('装备特效触发数据落地', () => {
  test('1195 试炼暗器（特效_38950 等级9）应写入 装备增益.特效_38950 = 9', async () => {
    await 初始化心法数据('凌海诀_悟')
    const 装备数据 = 获取当前数据().装备数据['暗器'] || []
    const 候选 = 装备数据.find((项) => 项.id === 47977)
    expect(候选?.装备特效).toBe('特效_38950')
    expect(候选?.特效等级).toBe('9')

    const 装备信息 = 根据装备信息获取基础属性({
      装备基础属性: { ...获取角色默认基础属性() },
      装备镶嵌附魔属性: { ...获取角色默认基础属性() },
      装备列表: [
        {
          id: 47977,
          装备部位: '暗器' as any,
          装备部位索引: '_11' as any,
          当前精炼等级: 0,
          镶嵌孔数组: [],
        },
      ],
      五彩石: '',
      装备增益: {},
    })
    console.log('装备增益', JSON.stringify(装备信息.装备增益))
    expect(装备信息.装备增益?.特效_38950).toBe(9)
  })
})
