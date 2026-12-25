import Phaser from 'phaser';

/** Matter's body functions. Phaser bundles the library but leaves it out of its types. */
export const { Body } = (
  Phaser.Physics.Matter as unknown as { Matter: { Body: typeof MatterJS.Body } }
).Matter;
