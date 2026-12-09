// All program content lives here, so it is easy to edit without touching the app logic.
// Every exercise uses a timer of 30 to 60 seconds (Sandy's choice). Grown-ups can adjust each one with -5 s / +5 s during the session.
// kind: "timer" uses seconds; "reps" (not used now) shows a tap counter.
window.PROGRAM = {
  childName: "Lennox",

  rules: [
    "Slow is the point. Count \"one-thousand-one\" for each movement.",
    "Barefoot, on a carpet or yoga mat. No screens, no music with lyrics.",
    "Spinning or fast swinging: stop after 10 turns each way. Watch for flushing, sweating, nausea or dizziness afterward.",
    "End every session with 3 slow belly breaths and a drink of water."
  ],

  phases: [
    {
      id: 1, name: "Body map and balance", weeks: "Weeks 1 to 4", minutes: "about 6 min", emoji: "🐻",
      warmup: null,
      exercises: [
        { id: "bear", name: "Bear walk", emoji: "🐻", how: "Walk on hands and feet across the room.", dose: "60 s", kind: "timer", secs: 60, works: "Heavy work, shoulders, wake-up" },
        { id: "crab", name: "Crab walk", emoji: "🦀", how: "Tummy up, walk on hands and feet across the room.", dose: "60 s", kind: "timer", secs: 60, works: "Heavy work, shoulders, wake-up" },
        { id: "backrock", name: "Back rock", emoji: "🥚", how: "Lie on your back, hug your knees, rock slowly from head to tail.", dose: "30 s · about 10 rocks", kind: "timer", secs: 30, works: "Balance sense, core, calming" },
        { id: "logroll", name: "Log roll", emoji: "🪵", how: "Arms over your head, roll slowly in a straight line. Then roll back the other way.", dose: "45 s · about 4 each way", kind: "timer", secs: 45, works: "Balance sense, body awareness" },
        { id: "commando", name: "Commando crawl", emoji: "🪖", how: "Belly on the floor. Pull yourself along with the opposite arm and leg.", dose: "60 s · about 3 lengths of 3 m", kind: "timer", secs: 60, works: "Cross-pattern, early reflex patterns" },
        { id: "starfish", name: "Starfish", emoji: "⭐", how: "Sitting, curl into a tight ball. Slowly open into a big star: arms, legs, head back. Then curl up again.", dose: "45 s · about 6 slow cycles", kind: "timer", secs: 45, works: "Moro pattern, breathing" },
        { id: "superman1", name: "Superman", emoji: "🦸", how: "Lie on your tummy. Lift arms, legs and head and hold still. If you need a rest, drop down, breathe, and lift again until the timer ends.", dose: "30 s", kind: "timer", secs: 30, works: "TLR, core, posture" },
        { id: "egg1", name: "Egg", emoji: "🥚", how: "Lie on your back, hug your knees, lift your head and hold. Rest and curl up again if you need to, until the timer ends.", dose: "30 s", kind: "timer", secs: 30, works: "TLR, core, posture" }
      ]
    },
    {
      id: 2, name: "Reflex patterns", weeks: "Weeks 5 to 8", minutes: "about 7 min", emoji: "🦎",
      warmup: "Starts with a short warm-up: bear walk, crab walk and back rock.",
      exercises: [
        { id: "w2bear", name: "Warm-up: bear and crab walk", emoji: "🐻", how: "Bear walk across the room, then crab walk back.", dose: "60 s", kind: "timer", secs: 60, works: "Warm-up" },
        { id: "w2rock", name: "Warm-up: back rock", emoji: "🥚", how: "Hug your knees and rock slowly.", dose: "30 s · about 10 rocks", kind: "timer", secs: 30, works: "Warm-up" },
        { id: "lizard", name: "Lizard crawl", emoji: "🦎", how: "On your tummy, turn your head to one side as that arm and leg bend up. Switch sides slowly.", dose: "60 s · about 6 each side", kind: "timer", secs: 60, works: "ATNR" },
        { id: "catcamel", name: "Cat and camel", emoji: "🐈", how: "On hands and knees: look up as your back dips down, then tuck your chin as your back rounds. Keep arms straight.", dose: "45 s · about 8 slow cycles", kind: "timer", secs: 45, works: "STNR" },
        { id: "crawl", name: "Hands and knees crawl", emoji: "👶", how: "Crawl with opposite hand and knee moving together. Eyes on a target ahead.", dose: "60 s · about 4 lengths of 3 m", kind: "timer", secs: 60, works: "STNR, both sides working together" },
        { id: "angels", name: "Floor snow angels", emoji: "👼", how: "On your back, slide arms and legs out and in. Then one side only. Then opposite arm and leg.", dose: "60 s · about 8 of each", kind: "timer", secs: 60, works: "Spinal Galant, body map" },
        { id: "superman2", name: "Superman", emoji: "🦸", how: "On your tummy, lift arms, legs and head and hold.", dose: "30 s", kind: "timer", secs: 30, works: "TLR" },
        { id: "egg2", name: "Egg", emoji: "🥚", how: "On your back, hug your knees, head up, hold.", dose: "30 s", kind: "timer", secs: 30, works: "TLR" },
        { id: "thumb", name: "Thumb tracking", emoji: "👍", how: "Arm straight, follow your thumb in a slow sideways figure 8. Keep your head still. Cover one eye, then the other, then both open.", dose: "45 s · about 5 each", kind: "timer", secs: 45, works: "Eye tracking for reading" }
      ]
    },
    {
      id: 3, name: "Put it all together", weeks: "Weeks 9 to 12", minutes: "about 7 min", emoji: "🎯",
      warmup: "Starts with a short warm-up of favorite moves from phase 1 or 2.",
      exercises: [
        { id: "w3", name: "Warm-up: favorite moves", emoji: "🔥", how: "Pick any favorite moves from phase 1 or 2.", dose: "60 s", kind: "timer", secs: 60, works: "Warm-up" },
        { id: "crosscrawl", name: "Slow cross crawl", emoji: "🔀", how: "Standing, touch opposite elbow to knee, slowly. Then try it with eyes closed.", dose: "45 s · about 20", kind: "timer", secs: 45, works: "Crossing the middle, balance" },
        { id: "linewalk", name: "Line walk", emoji: "📏", how: "Heel-to-toe forward and backward on a tape line. Then with a beanbag on your head.", dose: "60 s · about 3 lengths each", kind: "timer", secs: 60, works: "Balance, posture" },
        { id: "onefoot", name: "One-foot catch", emoji: "🦩", how: "Stand on one foot and play catch with a soft ball. Then switch legs.", dose: "60 s · about 10 each leg", kind: "timer", secs: 60, works: "Balance, timing, eye-hand" },
        { id: "rhythm", name: "Rhythm clapping", emoji: "👏", how: "Clap and stamp along to the beat (tap Beat to turn on the metronome). Then try simple patterns.", dose: "60 s", kind: "timer", secs: 60, metronome: 60, works: "Timing, sustained attention" },
        { id: "dualhop", name: "Dual task hop", emoji: "🐸", how: "Hop on a hopscotch grid while counting by 3s or spelling words.", dose: "60 s", kind: "timer", secs: 60, works: "Moving and thinking at once" },
        { id: "heavy", name: "Heavy finish", emoji: "🧺", how: "Wall push-ups, then carry a laundry basket or a backpack of books.", dose: "60 s", kind: "timer", secs: 60, works: "Calming" }
      ]
    }
  ],

  phaseRule: "Move to the next phase only when he can do the current exercises slowly, smoothly and without overflow movements (tongue out, hands moving, losing balance). If he gets more tired, emotional or clumsy for more than a few days, drop back a phase or halve the repetitions.",

  observation: [
    { id: "o1", text: "Wraps legs around chair legs, slumps, or lies on the desk to work" },
    { id: "o2", text: "Sits in \"W\" position on the floor or prefers to lie on his stomach" },
    { id: "o3", text: "Startles easily, overreacts to sudden noise, or is anxious with change", tag: "Moro" },
    { id: "o4", text: "Handwriting is effortful, grip is tight, or paper is turned a lot", tag: "ATNR" },
    { id: "o5", text: "Loses his place when reading or copying from the board", tag: "ATNR, eye tracking" },
    { id: "o6", text: "Constant wiggling in the seat, dislikes waistbands or tags", tag: "Spinal Galant" },
    { id: "o7", text: "Poor balance, dislikes heights or swings, or motion sickness", tag: "TLR, balance" },
    { id: "o8", text: "Clumsy, bumps into things, presses too hard or too soft", tag: "Body sense" },
    { id: "o9", text: "Craves spinning, crashing, jumping, or never stops moving", tag: "Seeks input" },
    { id: "o10", text: "Covers ears, bothered by lights, textures or crowds", tag: "Over-responsive" },
    { id: "o11", text: "Struggles to start homework, forgets steps, loses track of time", tag: "Executive function" }
  ],

  screens: [
    { id: "s1", name: "Head turn on all fours (ATNR)", how: "On hands and knees, you slowly turn his head left, then right, 4 times.", notice: "Elbow on the face side bends, or hips shift." },
    { id: "s2", name: "Head up, head down on all fours (STNR)", how: "On hands and knees, he looks at the ceiling, then tucks his chin.", notice: "Arms bend or bottom sinks toward heels." },
    { id: "s3", name: "Standing head tilt (TLR)", how: "Eyes closed, arms at sides, tilt head back for 10 s, then forward for 10 s.", notice: "Sways, loses balance, feels dizzy or anxious." },
    { id: "s4", name: "Stand on one foot", how: "Each leg, eyes open, then eyes closed.", notice: "Under 10 s with eyes open at age 9 is worth noting.", measure: "Seconds, eyes closed" },
    { id: "s5", name: "Superman", how: "Lying on stomach, lift arms, legs and head, and hold.", notice: "Can't hold 15 to 20 s.", measure: "Seconds held" },
    { id: "s6", name: "Eye tracking", how: "Follow a pencil tip in an H shape at 30 cm, head still.", notice: "Eyes jump, head moves, or eyes water." },
    { id: "s7", name: "Cross crawl", how: "Marching, touch right hand to left knee and switch, 20 times.", notice: "Same-side touches, loses rhythm, or tongue comes out." }
  ],

  sensory: [
    { id: "wake", time: "Wake-up", goal: "Get the body online", emoji: "🌅", ideas: ["Mini trampoline 1 min", "Animal walks to the bathroom", "Cold water on the face", "Crunchy breakfast"] },
    { id: "beforeschool", time: "Before school", goal: "Arrive calm and ready", emoji: "🎒", ideas: ["Walk or scooter to school", "Carry his own backpack", "Wall push-ups at the door"] },
    { id: "school", time: "At school (ask the teacher)", goal: "Stay seated and listening", emoji: "🏫", ideas: ["Classroom job carrying books or chairs", "Wobble cushion or band on chair legs", "Chewy pencil topper", "Movement break every 20 to 30 min"] },
    { id: "afterschool", time: "After school", goal: "Release and reset", emoji: "🌳", ideas: ["20 to 30 min outdoor play: climbing, monkey bars, swings, bike", "Protein snack"] },
    { id: "beforehw", time: "Before homework", goal: "Calm, alert body", emoji: "💪", ideas: ["3 to 5 min heavy work: push a wall, carry, tug of war", "A drink through a straw"] },
    { id: "duringhw", time: "During homework", goal: "Hold attention", emoji: "✏️", ideas: ["Sit on a ball or wobble cushion", "Fidget in the non-writing hand", "Chew gum", "Weighted lap pad"] },
    { id: "evening", time: "Evening", goal: "Wind down", emoji: "🌙", ideas: ["Bath", "Firm massage or blanket \"burrito\" roll", "Dim lights", "Slow rocking", "Reading together"] }
  ],
  sensoryTip: "If he gets louder, faster or sillier after an activity, it was too alerting: switch to slower, heavier input. If he still looks foggy, add more movement before the task.",

  habits: [
    { id: "sleep", text: "Bedtime on time (9 to 12 hours of sleep)", emoji: "😴" },
    { id: "active", text: "60 minutes of active play", emoji: "🏃" },
    { id: "breakfast", text: "Protein breakfast", emoji: "🍳" },
    { id: "water", text: "Water bottle at school and homework", emoji: "💧" },
    { id: "screens", text: "No screens before school, before homework, or 1 hour before bed", emoji: "📵" }
  ],

  homeworkSteps: [
    { id: "snack", text: "Snack and move", detail: "Protein snack and outdoor play (15 to 30 min).", emoji: "🍎" },
    { id: "reset", text: "Heavy work reset", detail: "3 to 5 min: push a wall, carry something heavy, tug of war.", emoji: "💪", secs: 240 },
    { id: "plan", text: "Plan together", detail: "List the tasks below. Lennox picks the order and guesses minutes for each.", emoji: "📝" },
    { id: "work", text: "Work blocks", detail: "One task at a time, clear desk, tablets in another room. 15 to 20 min, then a 3 to 5 min movement break (jumping jacks, crab walk, wall push-ups). No screens on breaks.", emoji: "⏱️" },
    { id: "pack", text: "Pack up", detail: "Backpack ready by the door, so mornings are calm.", emoji: "🎒" }
  ],
  homeworkTips: [
    "Give one instruction at a time, and have him repeat it back.",
    "If starting is hard, begin with the easiest task for a quick win. If he fades later, start with the hardest.",
    "Praise effort and strategy right away: \"You stayed with that tricky problem.\"",
    "Same spot every day, facing a wall, feet flat on the floor or a box, only the current task on the table."
  ],

  trackerFields: [
    { id: "focus", label: "Homework focus", scale: true },
    { id: "starts", label: "Starts tasks alone", scale: true },
    { id: "calm", label: "Calm body when seated", scale: true },
    { id: "sleepH", label: "Avg sleep (hours)", number: true, step: 0.5 },
    { id: "oneFoot", label: "One foot, eyes closed (s)", number: true, step: 1 },
    { id: "superman", label: "Superman hold (s)", number: true, step: 1 }
  ],

  help: [
    { see: "Focus problems at home and school for 6+ months, affecting grades, friendships or self-esteem", who: "Pediatrician first, for an ADHD and general check (vision, hearing, sleep, iron, thyroid)" },
    { see: "Reading, spelling or math far behind despite effort", who: "School or educational psychologist, for learning differences such as dyslexia" },
    { see: "Words or lines jump when reading, headaches, covering one eye, skipping lines", who: "Developmental or behavioral optometrist (a regular eye exam does not check tracking)" },
    { see: "Strong sensory reactions, poor coordination, handwriting struggles", who: "Pediatric occupational therapist trained in Ayres Sensory Integration" },
    { see: "Many reflex signs on the checklist, or no change after 12 weeks of steady work", who: "INPP-trained practitioner for a neuro-developmental assessment (inpp.org.uk)" },
    { see: "Snoring, gasping, very restless sleep, or always tired", who: "Pediatrician; may refer for a sleep study" },
    { see: "Worry, sadness, meltdowns or avoidance driving the inattention", who: "Child psychologist or counselor" },
    { see: "Any loss of skills he used to have, staring spells, or sudden change in behavior", who: "Pediatrician promptly" }
  ],

  cheers: ["Awesome!", "Super slow, super strong!", "Nice control!", "You did it!", "Brain power up!", "Smooth moves!", "Great focus!", "Rock solid!"]
};
