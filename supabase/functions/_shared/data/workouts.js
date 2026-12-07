// Exercise library used to build personal plans.
//
// kind:  'reps' | 'hold' (seconds) | 'minutes' | 'weight' (3 × 8–12, raise the load instead of reps)
// base:  starting number for a beginner (scaled up for intermediate/advanced)
// step:  how much it goes up every 3 weeks (the guide's progression rule)
// max:   cap — past this, move to a harder variation instead
// sets:  defaults to 3
// beginner / advanced: swap to an easier / harder exercise for that level
export const exercises = {
  // Chest & push
  pushup: { name: 'Push-ups', cue: 'Body in a straight line, chest all the way down.', kind: 'reps', base: 8, step: 3, max: 30, beginner: 'inclinePushup' },
  inclinePushup: { name: 'Incline push-ups', cue: 'Hands on a raised platform (bed frame, bench, table). Easier than normal push-ups.', kind: 'reps', base: 8, step: 3, max: 25 },
  widePushup: { name: 'Wide push-ups', cue: 'Hands wider than shoulders. Mostly lower chest and front delts.', kind: 'reps', base: 6, step: 3, max: 25 },
  narrowPushup: { name: 'Narrow push-ups', cue: 'Hands under your shoulders, elbows tucked. Mid chest and triceps.', kind: 'reps', base: 6, step: 2, max: 25 },
  diamondPushup: { name: 'Diamond push-ups', cue: 'Thumbs and index fingers form a diamond. Upper chest and triceps.', kind: 'reps', base: 5, step: 2, max: 20, beginner: 'narrowPushup' },
  pikePushup: { name: 'Pike push-ups', cue: 'Hips high in an inverted "V", lower your head toward the floor.', kind: 'reps', base: 5, step: 2, max: 15, advanced: 'elevatedPike' },
  elevatedPike: { name: 'Elevated pike push-ups', cue: 'Feet on a raised platform so your upper body is near vertical.', kind: 'reps', base: 4, step: 2, max: 15 },
  tysonPushup: { name: 'Mike Tyson push-ups', cue: 'A squat and a push-up in every rep. Keep moving.', kind: 'reps', base: 6, step: 2, max: 20 },

  // Shoulders (weights)
  shoulderPress: { name: 'Shoulder press', cue: 'Seated, press straight overhead. Moderate weight — protect your back.', kind: 'weight' },
  lateralRaise: { name: 'Lateral raises', cue: 'Raise the dumbbells out to your sides, to shoulder height.', kind: 'weight' },
  frontRaise: { name: 'Front raises', cue: 'Raise the weight in front of you to eye level.', kind: 'weight' },
  rearDeltFly: { name: 'Rear delt fly', cue: 'Bend forward, raise your arms back like flapping wings.', kind: 'weight' },
  bandReverseFly: { name: 'Band reverse fly', cue: 'Step on a resistance band, cross the ends, then fly your arms back.', kind: 'reps', base: 12, step: 3, max: 25 },

  // Back & pull
  dbRow: { name: 'Dumbbell bent-over row', cue: 'One hand on a bench, pull the elbow above your back.', kind: 'weight' },
  barbellRow: { name: 'Barbell bent-over row', cue: 'Hinge forward, pull the bar to your chest, arms at 45–90°.', kind: 'weight' },
  tableRow: { name: 'Table rows', cue: 'Lie under a sturdy table, grip the edge and pull your chest up to it.', kind: 'reps', base: 6, step: 2, max: 20 },
  pullup: { name: 'Pull-ups', cue: 'Full hang to chin over the bar. Use a band or jump up if you can’t yet.', kind: 'reps', base: 3, step: 2, max: 15 },
  deadHang: { name: 'Dead hang', cue: 'Hang from a bar with straight arms. Grip hard.', kind: 'hold', base: 20, step: 10, max: 90 },

  // Forearms & grip
  farmersCarry: { name: "Farmer's carry", cue: 'Carry two full jerricans or buckets. Walk tall, grip hard.', kind: 'hold', base: 30, step: 15, max: 90, unit: 's walk' },
  bookPinch: { name: 'Book / brick pinch', cue: 'Pinch a dictionary or brick between fingers and thumb and hold.', kind: 'hold', base: 20, step: 10, max: 60 },
  fingerPushup: { name: 'Finger push-ups', cue: 'Push-ups on your fingertips. Start from your knees.', kind: 'reps', base: 3, step: 2, max: 15 },
  wristCurl: { name: 'Wrist curls', cue: 'Forearms on a bench, palms up, wrists hanging off. Curl up.', kind: 'weight' },
  reverseWristCurl: { name: 'Reverse wrist curls', cue: 'Same setup, palms facing down.', kind: 'weight' },

  // Arms (weights)
  bicepCurl: { name: 'Bicep curls', cue: 'Elbows pinned to your sides, no swinging.', kind: 'weight' },
  hammerCurl: { name: 'Hammer curls', cue: 'Palms facing each other. Widens the brachialis.', kind: 'weight' },
  concentrationCurl: { name: 'Concentration curls', cue: 'Seated, elbow against your inner thigh, curl slowly.', kind: 'weight' },
  benchDip: { name: 'Bench dips', cue: 'Hands on a bench behind you, lower until elbows reach 90°.', kind: 'reps', base: 8, step: 3, max: 25 },
  overheadExtension: { name: 'Overhead triceps extension', cue: 'One dumbbell in both hands, lower it behind your head.', kind: 'weight' },

  // Gym split (machines, barbells, dumbbells)
  benchPress: { name: 'Bench press (light, warm-up)', cue: 'Light weight, 2 easy sets of 12–15 to warm up the chest and shoulders.', kind: 'warmup' },
  flyWarmup: { name: 'Dumbbell flies (light, warm-up)', cue: 'Light dumbbells, slow and wide. Wake the chest up, don’t tire it.', kind: 'warmup' },
  inclineBench: { name: 'Incline bench press', cue: 'Bench at 30–45°. Lower the bar to your upper chest, press up and slightly back.', kind: 'weight' },
  dbPullover: { name: 'Dumbbell pullover', cue: 'Lie across a bench, arms slightly bent, lower the dumbbell behind your head and pull it back over your chest.', kind: 'weight' },
  chestFly: { name: 'Chest flies', cue: 'Machine or dumbbells. Big hug motion, soft elbows, squeeze the chest at the top.', kind: 'weight' },
  pullupWarmup: { name: 'Pull-ups (warm-up)', cue: '2 easy sets, well short of failure, to warm up the back.', kind: 'warmup' },
  bentRow: { name: 'Machine / bent-over rows', cue: 'Chest up, pull the handles or bar to your lower ribs, squeeze your shoulder blades.', kind: 'weight' },
  rdl: { name: 'Romanian deadlift (RDL)', cue: 'Soft knees, push your hips back, bar close to your legs. Feel the hamstrings stretch, then stand tall.', kind: 'weight' },
  singleArmRow: { name: 'Single-arm dumbbell row', cue: 'One hand and knee on a bench, pull the dumbbell to your hip.', kind: 'weight' },
  machinePullover: { name: 'Machine pullover', cue: 'Arms nearly straight, pull down in an arc and squeeze the lats.', kind: 'weight' },
  backSquat: { name: 'Squats', cue: 'Bar on your upper back, feet shoulder-width, sit down until thighs are parallel, drive up.', kind: 'weight' },
  legExtension: { name: 'Leg extensions', cue: 'Straighten your legs fully, pause and squeeze the quads, lower slowly.', kind: 'weight' },
  lunge: { name: 'Lunges', cue: 'Long step, back knee towards the floor, push through the front heel. Each leg.', kind: 'weight' },
  calfRaise: { name: 'Calf raises', cue: 'Full stretch at the bottom, rise onto your toes, pause at the top.', kind: 'weight' },
  legPress: { name: 'Leg press', cue: 'Feet shoulder-width, lower until knees reach 90°, never lock your knees at the top.', kind: 'weight' },
  hackSquat: { name: 'Hack squats', cue: 'Back flat on the pad, sink deep, drive through your whole foot.', kind: 'weight' },
  hamstringCurl: { name: 'Hamstring curls', cue: 'Curl your heels towards your glutes, squeeze, lower slowly.', kind: 'weight' },
  // Glutes (the "Glutes & legs" women's plan)
  hipThrust: { name: 'Hip thrusts', cue: 'Upper back on a bench, bar or dumbbell on your hips. Drive through your heels, squeeze your glutes hard at the top, chin tucked.', kind: 'weight' },
  cableKickback: { name: 'Cable kickbacks', cue: 'Ankle strap on a low cable. Kick the leg straight back, squeeze the glute, no swinging. Each leg.', kind: 'weight' },
  hipAbduction: { name: 'Hip abduction machine', cue: 'Sit tall or lean slightly forward, push your knees out against the pads, pause, return slowly.', kind: 'weight' },
  sumoSquat: { name: 'Sumo squats', cue: 'Wide stance, toes out, one dumbbell held between your legs. Sit straight down, knees out, stand and squeeze.', kind: 'weight' },
  stepUp: { name: 'Step-ups', cue: 'Dumbbells in hand, step up onto a bench or box, drive through the front heel, control the step down. Each leg.', kind: 'weight' },
  militaryPress: { name: 'Overhead military press', cue: 'Standing, core tight, press the bar straight overhead. Moderate weight — protect your lower back.', kind: 'weight' },
  tricepsPushdown: { name: 'Triceps push-downs', cue: 'Elbows pinned to your sides, push the rope or bar down, spread at the bottom.', kind: 'weight' },
  skullCrusher: { name: 'Skull crushers', cue: 'Lie on a bench, EZ bar over your chest. Bend only at the elbows to lower it towards your forehead, then press back up.', kind: 'weight' },
  spiderCurl: { name: 'Spider curls', cue: 'Chest on an incline bench, arms hanging straight down. Curl the bar up without swinging, squeeze, lower slowly.', kind: 'weight' },
  tricepsExtension: { name: 'Triceps extensions', cue: 'Overhead with a dumbbell or cable, lower behind your head, extend fully.', kind: 'weight' },
  machineCurl: { name: 'Machine curls', cue: 'Full range, squeeze at the top, lower slowly.', kind: 'weight' },
  ropeCurl: { name: 'Hammer / rope curls', cue: 'Palms facing each other. Builds the brachialis, which widens the arm.', kind: 'weight' },
  preacherCurl: { name: 'Preacher curls', cue: 'Upper arms flat on the pad, curl up, lower all the way down under control.', kind: 'weight' },
  reverseCurl: { name: 'Reverse-grip curls', cue: 'Palms facing down. Builds the brachioradialis on top of the forearm.', kind: 'weight' },
  latPulldown: { name: 'Lat pull-down / weighted pull-ups', cue: 'Wide grip, pull to your upper chest, lean back slightly, elbows down.', kind: 'weight' },
  narrowPulldown: { name: 'Narrow-grip pull-down', cue: 'Close grip handle, pull to your chest, squeeze the lats.', kind: 'weight' },
  machineRow: { name: 'Machine rows (optional)', cue: 'Chest on the pad, pull to your ribs, squeeze the shoulder blades.', kind: 'weight' },

  // Home split (bodyweight and household objects)
  declinePushup: { name: 'Decline push-ups', cue: 'Feet up on a bed or chair, hands on the floor. Upper chest and shoulders.', kind: 'reps', base: 5, step: 2, max: 20 },
  bottleLateralRaise: { name: 'Lateral raises (bottles)', cue: 'Full water bottles or small jerricans. Raise them out to your sides, to shoulder height, then lower slowly.', kind: 'weight' },
  bodyTricepsExtension: { name: 'Bodyweight triceps extensions', cue: 'Hands on a sturdy table edge, body straight. Bend only your elbows to lower your head below your hands, then press back up. Hard to keep steady: the higher your hands, the easier.', kind: 'reps', base: 5, step: 2, max: 15 },
  homeCurl: { name: 'Curls (any heavy object)', cue: 'A full backpack, a jerrican or a bag of books. Elbows pinned to your sides, no swinging.', kind: 'weight' },
  scapProtraction: { name: 'Scapular protractions', cue: 'Push-up position, arms straight. Let your chest sink between your shoulder blades, then push the floor away and round your upper back. Small and slow.', kind: 'reps', base: 10, step: 2, max: 20 },
  hangingLegRaise: { name: 'Hanging leg raises', cue: 'Hang from the bar and raise your legs without swinging. Start with bent knees.', kind: 'reps', base: 5, step: 2, max: 15 },
  homeCalfRaise: { name: 'Calf raises', cue: 'On the edge of a step, heels hanging. Full stretch at the bottom, rise onto your toes, pause. One leg at a time when it gets easy.', kind: 'reps', base: 15, step: 5, max: 40 },
  bwLunge: { name: 'Lunges', cue: 'Long step, back knee towards the floor, push through the front heel.', kind: 'reps', base: 8, step: 2, max: 20, unit: 'reps each leg' },
  splitSquat: { name: 'Bulgarian split squats', cue: 'Back foot on a chair, sink straight down until your front thigh is parallel, drive up through the front heel.', kind: 'reps', base: 6, step: 2, max: 15, unit: 'reps each leg', beginner: 'bwLunge' },
  gluteBridge: { name: 'Glute bridges', cue: 'Lie on your back, knees bent. Drive through your heels to lift your hips, squeeze at the top.', kind: 'reps', base: 12, step: 3, max: 30 },
  wallSit: { name: 'Wall sit', cue: 'Back flat on a wall, thighs parallel to the floor, knees over ankles. Hold.', kind: 'hold', base: 30, step: 15, max: 120 },

  // Calisthenics skills
  wallHandstand: { name: 'Wall handstand hold', cue: 'Hands shoulder-width a hand away from a wall, kick up and hold with straight arms, body tight. Not ready? Hold a pike with your feet on a chair.', kind: 'hold', base: 15, step: 10, max: 60 },
  crowPose: { name: 'Crow pose', cue: 'Squat, hands flat, knees on the backs of your upper arms. Lean forward until your feet lift. Put a pillow in front of your face.', kind: 'hold', base: 10, step: 5, max: 45 },
  lSit: { name: 'L-sit hold', cue: 'Hands on two sturdy chairs (or the floor), push down, lift your body and hold your legs out straight. Start with knees tucked.', kind: 'hold', base: 10, step: 5, max: 30 },

  // Cardio
  jumpSquat: { name: 'Jump squats', cue: 'Squat down, jump as high as you can, land softly and go straight into the next one.', kind: 'reps', base: 10, step: 3, max: 25 },
  highKnees: { name: 'High knees', cue: 'Run on the spot, driving your knees to hip height, arms pumping. Fast feet.', kind: 'hold', base: 30, step: 10, max: 60, unit: 's' },
  longRun: { name: 'Long run', cue: 'Your longest, slowest run of the week. You should be able to talk the whole way.', kind: 'minutes', base: 25, step: 5, max: 70, sets: 1 },

  // Abs
  crunch: { name: 'Crunches', cue: 'On a mat, knees bent, hands at your temples. Upper abs.', kind: 'reps', base: 20, step: 5, max: 40 },
  legRaise: { name: 'Leg raises', cue: 'Lie flat, raise both legs together. Lower abs.', kind: 'reps', base: 5, step: 3, max: 20 },
  mountainClimber: { name: 'Mountain climbers', cue: 'Push-up position, drive your knees to your chest.', kind: 'reps', base: 20, step: 5, max: 40 },
  kneeTuck: { name: 'Knee tucks', cue: 'Upper body slightly raised, feet never touch the floor.', kind: 'reps', base: 15, step: 3, max: 30 },
  crucifixHold: { name: 'Crucifix hold', cue: 'Lie flat, raise your arms and legs, hold.', kind: 'hold', base: 20, step: 10, max: 60 },
  sideTouch: { name: 'Side-to-side touches', cue: 'Crunch position, reach side to side. Obliques.', kind: 'reps', base: 20, step: 5, max: 40 },
  sidePlank: { name: 'Side plank', cue: 'One forearm, body straight, facing sideways. Each side.', kind: 'hold', base: 30, step: 10, max: 60 },
  plank: { name: 'Plank', cue: 'Forearms down, body straight from head to heels.', kind: 'hold', base: 45, step: 15, max: 120, sets: 2 },

  // Cardio & legs
  jumpRope: { name: 'Jump rope', cue: 'Balls of your feet, knees soft, turn from the wrists. 45 s rest between rounds.', kind: 'minutes', base: 1, step: 0.5, max: 3, sets: 5, unit: 'min rounds' },
  run: { name: 'Distance run', cue: 'Run tall, relaxed shoulders, short quick steps landing under your hips. Steady pace, not a sprint.', kind: 'distance' },
  jog: { name: 'Jog', cue: 'Easy pace — you should be able to talk.', kind: 'minutes', base: 15, step: 5, max: 40, sets: 1 },
  sprints: { name: 'Sprints', cue: 'Full sprint for 15–20 s, then at least 45 s rest.', kind: 'reps', base: 5, step: 1, max: 10, sets: 1, unit: 'sprints' },
  burpees: { name: 'Burpees', cue: 'Squat, jump back to a push-up, jump up. Steady rhythm.', kind: 'reps', base: 8, step: 2, max: 20 },
  squat: { name: 'Squats', cue: 'Feet shoulder-width, sit back until thighs are parallel.', kind: 'reps', base: 15, step: 5, max: 40 },

  // Joint-friendly cardio (swapped in for jumping and running moves on 50-or-older plans)
  marchInPlace: { name: 'Marching on the spot', cue: 'Lift your knees to a comfortable height and swing your arms. Hold a wall or chair for balance if you need to.', kind: 'hold', base: 45, step: 15, max: 120, unit: 's' },
  briskWalk: { name: 'Brisk walk', cue: 'Walk fast enough that talking is a little harder, but still possible.', kind: 'minutes', base: 15, step: 5, max: 40, sets: 1 },
  walkIntervals: { name: 'Fast walk intervals', cue: '1 minute of fast walking, then 1 minute easy. That’s one round.', kind: 'reps', base: 5, step: 1, max: 10, sets: 1, unit: 'rounds' },
};

