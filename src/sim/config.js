// Every balance number lives here. Run `npm run bot` after changing any of them.

export const MAX_LV = 30;       // slingshot and car, per level
export const MAX_MONEY_LV = 60; // money, kept for the whole game
export const TIER = 5;          // upgrades per visual change

export const SLING_TIERS = ['Bent twigs', 'Oak fork', 'Stone arms', 'Steel frame', 'Golden arms', 'Tesla coil', 'Plasma cannon'];
export const CAR_TIERS = ['Rust bucket', 'Real wheels', 'Bodywork', 'Golden wheels', 'Spoiler', 'Big engine', 'Supercar'];
export const MONEY_TIERS = ['Copper', 'Bronze', 'Silver', 'Gold', 'Emerald', 'Ruby', 'Diamond', 'Diamond', 'Diamond', 'Diamond', 'Diamond', 'Diamond', 'Diamond'];

export const COST = {
  sling: { base: 45, growth: 1.23 },
  car: { base: 40, growth: 1.23 },
  money: { base: 60, growth: 1.3 },
};

export const PAY = {
  perMeter: 0.5,
  coin: 4,
  record: 1.0,      // extra pay for each new metre past your record
  finish: 400,
  moneyStep: 0.12,  // each money upgrade
  moneyTier: 1.25,  // extra multiplier every TIER upgrades
};

export const GEMS = { milestones: 10, finish: 5, again: 3 }; // one gem per 10% of a level, first time only
// Gems for in-game cash. One gem costs what `share` of a record-length drive pays, and at least `floor` metres.
// The price has to grow with pay, or late runs would make gems free. A share under 1/4 would let the lucky flag
// (5 gems, 1 back, pays 2 records) earn more than it costs, just by ending the run at once.
export const PACKS = { sizes: [1, 5, 10, 50, 100, 200], share: 0.5, floor: 500 };

