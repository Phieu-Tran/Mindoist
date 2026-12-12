import { useTranslation } from 'react-i18next';
import { TaskProperties, TaskPropertyRow } from '@/ui/blocks/task-properties/component';
import { taskPropertyRegistry, type TaskPropertyDefinition } from './property-registry';
import { ColorField } from './properties/ColorField';
import { DeadlineField } from './properties/DeadlineField';
import { EstimateField } from './properties/EstimateField';
import { PlannedTimeField } from './properties/PlannedTimeField';
import { PriorityField } from './properties/PriorityField';
import { ProjectField } from './properties/ProjectField';
import { RecurrenceField } from './properties/RecurrenceField';
import { TagsField } from './properties/TagsField';
import type { TaskPropertyEditorProps } from './properties/types';

/** Rows in the order a planner reads them: where it belongs, how urgent, when, how long, how often. */
const ORDER = ['project', 'priority', 'tags', 'color', 'deadline', 'plannedTime', 'estimate', 'recurrence'] as const;

function PropertyField({ definition, editor }: { definition: TaskPropertyDefinition; editor: TaskPropertyEditorProps }) {
  const { draft } = editor;
  switch (definition.id) {
    case 'project': return <ProjectField taskId={editor.taskId} value={draft.projectId} projects={editor.projects} save={editor.save} onChange={(value) => editor.onDraftChange('projectId', value)} />;
    case 'tags': return <TagsField taskId={editor.taskId} value={draft.tagIds} tags={editor.tags} save={editor.save} onChange={(value) => editor.onDraftChange('tagIds', value)} onCreateTag={editor.onCreateTag} onUpdateTag={editor.onUpdateTag} onDeleteTag={editor.onDeleteTag} />;
    case 'priority': return <PriorityField taskId={editor.taskId} value={draft.priority} save={editor.save} onChange={(value) => editor.onDraftChange('priority', value)} />;
    case 'color': return <ColorField taskId={editor.taskId} value={draft.color} save={editor.save} onChange={(value) => editor.onDraftChange('color', value)} onPreview={editor.onColorPreview} />;
    case 'deadline': return <DeadlineField taskId={editor.taskId} deadlineDate={draft.deadlineDate} deadlineTime={draft.deadlineTime} deadlineTimeZone={editor.deadlineTimeZone} startDate={draft.startDate} save={editor.save} onDeadlineDateChange={(value) => editor.onDraftChange('deadlineDate', value)} onDeadlineTimeChange={(value) => editor.onDraftChange('deadlineTime', value)} onStartDateChange={(value) => editor.onDraftChange('startDate', value)} />;
    case 'plannedTime': return <PlannedTimeField taskId={editor.taskId} defaultDate={draft.deadlineDate} onChanged={editor.onTasksChanged} />;
    case 'estimate': return <EstimateField taskId={editor.taskId} value={draft.estimateMin} save={editor.save} onChange={(value) => editor.onDraftChange('estimateMin', value)} />;
    case 'recurrence': return <RecurrenceField taskId={editor.taskId} value={draft} save={editor.save} onChange={(key, value) => {
      if (key === 'recurrencePreset') editor.onDraftChange(key, value as TaskPropertyEditorProps['draft']['recurrencePreset']);
      else if (key === 'customRrule') editor.onDraftChange(key, value as string);
      else if (key === 'recurrenceBasis') editor.onDraftChange(key, value as TaskPropertyEditorProps['draft']['recurrenceBasis']);
      else editor.onDraftChange(key, value as TaskPropertyEditorProps['draft']['recurringResetMode']);
    }} />;
  }
}

/**
 * The task's properties as the kit's property list (label | value rows). Mindoist's own pickers sit in the value
 * column: they save on change and carry the colour, repeat, planned-time and reminder logic the kit pickers lack.
 */
export function TaskPropertyEditor(props: TaskPropertyEditorProps) {
  const { t } = useTranslation('tasks');
  const labels: Record<TaskPropertyDefinition['id'], string> = {
    project: t('detail.project'),
    priority: t('detail.priority'),
    tags: t('detail.tags'),
    color: t('detail.color'),
    deadline: props.draft.startDate ? t('detail.timeline') : t('detail.deadline'),
    plannedTime: t('detail.plannedTime'),
    estimate: t('detail.duration', 'Duration'),
    recurrence: t('detail.recurrence'),
  };
  const definitions = ORDER.map(id => taskPropertyRegistry.find(definition => definition.id === id)!);
  return (
    <TaskProperties
      value={{}}
      onChange={() => undefined}
      hideDue
      title={null}
      data-testid="task-property-registry"
      className="gap-1.5 rounded-xl bg-default/25 p-3"
    >
      {definitions.map(definition => (
        <TaskPropertyRow
          key={definition.id}
          label={labels[definition.id]}
          alignTop={definition.id === 'plannedTime' || definition.id === 'recurrence' || definition.id === 'deadline'}
          data-property={definition.id}
          data-property-section={definition.section}
        >
          <PropertyField definition={definition} editor={props} />
        </TaskPropertyRow>
      ))}
    </TaskProperties>
  );
}
