import MenuThumbnail from '../../components/MenuThumbnail'
import { menuSales } from '../../lib/calc'
import { classNames } from '../../lib/classNames'
import { useStore } from '../../state/store'

const TOP_COUNT = 3
const MIN_BAR_PERCENT = 2

export default function TopMenusCard({ dates }: { dates: string[] }) {
  const menus = menuSales(useStore(), dates).slice(0, TOP_COUNT)
  return (
    <section className="rd-card" aria-labelledby="mx-top">
      <div className="rd-ch">
        <h2 className="rd-h2" id="mx-top">
          메뉴별로 남긴 돈
        </h2>
        <span className="rd-aside">TOP {TOP_COUNT}</span>
      </div>
      <div style={{ marginTop: 6 }}>
        {menus.map(({ menu, count, profit }, index) => (
          <div key={menu.id} className={classNames('rd-rank', index === 0 && 'first')}>
            <MenuThumbnail src={menu.img} />
            <div className="grow">
              <div className="hd">
                <span>{menu.name}</span>
                <b className="num">{(profit / 10_000).toFixed(1)}만원</b>
              </div>
              <div className="bot">
                <div>
                  <i style={{ width: `${Math.max(MIN_BAR_PERCENT, (profit / menus[0].profit) * 100).toFixed(0)}%` }} />
                </div>
                <small className="num">{count}개</small>
              </div>
            </div>
          </div>
        ))}
      </div>
      <p className="rd-foot">고정비를 빼기 전, 메뉴가 벌어온 돈이에요.</p>
    </section>
  )
}