// Later worlds each have a trick. pads: things on the road that throw or push the car, `every` metres or so. ghosts: how
// many drift across the road.
export const PADS = { jelly: { r: 2.4, up: 5 }, geyser: { r: 2.2, up: 11 }, boost: { r: 2.6, push: 9, top: 62 } }; // up: metres. push, top: m/s
// Always add worlds at the end: the next one opens when the one before it is done.
// rivers: at = share of the level, w = width in metres, ramp = a jump instead of a bridge
export const LEVELS = [
  { id: 'hills', name: 'Green Hills', length: 2000, seed: 11, g: 9.8, amp: 5, lat: 6, gateH: [5, 8, 12, 16], roll: 1, grip: 1, dens: 1 / 440, costMul: 1.15, hazard: 1.3, rivers: [{ at: 0.13, w: 16 }, { at: 0.355, w: 20 }, { at: 0.775, w: 24 }], jumps: [0.46] },
  { id: 'jungle', name: 'Jungle', length: 2300, seed: 33, g: 9.8, amp: 5, lat: 6.5, gateH: [5, 8, 9, 5], roll: 0.88, grip: 1, dens: 1 / 350, costMul: 2.2, hazard: 1.1, rivers: [{ at: 0.13, w: 20 }, { at: 0.355, w: 24 }, { at: 0.565, w: 28 }, { at: 0.775, w: 17, ramp: true }], jumps: [0.25, 0.66] },
  { id: 'desert', name: 'Desert Canyon', length: 2600, seed: 42, g: 9.8, amp: 7, lat: 6, gateH: [6, 9, 11.5, 12.5], roll: 1.08, grip: 0.9, dens: 1 / 400, costMul: 4, hazard: 1, rivers: [{ at: 0.13, w: 18 }, { at: 0.355, w: 17, ramp: true }, { at: 0.565, w: 26 }, { at: 0.775, w: 21, ramp: true }], jumps: [0.25, 0.46, 0.66] },
  { id: 'snow', name: 'Frozen Peaks', length: 2800, seed: 58, g: 9.8, amp: 6, lat: 7.5, gateH: [7, 10, 12, 13], roll: 0.75, grip: 0.8, dens: 1 / 360, costMul: 5.2, hazard: 0.95, rivers: [{ at: 0.13, w: 24 }, { at: 0.355, w: 19, ramp: true }, { at: 0.565, w: 30 }, { at: 0.775, w: 24, ramp: true }], jumps: [0.25, 0.46, 0.66] },
  { id: 'moon', name: 'Moon Base', length: 3600, seed: 73, g: 4.2, amp: 11, lat: 9, gateH: [12, 18, 24, 24], roll: 1.3, grip: 0.8, dens: 1 / 380, costMul: 5, hazard: 0.85, rivers: [{ at: 0.13, w: 26 }, { at: 0.355, w: 32, ramp: true }, { at: 0.565, w: 38, ramp: true }, { at: 0.775, w: 46, ramp: true }], jumps: [0.25, 0.46, 0.66] },
  { id: 'candy', name: 'Candy Land', length: 3600, seed: 91, g: 9.8, amp: 7, lat: 7, gateH: [7, 10, 13, 14], roll: 0.95, grip: 0.95, dens: 1 / 400, costMul: 11, tip: 'Jellies bounce you!', hazard: 1, pads: { kind: 'jelly', every: 150 }, rivers: [{ at: 0.13, w: 20 }, { at: 0.25, w: 24 }, { at: 0.355, w: 20, ramp: true }, { at: 0.565, w: 28 }, { at: 0.66, w: 26 }, { at: 0.775, w: 24, ramp: true }], jumps: [0.46, 0.9] },
  { id: 'spooky', name: 'Spooky Woods', length: 3900, seed: 117, g: 9.8, amp: 6.5, lat: 7, gateH: [8, 11, 13, 15], roll: 0.95, grip: 0.95, dens: 1 / 340, costMul: 16, tip: 'Dodge the ghosts!', hazard: 1, ghosts: 26, rivers: [{ at: 0.13, w: 22 }, { at: 0.25, w: 26 }, { at: 0.355, w: 28 }, { at: 0.565, w: 22, ramp: true }, { at: 0.66, w: 30 }, { at: 0.775, w: 28 }], jumps: [0.46, 0.9] },
  { id: 'volcano', name: 'Dino Volcano', length: 4200, seed: 139, g: 9.8, amp: 8, lat: 7.5, gateH: [9, 12, 15, 18], roll: 1, grip: 0.95, dens: 1 / 380, costMul: 15, tip: 'Geysers launch you!', lava: true, hazard: 0.95, pads: { kind: 'geyser', every: 210 }, rivers: [{ at: 0.13, w: 24 }, { at: 0.25, w: 22, ramp: true }, { at: 0.355, w: 30 }, { at: 0.565, w: 30 }, { at: 0.66, w: 24, ramp: true }, { at: 0.775, w: 28, ramp: true }], jumps: [0.46, 0.9] },
  { id: 'galaxy', name: 'Rainbow Galaxy', length: 6000, seed: 163, g: 6, amp: 9, lat: 8, gateH: [12, 17, 22, 26], roll: 1.1, grip: 0.95, dens: 1 / 400, costMul: 26, tip: 'Speed strips zoom you!', hazard: 0.9, pads: { kind: 'boost', every: 170 }, rivers: [{ at: 0.13, w: 26 }, { at: 0.25, w: 30 }, { at: 0.355, w: 28, ramp: true }, { at: 0.565, w: 34 }, { at: 0.66, w: 30 }, { at: 0.775, w: 32, ramp: true }], jumps: [0.46, 0.9] },
];

