import type { ProjectImportData } from "@/domain/validation/project-import.schema";
import {
  findExistingProjectImport,
  insertImportedProject,
  type ExistingProjectImport,
  type ProjectImportResult,
} from "@/infrastructure/repositories/project-import.repo";

export const projectImportService = {
  /** Only imports into projects this user belongs to are reported. */
  findExistingImport(sourceProjectId: string, userId: string): Promise<ExistingProjectImport | null> {
    return findExistingProjectImport(sourceProjectId, userId);
  },

  import(
    data: ProjectImportData,
    importer: { id: string; email: string },
    confirmDuplicate: boolean,
  ): Promise<ProjectImportResult> {
    return insertImportedProject(data, importer, confirmDuplicate);
  },
};
