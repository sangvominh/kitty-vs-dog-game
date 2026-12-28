export function Icon({ name, className = 'text-xl' }: { name: string; className?: string }) {
  return (
    <span aria-hidden="true" className={`material-icons-round ${className}`}>
      {name}
    </span>
  );
}
