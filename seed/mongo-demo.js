const guestUserId = '3f1c9a7e-2b4d-4c6e-9f80-1a2b3c4d5e6f'
const activityCollection = db.getSiblingDB('ActivityDB').activities
const recommendationCollection = db.getSiblingDB('aiRecommendationFitness').recommendations

const activityObjectId = (index) => new ObjectId('a1' + String(index).padStart(22, '0'))
const recommendationObjectId = (index) => new ObjectId('b1' + String(index).padStart(22, '0'))

const definitions = [
  {
    type: 'RUNNING',
    duration: 45,
    caloriesBurned: 520,
    hoursAgo: 18,
    score: 88,
    metrics: {
      Distance: '8.4 km',
      'Average pace': '5:21 /km',
      'Average heart rate': '156 bpm',
      Cadence: '172 spm',
      'Training effect': 'Threshold',
    },
    recommendation:
      'Overall: A strong 8.4 km run at a controlled threshold effort. Your 5:21 /km pace and 172 spm cadence show efficient mechanics and good aerobic capacity.\n\nPace: The pacing looks disciplined for a mid-week session. You held a steady rhythm rather than starting too fast, which is exactly what builds durable race fitness.\n\nHeart Rate: An average of 156 bpm puts most of this run in Zone 3, with short climbs likely pushing you into Zone 4. That is a productive aerobic stimulus at this volume.\n\nCalories: 520 kcal across 45 minutes is a high but appropriate output for this distance and intensity.',
    improvements: [
      'Add 4 x 20-second strides after easy runs to sharpen turnover without adding fatigue.',
      'Keep long-run heart rate under 145 bpm to grow your aerobic base alongside threshold work.',
    ],
    suggestions: [
      'Next quality session: 3 x 8 minutes at 5:10 /km with 2-minute easy jogs.',
      'Follow this run with 10 minutes of calf and hip mobility to protect your stride.',
    ],
    safety: [
      'Respect the 10 percent rule: increase weekly distance gradually.',
      'If pace feels hard at 156 bpm, swap the session for an easy 30-minute jog.',
    ],
  },
  {
    type: 'WEIGHT_TRAINING',
    duration: 62,
    caloriesBurned: 410,
    hoursAgo: 30,
    score: 91,
    metrics: {
      'Total volume': '12,480 kg',
      'Working sets': '22',
      Exercises: 'Back squat, bench press, barbell row',
      'Average heart rate': '128 bpm',
    },
    recommendation:
      'Overall: A high-quality strength session with 12,480 kg of total volume across 22 working sets. That is a serious lower-body and push-pull stimulus.\n\nLoad: The session balanced squat, bench, and row patterns, which keeps your training proportional and reduces overuse risk.\n\nHeart Rate: An average of 128 bpm is right for strength work; it shows you kept rests long enough to preserve force output.\n\nCalories: 410 kcal reflects the metabolic cost of heavy compound lifting and supporting accessory work.',
    improvements: [
      'Log RPE or top-set load for each lift so progress is measurable week to week.',
      'Add one unilateral set per movement to expose and fix side-to-side strength gaps.',
    ],
    suggestions: [
      'Next session: keep the same movements but add 2.5 kg to your top squat set if all reps were clean.',
      'Finish with 8 minutes of easy bike work to aid recovery without adding soreness.',
    ],
    safety: [
      'Brace before every heavy rep and keep the bar path stacked over mid-foot.',
      'Stop two reps short of failure on squats when form starts to change.',
    ],
  },
  {
    type: 'CYCLING',
    duration: 55,
    caloriesBurned: 490,
    hoursAgo: 44,
    score: 86,
    metrics: {
      Distance: '24.6 km',
      'Average speed': '26.8 km/h',
      'Elevation gain': '310 m',
      'Average heart rate': '148 bpm',
    },
    recommendation:
      'Overall: A 24.6 km ride with 310 m of climbing at 26.8 km/h. This is a well-rounded endurance-and-power session.\n\nEffort: The climb load makes this more than a recovery spin. You spent meaningful time producing force while still keeping the ride aerobic.\n\nHeart Rate: An average of 148 bpm sits in upper Zone 2 to low Zone 3, a strong place for building mitochondrial fitness.\n\nCalories: 490 kcal over 55 minutes confirms a steady, productive workload.',
    improvements: [
      'Keep cadence above 85 rpm on climbs to spare your knees and sustain power.',
      'Record normalized power or perceived effort so hard rides are easier to compare.',
    ],
    suggestions: [
      'Next ride: 3 x 6-minute climbs at a strong but repeatable effort with 3-minute descents.',
      'Add a 15-minute easy spin after this session to flush the legs.',
    ],
    safety: [
      'Check tire pressure and brakes before every ride.',
      'Fuel with water and electrolytes on rides longer than 45 minutes.',
    ],
  },
  {
    type: 'YOGA',
    duration: 35,
    caloriesBurned: 140,
    hoursAgo: 57,
    score: 84,
    metrics: {
      Style: 'Vinyasa',
      Poses: '18',
      Focus: 'Hip mobility',
      'Average heart rate': '96 bpm',
    },
    recommendation:
      'Overall: A focused 35-minute Vinyasa flow covering 18 poses with an emphasis on hip mobility. This is excellent active recovery after harder training.\n\nMobility: The hip focus complements running and lifting well, especially if you sit for long periods during the day.\n\nHeart Rate: A low aerobic cost and 140 kcal are exactly what recovery sessions should look like.\n\nBreathing: Keep the breath longer than the movement to reinforce a calm, parasympathetic state.',
    improvements: [
      'Hold each end-range hip pose for 45 to 60 seconds to create lasting mobility change.',
      'Add one hamstring and one thoracic rotation pose to balance the flow.',
    ],
    suggestions: [
      'Repeat this flow on the evening before your heaviest training day.',
      'Try a 10-minute breathwork finish to improve sleep quality.',
    ],
    safety: [
      'Move into deep hip stretches gradually and never force a pinching sensation.',
      'Use a block under your hand if your lower back rounds in forward folds.',
    ],
  },
  {
    type: 'HIIT',
    duration: 28,
    caloriesBurned: 360,
    hoursAgo: 69,
    score: 89,
    metrics: {
      Rounds: '8',
      Work: '40 s',
      Rest: '20 s',
      'Average heart rate': '168 bpm',
      'Peak heart rate': '181 bpm',
    },
    recommendation:
      'Overall: Eight rounds of 40 seconds on and 20 seconds off produced a dense 28-minute conditioning stimulus. This is a high-output session with a clear anaerobic emphasis.\n\nIntensity: An average of 168 bpm shows you committed to the work intervals, with limited recovery between rounds.\n\nPower: The short work windows reward explosive movement, so quality should stay high even as fatigue builds.\n\nCalories: 360 kcal in under half an hour is an efficient use of time and a strong metabolic challenge.',
    improvements: [
      'Track reps or watts per round to catch the point where output starts to fall.',
      'Keep one low-impact option ready so you can maintain intensity without joint stress.',
    ],
    suggestions: [
      'Next session: reduce to 6 rounds and push each work interval 5 percent harder.',
      'Schedule at least 48 hours before another high-intensity day.',
    ],
    safety: [
      'Warm up for 8 to 10 minutes before the first hard round.',
      'Stop the session if you feel dizziness or lose control of your movement quality.',
    ],
  },
  {
    type: 'SWIMMING',
    duration: 40,
    caloriesBurned: 380,
    hoursAgo: 82,
    score: 85,
    metrics: {
      Distance: '1,500 m',
      Laps: '60',
      Stroke: 'Freestyle',
      'Average heart rate': '142 bpm',
    },
    recommendation:
      'Overall: A 1,500 m freestyle swim in 40 minutes. This is a smooth, sustained aerobic session with useful upper-body work.\n\nTechnique: Sixty laps is enough volume to expose stroke breakdown, so keep your catch long and your breathing relaxed.\n\nHeart Rate: An average of 142 bpm is a controlled aerobic effort that supports recovery from land-based training.\n\nCalories: 380 kcal is a solid return for 40 minutes of low-impact work.',
    improvements: [
      'Use a pull buoy for 4 x 100 m to reinforce a high-elbow catch.',
      'Count strokes per length and aim to reduce it by one while holding the same pace.',
    ],
    suggestions: [
      'Next swim: 6 x 100 m at a strong pace with 20 seconds rest.',
      'Add 200 m of easy kicking to cool down and loosen the hips.',
    ],
    safety: [
      'Never swim alone in open water, and use a brightly colored cap.',
      'Exit the pool if your shoulders feel sharp pain rather than muscle fatigue.',
    ],
  },
  {
    type: 'WALKING',
    duration: 50,
    caloriesBurned: 210,
    hoursAgo: 95,
    score: 78,
    metrics: {
      Distance: '4.8 km',
      Steps: '6,800',
      'Average heart rate': '104 bpm',
    },
    recommendation:
      'Overall: A 4.8 km walk with 6,800 steps in 50 minutes. This is a consistent low-intensity session that supports recovery and daily energy expenditure.\n\nPace: Roughly 5.8 km/h is a purposeful walk, not a stroll, and it keeps you moving without adding recovery debt.\n\nHeart Rate: An average of 104 bpm is ideal Zone 1 work for circulation and joint health.\n\nCalories: 210 kcal is a useful addition to your weekly energy balance, especially on rest days.',
    improvements: [
      'Add 6 minutes of brisk intervals (2 minutes fast, 1 minute easy) to raise the aerobic benefit.',
      'Walk on varied terrain once per week to challenge balance and ankle strength.',
    ],
    suggestions: [
      'Use this as a recovery walk the day after a hard run or lift.',
      'Invite a friend or take a call to make the time pass comfortably.',
    ],
    safety: [
      'Wear supportive shoes and keep the route well lit if walking after dark.',
      'Carry water in warm weather and watch for traffic at crossings.',
    ],
  },
  {
    type: 'CARDIO',
    duration: 32,
    caloriesBurned: 330,
    hoursAgo: 108,
    score: 82,
    metrics: {
      Machine: 'Rowing erg',
      Resistance: '7',
      'Average heart rate': '151 bpm',
    },
    recommendation:
      'Overall: A 32-minute rowing session at resistance 7. This is a full-body aerobic effort with a strong posterior-chain component.\n\nPower: Rowing rewards a patient leg drive; the resistance level suggests you kept the stroke powerful rather than rushed.\n\nHeart Rate: An average of 151 bpm puts you in Zone 3, which is productive for aerobic capacity at this duration.\n\nCalories: 330 kcal in 32 minutes is an efficient, low-impact conditioning stimulus.',
    improvements: [
      'Track split time per 500 m to make each session comparable.',
      'Keep the drive-to-recovery ratio around 1:2 to maintain technique as you fatigue.',
    ],
    suggestions: [
      'Next session: 4 x 500 m at a controlled hard pace with 90 seconds rest.',
      'Add 5 minutes of easy rowing to cool down and restore breathing.',
    ],
    safety: [
      'Drive with your legs first, then swing the torso, then pull the arms.',
      'Keep your back neutral and avoid rounding at the catch.',
    ],
  },
  {
    type: 'STRETCHING',
    duration: 20,
    caloriesBurned: 70,
    hoursAgo: 121,
    score: 76,
    metrics: {
      Focus: 'Posterior chain',
      Holds: '45 s',
      'Total poses': '9',
    },
    recommendation:
      'Overall: A 20-minute posterior-chain stretching session with 45-second holds. This is a smart recovery choice after running and lifting volume.\n\nMobility: The focus on hamstrings, calves, and glutes targets the areas most likely to tighten from your current training mix.\n\nIntensity: Keep stretches at a mild to moderate pull; recovery work should never feel like a workout.\n\nConsistency: Short, frequent sessions beat long, occasional ones for range-of-motion gains.',
    improvements: [
      'Pair each stretch with a slow exhale to relax into the end range.',
      'Add a light band-assisted hamstring stretch for a deeper, safer pull.',
    ],
    suggestions: [
      'Repeat this routine after your next two lower-body sessions.',
      'Finish with 2 minutes of legs-up-the-wall breathing to downshift.',
    ],
    safety: [
      'Avoid bouncing, which can trigger protective muscle tension.',
      'Skip any stretch that causes sharp or electric pain.',
    ],
  },
  {
    type: 'SPORTS',
    duration: 75,
    caloriesBurned: 560,
    hoursAgo: 134,
    score: 87,
    metrics: {
      Sport: 'Basketball',
      Points: '18',
      'Minutes played': '75',
      'Average heart rate': '158 bpm',
    },
    recommendation:
      'Overall: A 75-minute basketball session with 18 points. This is a high-energy mix of sprinting, cutting, jumping, and skill work.\n\nLoad: The intermittent nature of the sport produces a large cardiovascular and neuromuscular demand, especially in the final quarter.\n\nHeart Rate: An average of 158 bpm reflects repeated accelerations and changes of direction, not just steady running.\n\nCalories: 560 kcal over 75 minutes is a strong total for a fun, competitive session.',
    improvements: [
      'Add a 10-minute ankle and hip warm-up before playing to reduce cut-and-land injury risk.',
      'Track minutes played and intensity so sport load is not hidden inside your weekly plan.',
    ],
    suggestions: [
      'Treat this as your hard session and keep the next day easy.',
      'Use 3 sets of 10 single-leg landings to build control for jumps and cuts.',
    ],
    safety: [
      'Land with knees soft and aligned over your toes.',
      'Hydrate before, during, and after the game; fatigue raises injury risk.',
    ],
  },
  {
    type: 'ZUMBA',
    duration: 45,
    caloriesBurned: 390,
    hoursAgo: 147,
    score: 80,
    metrics: {
      Songs: '12',
      'Average heart rate': '150 bpm',
      Format: 'Latin cardio',
    },
    recommendation:
      'Overall: A 45-minute Zumba class across 12 songs. This is a joyful, continuous aerobic session with a strong coordination element.\n\nEffort: The dance intervals keep your heart rate elevated without the impact of running, making it a useful cross-training option.\n\nHeart Rate: An average of 150 bpm puts this squarely in Zone 3 and shows you committed to the choreography.\n\nCalories: 390 kcal is a meaningful burn for a session that feels like fun rather than a formal workout.',
    improvements: [
      'Add one low-impact song at the start to warm up gradually.',
      'Focus on full hip and ribcage movement to get more range from each step.',
    ],
    suggestions: [
      'Use this as your mid-week cardio when your legs need a break from running.',
      'Try a longer cool-down song to bring your heart rate down smoothly.',
    ],
    safety: [
      'Wear shoes with good lateral support for quick direction changes.',
      'Stay aware of your space to avoid collisions during group choreography.',
    ],
  },
  {
    type: 'OTHER',
    duration: 30,
    caloriesBurned: 180,
    hoursAgo: 160,
    score: 75,
    metrics: {
      Circuit: 'Full-body mobility',
      Intensity: 'Moderate',
      Stations: '8',
    },
    recommendation:
      'Overall: A 30-minute moderate-intensity mobility circuit. This is a smart maintenance session that supports the rest of your training week.\n\nMobility: A circuit format keeps you moving through multiple joints without long static holds, which is ideal before or after a training day.\n\nIntensity: Moderate effort is appropriate here; the goal is circulation and range of motion, not fatigue.\n\nCalories: 180 kcal reflects steady movement and adds a little energy expenditure without eating into recovery.',
    improvements: [
      'Choose one mobility target per circuit and measure range at the start and end.',
      'Add a light resistance band to make the movements more specific to your sport.',
    ],
    suggestions: [
      'Use this circuit on a rest day or as a warm-up before lifting.',
      'Film one movement to check whether your range is improving over time.',
    ],
    safety: [
      'Stay within a pain-free range and breathe steadily.',
      'Stop if a joint feels unstable rather than stretched.',
    ],
  },
]

