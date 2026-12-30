export default function Toggle({ on, onClick, label }: { on: boolean; onClick: () => void; label: string }) {
  return <button className="toggle" role="switch" aria-checked={on} onClick={onClick} aria-label={label} />
}