// Session templates for home, calisthenics and cardio plans. Each path picks its own exercise list.
export const sessions = {
  push: {
    title: 'Push day',
    focus: 'Chest, shoulders & triceps',
    home: ['pushup', 'widePushup', 'diamondPushup', 'pikePushup'],
  },
  pull: {
    title: 'Pull & grip day',
    focus: 'Back, rear delts & forearms',
    home: ['tableRow', 'bandReverseFly', 'farmersCarry', 'bookPinch'],
    calisthenics: ['pullup', 'tableRow', 'deadHang', 'fingerPushup'],
  },
  core: {
    title: 'Core day',
    focus: 'Upper abs, lower abs & obliques',
    home: ['crunch', 'legRaise', 'mountainClimber', 'kneeTuck', 'sideTouch', 'plank'],
  },
  cardio: {
    title: 'Cardio day',
    focus: 'Burn fat, build stamina',
    home: ['jumpRope', 'jog', 'sprints'],
  },
  fullbody: {
    title: 'Full-body circuit',
    focus: 'Everything, fast — doubles as cardio',
    home: ['tysonPushup', 'squat', 'mountainClimber', 'burpees', 'plank'],
  },
};

// The Gymnazzium gym split, used for everyone who picks "Gym work".
// Each session is split into muscle groups; exercises within a group run in order.
const arms = [
  { name: 'Triceps', ids: ['tricepsPushdown', 'tricepsExtension'] },
  { name: 'Biceps', ids: ['machineCurl', 'ropeCurl', 'preacherCurl', 'reverseCurl'] },
];
const chest = { name: 'Chest', ids: ['inclineBench', 'dbPullover', 'chestFly'] };

