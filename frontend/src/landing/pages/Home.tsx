import Layout from '../Layout'
import BizTypes from './home/BizTypes'
import DayWithDomain from './home/DayWithDomain'
import Faq from './home/Faq'
import FinalCta from './home/FinalCta'
import Hero from './home/Hero'
import MenuMargins from './home/MenuMargins'
import './home/home.css'

export default function Home() {
  return (
    <Layout
      isHome
      title="domain | 메뉴 하나 팔면 얼마 남는지 1분이면 알아요"
      description="외식업 사장님을 위한 메뉴별 실제 마진 계산 앱. 식자재 원가와 수수료를 빼고 오늘 남은 돈을 1분 만에 확인하세요. 베타 기간 무료."
    >
      <Hero />
      <BizTypes />
      <DayWithDomain />
      <MenuMargins />
      <Faq />
      <FinalCta />
    </Layout>
  )
}
