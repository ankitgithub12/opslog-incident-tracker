import '@testing-library/jest-dom/vitest';
import { cleanup } from '@testing-library/react';
import { afterEach, vi } from 'vitest';

afterEach(() => {
  cleanup();
  localStorage.clear();
  vi.unstubAllGlobals();
});

// jsdom draws nothing, so opening a dialog only needs to make its content available.
HTMLDialogElement.prototype.showModal ??= function showModal() {
  this.open = true;
};
