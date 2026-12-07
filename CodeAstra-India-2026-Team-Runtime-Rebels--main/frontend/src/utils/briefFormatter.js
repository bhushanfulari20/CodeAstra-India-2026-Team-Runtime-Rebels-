/**
 * Pure formatting and initialization helpers for the BriefReady Project Brief Editor.
 * Keeps original API analysis immutable while building editable brief text and
 * clean clipboard output.
 */

function formatRequirementItems(items = []) {
  if (!Array.isArray(items) || items.length === 0) {
    return '';
  }

  return items
    .map((item) => {
      const title = item.title || 'Untitled';
      const detail = item.explanation ? `: ${item.explanation}` : '';
      const impact = item.impact ? ` (Impact: ${item.impact})` : '';
      return `- ${title}${detail}${impact}`;
    })
    .join('\n');
}

function formatBulletList(items = []) {
  if (!Array.isArray(items) || items.length === 0) {
    return '';
  }
  return items.map((line) => `- ${line}`).join('\n');
}

export function createInitialEditedBrief(analysisResult) {
  if (!analysisResult) {
    return {
      title: '',
      summary: '',
      confirmedText: '',
      unclearText: '',
      missingText: '',
    };
  }

  const confirmedFromItems = formatRequirementItems(
    analysisResult.confirmedRequirements,
  );
  const unclearFromItems = formatRequirementItems(
    analysisResult.unclearRequirements,
  );
  const missingFromItems = formatRequirementItems(
    analysisResult.missingDecisions,
  );

  return {
    title: analysisResult.projectBrief?.title || 'Project Brief',
    summary: analysisResult.projectBrief?.summary || '',
    confirmedText:
      confirmedFromItems ||
      formatBulletList(analysisResult.projectBrief?.confirmedScope),
    unclearText:
      unclearFromItems ||
      formatBulletList(analysisResult.projectBrief?.pendingClarifications),
    missingText:
      missingFromItems ||
      formatBulletList(analysisResult.projectBrief?.assumptionsAndRisks),
  };
}

export function groupClientQuestions(questions = []) {
  if (!Array.isArray(questions) || questions.length === 0) {
    return [];
  }

  const groupsMap = new Map();
  for (const item of questions) {
    const groupName = item?.group?.trim() || 'General';
    if (!groupsMap.has(groupName)) {
      groupsMap.set(groupName, []);
    }
    groupsMap.get(groupName).push(item);
  }

  return Array.from(groupsMap.entries()).map(([group, items]) => ({
    group,
    items,
  }));
}

export function formatClientQuestionsText(questions = []) {
  const grouped = groupClientQuestions(questions);
  if (grouped.length === 0) {
    return 'No clarification questions.';
  }

  return grouped
    .map(
      ({ group, items }) =>
        `${group}\n${items.map((q, idx) => `${idx + 1}. ${q.question}`).join('\n')}`,
    )
    .join('\n\n');
}

export function formatDeliverablesText(deliverables = []) {
  if (!Array.isArray(deliverables) || deliverables.length === 0) {
    return 'No deliverables listed.';
  }

  return deliverables
    .map((item) => {
      const box = item.completed ? '[x]' : '[ ]';
      const category = item.category ? ` (${item.category})` : '';
      const desc = item.description ? ` — ${item.description}` : '';
      return `- ${box} ${item.title}${category}${desc}`;
    })
    .join('\n');
}

export function formatCompleteBriefText({
  editedBrief,
  originalRequest,
  deliverables,
  clientQuestions,
}) {
  const title = editedBrief?.title?.trim() || 'Project Brief';
  const summary = editedBrief?.summary?.trim() || 'Not specified.';
  const confirmed = editedBrief?.confirmedText?.trim() || 'None confirmed.';
  const unclear = editedBrief?.unclearText?.trim() || 'None flagged.';
  const missing = editedBrief?.missingText?.trim() || 'None identified.';
  const deliverablesBlock = formatDeliverablesText(deliverables);
  const questionsBlock = formatClientQuestionsText(clientQuestions);
  const rawRequest = originalRequest?.trim() || 'Not provided.';

  return [
    `# ${title}`,
    '',
    '## Project Overview',
    summary,
    '',
    '## Confirmed Requirements',
    confirmed,
    '',
    '## Unclear Requirements',
    unclear,
    '',
    '## Missing Decisions',
    missing,
    '',
    '## Deliverables Checklist',
    deliverablesBlock,
    '',
    '## Questions for the Client',
    questionsBlock,
    '',
    '## Original Client Request',
    `"${rawRequest}"`,
  ].join('\n');
}
