import { Spinner } from "@/components/ui/controls";

export default function Loading() {
  return (
    <div className="flex justify-center py-24 text-mute">
      <Spinner size={28} />
    </div>
  );
}
