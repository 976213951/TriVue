/** Project-defined reference scores. Rubric changes do not change measurements. */
export interface ScoreInput {
  valid: boolean
  baselineThroughput?: number
  optimizedThroughput?: number
  baselineSeconds?: number
  optimizedSeconds?: number
  baselineRead?: number
  optimizedRead?: number
  baselineWrite?: number
  optimizedWrite?: number
  baselineIo?: number
  optimizedIo?: number
  baselineNetwork?: number
  optimizedNetwork?: number
}

export type ScoreRubric = 'core-v3' | 'io-total-v1' | 'resource-v2' | 'throughput-resource'

export interface ScoreItem {
  key: string
  label: string
  reductionPercent: number
  improvementPercent: number
  baseline: number
  optimized: number
  unit: '次/秒' | '秒' | 'MiB'
  higherIsBetter: boolean
  targetPercent: number
  weight: number
  points: number
}

export interface OptimizationScore {
  total: number
  items: ScoreItem[]
  rubric: ScoreRubric
}

const FULL_SCORE_IMPROVEMENT_PERCENT = 50

export function calculateOptimizationScore(input: ScoreInput, rubric: ScoreRubric = 'resource-v2'): OptimizationScore | null {
  if (!input.valid) return null
  const rules = rubric === 'throughput-resource' ? [
    { key: 'throughput', label: '业务回放吞吐量', baseline: input.baselineThroughput, optimized: input.optimizedThroughput, weight: 60 },
    { key: 'io', label: 'SSD 接口读写总量', baseline: input.baselineIo, optimized: input.optimizedIo, weight: 20 },
    { key: 'network', label: '存储 Pod 发送量', baseline: input.baselineNetwork, optimized: input.optimizedNetwork, weight: 20 },
  ] : rubric === 'resource-v2' ? [
    { key: 'read', label: 'SSD 接口读取', baseline: input.baselineRead, optimized: input.optimizedRead, weight: 30 },
    { key: 'write', label: 'SSD 接口写入', baseline: input.baselineWrite, optimized: input.optimizedWrite, weight: 30 },
    { key: 'network', label: '存储 Pod 发送量', baseline: input.baselineNetwork, optimized: input.optimizedNetwork, weight: 40 },
  ] : [
    { key: 'time', label: '业务回放耗时', baseline: input.baselineSeconds, optimized: input.optimizedSeconds, weight: 40 },
    rubric === 'core-v3'
      ? { key: 'read', label: 'SSD 接口读取', baseline: input.baselineRead, optimized: input.optimizedRead, weight: 30 }
      : { key: 'io', label: '设备接口读写总量', baseline: input.baselineIo, optimized: input.optimizedIo, weight: 30 },
    { key: 'network', label: '存储节点发送量', baseline: input.baselineNetwork, optimized: input.optimizedNetwork, weight: 30 },
  ]
  const items: ScoreItem[] = []
  for (const rule of rules) {
    const { baseline, optimized } = rule
    if (typeof baseline !== 'number' || !Number.isFinite(baseline) || baseline <= 0 ||
        typeof optimized !== 'number' || !Number.isFinite(optimized) || optimized < 0) return null
    const higherIsBetter = rule.key === 'throughput'
    const unit = higherIsBetter ? '次/秒' : rule.key === 'time' ? '秒' : 'MiB'
    const divisor = unit === 'MiB' ? 1024 ** 2 : 1
    const improvementPercent = ((higherIsBetter ? optimized - baseline : baseline - optimized) / baseline) * 100
    if (!Number.isFinite(improvementPercent)) return null
    const points = rule.weight * Math.min(1, Math.max(0, improvementPercent / FULL_SCORE_IMPROVEMENT_PERCENT))
    items.push({ key: rule.key, label: rule.label, reductionPercent: higherIsBetter ? -improvementPercent : improvementPercent,
      improvementPercent, baseline: baseline / divisor,
      optimized: optimized / divisor, unit, higherIsBetter, targetPercent: FULL_SCORE_IMPROVEMENT_PERCENT, weight: rule.weight, points })
  }
  return { total: items.reduce((sum, item) => sum + item.points, 0), items, rubric }
}