export const gymSplit = {
  chestBack: {
    title: 'Chest & back',
    focus: 'Chest, then rows for the back',
    warmup: 'Warm up: light bench press and light dumbbell flies for the chest, easy pull-ups for the back.',
    groups: [
      { name: 'Chest warm-up', ids: ['benchPress', 'flyWarmup'] },
      chest,
      { name: 'Back (rows)', ids: ['pullupWarmup', 'bentRow', 'rdl', 'singleArmRow', 'machinePullover'] },
    ],
  },
  legsQuads: {
    title: 'Legs: quads',
    focus: 'Quads and calves',
    warmup: '5 min on the bike or treadmill, then 2 light sets of squats.',
    groups: [{ name: 'Quads', ids: ['backSquat', 'legExtension', 'lunge', 'calfRaise', 'legPress', 'hackSquat'] }],
  },
  chestShouldersArms: {
    title: 'Chest, shoulders & arms',
    focus: 'Chest, shoulders, triceps and biceps',
    warmup: 'Warm up: light bench press and arm circles, then 1 light set of each press.',
    groups: [chest, { name: 'Shoulders', ids: ['militaryPress', 'lateralRaise'] }, ...arms],
  },
  legsHams: {
    title: 'Legs: hamstrings',
    focus: 'Hamstrings, then quads',
    warmup: '5 min on the bike or treadmill, then 2 light sets of hamstring curls.',
    groups: [{ name: 'Hamstrings', ids: ['hamstringCurl', 'backSquat', 'legPress', 'hackSquat'] }],
  },
  backArms: {
    title: 'Back & arms',
    focus: 'Pull day: lats, then triceps and biceps',
    warmup: 'Warm up: 2 easy sets of pull-ups or light pull-downs.',
    groups: [{ name: 'Back (pull day)', ids: ['latPulldown', 'narrowPulldown', 'machineRow'] }, ...arms],
  },

  // Sessions for the classic splits (gymStyles below).
  push: {
    title: 'Push: chest, shoulders & triceps',
    focus: 'Everything that pushes',
    warmup: 'Warm up: arm circles, then 2 light sets of bench press.',
    groups: [
      { name: 'Chest', ids: ['inclineBench', 'chestFly'] },
      { name: 'Shoulders', ids: ['shoulderPress', 'lateralRaise'] },
      { name: 'Triceps', ids: ['tricepsPushdown', 'tricepsExtension'] },
    ],
  },
  pull: {
    title: 'Pull: back & biceps',
    focus: 'Everything that pulls',
    warmup: 'Warm up: 2 easy sets of pull-ups or light pull-downs.',
    groups: [
      { name: 'Back', ids: ['latPulldown', 'bentRow', 'machinePullover'] },
      { name: 'Rear shoulders', ids: ['rearDeltFly'] },
      { name: 'Biceps', ids: ['machineCurl', 'ropeCurl'] },
    ],
  },
  legs: {
    title: 'Legs',
    focus: 'Quads, hamstrings and calves',
    warmup: '5 min on the bike or treadmill, then 2 light sets of squats.',
    groups: [
      { name: 'Quads', ids: ['backSquat', 'legPress', 'legExtension'] },
      { name: 'Hamstrings', ids: ['rdl', 'hamstringCurl'] },
      { name: 'Calves', ids: ['calfRaise'] },
    ],
  },
  upper: {
    title: 'Upper body',
    focus: 'Chest, back, shoulders and arms',
    warmup: 'Warm up: arm circles, then 1 light set of bench press and pull-downs.',
    groups: [
      { name: 'Chest', ids: ['inclineBench', 'chestFly'] },
      { name: 'Back', ids: ['latPulldown', 'bentRow'] },
      { name: 'Shoulders', ids: ['shoulderPress'] },
      { name: 'Arms', ids: ['tricepsPushdown', 'machineCurl'] },
    ],
  },
  lower: {
    title: 'Lower body',
    focus: 'Quads, hamstrings, calves and core',
    warmup: '5 min on the bike or treadmill, then 2 light sets of squats.',
    groups: [
      { name: 'Quads', ids: ['backSquat', 'legPress', 'legExtension'] },
      { name: 'Hamstrings', ids: ['rdl', 'hamstringCurl'] },
      { name: 'Calves & core', ids: ['calfRaise', 'hangingLegRaise'] },
    ],
  },
  fullA: {
    title: 'Full body A',
    focus: 'Squat, press and row: the whole body in one session',
    warmup: '5 min on the bike or treadmill, then 1 light set of squats and bench press.',
    groups: [
      { name: 'Legs', ids: ['backSquat', 'hamstringCurl'] },
      { name: 'Chest', ids: ['inclineBench'] },
      { name: 'Back', ids: ['bentRow'] },
      { name: 'Shoulders', ids: ['shoulderPress'] },
      { name: 'Core', ids: ['plank'] },
    ],
  },
  // The "Glutes & legs" women's plan: two or three glute days a week, upper body for tone.
  glutesHams: {
    title: 'Glutes & hamstrings',
    focus: 'Hip thrusts and hinges: the back of the legs',
    warmup: 'Warm up: 5 min on the bike or stepper, then 2 sets of 15 glute bridges.',
    groups: [
      { name: 'Glutes', ids: ['hipThrust', 'cableKickback'] },
      { name: 'Hamstrings', ids: ['rdl', 'hamstringCurl'] },
      { name: 'Side glutes', ids: ['hipAbduction'] },
    ],
  },
  glutesQuads: {
    title: 'Glutes & quads',
    focus: 'Squats, presses and step-ups',
    warmup: 'Warm up: 5 min on the bike or stepper, then 2 light sets of sumo squats.',
    groups: [
      { name: 'Legs & glutes', ids: ['sumoSquat', 'legPress', 'stepUp'] },
      { name: 'Single leg', ids: ['splitSquat'] },
      { name: 'Side glutes & calves', ids: ['hipAbduction', 'calfRaise'] },
    ],
  },
  upperTone: {
    title: 'Upper body & core',
    focus: 'Back, shoulders and arms for tone and posture',
    warmup: 'Warm up: arm circles, then 1 light set of pull-downs.',
    groups: [
      { name: 'Back', ids: ['latPulldown', 'machineRow'] },
      { name: 'Shoulders', ids: ['shoulderPress', 'lateralRaise'] },
      { name: 'Arms', ids: ['tricepsPushdown', 'bicepCurl'] },
      { name: 'Core', ids: ['plank'] },
    ],
  },
  glutesFull: {
    title: 'Glutes & full body',
    focus: 'One more glute session, plus a little of everything',
    warmup: 'Warm up: 5 min on the bike or stepper, then 2 sets of 15 glute bridges.',
    groups: [
      { name: 'Glutes', ids: ['hipThrust', 'stepUp', 'cableKickback'] },
      { name: 'Upper body', ids: ['latPulldown', 'shoulderPress'] },
      { name: 'Core', ids: ['hangingLegRaise'] },
    ],
  },
  fullB: {
    title: 'Full body B',
    focus: 'Hinge, pull and fly: the whole body in one session',
    warmup: '5 min on the bike or treadmill, then 1 light set of pull-downs and leg press.',
    groups: [
      { name: 'Legs', ids: ['rdl', 'legPress'] },
      { name: 'Back', ids: ['latPulldown'] },
      { name: 'Chest', ids: ['chestFly'] },
      { name: 'Shoulders', ids: ['lateralRaise'] },
      { name: 'Core', ids: ['hangingLegRaise'] },
    ],
  },
};

