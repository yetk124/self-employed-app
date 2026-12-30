/** 기기의 문자열 id ↔ 서버의 숫자 id */
import { readJson, removeItem, writeJson } from '../lib/storage'

export type Kind = 'ch' | 'ing' | 'menu' | 'fixed'
export type IdMap = Record<Kind, Record<string, number>>

const STORAGE_KEY = 'domain.idmap'

export const emptyIdMap = (): IdMap => ({ ch: {}, ing: {}, menu: {}, fixed: {} })
export const loadIdMap = () => readJson<IdMap>(STORAGE_KEY) ?? emptyIdMap()
export const saveIdMap = (map: IdMap) => writeJson(STORAGE_KEY, map)
export const clearIdMap = () => removeItem(STORAGE_KEY)
