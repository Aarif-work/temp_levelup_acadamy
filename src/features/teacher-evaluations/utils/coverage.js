export function getCoveragePercentage(item) {
  if (!item) return null;
  const topics = item.curriculum_coverage?.topics || [];
  const covered =
    item.curriculum_coverage?.covered_topics_count ??
    topics.filter((t) => t.status === 'covered').length;
  const total = item.curriculum_coverage?.total_topics_count || topics.length;
  const computed = total > 0 ? Math.round((covered / total) * 100) : null;

  if (item.coverage_percentage != null && Number(item.coverage_percentage) > 0) {
    return Number(item.coverage_percentage);
  }
  if (
    item.curriculum_coverage?.coverage_percentage != null &&
    Number(item.curriculum_coverage.coverage_percentage) > 0
  ) {
    return Number(item.curriculum_coverage.coverage_percentage);
  }
  if (computed != null) {
    return computed;
  }
  if (item.coverage_percentage != null) {
    return Number(item.coverage_percentage);
  }
  return item.curriculum_coverage?.coverage_percentage ?? null;
}
