import { useI18n } from '../../i18n.jsx'
/**
 * Sparkline mini chart used across analytics widgets on the Tests page.
 * props:
 *  - data: number[] (expected 0..100)
 *  - width, height: dimensions (default 140x32)
 *  - stroke: line color
 *  - passThreshold?: optional highlight threshold (percent)
 */
export function Sparkline({ data = [], width = 140, height = 32, stroke = '#059669', passThreshold }) {
	const { t } = useI18n()
	if (!data.length) {
		return (
			<div className="text-[10px] text-slate-600" style={{ width }}>{t('chart.noData')}</div>
		)
	}

	const min = 0
	const max = 100
	const w = width
	const h = height
	const step = data.length > 1 ? (w - 4) / (data.length - 1) : 0
	const points = data.map((v, i) => {
		const clamped = Math.max(min, Math.min(max, v))
		const x = 2 + i * step
		const y = h - 2 - (clamped - min) / (max - min) * (h - 4)
		return [x, y]
	})

	const d = points.map((p, i) => (i === 0 ? `M${p[0]},${p[1]}` : `L${p[0]},${p[1]}`)).join(' ')
	const area = points.length > 1 ? `${d} L${points[points.length - 1][0]},${h - 2} L${points[0][0]},${h - 2} Z` : ''
	const last = data[data.length - 1]
	const passed = passThreshold != null && last >= passThreshold
	const gradId = `sparkGrad-${Math.random().toString(36).slice(2, 8)}`

	const colorFor = (v) => {
		if (passThreshold == null) return stroke
		if (v >= passThreshold) return '#059669'
		if (v >= passThreshold * 0.75) return '#d97706'
		return '#dc2626'
	}

	const segments = []
	for (let i = 1; i < points.length; i++) {
		const [x1, y1] = points[i - 1]
		const [x2, y2] = points[i]
		const v = data[i]
		const segColor = colorFor(v)
		segments.push(
			<path
				key={i}
				d={`M${x1},${y1} L${x2},${y2}`}
				fill="none"
				stroke={segColor}
				strokeWidth="2"
				strokeLinejoin="round"
				strokeLinecap="round"
			/>
		)
	}

	return (
		<div className="flex items-center gap-2" style={{ width }}>
			<svg width={w} height={h} viewBox={`0 0 ${w} ${h}`} className="overflow-visible">
				<defs>
					<linearGradient id={gradId} x1="0" y1="0" x2="0" y2="1">
						<stop offset="0%" stopColor={colorFor(Math.max(...data))} stopOpacity={0.25} />
						<stop offset="100%" stopColor={colorFor(Math.min(...data))} stopOpacity={0} />
					</linearGradient>
				</defs>
				{area && <path d={area} fill={`url(#${gradId})`} stroke="none" />}
				{segments}
				{points.map((p, i) => (
					<circle
						key={i}
						cx={p[0]}
						cy={p[1]}
						r={i === points.length - 1 ? 2.8 : 1.8}
						fill={colorFor(data[i])}
						opacity={i === points.length - 1 ? 1 : 0.65}
					/>
				))}
				{passThreshold != null && (
					<line
						x1="0"
						x2={w}
						y1={h - 2 - (passThreshold - min) / (max - min) * (h - 4)}
						y2={h - 2 - (passThreshold - min) / (max - min) * (h - 4)}
						stroke="#fbbf24"
						strokeDasharray="4 3"
						strokeWidth="1"
					/>
				)}
			</svg>
			<div className="flex flex-col leading-tight">
				<span className={`text-[10px] font-medium ${passed ? 'text-emerald-600' : 'text-slate-600'}`}>{last}%</span>
				{passThreshold != null && <span className="text-[9px] text-slate-600">{t('chart.threshold', { value: passThreshold })}</span>}
			</div>
		</div>
	)
}

export default Sparkline
