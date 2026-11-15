let timerOperationQueue: Promise<void> = Promise.resolve();

/**
 * Serializa mutaciones y proyecciones del temporizador. Android puede entregar
 * el deep link del widget a la vez que la app vuelve a primer plano; sin esta
 * cola ambas rutas intentan escribir ajustes de SQLite simultáneamente.
 */
export function enqueueTimerOperation<T>(operation: () => Promise<T>): Promise<T> {
  const result = timerOperationQueue.then(operation, operation);
  timerOperationQueue = result.then(
    () => undefined,
    () => undefined,
  );
  return result;
}
