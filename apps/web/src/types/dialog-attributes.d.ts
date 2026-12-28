import 'react';

declare module 'react' {
  // Match React's generic signature for DialogHTMLAttributes<T> augmentation.
  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  interface DialogHTMLAttributes<T> {
    closedby?: 'any' | 'closerequest' | 'none';
  }
}
