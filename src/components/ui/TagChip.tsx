/** Chip compatta per un tag. */
export function TagChip({ name }: { name: string }) {
  return (
    <span className="rounded-full bg-surface-3 px-2 py-0.5 text-[10px] text-zinc-300">
      #{name}
    </span>
  );
}
