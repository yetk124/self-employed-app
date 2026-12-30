interface Identified {
  id: string
}

export const findById = <T extends Identified>(list: T[], id: string | undefined) => list.find((item) => item.id === id)

/** id 가 같은 항목을 교체하고, 없으면 끝에 추가한다. */
export function upsertById<T extends Identified>(list: T[], item: T) {
  const index = list.findIndex(({ id }) => id === item.id)
  if (index >= 0) list[index] = item
  else list.push(item)
}
