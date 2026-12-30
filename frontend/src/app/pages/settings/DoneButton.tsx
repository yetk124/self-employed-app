/** 바꾸는 즉시 저장되는 설정 창의 닫기 버튼 */
export default function DoneButton({ onClick }: { onClick: () => void }) {
  return (
    <button className="rd-cta" onClick={onClick}>
      확인
    </button>
  )
}
