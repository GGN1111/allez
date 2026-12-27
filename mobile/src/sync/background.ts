import * as BackgroundTask from 'expo-background-task';
import * as TaskManager from 'expo-task-manager';
import { getSession, restoreSession } from '../auth/session';
import { syncNow } from './service';

const TASK = 'allez-sync';

TaskManager.defineTask(TASK, async () => {
  await restoreSession();
  const session = getSession();
  if (session.status !== 'signedIn' || session.expired) return BackgroundTask.BackgroundTaskResult.Success;
  return (await syncNow()) ? BackgroundTask.BackgroundTaskResult.Success : BackgroundTask.BackgroundTaskResult.Failed;
});

/** The system decides when to run it, at most every 15 minutes. It is a safety net: most syncs happen in the app. */
export async function registerBackgroundSync() {
  try {
    await BackgroundTask.registerTaskAsync(TASK, { minimumInterval: 15 });
  } catch (error) {
    console.warn('Background sync is not available.', error); // for example on the iOS simulator
  }
}
