/** 사진이 없는 메뉴는 3D 그림으로. 포장 채널은 포장 용기 그림 */
export default function MenuThumbnail({ src, isTakeout }: { src?: string; isTakeout?: boolean }) {
  return (
    <span className="rd-thumb" aria-hidden="true">
      {src ? (
        <img src={src} alt="" width="52" height="52" />
      ) : (
        <img className="ph3d" src={`/icons/3d/${isTakeout ? 'takeout' : 'bowl'}.png`} alt="" width="52" height="52" />
      )}
    </span>
  )
}
