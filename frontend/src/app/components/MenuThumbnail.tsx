import QuickIcon from './QuickIcon'

export default function MenuThumbnail({ src }: { src?: string }) {
  return (
    <span className="rd-thumb" aria-hidden="true">
      {src ? <img src={src} alt="" width="52" height="52" /> : <QuickIcon name="bowl" />}
    </span>
  )
}
