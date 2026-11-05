import type { FieldPath, FieldValues, UseFormReturn } from 'react-hook-form';

type FieldIssue = { path: string; message: string };

export function applyFieldIssues<TFieldValues extends FieldValues>(
  form: {
    getValues: () => TFieldValues;
    setError: UseFormReturn<TFieldValues>['setError'];
  },
  issues: FieldIssue[],
): number {
  const values = form.getValues();
  let mappedIssueCount = 0;

  for (const issue of issues) {
    if (Object.prototype.hasOwnProperty.call(values, issue.path)) {
      mappedIssueCount += 1;
      form.setError(issue.path as FieldPath<TFieldValues>, {
        type: 'server',
        message: issue.message,
      });
      continue;
    }

    form.setError('root', {
      type: 'server',
      message: issue.message,
    });
  }

  return mappedIssueCount;
}