// Training weekdays for each schedule (0 = Sunday … 6 = Saturday).
// 5 days is the full split: Mon chest & back, Tue legs, Wed rest, Thu chest/shoulders/arms, Fri legs, Sat back & arms.
export const gymWeek = {
  byDay: { 1: 'chestBack', 2: 'legsQuads', 4: 'chestShouldersArms', 5: 'legsHams', 6: 'backArms' },
  order: ['chestBack', 'legsQuads', 'chestShouldersArms', 'legsHams', 'backArms'],
  days: {
    '2 days a week': [1, 4],
    '3 days a week': [1, 3, 5],
    '4 days a week': [1, 2, 4, 5],
    '5+ days a week': [1, 2, 4, 5, 6],
  },
};

// The split a gym member follows (profile.gymStyle), offered by training days.
// days: training weekdays per schedule (a style only exists for the schedules listed);
// sessions run in `order`, or on fixed weekdays (`byDay`) when every day is trained.
export const gymStyles = {
  fullBody: {
    name: 'Full body',
    text: 'The whole body every session. Best for beginners and busy weeks.',
    days: { '2 days a week': [1, 4], '3 days a week': [1, 3, 5] },
    order: ['fullA', 'fullB'],
  },
  ppl: {
    name: 'Push / Pull / Legs',
    text: 'One day for pushing muscles, one for pulling, one for legs.',
    days: { '3 days a week': [1, 3, 5] },
    order: ['push', 'pull', 'legs'],
  },
  upperLower: {
    name: 'Upper / Lower',
    text: 'Upper body, lower body, rest, then again: 4 training days. Each muscle twice a week.',
    // Also offered on 5+ days for people who want an extra rest day.
    days: { '4 days a week': [1, 2, 4, 5], '5+ days a week': [1, 2, 4, 5] },
    order: ['upper', 'lower'],
  },
  ulppl: {
    name: 'Upper / Lower + Push / Pull / Legs',
    text: 'Upper, lower, rest, then push, pull, legs. Each muscle twice a week.',
    days: { '5+ days a week': [1, 2, 4, 5, 6] },
    order: ['upper', 'lower', 'push', 'pull', 'legs'],
    byDay: { 1: 'upper', 2: 'lower', 4: 'push', 5: 'pull', 6: 'legs' },
  },
  ppl6: {
    name: 'Push / Pull / Legs ×2',
    text: 'Push, pull, legs twice a week, Sunday off. For experienced lifters.',
    days: { '5+ days a week': [1, 2, 3, 4, 5, 6] },
    order: ['push', 'pull', 'legs'],
  },
  glutes: {
    name: 'Glutes & legs (women’s plan)',
    text: 'Glutes and legs 2–3 times a week, plus upper body and core for tone. Popular with women.',
    days: { '3 days a week': [1, 3, 5], '4 days a week': [1, 2, 4, 5], '5+ days a week': [1, 2, 4, 5, 6] },
    order: ['glutesHams', 'upperTone', 'glutesQuads', 'upperTone'],
    orders: { '3 days a week': ['glutesHams', 'upperTone', 'glutesQuads'] }, // same 3 sessions every week
    byDay: { 1: 'glutesHams', 2: 'upperTone', 4: 'glutesQuads', 5: 'upperTone', 6: 'glutesFull' },
  },
  gymnazzium: {
    name: 'Gymnazzium split',
    text: 'Chest & back, legs, chest/shoulders/arms, legs, back & arms.',
    ...gymWeek,
  },
};

