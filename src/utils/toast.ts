export interface ToastData {
  id: number;
  message: string;
  action?: { label: string; onClick: () => void };
}

let nextToastId = 0;
let listener: ((toast: ToastData) => void) | null = null;

export function setToastListener(nextListener: typeof listener) {
  listener = nextListener;
}

export function showToast(message: string, action?: ToastData['action']) {
  listener?.({ id: ++nextToastId, message, action });
}
