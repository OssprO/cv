import { startStack } from './support/stack.ts';

// Playwright runs the returned function as the global teardown.
export default () => startStack();
