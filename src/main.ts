import { registerFalconGame } from './falcon-game';
import { game, connectStore } from './game';
import { storePacks } from './scenes/journal';

// Hand the game to the studio layer. In development this boots the game as is;
// in a published build Falcon IDE's wiring takes over: header, coins, popups,
// shop, ads, lives, rating and analytics attach to the FalconGame contract the
// game implements in ./game.ts. Nothing else belongs in this file.
const sdk = registerFalconGame(game, {
  lives: { max: 5, regenSec: 1800 },
  ads: { minLevel: 15, capSec: 120, chance: 0.5 },
  removeAds: { productId: 'remove_ads' },
  shop: true,
  packs: storePacks,
});
if (sdk?.bridge.isNative()) connectStore(sdk);