// The best split for a schedule and level (women training 3+ days get the glutes & legs plan first).
export function recommendedGymStyle(schedule, level, gender) {
  if (schedule === '2 days a week') return 'fullBody';
  if (gender === 'Female') return 'glutes';
  if (schedule === '3 days a week') return level === 'Beginner' ? 'fullBody' : 'ppl';
  if (schedule === '4 days a week') return 'upperLower';
  return 'ulppl';
}

// The splits that fit a schedule, recommended first.
export function gymStyleOptions(schedule, level, gender) {
  const best = recommendedGymStyle(schedule, level, gender);
  const fits = Object.keys(gymStyles).filter((k) => gymStyles[k].days[schedule]);
  return [best, ...fits.filter((k) => k !== best)];
}

// Which split a member follows. Plans made before splits could be picked (no gymStyle at all)
// keep the Gymnazzium split; an empty or no-longer-fitting choice gets the recommended one.
export function gymStyleFor(profile) {
  if (profile.gymStyle === undefined) return 'gymnazzium';
  if (gymStyles[profile.gymStyle]?.days[profile.schedule]) return profile.gymStyle;
  return recommendedGymStyle(profile.schedule, profile.level, profile.gender);
}

// The Gymnazzium home split, used for everyone who picks "Home workout".
// Same rhythm as the gym split, built from bodyweight moves and household objects.
const homeTriceps = { name: 'Triceps', ids: ['diamondPushup', 'bodyTricepsExtension'] };
const homeBiceps = { name: 'Biceps', ids: ['homeCurl'] };
const homeAbs = { name: 'Abs', ids: ['crunch', 'hangingLegRaise', 'scapProtraction'] };

