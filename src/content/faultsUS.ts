// Symptom shown in the journal, puzzle title, and gesture instruction.
export const faultsUS: Record<string, [string, string, string]> = {
  dryer: [
    'The heater wire came loose. Only cold air comes out.',
    'Fit the heater wire',
    'Drag the wire over the hooks from left to right',
  ],
  handheld: [
    'The three LCD color bands are out of alignment.',
    'Align the LCD',
    'Drag each color band to its white mark',
  ],
  camera: [
    'The shutter sticks halfway through a shot.',
    'Open the aperture',
    'Turn the ring until enough light comes through',
  ],
  walkman: [
    'The drive belt slipped. The tape plays too slowly.',
    'Fit the drive belt',
    'Loop the belt around the pulleys and join the ends',
  ],
  remote: [
    'The power and volume buttons stopped working.',
    'Test the IR light',
    'Repeat the sequence to light up the emitter',
  ],
  lamp: ['The lamp flickers when dimmed.', 'Stop the flicker', 'Adjust the dial until the light is steady'],
  phone: ['The call key got stuck after a fall.', 'Test the keypad', 'Enter the test code and press Call'],
  kettle: [
    'The kettle shuts off before the water boils.',
    'Set the cutoff',
    'Tap when the gauge reaches the boiling zone',
  ],
  headphones: [
    'The left side is quiet. The right side crackles.',
    'Balance the speakers',
    'Match the two signal levels',
  ],
  watch: [
    'Moisture is leaking past the watch seal.',
    'Secure the seal',
    'Fit each clip to its side of the watch',
  ],
  fan: [
    'The fan wobbles because a weight is missing.',
    'Balance the blades',
    'Match each weight to its numbered blade',
  ],
  keyboard: [
    'Spilled milk tea left the shortcut keys sticky.',
    'Test the shortcuts',
    'Try both key combinations in order',
  ],
  gamepad: ['The A button sticks and interrupts jumps.', 'Test the combo', 'Repeat the button sequence'],
  toaster: [
    'One side burns while the other stays pale.',
    'Balance the heaters',
    'Match the toast color on both sides',
  ],
  calculator: ['The 7 key registers twice.', 'Test the keypad', 'Enter the calculation on the keypad'],
  clock: [
    'The hands slip and the alarm rings at the wrong time.',
    'Set the alarm',
    'Move the hour hand to 7 and the minute hand to 3',
  ],
  toothbrush: [
    'The battery cuts out at high speed.',
    'Test the battery',
    'Hold the test button and release in the green zone',
  ],
  musicbox: [
    'Three pins are out of place on the music drum.',
    'Fit the pins',
    'Match each note to its slot on the drum',
  ],
  flashlight: [
    'The beam points too far to the left.',
    'Center the beam',
    'Drag the light to the center of the target',
  ],
  radio: [
    'The tape jams because it runs past the wrong guide.',
    'Thread the tape',
    'Route the tape around both rollers and the head',
  ],
  doorbell: [
    'The camera misses visitors standing off to one side.',
    'Set the detection zone',
    'Move the frame to both visitor positions',
  ],
  pixelspeaker: [
    'One corner of the LED face shows the wrong colors.',
    'Fix the LED grid',
    'Fit the pixels into the smiley face',
  ],
  petegg: [
    'The virtual pet won’t wake up after a battery change.',
    'Wake up the pet',
    'Press the buttons in order to restart',
  ],
  router: ['Two LAN ports have no signal.', 'Connect the cables', 'Plug each cable into its matching port'],
  steamiron: [
    'The iron reads the wrong temperature.',
    'Calibrate the iron',
    'Set the heat for silk, then cotton',
  ],
  shaver: ['Hair is tangled around the blades.', 'Clear the blades', 'Pull hair out of all three heads'],
  projector: [
    'The projector shows double after a bulb change.',
    'Focus the projector',
    'Slide the focus control to merge the letters',
  ],
  laptop: [
    'The fans run at the wrong speeds under load.',
    'Set fan speeds',
    'Adjust the speed for each of the three loads',
  ],
  gramophone: [
    'The record slows down when the needle drops.',
    'Set the turntable speed',
    'Lock the speed for both record sizes',
  ],
  robovac: [
    'Hair on the axle keeps the left wheel from turning.',
    'Free the axle',
    'Pull each loop of hair off the axle',
  ],
  tealtv: [
    'The picture drifts and the sound cuts out.',
    'Tune the TV',
    'Tune the picture, then sync the sound',
  ],
  microwave: [
    'The turntable jerks because a roller slipped out.',
    'Fit the rollers',
    'Place three rollers in the turntable ring',
  ],
  ricecooker: [
    'The cooker won’t switch to Keep Warm.',
    'Set the latch',
    'Lock the latch at boiling and cooling points',
  ],
  redespresso: [
    'Low pump pressure leaves the coffee dripping.',
    'Test the pump',
    'Tap to pump and open the valve in the green zone',
  ],
  aircon: [
    'The vent is stuck blowing in one direction.',
    'Align the vent',
    'Turn to both limits and return to the center',
  ],
  synth: ['One octave plays the wrong notes.', 'Test the octave', 'Play the notes in order'],
  reelrecorder: [
    'The tape runs crooked across the heads.',
    'Tension the tape',
    'Route the tape past the guide and three heads',
  ],
  gpu: [
    'The thermal pads slipped off the memory chips.',
    'Fit thermal pads',
    'Match the pads to the memory chips',
  ],
  creamtypewriter: [
    'The ink ribbon slipped out of its guide.',
    'Thread the ribbon',
    'Run the ribbon between the spools and through the guide',
  ],
  miniarcade: [
    'The joystick drifts when changing direction.',
    'Center the joystick',
    'Visit all four corners and return to center',
  ],
  stickercamcorder: [
    'Wrinkled tape is caught in the roller.',
    'Free the tape',
    'Pull out each trapped section of tape',
  ],
  toytrain: [
    'The two drive axles are out of sync.',
    'Align the drive rods',
    'Move each wheel pin to its marked position',
  ],
  djcontroller: [
    'The right deck falls behind for three beats.',
    'Sync the decks',
    'Tap as the needle crosses each lit beat',
  ],
  pinball: [
    'The launcher spring feels too weak.',
    'Test the launcher',
    'Pull the plunger and release in the green zone',
  ],
  gamingpc: [
    'The voltage drops when the fans and GPU speed up.',
    'Stabilize power',
    'Match the three voltages to their targets',
  ],
  drone: [
    'The drone tilts right even in still air.',
    'Balance the rotors',
    'Adjust the thrust of each motor',
  ],
  robotarm: [
    'The gripper misses three pickup points.',
    'Set pickup points',
    'Drag the gripper to each target',
  ],
  microscope: [
    'Cell edges look blurry at high magnification.',
    'Focus the lens',
    'Focus the sample at both magnifications',
  ],
  marsrover: [
    'The antenna has lost the relay signal.',
    'Track the signal',
    'Follow all four signal points in order',
  ],
  mixingdesk: [
    'The left channel is silent and the mix distorts.',
    'Balance the mixer',
    'Set each channel gain, then the master level',
  ],
};
