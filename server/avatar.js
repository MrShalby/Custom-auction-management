import { Avatar, Style } from '@dicebear/core';
import definition from '@dicebear/styles/avataaars.json' with { type: 'json' };

const avatarStyle = new Style(definition);
const options = {
  size: 256,
  backgroundColor: ['ff5d8f', 'ffb703', '43aa8b', '4d96ff', 'b57bff', 'ff8c42', '2ec4b6', 'f15bb5'],
  topVariant: ['shortCurly', 'shortFlat', 'shortRound', 'shortWaved'],
  topProbability: 100,
  facialHairVariant: ['beardLight', 'beardMedium', 'moustacheMagnum'],
  facialHairProbability: 20,
  hairColor: ['2c1b18', '4a312c', '724133'],
  facialHairColor: ['2c1b18', '4a312c'],
  clothesVariant: ['hoodie', 'shirtCrewNeck', 'shirtVNeck'],
  accessoriesProbability: 15,
  accessoriesVariant: ['prescription01', 'round', 'sunglasses'],
  mouthVariant: ['default', 'smile', 'twinkle'],
  skinColor: ['f8d25c', 'f1c27d', 'e0ac69', 'c68642', '8d5524']
};

export function playerAvatar(name) {
  return '/api/avatars.svg?v=1&name=' + encodeURIComponent(name.trim());
}

export function renderPlayerAvatar(name) {
  const trimmedName = name.trim();
  const normalizedName = trimmedName.toLowerCase();
  const playerOptions = { ...options, seed: trimmedName };
  if (normalizedName === 'madhu' || normalizedName === 'vishesh') {
    playerOptions.topVariant = [normalizedName === 'madhu' ? 'shortWaved' : 'shortCurly'];
    playerOptions.facialHairProbability = 0;
    playerOptions.accessoriesProbability = 0;
  }
  return new Avatar(avatarStyle, playerOptions).toString();
}
