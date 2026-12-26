import { Button, Spinner } from "@/components/ui/controls";
import { Icon, type IconName } from "@/components/ui/icons";

/** The main button of the sign-in screens: the label, with its icon in a dark tile. */
export function SubmitButton({ icon, loading, children }: { icon: IconName; loading: boolean; children: string }) {
  return (
    <Button type="submit" variant="primary" size="lg" disabled={loading} aria-busy={loading || undefined} className="w-full !justify-between !pr-1.5">
      <span className="size-9" />
      {children}
      <span className="grid size-9 place-items-center rounded-lg bg-[#101112] text-[#c6ff3d]">
        {loading ? <Spinner size={18} /> : <Icon name={icon} size={20} />}
      </span>
    </Button>
  );
}
