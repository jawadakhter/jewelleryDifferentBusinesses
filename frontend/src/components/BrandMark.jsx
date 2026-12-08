// Simple gem icon used as the logo.
export default function BrandMark({ size = 40 }) {
  return (
    <svg width={size} height={size} viewBox="0 0 48 48" fill="none" aria-hidden="true">
      <path d="M14 8h20l8 10-18 22L6 18l8-10Z" fill="currentColor" opacity=".16" />
      <path
        d="M14 8h20l8 10-18 22L6 18l8-10ZM6 18h36M14 8l4 10 6 22M34 8l-4 10-6 22M18 18l6-10 6 10"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  )
}
