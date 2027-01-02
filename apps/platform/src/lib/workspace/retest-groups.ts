export type RetestStatus = { status: string };

export function groupRetests<T extends RetestStatus>(items: T[]) {
  return {
    awaiting: items.filter((item) => item.status === "assigned" || item.status === "in_progress"),
    blocked: items.filter((item) => item.status === "blocked"),
    completed: items.filter((item) => item.status === "passed" || item.status === "failed"),
  };
}
