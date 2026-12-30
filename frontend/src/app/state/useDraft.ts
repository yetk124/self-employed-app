import { useState } from 'react'

/** 저장 전까지 입력 창 안에서만 쓰는 값. isDirty 는 처음 값에서 바뀌었는지를 뜻한다. */
export function useDraft<T extends object>(createInitial: () => T) {
  const [initial] = useState(createInitial)
  const [draft, setDraft] = useState(initial)
  return {
    draft,
    patch: (changes: Partial<T>) => setDraft((current) => ({ ...current, ...changes })),
    isDirty: JSON.stringify(draft) !== JSON.stringify(initial),
  }
}
