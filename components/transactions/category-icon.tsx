import { Tag, icons } from "lucide-react";

export function CategoryIcon({
  name,
  className,
}: {
  name: string;
  className?: string;
}) {
  const Icon = icons[name as keyof typeof icons] ?? Tag; // Tag = fallback if the name doesn't exist
  return <Icon className={className} />;
}