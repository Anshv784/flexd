import { Canvas, Circle, LinearGradient, Path, Skia, vec } from '@shopify/react-native-skia'
import { useMemo } from 'react'
import { C } from '../../constants/theme'

/** PnL over the week, with a fill that fades to nothing. Green when ahead, red when behind. */
export function Sparkline({ points, width, height = 72, color: fixed }: { points: [number, number][]; width: number; height?: number; color?: string }) {
  const data = points.length >= 2 ? points : [[0, 0] as [number, number], [1, points[0]?.[1] ?? 0] as [number, number]]
  const last = data[data.length - 1][1]
  const color = fixed ?? (last >= 0 ? C.up : C.down)

  const { line, fill, end } = useMemo(() => {
    const xs = data.map((p) => p[0])
    const ys = data.map((p) => p[1])
    const [x0, x1] = [Math.min(...xs), Math.max(...xs)]
    const [y0, y1] = [Math.min(0, ...ys), Math.max(0, ...ys)]
    const pad = 6
    const sx = (x: number) => pad + ((x - x0) / (x1 - x0 || 1)) * (width - pad * 2)
    const sy = (y: number) => pad + (1 - (y - y0) / (y1 - y0 || 1)) * (height - pad * 2)
    const b = Skia.PathBuilder.Make()
    data.forEach(([x, y], i) => {
      const px = sx(x)
      const py = sy(y)
      if (i === 0) b.moveTo(px, py)
      else {
        const [qx, qy] = [sx(data[i - 1][0]), sy(data[i - 1][1])]
        const mx = (qx + px) / 2
        b.cubicTo(mx, qy, mx, py, px, py)
      }
    })
    const line = b.build()
    const fill = Skia.PathBuilder.MakeFromPath(line).lineTo(sx(x1), height).lineTo(sx(x0), height).close().build()
    return { line, fill, end: { x: sx(data[data.length - 1][0]), y: sy(last) } }
  }, [data, width, height, last])

  return (
    <Canvas style={{ width, height }}>
      <Path path={fill}>
        <LinearGradient start={vec(0, 0)} end={vec(0, height)} colors={[`${color}55`, `${color}00`]} />
      </Path>
      <Path path={line} style="stroke" strokeWidth={2.5} color={color} strokeCap="round" />
      <Circle cx={end.x} cy={end.y} r={9} color={`${color}33`} />
      <Circle cx={end.x} cy={end.y} r={4} color={color} />
    </Canvas>
  )
}
