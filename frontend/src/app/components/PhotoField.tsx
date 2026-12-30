import type { ChangeEvent } from 'react'
import { toast } from '@/shared/toast'
import { createThumbnail } from '../lib/image'
import Icon from './Icon'

interface Props {
  label: string
  image?: string
  onChange: (image: string | undefined) => void
}

export default function PhotoField({ label, image, onChange }: Props) {
  const selectFile = async (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0]
    if (!file) return
    try {
      onChange(await createThumbnail(file))
    } catch {
      toast('사진을 읽지 못했어요. 다른 사진을 골라 주세요.')
    }
  }

  return (
    <div className="photo">
      <span className="photo-box">
        {image ? (
          <img src={image} alt={`${label} 사진 미리보기`} />
        ) : (
          <span>
            <Icon name="camera" />
          </span>
        )}
      </span>
      <div className="photo-txt">
        <b>{label} 사진</b>
        <span>목록에서 한눈에 알아보기 쉬워져요.</span>
        <div className="row" style={{ gap: 6, marginTop: 6 }}>
          <label className="link" htmlFor="ph-file">
            {image ? '사진 바꾸기' : '사진 추가'}
          </label>
          {image && (
            <button
              className="link"
              type="button"
              onClick={() => onChange(undefined)}
              style={{ color: 'var(--hwp-color-text-muted)' }}
            >
              지우기
            </button>
          )}
        </div>
      </div>
      <input type="file" id="ph-file" accept="image/*" hidden onChange={selectFile} />
    </div>
  )
}
