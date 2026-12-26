"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Button, Field } from "@/components/ui/controls";
import { Icon } from "@/components/ui/icons";
import { useToast } from "@/components/ui/overlay";
import { Select } from "@/components/ui/select";
import { translateError } from "@/i18n/errors";
import { useI18n } from "@/i18n/I18nProvider";
import { acceptQaSessionAction } from "@/lib/actions/qa.actions";

export function AcceptQa({ token, projects }: { token: string; projects: { id: string; name: string }[] }) {
  const router = useRouter();
  const showToast = useToast();
  const { dict, locale } = useI18n();
  const t = dict.testing;
  const [projectId, setProjectId] = useState(projects[0].id);
  const [loading, setLoading] = useState(false);

  const accept = async () => {
    setLoading(true);
    const result = await acceptQaSessionAction(token, projectId);
    if (result.ok) return router.push(`/projects/${projectId}/testing`);
    showToast(translateError(result.error, locale), false);
    setLoading(false);
  };

  return (
    <div className="flex flex-col gap-4">
      <Field group label={t.testerProject} hint={t.acceptHint}>
        <Select
          label={t.testerProject}
          value={projectId}
          onChange={setProjectId}
          options={projects.map((project) => ({ value: project.id, label: project.name, icon: <Icon name="folder" className="text-mute" /> }))}
        />
      </Field>
      <Button variant="primary" size="lg" icon="check" loading={loading} onClick={() => void accept()}>{t.accept}</Button>
    </div>
  );
}
