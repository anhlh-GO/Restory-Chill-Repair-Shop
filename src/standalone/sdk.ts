// Stand-in for the studio SDK in the standalone builds: the few calls the game makes
// outside the contract (analytics) do nothing here.

const noop = (): void => {};

export default {
  analytics: { logAction: noop },
};
