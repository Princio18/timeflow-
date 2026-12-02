export default function BrandMark({ className, ...props }) {
  return (
    <svg
      viewBox="0 0 32 32"
      fill="none"
      stroke="currentColor"
      strokeWidth="3"
      aria-hidden="true"
      className={className}
      {...props}
    >
      <circle cx="16" cy="16" r="13" />
      <path d="M16 8v8l5 3" strokeLinecap="round" />
    </svg>
  );
}
