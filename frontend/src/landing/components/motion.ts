import { createContext, useContext } from 'react'

/** 장면이 화면에 보여 모션을 재생하는 중인지 */
export const PlayContext = createContext(false)
export const useIsPlaying = () => useContext(PlayContext)

export const prefersReducedMotion = () => matchMedia('(prefers-reduced-motion: reduce)').matches
export const isMotionPaused = () => document.documentElement.classList.contains('paused')
