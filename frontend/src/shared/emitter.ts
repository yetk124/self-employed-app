/** 저장소가 바뀐 것을 구독자에게 알린다. subscribe 는 useSyncExternalStore 에 그대로 넘길 수 있다. */
export function createEmitter<Args extends unknown[] = []>() {
  const listeners = new Set<(...args: Args) => void>()
  return {
    emit: (...args: Args) => listeners.forEach((listener) => listener(...args)),
    subscribe: (listener: (...args: Args) => void) => {
      listeners.add(listener)
      return () => {
        listeners.delete(listener)
      }
    },
  }
}
