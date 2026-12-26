"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/controls";
import { useToast } from "@/components/ui/overlay";
import { translateError } from "@/i18n/errors";
import { useI18n } from "@/i18n/I18nProvider";
import { acceptInviteAction } from "@/lib/actions/projects.actions";

export function JoinButton({ token }: { token: string }) {
  const router = useRouter();
  const showToast = useToast();
  const { dict, locale } = useI18n();
  const [loading, setLoading] = useState(false);
  const join = async () => {
    setLoading(true);
    const result = await acceptInviteAction(token);
    if (result.ok) {
      router.push(`/projects/${result.data.projectId}/board`);
      return;
    }
    showToast(translateError(result.error, locale), false);
    setLoading(false);
  };
  return (
    <Button variant="primary" size="lg" icon="userPlus" loading={loading} onClick={() => void join()}>
      {dict.join.accept}
    </Button>
  );
}
