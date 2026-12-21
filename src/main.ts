import { registerFalconGame } from './falcon-game';
import { game, connectStore } from './game';
import { storePacks } from './scenes/journal';

// Restory owns the UI in every build. Falcon supplies native services and analytics.
const sdk = registerFalconGame(game, {
  lives: { max: 5, regenSec: 1800 },
  ads: { minLevel: 15, capSec: 120, chance: 0.5 },
  removeAds: { productId: 'remove_ads' },
  shop: true,
  packs: storePacks,
});
if (sdk?.bridge.isNative()) connectStore(sdk);
