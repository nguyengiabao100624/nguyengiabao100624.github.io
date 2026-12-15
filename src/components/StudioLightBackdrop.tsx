export default function StudioLightBackdrop() {
  return (
    <div
      className="pointer-events-none fixed inset-0 -z-10"
      aria-hidden="true"
      style={{ background: 'var(--overhead-glow)' }}
    />
  )
}
