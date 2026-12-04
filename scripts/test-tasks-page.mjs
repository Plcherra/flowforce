import path from "node:path";
import { fileURLToPath } from "node:url";
import jiti from "jiti";

const rootDir = path.dirname(fileURLToPath(import.meta.url));
const importTs = jiti(import.meta.url, {
  jsx: true,
  alias: {
    "@": path.join(rootDir, "..", "src"),
  },
});

const { runSimpleTaskWorkflowTests } = importTs(
  "../src/features/tasks/utils/simpleTaskWorkflow.test.ts",
);
const { runTaskCardCompleteTests } = importTs(
  "../src/features/tasks/components/taskCardComplete.test.ts",
);
const { runStatusTabLayoutTests } = importTs(
  "../src/features/tasks/utils/statusTabLayout.test.ts",
);
const { runStatusHintTests } = importTs(
  "../src/features/tasks/utils/statusHint.test.ts",
);
const { runReadinessFilterTests } = importTs(
  "../src/features/tasks/utils/readinessFilters.test.ts",
);
const { runTaskKindTests } = importTs(
  "../src/features/tasks/utils/taskKind.test.ts",
);
const { runTaskCreateLevelTests } = importTs(
  "../src/features/tasks/utils/taskCreateLevel.test.ts",
);
const { runHandoverTaskTests } = importTs(
  "../src/features/forms/utils/handoverTask.test.ts",
);
const { runTaskScheduleTests } = importTs(
  "../src/features/tasks/utils/taskSchedule.test.ts",
);
const { runTaskDueTimingTests } = importTs(
  "../src/features/tasks/utils/taskDueTiming.test.ts",
);
const { runTaskListSortTests } = importTs(
  "../src/features/tasks/utils/taskListSort.test.ts",
);
const { runTaskListGroupTests } = importTs(
  "../src/features/tasks/utils/taskListGroup.test.ts",
);
const { runTomorrowShiftTests } = importTs(
  "../src/features/scheduling/utils/tomorrowShift.test.ts",
);
const { runTaskCreateAccessTests } = importTs(
  "../src/features/tasks/utils/taskCreateAccess.test.ts",
);
const { runExecutionUpdateTests } = importTs(
  "../src/features/tasks/utils/executionUpdate.test.ts",
);
const { runTaskStatusTransitionTests } = importTs(
  "../src/features/tasks/utils/taskStatusTransitions.test.ts",
);
const { runUseTaskCommentsEffectDepTests } = importTs(
  "../src/features/tasks/hooks/useTaskComments.test.ts",
);
const { runTaskNotificationSchemaTests } = importTs(
  "../src/features/tasks/repositories/taskNotificationsRepository.test.ts",
);
const { runListIssueTests } = importTs(
  "../src/features/tasks/utils/listIssues.test.ts",
);
const { runTaskPointsTotalTests } = importTs(
  "../src/features/performance/utils/taskPointsTotal.test.ts",
);
const { runListIssueInsertTests } = importTs(
  "../src/features/tasks/utils/listIssueInsert.test.ts",
);
const { runListIssueGatherTests } = importTs(
  "../src/features/tasks/utils/listIssueGather.test.ts",
);
const { runChecklistFormTests } = importTs(
  "../src/features/forms/utils/checklistForms.test.ts",
);
const { runShiftChecklistListTests } = importTs(
  "../src/features/forms/utils/shiftChecklistLists.test.ts",
);
const { runShiftWeekdayTaskTests } = importTs(
  "../src/features/tasks/utils/shiftWeekdayTask.test.ts",
);
const { runClosingNoteTests } = importTs(
  "../src/features/forms/utils/closingNotes.test.ts",
);
const { runMyShiftViewTests } = importTs(
  "../src/features/tasks/utils/myShiftView.test.ts",
);
const { runChecklistProgressTests } = importTs(
  "../src/features/tasks/utils/checklistProgress.test.ts",
);
const { runAssignChecklistFormTests } = importTs(
  "../src/features/forms/utils/assignChecklistForm.test.ts",
);
const { runWeekdayTaskDraftTests } = importTs(
  "../src/features/tasks/utils/weekdayTaskDraft.test.ts",
);
const { runTaskAssigneeScopeTests } = importTs(
  "../src/features/tasks/utils/taskAssigneeScope.test.ts",
);
const { runTaskAudienceTests } = importTs(
  "../src/features/tasks/utils/taskAudience.test.ts",
);
const { runTaskCreateGrantStoreTests } = importTs(
  "../src/features/roles/constants/taskCreateGrantStore.test.ts",
);
const { runMyShiftReloadTests } = importTs(
  "../src/features/tasks/utils/myShiftReload.test.ts",
);
const { runFormShiftLinkTests } = importTs(
  "../src/features/forms/utils/formShiftLink.test.ts",
);
const { runTodayShiftMonitorTests } = importTs(
  "../src/features/tasks/utils/todayShiftMonitor.test.ts",
);
const { runShiftLinkedFormsTests } = importTs(
  "../src/features/scheduling/utils/shiftLinkedForms.test.ts",
);
const { runFormsSurfaceTests } = importTs(
  "../src/features/forms/utils/formsSurface.test.ts",
);
const { runCsvFormFieldsTests } = importTs(
  "../src/features/forms/utils/csvFormFields.test.ts",
);
const { runShiftTaskWriteTests } = importTs(
  "../src/features/tasks/utils/shiftTaskWrite.test.ts",
);
const { runPeoplePickerFilterTests } = importTs(
  "../src/components/people/peoplePickerFilter.test.ts",
);
const { runFormLifecycleTests } = importTs(
  "../src/features/forms/utils/formLifecycle.test.ts",
);
importTs("../src/features/forms/utils/submissionTimestamp.test.ts");
importTs("../src/features/forms/utils/formFieldCatalog.test.ts");
const { runFormFieldRowTests } = importTs(
  "../src/features/forms/utils/formFieldRows.test.ts",
);
const { runFormTemplateTests } = importTs(
  "../src/features/forms/utils/formTemplates.test.ts",
);
const { runImportFormFieldTests } = importTs(
  "../src/features/forms/utils/importFormFields.test.ts",
);
const { runFormEditorLayoutTests } = importTs(
  "../src/features/forms/utils/formEditorLayout.test.ts",
);
const { runFormulaValueTests } = importTs(
  "../src/features/forms/utils/formulaValue.test.ts",
);
const { runSubmissionValueTests } = importTs(
  "../src/features/forms/utils/submissionValue.test.ts",
);
const { runFormTemplateCopyTests } = importTs(
  "../src/features/forms/utils/formTemplateCopy.test.ts",
);
const { runFormsReadinessTests } = importTs(
  "../src/features/forms/utils/formsReadiness.test.ts",
);
const { runSubmissionLoadStateTests } = importTs(
  "../src/features/forms/utils/submissionLoadState.test.ts",
);
const { runFormDistributionTests } = importTs(
  "../src/features/forms/utils/formDistribution.test.ts",
);
const { runScheduledRoleListTests } = importTs(
  "../src/features/tasks/utils/scheduledRoleLists.test.ts",
);
const { runOpsInviteFlowTests } = importTs(
  "../src/features/employees/utils/opsInviteFlow.test.ts",
);
const { runDateFnsLocaleTests } = importTs("../src/i18n/dateFnsLocale.test.ts");
const { runTaskDateFormatTests } = importTs(
  "../src/features/tasks/utils/taskDateFormat.test.ts",
);
const { runTaskListRowClosureTests } = importTs(
  "../src/features/tasks/utils/taskListRowClosure.test.ts",
);
const { runTaskListRowLeadingTests } = importTs(
  "../src/features/tasks/components/taskListRowLeading.test.ts",
);

