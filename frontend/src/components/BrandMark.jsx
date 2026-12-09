// Logo: stacked layers, for several businesses in one place.
export default function BrandMark({ size = 40 }) {
  return (
    <svg width={size} height={size} viewBox="0 0 48 48" fill="none" aria-hidden="true">
      <path d="M24 6 42 15 24 24 6 15Z" fill="currentColor" opacity=".16" />
      <path
        d="M24 6 42 15 24 24 6 15ZM6 24l18 9 18-9M6 33l18 9 18-9"
        stroke="currentColor"
        strokeWidth="2.5"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  )
}