// Bought with gems, used up one at a time. One of each kind per run.
export const POWERUPS = [
  { id: 'jump', name: 'Spring jump', desc: 'Leap high into the air whenever you like', cost: 2 },
  { id: 'chili', name: 'Chili pepper', desc: 'Turns your car red hot and blasts it forward', cost: 3 },
  { id: 'chute', name: 'Parachute', desc: 'Float down from a big jump and fly much farther', cost: 3 },
  { id: 'star', name: 'Superstar', desc: 'Smash through anything and skip over water for 8 seconds', cost: 5 },
  { id: 'flag', name: 'Lucky flag', desc: 'Pays as if you matched your record, then doubles it, plus 1 gem', cost: 5 },
  // An ultimate: rare, dear, and it stops the game for a film of its own (view/ultimate.js).
  { id: 'nova', name: 'Big Crunch', desc: 'Swallow the whole solar system, then blast off with the power of the sun!', cost: 20, ultimate: true },
];
export const BOOST = { jump: 8, chiliTime: 2.2, chiliAcc: 14, fall: 1.8, star: 8, novaTime: 4.5, novaV: 120, novaOut: 58, novaPull: 9 }; // jump, fall and novaPull in metres

// Endless upgrades cost `step` more gems each time and never run out. Each adds a little less than the one before.
export const rocketPower = (n) => 1 + 0.18 * Math.pow(n, 0.7);
export const rocketBurn = (n) => 1 + 0.4 * Math.pow(n, 0.6);
export const META = [
  { id: 'power', branch: 'Rocket', name: 'Rocket power', what: 'Thrust', now: rocketPower, cost: 3, step: 2 },
  { id: 'burn', branch: 'Rocket', name: 'Burn time', what: 'Burns', now: rocketBurn, cost: 3, step: 2 },
  { id: 'rocket2', branch: 'Rocket', name: 'Second rocket', desc: 'Fire two rockets each run', cost: 8, needs: 'burn' },
  { id: 'rocket3', branch: 'Rocket', name: 'Third rocket', desc: 'Fire three rockets each run', cost: 16, needs: 'rocket2' },
  { id: 'air', branch: 'Driving', name: 'Air steering', desc: 'Full steering in mid-air', cost: 3 },
  { id: 'save', branch: 'Driving', name: 'Crash cage', desc: 'Survive one wreck each run', cost: 7, needs: 'air' },
  { id: 'glide', branch: 'Driving', name: 'Glider', desc: 'Fall slower off big jumps', cost: 12, needs: 'save' },
  { id: 'magnet', branch: 'Fortune', name: 'Coin magnet', desc: 'Pull in coins from farther away', cost: 3 },
  { id: 'fever', branch: 'Fortune', name: 'Record fever', desc: 'Double the new record bonus', cost: 7, needs: 'magnet' },
  { id: 'head', branch: 'Fortune', name: 'Head start', desc: 'Start new levels with 5 free slingshot and car upgrades', cost: 12, needs: 'fever' },
];

// What the upgrades do to the physics.
export function carStats(slingLv, carLv, meta = {}, level) {
  const c = carLv / MAX_LV, tier = Math.floor(carLv / TIER);
  return {
    launch: 22 + 1.45 * slingLv,
    roll: (0.105 - 0.085 * Math.pow(c, 0.7)) * level.roll,
    drag: 0.0022 - 0.00185 * Math.pow(c, 0.75),
    grip: (0.75 + 0.5 * c) * level.grip,
    offRoad: 0.045 * (1 - 0.5 * c),
    tough: 0.75 * c,
    engine: tier >= 6 ? 0.35 : tier >= 5 ? 0.2 : 0,
    rocketAcc: (12 + 12 * c) * rocketPower(+meta.power || 0),
    rocketTime: 1.2 * rocketBurn(+meta.burn || 0),
    rockets: 1 + (meta.rocket2 ? 1 : 0) + (meta.rocket3 ? 1 : 0),
    airSteer: meta.air ? 1 : 0.25,
    saves: meta.save ? 1 : 0,
    glide: meta.glide ? 0.6 : 1,
    magnet: meta.magnet ? 6 : 0,
  };
}
