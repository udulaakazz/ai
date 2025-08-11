/**
 * Throttle function to limit the rate of function calls.
 * Similar to the implementation in the React package.
 */
export function throttle<T extends (...args: any[]) => any>(
  func: T,
  wait: number | undefined,
): T {
  if (wait === undefined) {
    return func;
  }

  let timeoutId: ReturnType<typeof setTimeout> | undefined;
  let lastExecTime = 0;

  return ((...args: Parameters<T>) => {
    const currentTime = Date.now();

    if (currentTime - lastExecTime > wait) {
      lastExecTime = currentTime;
      return func(...args);
    }

    if (timeoutId !== undefined) {
      clearTimeout(timeoutId);
    }

    timeoutId = setTimeout(() => {
      lastExecTime = Date.now();
      func(...args);
    }, wait - (currentTime - lastExecTime));
  }) as T;
}