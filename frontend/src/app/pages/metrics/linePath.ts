/** 값 목록을 width × height 영역의 꺾은선 경로로 바꾼다. max 가 위쪽 끝이다. */
export function linePath(values: number[], width: number, height: number, max: number) {
  const step = values.length > 1 ? width / (values.length - 1) : 0
  return values
    .map((value, index) => {
      const x = step ? (index * step).toFixed(1) : 0
      const y = (height - (value / max) * height).toFixed(1)
      return `${index ? 'L' : 'M'}${x},${y}`
    })
    .join(' ')
}
