const nameCollator = new Intl.Collator("el", { sensitivity: "base", numeric: true });

/** Greek alphabetical order. Done here because Postgres sorts names differently on every install. */
export function compareNames(left: string, right: string): number {
  return nameCollator.compare(left, right);
}
