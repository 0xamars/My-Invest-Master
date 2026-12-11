import { numberToneClass } from "@/lib/format/numbers";
import { cn } from "@/lib/utils";

export function SignedFigure({
  value,
  text,
  className,
}: {
  value: number;
  text: string;
  className?: string;
}) {
  return <span className={cn(numberToneClass(value), className)}>{text}</span>;
}
