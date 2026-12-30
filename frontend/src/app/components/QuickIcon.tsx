/** 홈 바로가기 3D 아이콘 (public/icons/3d) */
export type QuickIconName = 'receipt' | 'bowl' | 'wallet' | 'chart'

export default function QuickIcon({ name }: { name: QuickIconName }) {
  return <img src={`/icons/3d/${name}.png`} alt="" width="50" height="50" />
}