export const homeSplit = {
  chestBack: {
    title: 'Chest & back',
    focus: 'Push-up variations, then pull-ups',
    warmup: 'Warm up: arm circles, then 1 easy set of incline push-ups and a 20-second hang from the bar.',
    groups: [
      { name: 'Chest', ids: ['pushup', 'widePushup', 'inclinePushup', 'declinePushup'] },
      { name: 'Back', ids: ['pullup'] },
    ],
  },
  legsAbs: {
    title: 'Legs & abs',
    focus: 'Squats and lunges, then abs',
    warmup: '5 min of marching on the spot or skipping, then 1 slow set of squats.',
    groups: [{ name: 'Legs', ids: ['squat', 'bwLunge', 'splitSquat', 'homeCalfRaise'] }, homeAbs],
  },
  chestShouldersArms: {
    title: 'Chest, shoulders & arms',
    focus: 'Chest, shoulders, triceps and biceps',
    warmup: 'Warm up: arm circles, then 1 easy set of push-ups and pike push-ups.',
    groups: [
      { name: 'Chest', ids: ['pushup', 'declinePushup'] },
      { name: 'Shoulders', ids: ['pikePushup', 'bottleLateralRaise', 'tysonPushup'] },
      homeTriceps,
      homeBiceps,
    ],
  },
  legsGlutes: {
    title: 'Legs & abs',
    focus: 'Squats, glutes and a wall sit, then abs',
    warmup: '5 min of marching on the spot or skipping, then 1 slow set of glute bridges.',
    groups: [{ name: 'Legs', ids: ['squat', 'gluteBridge', 'wallSit', 'homeCalfRaise'] }, homeAbs],
  },
  backArms: {
    title: 'Back & arms',
    focus: 'Pull-ups, then triceps and biceps',
    warmup: 'Warm up: a 20-second hang from the bar, then 1 easy set of pull-ups or table rows.',
    groups: [{ name: 'Back', ids: ['pullup'] }, homeTriceps, homeBiceps],
  },
};

