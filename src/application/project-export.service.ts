import type { ProjectDto, ProjectExportData } from "@/domain/types";
import { boardRepo } from "@/infrastructure/repositories/board.repo";
import { eventsRepo } from "@/infrastructure/repositories/events.repo";
import { labelsRepo } from "@/infrastructure/repositories/labels.repo";
import { projectsRepo } from "@/infrastructure/repositories/projects.repo";
import { sprintsRepo } from "@/infrastructure/repositories/sprints.repo";

export const projectExportService = {
  async load(project: ProjectDto): Promise<ProjectExportData> {
    const projectCreatedAt = await projectsRepo.createdAt(project.id);
    if (!projectCreatedAt) throw new Error("Datum kreiranja projekta nije pronađen");

    const [members, columns, sprints, stories, activities, labels, storyLabels] = await Promise.all([
      projectsRepo.membersForExport(project.id),
      boardRepo.columns(project.id),
      sprintsRepo.listForExport(project.id),
      boardRepo.storiesForExport(project.id),
      eventsRepo.listForExport(project.id),
      labelsRepo.list(project.id),
      labelsRepo.links(project.id),
    ]);

    const storyIds = stories.map((story) => story.id);
    const sprintIds = sprints.map((sprint) => sprint.id);
    const [tasks, comments, retrospectives] = await Promise.all([
      boardRepo.tasksForStories(storyIds),
      boardRepo.commentsForStoriesExport(storyIds),
      sprintsRepo.retroItemsForSprintsExport(sprintIds),
    ]);

    return {
      formatVersion: 2,
      exportedAt: new Date().toISOString(),
      project: {
        id: project.id,
        name: project.name,
        key: project.key,
        githubRepo: project.repoUrl,
        createdAt: projectCreatedAt.toISOString(),
      },
      members,
      columns,
      sprints,
      stories,
      tasks,
      comments,
      retrospectives,
      activities,
      labels,
      storyLabels,
    };
  },
};