runSimpleTaskWorkflowTests();
runTaskCardCompleteTests();
runStatusTabLayoutTests();
runStatusHintTests();
runReadinessFilterTests();
runTaskKindTests();
runTaskCreateLevelTests();
runHandoverTaskTests();
runDateFnsLocaleTests();
runTaskDateFormatTests();
runTaskListRowClosureTests();
runTaskListRowLeadingTests();
runTaskScheduleTests();
runTaskDueTimingTests();
runTaskListSortTests();
runTaskListGroupTests();
runTomorrowShiftTests();
runTaskCreateAccessTests();
runExecutionUpdateTests();
runTaskStatusTransitionTests();
runUseTaskCommentsEffectDepTests();
runTaskNotificationSchemaTests();
runListIssueTests();
runTaskPointsTotalTests();
runListIssueInsertTests();
runListIssueGatherTests();
runChecklistFormTests();
runShiftChecklistListTests();
runShiftWeekdayTaskTests();
runClosingNoteTests();
runMyShiftViewTests();
runChecklistProgressTests();
runAssignChecklistFormTests();
runWeekdayTaskDraftTests();
runTaskAssigneeScopeTests();
runTaskAudienceTests();
runTaskCreateGrantStoreTests();
runMyShiftReloadTests();
runFormShiftLinkTests();
runTodayShiftMonitorTests();
runShiftLinkedFormsTests();
runFormsSurfaceTests();
runCsvFormFieldsTests();
runShiftTaskWriteTests();
runPeoplePickerFilterTests();
runFormLifecycleTests();
runFormFieldRowTests();
runFormTemplateTests();
runImportFormFieldTests();
runFormEditorLayoutTests();
runFormulaValueTests();
runSubmissionValueTests();
runFormTemplateCopyTests();
runFormsReadinessTests();
runSubmissionLoadStateTests();
runFormDistributionTests();
runScheduledRoleListTests();
const { runCafeStarterTests, runCafeStarterApplyTests } = importTs(
  "../src/features/forms/utils/cafeStarter.test.ts",
);
runCafeStarterTests();
await runCafeStarterApplyTests();
runOpsInviteFlowTests();
console.log("tasks page tests passed");
