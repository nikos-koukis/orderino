/** What every server action returns: either done, or a message in Greek to show as is. */
export type ActionResult = { ok: true } | { ok: false; message: string };

export const actionDone: ActionResult = { ok: true };

export function actionFailed(message: string): ActionResult {
  return { ok: false, message };
}
