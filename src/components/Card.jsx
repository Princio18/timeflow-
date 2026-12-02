export default function Card({ className = "", children, ...props }) {
  return (
    <section
      className={`rounded-2xl border border-border bg-surface p-6 shadow-lg ${className}`}
      {...props}
    >
      {children}
    </section>
  );
}
