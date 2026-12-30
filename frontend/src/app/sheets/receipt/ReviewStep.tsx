import type { ReactNode } from 'react'
import { HIGH_COST_RATE } from '../../lib/calc'
import { classNames } from '../../lib/classNames'
import { monthAndDay } from '../../lib/date'
import { formatNumber, formatUnitPrice, formatWon } from '../../lib/format'
import type { ReceiptPlan } from '../../lib/receipt'
import { percentChange, signed } from './percent'
import type { ReceiptMeta } from './receiptPayload'

function formatMonthDay(date: string) {
  const { month, day } = monthAndDay(date)
  return `${month}/${day}`
}

export default function ReviewStep({ plan, meta }: { plan: ReceiptPlan; meta: ReceiptMeta }) {
  return (
    <>
      <div className="rv-h">이대로 저장할까요?</div>
      <p className="label" style={{ margin: 0 }}>
        {meta.date} · {meta.store || '구매처 없음'} · 식자재 {plan.updated.length + plan.added.length}개 반영
      </p>
      {plan.pastImpact && <PastImpactNotice impact={plan.pastImpact} receiptDate={meta.date} />}
      {plan.updated.length > 0 && <UpdatedIngredients updated={plan.updated} />}
      {plan.added.length > 0 && <AddedIngredients added={plan.added} />}
      <AffectedMenus menus={plan.affectedMenus} />
      {(plan.skipped.length > 0 || plan.unitMismatched.length > 0) && <SkippedItems plan={plan} />}
      <p className="hint" style={{ marginTop: 16 }}>
        틀린 곳이 있으면 ‘수정하기’를 눌러 고친 뒤 다시 확인하세요.
      </p>
    </>
  )
}

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <div className="rv-sec">
      <span className="label">{title}</span>
      {children}
    </div>
  )
}

interface PastImpactNoticeProps {
  impact: NonNullable<ReceiptPlan['pastImpact']>
  receiptDate: string
}

function PastImpactNotice({ impact, receiptDate }: PastImpactNoticeProps) {
  return (
    <Section title="지난 장부가 바뀌어요">
      <p className="hint warn-t" style={{ margin: '6px 0 0' }}>
        영수증 날짜({formatMonthDay(receiptDate)})부터 단가가 적용돼서{' '}
        <b className="num">
          {formatMonthDay(impact.first)}~{formatMonthDay(impact.last)}
        </b>{' '}
        ({impact.days}일) 이익이{' '}
        <b className="num">
          {impact.delta > 0 && '+'}
          {formatWon(impact.delta)}
        </b>{' '}
        바뀌어요. 맞으면 저장하세요.
      </p>
    </Section>
  )
}

function UpdatedIngredients({ updated }: { updated: ReceiptPlan['updated'] }) {
  return (
    <Section title="단가가 바뀌는 식자재">
      <ul className="list">
        {updated.map(({ ingredient, before, after }) => {
          const change = percentChange(before, after)
          return (
            <li key={ingredient.id} className="li">
              <div className="grow">
                <div className="t">{ingredient.name}</div>
                <div className="s num">
                  {formatUnitPrice(before)}원<span className="arrow">→</span>
                  {formatUnitPrice(after)}원 / 1{ingredient.unit}
                </div>
              </div>
              <div className="r">
                <span className={classNames('pill num', change > 0 && 'warn')}>{signed(change)}%</span>
              </div>
            </li>
          )
        })}
      </ul>
    </Section>
  )
}

function AddedIngredients({ added }: { added: ReceiptPlan['added'] }) {
  return (
    <Section title="새로 추가하는 식자재">
      <ul className="list">
        {added.map((item) => (
          <li key={item.key} className="li">
            <div className="grow">
              <div className="t">{item.name}</div>
              <div className="s num">
                {formatNumber(item.qty)}
                {item.unit} {formatWon(item.amount)}
              </div>
            </div>
            <div className="r num s">
              1{item.unit}당 {formatUnitPrice(item.amount / item.qty)}원
            </div>
          </li>
        ))}
      </ul>
    </Section>
  )
}

function AffectedMenus({ menus }: { menus: ReceiptPlan['affectedMenus'] }) {
  if (!menus.length) {
    return (
      <Section title="원가가 바뀌는 메뉴">
        <p className="hint">바뀌는 메뉴가 없어요.</p>
      </Section>
    )
  }
  const rows = menus.map(({ menu, before, after }) => ({
    menu,
    before,
    after,
    rateBefore: before / menu.price,
    rateAfter: after / menu.price,
  }))
  const hasNewHighCost = rows.some(
    ({ rateBefore, rateAfter }) => rateAfter >= HIGH_COST_RATE && rateBefore < HIGH_COST_RATE,
  )
  return (
    <Section title="원가가 바뀌는 메뉴">
      <ul className="list">
        {rows.map(({ menu, before, after, rateBefore, rateAfter }) => (
          <li key={menu.id} className="li">
            <div className="grow">
              <div className="t">{menu.name}</div>
              <div className="s num">
                원가 {formatWon(before)}
                <span className="arrow">→</span>
                {formatWon(after)}
              </div>
            </div>
            <div className="r num">
              <div className={classNames('t', rateAfter >= HIGH_COST_RATE && 'warn-t')}>
                {(rateAfter * 100).toFixed(1)}%
              </div>
              <div className="s">원가율 (전 {(rateBefore * 100).toFixed(1)}%)</div>
            </div>
          </li>
        ))}
      </ul>
      {hasNewHighCost && <p className="hint warn-t">원가율이 40%를 넘는 메뉴가 생겨요.</p>}
    </Section>
  )
}

function SkippedItems({ plan: { skipped, unitMismatched } }: { plan: ReceiptPlan }) {
  return (
    <Section title="저장하지 않는 품목">
      <ul className="list">
        {skipped.map((item) => (
          <li key={item.key} className="li">
            <div className="grow">
              <div className="t">{item.name || '이름 없음'}</div>
              <div className="s">{item.match === 'skip' ? '저장 안 함으로 선택' : '양이나 금액이 비어 있어요'}</div>
            </div>
          </li>
        ))}
        {unitMismatched.map(({ item, ingredient }) => (
          <li key={item.key} className="li">
            <div className="grow">
              <div className="t">{item.name}</div>
              <div className="s warn-t">
                단위가 달라요 (영수증 {item.unit} · {ingredient.name} {ingredient.unit})
              </div>
            </div>
          </li>
        ))}
      </ul>
    </Section>
  )
}