// Stand-ins shown under exercises that need a bar.
export const homeNotes = {
  pullup: 'No bar? Do table rows instead: lie under a sturdy table, grip the edge and pull your chest up to it.',
  hangingLegRaise: 'No bar? Do lying leg raises instead.',
};

// Same weekdays and schedules as the gym split.
export const homeWeek = {
  byDay: { 1: 'chestBack', 2: 'legsAbs', 4: 'chestShouldersArms', 5: 'legsGlutes', 6: 'backArms' },
  order: ['chestBack', 'legsAbs', 'chestShouldersArms', 'legsGlutes', 'backArms'],
  days: gymWeek.days,
};

// The "Run 1–10 km" goal. Members pick their running level at sign-up; runs go on rest days.
// steps: distance and rule for each 3-week phase, the last one repeats until the plan ends.
export const RUN_GOAL = 'Run 1–10 km';
export const runLevels = {
  Beginner: {
    hint: 'New to running, or under 1 km without stopping',
    target: '1–3 km, walk breaks allowed',
    steps: [{ km: 1, rule: 'breaks' }, { km: 2, rule: 'breaks' }, { km: 3, rule: 'breaks' }],
  },
  Intermediate: {
    hint: 'Can run a few km, with a break or two',
    target: '5 km, one break at most',
    steps: [{ km: 3, rule: 'oneBreak' }, { km: 4, rule: 'oneBreak' }, { km: 5, rule: 'oneBreak' }, { km: 5, rule: 'nonStop' }],
  },
  Experienced: {
    hint: 'Run 5 km or more regularly',
    target: '10 km without stopping',
    steps: [{ km: 6, rule: 'nonStop' }, { km: 8, rule: 'nonStop' }, { km: 10, rule: 'nonStop' }],
  },
};
export const runRules = {
  breaks: { label: 'walk breaks OK', note: 'Take walk breaks whenever you need them: walk 1 minute, then run again. Finish the distance.' },
  oneBreak: { label: 'one break max', note: 'Run the whole distance, or take one short walk break (2 minutes at most).' },
  nonStop: { label: 'non-stop', note: 'No stopping. Pick a pace you can hold the whole way; you should still be able to say a few words.' },
};

// The Gymnazzium calisthenics split: push, pull, legs, skills and a full-body circuit.
export const caliSplit = {
  push: {
    title: 'Push',
    focus: 'Chest, shoulders and triceps',
    warmup: 'Warm up: arm circles, wrist rolls, then 1 easy set of push-ups.',
    groups: [{ name: 'Push', ids: ['pushup', 'diamondPushup', 'pikePushup', 'benchDip'] }, { name: 'Core', ids: ['plank'] }],
  },
  pullCore: {
    title: 'Pull & core',
    focus: 'Back and biceps, then abs',
    warmup: 'Warm up: shoulder rolls, then a 20-second hang from the bar.',
    groups: [{ name: 'Pull', ids: ['pullup', 'tableRow', 'deadHang'] }, { name: 'Core', ids: ['hangingLegRaise'] }],
  },
  legs: {
    title: 'Legs',
    focus: 'Quads, glutes and calves',
    warmup: '5 min of marching or skipping, then 1 slow set of squats.',
    groups: [{ name: 'Legs', ids: ['squat', 'splitSquat', 'bwLunge', 'homeCalfRaise', 'wallSit'] }],
  },
  skills: {
    title: 'Skills & core',
    focus: 'Handstand, crow and L-sit, then core',
    warmup: 'Warm up: wrist circles and stretches, then 2 easy pike holds. Wrists matter on skills day.',
    groups: [{ name: 'Skills', ids: ['wallHandstand', 'crowPose', 'lSit'] }, { name: 'Core', ids: ['scapProtraction', 'sidePlank'] }],
  },
  fullbody: {
    title: 'Full-body circuit',
    focus: 'Everything, fast. Doubles as cardio',
    warmup: '3 min of jumping jacks or skipping, then 1 easy round of the circuit.',
    groups: [{ name: 'Circuit', ids: ['burpees', 'pullup', 'tysonPushup', 'squat', 'mountainClimber'] }],
  },
};