const now = Date.now()

const activities = definitions.map((definition, index) => {
  const startTime = new Date(now - definition.hoursAgo * 60 * 60 * 1000)
  const createdAt = new Date(startTime.getTime() + definition.duration * 60 * 1000)
  return {
    _id: activityObjectId(index + 1),
    userId: guestUserId,
    type: definition.type,
    duration: definition.duration,
    caloriesBurned: definition.caloriesBurned,
    startTime,
    metrics: definition.metrics,
    createdAt,
    updatedAt: createdAt,
    _class: 'com.fitness.activityService.model.Activity',
  }
})

const recommendations = definitions.map((definition, index) => {
  const activity = activities[index]
  const createdAt = new Date(activity.createdAt.getTime() + 2 * 60 * 1000)
  const rawResponse = JSON.stringify(
    {
      model: 'gemini-2.5-flash',
      score: definition.score,
      summary: definition.recommendation.split('\n')[0],
      improvements: definition.improvements,
      suggestions: definition.suggestions,
      safety: definition.safety,
    },
    null,
    2,
  )

  return {
    _id: recommendationObjectId(index + 1),
    activityId: activity._id.toHexString(),
    userId: guestUserId,
    type: definition.type,
    recommendation: definition.recommendation,
    improvements: definition.improvements,
    suggestions: definition.suggestions,
    safety: definition.safety,
    rawResponse,
    error: null,
    createdAt,
    _class: 'com.fitness.aiService.model.Recommendations',
  }
})

activities.forEach((activity) => {
  activityCollection.replaceOne({ _id: activity._id }, activity, { upsert: true })
})

recommendations.forEach((recommendation) => {
  recommendationCollection.replaceOne({ _id: recommendation._id }, recommendation, { upsert: true })
})

print(
  `Seeded ${activities.length} demo activities and ${recommendations.length} recommendations for guest ${guestUserId}.`,
)
