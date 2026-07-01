type RequestProgressListener = (active: boolean) => void;

let activeRequestCount = 0;
const listeners = new Set<RequestProgressListener>();

function notifyListeners() {
  const active = activeRequestCount > 0;
  listeners.forEach((listener) => listener(active));
}

export function beginRequest() {
  activeRequestCount += 1;
  notifyListeners();
}

export function endRequest() {
  activeRequestCount = Math.max(0, activeRequestCount - 1);
  notifyListeners();
}

export function subscribeRequestProgress(listener: RequestProgressListener) {
  listeners.add(listener);
  listener(activeRequestCount > 0);

  return () => {
    listeners.delete(listener);
  };
}

export function getActiveRequestCount() {
  return activeRequestCount;
}