export const caliWeek = {
  byDay: { 1: 'push', 2: 'pullCore', 4: 'legs', 5: 'skills', 6: 'fullbody' },
  order: ['push', 'pullCore', 'legs', 'skills', 'fullbody'],
  days: gymWeek.days,
};

// The Gymnazzium cardio split: easy, intervals, speed, HIIT and one long run.
export const cardioSplit = {
  easyRun: {
    title: 'Easy run',
    focus: 'An easy jog at talking pace',
    warmup: '5 min brisk walk, then leg swings.',
    groups: [{ name: 'Run', ids: ['jog'] }],
  },
  ropeCore: {
    title: 'Jump rope & core',
    focus: 'Rope rounds, then abs',
    warmup: '3 min of easy skipping without the rope, then ankle circles.',
    groups: [{ name: 'Cardio', ids: ['jumpRope'] }, { name: 'Core', ids: ['mountainClimber', 'plank', 'legRaise'] }],
  },
  speed: {
    title: 'Speed day',
    focus: 'Short, fast sprints with full recovery',
    warmup: '10 min easy jog, then 3 short build-ups from jog to fast.',
    groups: [{ name: 'Speed', ids: ['sprints'] }],
  },
  hiit: {
    title: 'HIIT circuit',
    focus: 'Hard intervals that burn fat',
    warmup: '3 min of jumping jacks, then 1 easy round of the circuit.',
    groups: [{ name: 'Circuit', ids: ['burpees', 'jumpSquat', 'mountainClimber', 'tysonPushup', 'highKnees'] }],
  },
  longRun: {
    title: 'Long run',
    focus: 'Your longest, slowest run of the week',
    warmup: '5 min brisk walk, then leg swings.',
    groups: [{ name: 'Run', ids: ['longRun'] }],
  },
};

export const cardioWeek = {
  byDay: { 1: 'easyRun', 2: 'ropeCore', 4: 'speed', 5: 'hiit', 6: 'longRun' },
  order: ['easyRun', 'ropeCore', 'speed', 'hiit', 'longRun'],
  days: gymWeek.days,
};

// Which split each bodyweight path follows (the gym split has its own heavy-phase logic).
export const pathSplits = {
  'Home workout': { week: homeWeek, split: homeSplit },
  Calisthenics: { week: caliWeek, split: caliSplit },
  'Overall cardio': { week: cardioWeek, split: cardioSplit },
};

// "Can't make it to the gym today?": the home session that trains the same muscles as each gym session.
const homeUpper = {
  title: 'Upper body',
  focus: 'Push-ups, rows and pikes: chest, back, shoulders and arms',
  warmup: 'Warm up: arm circles, then 1 easy set of incline push-ups.',
  groups: [
    { name: 'Chest', ids: ['pushup', 'widePushup'] },
    { name: 'Back', ids: ['pullup', 'tableRow'] },
    { name: 'Shoulders', ids: ['pikePushup', 'bottleLateralRaise'] },
    { name: 'Arms', ids: ['diamondPushup', 'homeCurl'] },
  ],
};
const homeFull = {
  title: 'Full body',
  focus: 'The whole body with no equipment',
  warmup: 'Warm up: 2 min of jumping jacks or marching on the spot, arm circles, leg swings.',
  groups: [
    { name: 'Legs', ids: ['squat', 'splitSquat'] },
    { name: 'Chest', ids: ['pushup'] },
    { name: 'Back', ids: ['tableRow'] },
    { name: 'Shoulders', ids: ['pikePushup'] },
    { name: 'Core', ids: ['plank'] },
  ],
};
const homeGlutes = {
  title: 'Glutes & legs',
  focus: 'Bridges, squats and lunges with no equipment',
  warmup: 'Warm up: 2 min marching on the spot, leg swings, then 1 set of 15 glute bridges.',
  groups: [
    { name: 'Glutes', ids: ['gluteBridge', 'splitSquat'] },
    { name: 'Legs', ids: ['squat', 'bwLunge', 'wallSit'] },
    { name: 'Calves', ids: ['homeCalfRaise'] },
  ],
};
export const homeSwap = {
  chestBack: homeSplit.chestBack,
  legsQuads: homeSplit.legsAbs,
  chestShouldersArms: homeSplit.chestShouldersArms,
  legsHams: homeSplit.legsGlutes,
  backArms: homeSplit.backArms,
  push: homeSplit.chestShouldersArms,
  pull: homeSplit.backArms,
  legs: homeSplit.legsGlutes,
  upper: homeUpper,
  lower: homeSplit.legsAbs,
  fullA: homeFull,
  fullB: homeFull,
  glutesHams: homeGlutes,
  glutesQuads: homeGlutes,
  upperTone: homeUpper,
  glutesFull: homeGlutes,
};
