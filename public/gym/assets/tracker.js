/* Gym tracker. Public code, private data: everything you log goes through window.GYM (gate.js),
 * which encrypts it before it is saved or synced. Two plans live here: Utshav's HW12 rotation and
 * Panda's no-equipment mat plan. The page picks one with data-gym-user on <html>.
 * How-to animations are drawn by form.js and muscle maps by bodymap.js; both load before this file.
 * The exercise library (exercises.json) is openGym's MIT-licensed ExerciseDB text; see EXERCISES-NOTICE.txt. */
"use strict";
(() => {
  // ---------- moves: name, form cues, the common mistake, muscles (for the body map), library id ----------
  const M = {
    pu: { n: "Push-up", cue: ["One straight line, heels to head", "Chest to about a fist above the floor", "3 seconds down, push the floor away"], bad: "Hips sag, head drops", fix: "Squeeze glutes and brace like taking a punch.", mu: ["chest", "triceps", "shoulders", "abs"], lib: "0662" },
    decline: { n: "Decline push-up", cue: ["Feet on the bed, body straight", "Lower your upper chest toward the floor", "Elbows about 45° from your sides"], bad: "Hips sag toward the floor", fix: "Shorter range, straight line. Range grows as you get stronger.", mu: ["chest", "shoulders", "triceps"], lib: "0279" },
    diamond: { n: "Diamond push-up", cue: ["Hands together under the chest", "Elbows brush your ribs", "Same straight line as a push-up"], bad: "Elbows flare wide", fix: "Hands slightly wider apart until the elbows can stay in.", mu: ["triceps", "chest"], lib: "0283" },
    sq: { n: "Bodyweight squat", cue: ["Hips back and down, chest proud", "Heels stay glued to the floor", "Knees track over your toes"], bad: "Heels lift, chest caves", fix: "Sit back between your heels; reach arms forward to balance.", mu: ["quads", "glutes"] },
    jumpsq: { n: "Jump squat", cue: ["Quarter-to-half squat, then jump", "Land soft and quiet, straight into the next rep", "Skip it on a day your back complains"], bad: "Loud, stiff-legged landings", fix: "Land on the balls of the feet and sink into the next squat.", mu: ["quads", "glutes", "calves"] },
    kbdl: { n: "Kettlebell deadlift", cue: ["Push hips back like closing a car door", "Flat back, bell between your heels", "Stand tall by squeezing glutes"], bad: "Rounded back", fix: "Lighter range: stop where your back stays flat.", mu: ["glutes", "hamstrings", "lowback"] },
    swing: { n: "Kettlebell swing", cue: ["Hike it back high between your legs", "Snap the hips: glutes squeeze, plank at the top", "Arms are ropes; the bell floats to chest height"], bad: "Squatting it up, leaning back", fix: "It is a hinge, not a squat. Stop the bell at chest height.", mu: ["glutes", "hamstrings", "lowback", "shoulders"], lib: "0549" },
    goblet: { n: "Goblet squat", cue: ["Bell at the chest, elbows inside the knees", "Torso stays tall all the way down", "3 seconds down, drive up through the floor"], bad: "Chest folds, bell drifts away", fix: "Pull the bell into your sternum and sit between your heels.", mu: ["quads", "glutes", "abs"], lib: "0534" },
    press: { n: "Clean & press", cue: ["Rack it: bell on the back of the forearm", "Press straight up, bicep by your ear", "Ribs down, glutes tight, no lean"], bad: "Leaning back to finish", fix: "Squeeze glutes and fists. If you have to lean, end the ladder there.", mu: ["shoulders", "triceps", "upperback"] },
    row: { n: "Single-arm bell row", cue: ["Hand on the chair, back flat like a table", "Pull the bell to your hip pocket", "Squeeze 2 seconds, lower for 3"], bad: "Rounded back, yanking", fix: "Lighter and slower. The back stays still; only the arm moves.", mu: ["upperback", "biceps"], lib: "0541" },
    pullup: { n: "Pull-up", cue: ["Dead hang, hands just wider than shoulders", "Pull your chest to the bar, elbows to your back pockets", "Lower for 3 seconds to a full hang"], bad: "Swinging, half reps, shoulders up at the ears", fix: "Can't do the reps yet? Jump to the top and lower for 5 seconds. Count those.", mu: ["upperback", "biceps", "forearms"], lib: "0652" },
    pike: { n: "Pike push-up", cue: ["Hips high, an upside-down V", "Head travels forward of your hands", "Feet on the bed to make it harder"], bad: "Hips drop: it has become a push-up", fix: "Walk the feet in and stack the hips over the shoulders.", mu: ["shoulders", "triceps"] },
    ohtri: { n: "Overhead triceps extension", cue: ["Hold the bell by the horns", "Elbows point up, lower behind the head", "Ribs down; only the forearms move"], bad: "Elbows drift, ribs flare", fix: "Lighter bell or a backpack. Keep elbows by your ears.", mu: ["triceps"] },
    curl: { n: "Bell curl", cue: ["Elbows pinned to your ribs", "Curl up, 3 seconds down", "Hammer version: hold the handle, palms in"], bad: "Swinging with the back", fix: "Stand against a wall to keep the torso honest.", mu: ["biceps", "forearms"] },
    calf: { n: "Calf raise", cue: ["Balls of the feet on the step edge", "Full stretch at the bottom, pause", "Rise as high as you can, pause 1 second"], bad: "Bent knees, bouncy half reps", fix: "Knees soft but still. Slow, full range.", mu: ["calves"], lib: "0417" },
    lunge: { n: "Reverse lunge", cue: ["Step back, torso tall", "Back knee kisses the floor softly", "Drive up through the front heel"], bad: "Knee shoots forward, chest drops", fix: "Take a longer step back and keep the shin closer to vertical.", mu: ["quads", "glutes"] },
    bss: { n: "Bulgarian split squat", cue: ["Rear foot laces-down on the bed", "3 seconds down, torso tall", "Front heel stays planted"], bad: "Front heel lifts, knee dives", fix: "Move the front foot further from the bed.", mu: ["quads", "glutes"] },
    bridge: { n: "Single-leg glute bridge", cue: ["Drive through the heel, squeeze the glute", "Line from shoulder to hip to knee", "Ribs down, no arch"], bad: "Arching the lower back", fix: "Stop when the glute is fully squeezed, not higher.", mu: ["glutes", "hamstrings"] },
    curlup: { n: "McGill curl-up", cue: ["Hands under your low back, one knee bent", "Lift only head and shoulders, a few cm", "Hold 10 seconds, neck stays long"], bad: "Full sit-up, chin cranked to chest", fix: "Think of your head and chest as one block. Tiny lift.", mu: ["abs"] },
    sideplank: { n: "Side plank", cue: ["Elbow under shoulder, hips stacked", "One straight line from feet to head", "Breathe; hold the time on each side"], bad: "Hips sag toward the floor", fix: "Bend the bottom knee to make it easier, keep the line.", mu: ["obliques", "abs", "shoulders"], lib: "3544" },
    birddog: { n: "Bird dog", cue: ["Hands under shoulders, knees under hips", "Reach opposite arm and leg long, not high", "Hold 10 seconds, back stays a flat table"], bad: "Leg kicks high, back arches", fix: "Leg only to hip height. Imagine a glass of water on your back.", mu: ["lowback", "glutes", "abs"] },
    deadbug: { n: "Dead bug", cue: ["Low back pressed into the floor", "Lower opposite arm and leg slowly", "Exhale as you reach; come back, switch sides"], bad: "Leg too low, back peels off the floor", fix: "Only lower as far as the back stays flat.", mu: ["abs"], lib: "0276" },
    floorpress: { n: "Single-arm floor press", cue: ["Knees bent, feet flat", "Elbow lowers to the floor softly, 3 seconds", "Press straight up over the shoulder"], bad: "Bell drifts over the face, elbow bounces", fix: "Stack the bell over the shoulder and pause on the floor.", mu: ["chest", "triceps", "shoulders"], lib: "1298" },
    ytw: { n: "Prone Y-T-W", cue: ["Face down, thumbs to the ceiling", "Lift the arms an inch: Y, then T, then W", "Neck long, eyes on the floor"], bad: "Neck cranks up, low back arches", fix: "Chest stays down; it is a shoulder-blade exercise.", mu: ["upperback", "shoulders"] },
    rdfly: { n: "Bottle rear-delt fly", cue: ["Hinge to a flat back, soft knees", "Arms open wide out to the sides", "Squeeze the shoulder blades, lower slowly"], bad: "Rounding and swinging up", fix: "Light bottles, slow reps; the torso does not move.", mu: ["shoulders", "upperback"] },
    lateral: { n: "Bottle lateral raise", cue: ["Slight bend in the elbows", "Raise to shoulder height, lead with the elbows", "Pause 1 second at the top, 3 seconds down"], bad: "Shrugging and swinging above the shoulder", fix: "Lighter bottles. Shoulders stay down, away from the ears.", mu: ["shoulders"], lib: "0334" },
    getup: { n: "Turkish get-up", cue: ["Bell arm locked, pointing at the ceiling", "Eyes stay on the bell the whole time", "Roll to elbow, to hand, lift the hips; then reverse"], bad: "Bell arm bends and drifts", fix: "Go back to a shoe on your fist until the arm stays vertical.", mu: ["shoulders", "abs", "glutes"], lib: "0551" },
    suitcase: { n: "Suitcase carry", cue: ["Bell in one hand, stand tall", "Shoulders level, don’t lean", "Walk slow and controlled, switch sides"], bad: "Leaning into the bell", fix: "Lighter bell or shorter walk. Your obliques hold you straight.", mu: ["obliques", "forearms"] },
    farmers: { n: "Farmer walk", cue: ["Bell and water bucket, one in each hand", "Tall, shoulders packed down", "Grip hard: this is your forearm and vein work"], bad: "Shoulders shrugged up to the ears", fix: "Pull the shoulders down into your back pockets.", mu: ["forearms", "upperback", "abs"], lib: "2133" },
    burpee: { n: "Burpee", cue: ["Squat, hands down, step or jump back to a plank", "Plank stays straight, then back to standing", "Step instead of jumping if your back complains"], bad: "Hips sag in the plank", fix: "Step back one foot at a time and keep the plank tight.", mu: ["quads", "chest", "abs"], lib: "1160" },
    humane: { n: "Humane Burpee", cue: ["15 swings, then N goblet squats, then N push-ups", "N goes 5, 4, 3, 2, 1", "No rest inside a round"], bad: "Sloppy swings when tired", fix: "Rest between rounds, never inside one.", mu: ["glutes", "quads", "chest", "shoulders"] },
    run: { n: "Easy run", cue: ["Talk-test pace: full sentences", "Quick, light steps landing under your hips", "Tall posture, relaxed hands"], bad: "Overstriding, heel slams out front", fix: "Shorter, quicker steps. Land under you, not ahead.", mu: ["quads", "calves", "hamstrings"] },
    chintuck: { n: "Chin tuck", cue: ["Slide the head straight back", "Make a double chin, eyes stay level", "Hold 3 seconds, 10 reps"], bad: "Nodding down instead of gliding back", fix: "Keep the eyes level, like the head is on a sliding drawer.", mu: ["upperback"] },
    wallangel: { n: "Wall angel", cue: ["Head, upper back and butt touch the wall", "Slide arms up slowly, wrists on the wall", "Stop where they start to lift off"], bad: "Low back arches, arms leave the wall", fix: "Ribs down and a smaller range. It grows week by week.", mu: ["upperback", "shoulders"] },

    dbrdr: { n: "Dumbbell rear-delt row", cue: ["Hand on the chair, back flat like a table", "Elbow goes out wide, level with your shoulder", "Pull to your upper chest, squeeze 1 second, lower for 3"], bad: "Elbow tucks in, back rounds and yanks", fix: "Go lighter. If the elbow stays by your ribs, it turns into a normal back row.", mu: ["shoulders", "upperback", "biceps"] },
    dbfly: { n: "Dumbbell rear-delt fly", cue: ["Hinge to a flat back, soft knees", "Arms open wide out to the sides", "Squeeze the shoulder blades, lower slowly"], bad: "Rounding and swinging up", fix: "Light dumbbells, slow reps; the torso does not move.", mu: ["shoulders", "upperback"], lib: "0378" },
    dblat: { n: "Dumbbell lateral raise", cue: ["Slight bend in the elbows", "Raise to shoulder height, lead with the elbows", "Pause 1 second at the top, 3 seconds down"], bad: "Shrugging and swinging above the shoulder", fix: "Lighter dumbbells. Shoulders stay down, away from the ears.", mu: ["shoulders"] },
    dbcurl: { n: "Dumbbell curl", cue: ["Elbows pinned to your ribs", "Curl up, 3 seconds down", "Hammer version: palms face each other"], bad: "Swinging with the back", fix: "Stand against a wall to keep the torso honest.", mu: ["biceps", "forearms"] },

    // Panda: no equipment, a mat, a hostel room.
    march: { n: "Warm-up march", cue: ["Stand tall, lift each knee to hip height", "Swing the opposite arm with each step", "Steady pace, breathe through your nose"], bad: "Slouching, feet barely leaving the floor", fix: "Stand tall and lift the knees to hip height. Two minutes is enough.", mu: ["quads", "shoulders"] },
    gbridge: { n: "Glute bridge", cue: ["Lie on your back, feet flat, hip-width", "Push through your heels and lift your hips", "Squeeze your bum for 2 seconds at the top"], bad: "Arching the lower back to go higher", fix: "Stop when your bum is squeezed. Ribs stay down.", mu: ["glutes", "hamstrings"], lib: "3013" },
    wallsit: { n: "Wall sit", cue: ["Back flat on the wall, slide down", "Knees over ankles, thighs as low as feels okay", "Breathe and hold"], bad: "Knees past the toes", fix: "Walk your feet further from the wall.", mu: ["quads", "glutes"] },
    boxsq: { n: "Squat to the bed", cue: ["Stand in front of the bed, feet shoulder-width", "Sit back until your bum just touches it", "Stand up without rocking"], bad: "Plopping down onto the bed", fix: "Touch, don't sit. Slow on the way down.", mu: ["quads", "glutes"] },
    statlunge: { n: "Split squat (hold the wall)", cue: ["One foot forward, one back, hand on the wall", "Lower straight down, back knee toward the mat", "Push up through the front heel"], bad: "Front heel lifts", fix: "Make the stance longer and go less deep.", mu: ["quads", "glutes"] },
    clam: { n: "Clamshell", cue: ["Lie on your side, knees bent, heels together", "Open the top knee like a book", "Hips don't roll back"], bad: "Rolling the hips to lift higher", fix: "Smaller opening, slower, feel the side of your bum.", mu: ["glutes"] },
    inclpu: { n: "Incline push-up (hands on the bed)", cue: ["Hands on the bed edge, body in a straight line", "Lower your chest to the edge", "Push away; when 3 × 12 is easy, try knee push-ups"], bad: "Hips sag or stick up", fix: "Squeeze your bum and tummy so you move as one plank.", mu: ["chest", "triceps", "shoulders"] },
    kneepu: { n: "Knee push-up", cue: ["Knees on the mat, straight line knees to head", "Lower your chest between your hands", "Push the floor away"], bad: "Bum stays up in the air", fix: "Walk your hands forward until hips, shoulders and knees line up.", mu: ["chest", "triceps", "shoulders"] },
    superman: { n: "Superman hold", cue: ["Lie face down, arms long in front", "Lift arms and legs a few cm off the mat", "Hold 2 seconds, eyes on the mat"], bad: "Cranking the head up", fix: "Small lift, long neck. It's the back that works, not the neck.", mu: ["lowback", "upperback", "glutes"] },
    kneeplank: { n: "Plank on knees", cue: ["Forearms on the mat, elbows under shoulders", "Knees down, straight line knees to head", "Breathe, don't hold your breath"], bad: "Hips sag", fix: "Squeeze your bum and pull your belly button in.", mu: ["abs", "shoulders"] },
    kneesideplank: { n: "Side plank on knees", cue: ["Elbow under shoulder, knees bent behind you", "Lift your hips into a straight line", "Hold, then switch sides"], bad: "Hips drop to the mat", fix: "Shorter hold, but keep the line.", mu: ["obliques", "abs"] },
    stepjack: { n: "Step jack", cue: ["Step one foot out as the arms go up", "Step back in, switch sides", "Quiet feet: no jumping needed in a hostel"], bad: "Rushing and slouching", fix: "Steady pace, stand tall, swing the arms fully.", mu: ["calves", "shoulders", "quads"] },
    slowclimb: { n: "Slow mountain climber", cue: ["Hands under shoulders, high plank or hands on the bed", "Bring one knee toward your chest, then the other", "Slow and steady, hips stay low"], bad: "Bum shoots up", fix: "Put your hands on the bed to make it easier.", mu: ["abs", "shoulders", "quads"], lib: "0630" },
    floorcalf: { n: "Calf raise", cue: ["Stand tall, hand on the wall", "Rise onto your toes, pause 1 second", "Lower slowly"], bad: "Bouncing", fix: "Slow up, pause, slow down.", mu: ["calves"] },
    stretch: { n: "Cool-down stretch", cue: ["Child's pose, 30 seconds", "Seated hamstring stretch, 30 seconds each leg", "10 slow cat-cows"], bad: "Bouncing in the stretch", fix: "Hold still and breathe out slowly.", mu: ["lowback", "hamstrings"] },
  };

  // what a move needs (nothing listed = just your body), its usual sets, and a better video search than its name
  const GEAR = { kbdl: "kettlebell", swing: "kettlebell", goblet: "kettlebell", press: "kettlebell", row: "kettlebell", ohtri: "kettlebell", curl: "kettlebell", floorpress: "kettlebell", getup: "kettlebell", suitcase: "kettlebell", farmers: "kettlebell", humane: "kettlebell", dbrdr: "dumbbell", dbfly: "dumbbell", dblat: "dumbbell", dbcurl: "dumbbell", rdfly: "bottles", lateral: "bottles", pullup: "bar" };
  const USUAL = { dbrdr: { sets: 3, reps: 12, ea: 1 }, dbfly: { sets: 3, reps: 15 }, dblat: { sets: 3, reps: 15 }, dbcurl: { sets: 3, reps: 10 }, wallsit: { sets: 2, secs: 20 }, kneeplank: { sets: 3, secs: 20 }, chintuck: { sets: 2, reps: 10 }, wallangel: { sets: 2, reps: 10 } };
  const YQ = { press: "kettlebell clean and press", row: "single arm kettlebell row", curl: "kettlebell curl", ohtri: "kettlebell overhead triceps extension", floorpress: "single arm kettlebell floor press", suitcase: "kettlebell suitcase carry", humane: "Dan John humane burpee kettlebell", rdfly: "bent over rear delt fly", lateral: "lateral raise", dbrdr: "single arm dumbbell rear delt row", ytw: "prone Y T W raise", boxsq: "bodyweight box squat", statlunge: "static split squat", inclpu: "incline push up", kneepu: "knee push up", floorcalf: "standing calf raise bodyweight", kneeplank: "knee plank", kneesideplank: "side plank on knees", stepjack: "step jacks low impact", slowclimb: "slow mountain climber", march: "marching in place warm up", stretch: "child's pose hamstring stretch cat cow", run: "easy running form", pu: "push up", decline: "decline push up", diamond: "diamond push up", pike: "pike push up", pullup: "pull up" };

  // ---------- plans ----------
  // Utshav's plan is personal, so it isn't here: it ships encrypted in plan-utshav.enc.json and
  // arrives through window.GYM.plan once the page is unlocked. Panda's plan is a generic beginner routine.
  const PLANS = {
    panda: {
      title: "Panda", tag: "Fit", bodyweightOnly: true,
      seq: ["A", "B", "REST", "C", "REST"],
      warmup: null, floor: false, rest: 45,
      daily: { meals: null, steps: 7000, habit: ["str", "5-minute stretch", "Child's pose, hamstrings, cat-cow"] },
      body: false,
      S: {
        A: { n: "Legs + Core", w: "On the mat, no equipment", it: [{ k: "march", sets: 1, secs: 120 }, { k: "sq", sets: 3, reps: 10 }, { k: "gbridge", sets: 3, reps: 12 }, { k: "statlunge", sets: 2, reps: 8, ea: 1 }, { k: "clam", sets: 2, reps: 12, ea: 1 }, { k: "deadbug", sets: 3, reps: 6, ea: 1 }, { k: "kneeplank", sets: 3, secs: 20 }, { k: "stretch", sets: 1, secs: 180 }] },
        B: { n: "Upper + Core", w: "On the mat, no equipment", it: [{ k: "march", sets: 1, secs: 120 }, { k: "inclpu", sets: 3, reps: 8 }, { k: "superman", sets: 3, reps: 8 }, { k: "birddog", sets: 3, reps: 6, ea: 1 }, { k: "kneesideplank", sets: 2, secs: 15, ea: 1 }, { k: "slowclimb", sets: 3, secs: 20 }, { k: "stretch", sets: 1, secs: 180 }] },
        C: { n: "Full Body", w: "On the mat, no equipment", it: [{ k: "march", sets: 1, secs: 120 }, { k: "stepjack", sets: 3, secs: 30 }, { k: "boxsq", sets: 3, reps: 10 }, { k: "kneepu", sets: 3, reps: 6 }, { k: "gbridge", sets: 3, reps: 15 }, { k: "floorcalf", sets: 2, reps: 15 }, { k: "wallsit", sets: 2, secs: 20 }, { k: "stretch", sets: 1, secs: 180 }] },
        REST: { n: "Rest day", w: "A 20-minute walk + stretch", it: [] },
      },
      notes: [
        ["How it works", "<p>A → B → rest → C → rest, then start again. Miss a day and nothing breaks: you just do the next one. Each session is 20 to 25 minutes on a mat, with no equipment.</p>"],
        ["Getting stronger", "<ul><li>When every set feels easy for two sessions in a row, add 2 reps (or 5 seconds to a hold).</li><li>Incline push-ups on the bed → knee push-ups → full push-ups. Move up only when 3 × 12 is easy.</li><li>Squat to the bed → bodyweight squat → slow 3-second squat.</li></ul>"],
        ["Keep it easy on the body", "<ul><li>Slow and controlled beats fast. Stop a set when your form slips.</li><li>Mild muscle soreness the next day is normal. Sharp or joint pain is not: skip that move and tell someone.</li><li>Quiet moves only: no jumping, so the hostel neighbours stay happy.</li></ul>"],
        ["How the tracker counts", "<ul><li><b>Session:</b> every set logged, or tap Mark done.</li><li><b>Rest:</b> the rest chip, logged.</li><li><b>Streak:</b> days in a row with a session or a logged rest day.</li></ul>"],
      ],
    },
  };

  // ---------- helpers ----------
  const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const pad = (n) => String(n).padStart(2, "0");
  const dk = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
  const pd = (s) => { const [y, m, d] = s.split("-").map(Number); return new Date(y, m - 1, d); };
  const addD = (d, n) => { const x = new Date(d); x.setDate(x.getDate() + n); return x; };
  const num = (v) => { const n = parseFloat(v); return isFinite(n) ? n : 0; };
  const fmtD = (s, o = { weekday: "short", day: "numeric", month: "short" }) => pd(s).toLocaleDateString(undefined, o);
  const ago = (iso) => { if (!iso) return "never"; const m = Math.round((Date.now() - new Date(iso)) / 60000); return m < 2 ? "just now" : m < 60 ? `${m} min ago` : m < 1440 ? `${Math.round(m / 60)} h ago` : `${Math.round(m / 1440)} d ago`; };

  // ---------- body map: real outlines (bodymap.js), lit by muscle group ----------
  const PART = { chest: ["chest"], shoulders: ["deltoids"], biceps: ["biceps"], triceps: ["triceps"], forearms: ["forearm"], abs: ["abs"], obliques: ["obliques", "serratus"], quads: ["quadriceps"], calves: ["calves"], upperback: ["upper-back", "trapezius"], lowback: ["lower-back"], glutes: ["gluteal"], hamstrings: ["hamstring"] };
  const MNAME = { chest: "Chest", shoulders: "Shoulders", biceps: "Biceps", triceps: "Triceps", forearms: "Forearms", abs: "Abs", obliques: "Side abs", quads: "Quads", calves: "Calves", upperback: "Back", lowback: "Lower back", glutes: "Glutes", hamstrings: "Hamstrings" };
  const INERT = new Set(["head", "hair", "neck", "hands", "feet", "knees", "ankles"]);
  const bodyDefs = (sex) => { const B = window.GymBody && window.GymBody[sex]; if (!B) return ""; return `<svg width="0" height="0" class="t-defs" aria-hidden="true">${["front", "back"].map((v) => `<symbol id="bm-${v}" viewBox="${B[v].vb}">${Object.entries(B[v].p).map(([k, ds]) => ds.map((d) => `<path d="${d}" class="${k === "hair" ? "bm-h" : INERT.has(k) ? "bm-i" : "bm"}"/>`).join("")).join("")}</symbol>`).join("")}</svg>`; };
  // lit: list of muscles (first is the main one), or { muscle: 0..1 }
  function bodyMap(lit, sex, cls = "") {
    const B = window.GymBody && window.GymBody[sex]; if (!B) return "";
    const lv = Array.isArray(lit) ? Object.fromEntries(lit.map((m) => [m, 1])) : lit;
    return `<div class="t-bodies ${cls}" aria-hidden="true">${["front", "back"].map((v) => { const [x, y, w, h] = B[v].vb.split(" "); return `<svg viewBox="${B[v].vb}" class="t-body"><use href="#bm-${v}" x="${x}" y="${y}" width="${w}" height="${h}"/>${Object.entries(lv).filter(([, l]) => l > 0).map(([m, l]) => (PART[m] || []).flatMap((p) => B[v].p[p] || []).map((d) => `<path d="${d}" class="bm-on" fill-opacity="${(0.25 + 0.75 * l).toFixed(2)}"/>`).join("")).join("")}</svg>`; }).join("")}</div>`;
  }
  const musOf = (items) => { const c = {}; items.forEach((it) => ((M[it.k] || {}).mu || []).forEach((m, i) => { c[m] = (c[m] || 0) + (i ? 0.5 : 1); })); const mx = Math.max(1, ...Object.values(c)); return Object.fromEntries(Object.entries(c).map(([m, v]) => [m, v / mx])); };

  // ---------- icons ----------
  const ico = (d, x = "") => `<svg class="ic" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"${x}>${d}</svg>`;
  const I = {
    home: ico('<path d="M3 11l9-8 9 8v9a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z"/>'), plan: ico('<rect x="3" y="5" width="18" height="16" rx="3"/><path d="M3 10h18M8 3v4M16 3v4"/>'),
    stats: ico('<path d="M5 20v-7M12 20V4M19 20v-11"/>'), moves: ico('<path d="M6 7v10M18 7v10M3 10v4M21 10v4M6 12h12"/>'), play: '<svg class="ic" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M8 5.2v13.6a1 1 0 0 0 1.5.9l11-6.8a1 1 0 0 0 0-1.8l-11-6.8A1 1 0 0 0 8 5.2z"/></svg>',
    gear: ico('<path d="M4 7h10M18 7h2M4 17h2M10 17h10"/><circle cx="16" cy="7" r="2.4"/><circle cx="8" cy="17" r="2.4"/>'), down: ico('<path d="M6 9l6 6 6-6"/>'), right: ico('<path d="M9 6l6 6-6 6"/>'), left: ico('<path d="M15 6l-6 6 6 6"/>'),
    clock: ico('<circle cx="12" cy="13" r="8"/><path d="M12 9v4l2.5 2M9 2h6"/>'), pen: ico('<path d="M4 20l1-4L16 5l3 3L8 19z"/><path d="M14 7l3 3"/>'), plus: ico('<path d="M12 5v14M5 12h14"/>'), up: ico('<path d="M6 15l6-6 6 6"/>'),
    check: ico('<path d="M5 12.5l4.5 4.5L19 7.5"/>'), swap: ico('<path d="M4 8h13l-3-3M20 16H7l3 3"/>'), info: ico('<circle cx="12" cy="12" r="9"/><path d="M12 11v5M12 8v.01"/>'), x: ico('<path d="M6 6l12 12M18 6L6 18"/>'), moon: ico('<path d="M20 14.5A8.5 8.5 0 0 1 9.5 4a8.5 8.5 0 1 0 10.5 10.5z"/>'), video: ico('<rect x="3" y="6" width="12" height="12" rx="3"/><path d="M15 11l6-3v8l-6-3"/>'),
  };
  const ring = (v, max, big, small, cls = "") => { const p = Math.max(0, Math.min(1, max ? v / max : 0)), c = 2 * Math.PI * 34; return `<div class="t-ring ${cls}${p >= 1 ? " full" : ""}"><svg viewBox="0 0 80 80" aria-hidden="true"><circle cx="40" cy="40" r="34"/><circle cx="40" cy="40" r="34" class="v" stroke-dasharray="${(c * p).toFixed(1)} ${c.toFixed(1)}" transform="rotate(-90 40 40)"/></svg><b>${big}</b><small>${small}</small></div>`; };

  // ---------- app ----------
  function mount(root, G) {
    const BASE = G.plan || PLANS[G.me.user], P = { ...BASE };
    if (!BASE) { root.innerHTML = `<div class="t-wrap"><div class="t-card">This page's plan could not be opened. Reload, or check the password.</div></div>`; return; }
    const FORM = window.GymForm, FEM = G.me.user === "panda", SEX = FEM ? "female" : "male", FACE = { panda: "🐼", utshav: "🦁" };
    const st = G.load();
    st.days = st.days || {}; st.body = st.body || {};

    // Your own changes to the plan live in the encrypted log, so they sync like everything else:
    // st.plan = { v: "e1", ts, rest, S: { session: [moves] }, x: { library or own moves used } }.
    // Every move keeps an id, so swapping or reordering never mixes up what you already logged.
    const mine = () => (st.plan && st.plan.v === "e1" ? st.plan : { v: "e1", ts: 0, rest: null, S: {}, x: {} });
    function applyPlan() {
      const o = mine();
      for (const [k, m] of Object.entries(o.x || {})) if (!M[k]) M[k] = { n: String(m.n), cue: (m.cue || []).map(String), mu: (m.mu || []).filter((x) => MNAME[x]), eq: m.eq || "", own: 1 };
      P.rest = o.rest || BASE.rest;
      P.S = Object.fromEntries(Object.entries(BASE.S).map(([k, S]) => { const l = o.S && Array.isArray(o.S[k]) && o.S[k].filter((x) => M[x.k]); return [k, { ...S, it: l && l.length ? l : S.it.map((x, i) => ({ ...x, id: i })) }]; }));
    }
    applyPlan();
    function changePlan(fn) { const o = mine(), c = { v: "e1", ts: Date.now(), rest: o.rest, S: { ...o.S }, x: { ...o.x } }; fn(c); st.plan = c; applyPlan(); G.save(st); ui.dirty = true; }
    const changeMoves = (ses, fn) => changePlan((c) => { const l = P.S[ses].it.map((x) => ({ ...x })); c.S[ses] = fn(l) || l; });
    let T = dk(new Date());
    const RM = matchMedia("(prefers-reduced-motion: reduce)").matches;
    const ui = { tab: "home", ses: null, lib: null, seg: "mine", libQ: "", libBp: "", libEq: P.bodyweightOnly ? "body weight" : "", libN: 40, w: null };

    // ----- plan + log model -----
    const plan = (it) => { if (it.ladder) { const a = []; for (let r = 0; r < it.ladder; r++) for (let i = 1; i <= it.top; i++) a.push(i); return a; } if (it.seq) return it.seq.slice(); if (it.run) return []; return Array(it.sets).fill(it.secs || it.reps); };
    const secTxt = (s) => (s >= 60 && s % 60 === 0 ? s / 60 + " min" : s + " s");
    const tgt = (it, extra = true) => { if (it.run) return it.tgt; let s = it.ladder ? `${it.ladder} × ladder 1-2-3 per arm` : it.seq ? `Rounds ${it.seq.join("-")}` : `${it.sets} × ${it.secs ? secTxt(it.secs) : it.reps}${it.ea ? " each side" : ""}${it.max ? ", to max" : ""}`; if (extra && it.wt) s += " · " + it.wt; if (extra && it.note) s += " · " + it.note; return s; };
    const day = (id = T) => st.days[id] || null;
    const ensure = () => { if (!st.days[T]) st.days[T] = {}; const d = st.days[T]; for (const k of ["sets", "wu", "run", "meals"]) d[k] = d[k] || {}; d.s = ui.ses; d.name = P.S[ui.ses] ? P.S[ui.ses].n : ""; return d; };
    const skey = (ses, it, i) => `${ses}_${it.k}_${it.id ?? i}`;
    const items = (ses) => (P.S[ses] ? P.S[ses].it : []);
    const has = (v) => v != null && v !== "";
    function setsOf(d, ses, it, i) { const g = (d && d.sets) || {}, a = g[skey(ses, it, i)] || g[`${ses}_${it.k}`] || (it.was && g[`${ses}_${it.was}_${it.id}`]) || []; /* was: a move the plan itself replaced; its old logs still count */ return plan(it).map((_, j) => a[j] ?? null); }
    const itemDone = (d, ses, it, i) => (it.run ? num(d && d.run && d.run.min) > 0 : setsOf(d, ses, it, i).every(has));
    function count(d, ses) { let done = 0, all = 0; items(ses).forEach((it, i) => { if (it.run) { all++; if (itemDone(d, ses, it, i)) done++; } else { const a = setsOf(d, ses, it, i); all += a.length; done += a.filter(has).length; } }); return { done, all }; }
    function active(id) {
      const d = day(id); if (!d) return 0;
      if (d.status === "rest" || d.rest) return "rest";
      if (d.status === "done" || d.done) return "full";
      if (d.status === "floor" || d.floor) return "floor";
      const any = Object.values(d.sets || {}).some((a) => Array.isArray(a) && a.some(has)) || num(d.run && d.run.min) > 0 || Object.values(d.wu || {}).some((a) => a && a.some((v) => num(v) > 0));
      return any ? "part" : 0;
    }
    // where the rotation stands: the place after the last day you logged
    function nextAt() {
      const ids = Object.keys(st.days).filter((i) => i < T && active(i) && P.seq.includes(st.days[i].s)).sort();
      if (!ids.length) return 0;
      const last = st.days[ids[ids.length - 1]].s, n = P.seq.length; let i = P.seq.indexOf(last);
      // a plan can hold more than one rest day: the session before it says which one this was
      if (last === "REST" && ids.length > 1) { const pi = P.seq.indexOf(st.days[ids[ids.length - 2]].s); if (pi >= 0 && P.seq[(pi + 1) % n] === "REST") i = (pi + 1) % n; }
      return (i + 1) % n;
    }
    const suggest = () => P.seq[nextAt()];
    function streak(act) { let n = 0, d = pd(T); if (!act(dk(d))) d = addD(d, -1); while (act(dk(d))) { n++; d = addD(d, -1); } return n; }
    function lastTime(k) {
      for (const id of Object.keys(st.days).filter((x) => x < T).sort().reverse()) {
        const s = st.days[id].sets || {};
        for (const key of Object.keys(s)) if (key.split("_")[1] === k && Array.isArray(s[key]) && s[key].some(has)) return { id, a: s[key].filter(has) };
      }
      return null;
    }
    const mins = (ses) => { let s = P.warmup && ses !== "REST" ? 240 : 0; items(ses).forEach((it) => { if (it.run) s += 1500; else plan(it).forEach((v) => { s += (it.secs ? v : v * 3) * (it.ea ? 2 : 1) + (it.sets === 1 ? 5 : P.rest * 0.7); }); }); return Math.max(5, Math.round(s / 300) * 5); };
    // The clock: d.w = { a: started, l: last thing you did, e: finished }. It is saved with the day, so
    // opening YouTube, locking the phone or a reload never loses it. Two idle hours end it by themselves.
    const IDLE = 2 * 36e5, wkOf = (d) => (d && d.w && d.w.a ? d.w : null);
    const idle = (w) => !w.e && Date.now() - w.l > IDLE, running = (w) => !!w && !w.e && !idle(w);
    const spent = (w) => (w ? Math.max(0, (w.e || (idle(w) ? w.l : Date.now())) - w.a) : 0);
    const clock = (ms) => { const t = Math.floor(ms / 1000), h = Math.floor(t / 3600), m = Math.floor(t / 60) % 60; return `${h ? `${h}:${pad(m)}` : m}:${pad(t % 60)}`; };
    const dur = (ms) => { const m = Math.max(1, Math.round(ms / 60000)); return m < 60 ? `${m} min` : `${Math.floor(m / 60)} h${m % 60 ? ` ${m % 60} min` : ""}`; };
    const carryOn = (w) => { const g = spent(w); delete w.e; w.a = Date.now() - g; w.l = Date.now(); };   // the pause in between doesn't count
    const touch = (d) => { const w = wkOf(d); if (w && !w.e) { if (idle(w)) carryOn(w); w.l = Date.now(); } };
    const stopClock = (d) => { const w = wkOf(d); if (w && !w.e) w.e = idle(w) ? w.l : Date.now(); };
    const save = () => { const d = st.days[T]; if (d) d.ts = Date.now(); G.save(st); };

    // ----- partner -----
    const partnerAct = (pdays, id) => { const v = pdays && pdays[id]; return v ? (v.st === "rest" ? "rest" : v.st === "started" ? "part" : "full") : 0; };
    const pAct = (id) => { const p = G.partner && G.partnerData(); return partnerAct(p && p.days, id); };
    function partnerCard() {
      if (!G.partner) return "";
      const p = G.partnerData(), nm = esc(G.partner.name), av = `<span class="t-av">${FACE[G.partner.user] || nm[0]}</span>`;
      if (!G.syncOn()) return `<button class="t-card t-partner" data-act="settings">${av}<span class="t-grow"><b>${nm}</b><small>Set up sync to see whether ${nm} trained today</small></span>${I.right}</button>`;
      if (!p) return `<div class="t-card t-partner">${av}<span class="t-grow"><b>${nm}</b><small>Hasn't synced yet</small></span></div>`;
      const v = p.days[T], a = pAct(T);
      const txt = a === "rest" ? "Rest day today" : a === "part" ? `Training now · ${esc(v.s)}` : a ? `Trained today · ${esc(v.s)}` : "Not trained yet today";
      return `<div class="t-card t-partner ${a ? "on" : ""}">${av}<span class="t-grow"><b>${nm}</b><small>${txt}</small></span><span class="t-pill ${a === "full" || a === "part" ? "ok" : ""}">${a === "full" ? I.check + "Done" : a === "part" ? "Live" : a === "rest" ? "Rest" : "🔥 " + streak(pAct)}</span></div>`;
    }

    // ----- shell -----
    root.innerHTML = `${bodyDefs(SEX)}<div class="t-wrap"><main id="t-view"></main></div>
      <nav class="t-nav" aria-label="Sections">${[["home", "Home", I.home], ["plan", "Plan", I.plan], ["go", "Start", I.play], ["stats", "Stats", I.stats], ["moves", "Moves", I.moves]].map(([k, l, i]) => (k === "go" ? `<button class="t-start" data-act="start" id="t-start"><i>${i}</i><span>${l}</span></button>` : `<button data-tab="${k}">${i}<span>${l}</span></button>`)).join("")}</nav>
      <button class="t-live" id="t-live" data-act="start" hidden><i></i><span class="t-grow"><b>Workout running</b><small id="t-liven"></small></span><b class="t-clock" data-clock></b>${I.up}</button>
      <section class="t-player" id="t-player" hidden aria-label="Workout"></section>
      <dialog class="t-sheet" id="t-sheet"></dialog><div class="t-toast" id="t-toast" role="status" hidden></div>`;
    const $ = (s) => root.querySelector(s), view = $("#t-view"), player = $("#t-player"), sheet = $("#t-sheet");
    function tickClock() { const w = wkOf(day()), on = running(w) && !ui.w, b = $("#t-live"); if (b.hidden === on) { b.hidden = !on; root.classList.toggle("has-live", on); } if (on) $("#t-liven").textContent = `${P.S[ui.ses] ? P.S[ui.ses].n : ""} · tap to go back`; const t = clock(spent(w)); root.querySelectorAll("[data-clock]").forEach((e) => { if (e.textContent !== t) e.textContent = t; }); }
    setInterval(() => { if (!document.hidden) tickClock(); }, 500);
    let toastT; const toast = (t) => { const e = $("#t-toast"); e.textContent = t; e.hidden = false; clearTimeout(toastT); toastT = setTimeout(() => { e.hidden = true; }, 2200); };

    // ----- animated figures: only the ones on screen move -----
    const seen = new Set(), born = performance.now(); let tick = 0;
    const io = new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) { seen.add(e.target); paint(e.target, performance.now()); } else seen.delete(e.target); }), { rootMargin: "60px" });
    function paint(el, now) {
      const k = el.dataset.form; if (!FORM || !FORM.has(k)) return;
      const off = el._off || 0;
      const ms = el._pause != null ? el._pause : (RM && !el._play ? FORM.still(k) : now - born - off);
      const f = FORM.frame(k, el.dataset.which || "do", Math.max(0, ms), M[k] ? M[k].mu : [], FEM);
      el.innerHTML = f.svg; el._ms = ms;
    }
    (function loop(now) { requestAnimationFrame(loop); if (document.hidden) return; tick++; for (const el of seen) { if (!el.isConnected) { seen.delete(el); io.unobserve(el); continue; } if (el._pause != null || (RM && !el._play)) continue; if (!el.classList.contains("big") && tick % 3) continue; paint(el, now || performance.now()); } })(performance.now());
    const wire = (scope) => scope.querySelectorAll("svg[data-form]").forEach((el) => { if (!el._w) { el._w = 1; paint(el, performance.now()); io.observe(el); } });
    const fig = (k, cls = "", which = "do") => (FORM && FORM.has(k) ? `<svg class="t-fig ${cls}" data-form="${k}" data-which="${which}" viewBox="${FORM.vb(k).join(" ")}" role="img" aria-label="${esc((M[k] || {}).n)}, ${which === "do" ? "how to do it" : "common mistake"}"></svg>` : `<span class="t-fig t-nofig ${cls}">${bodyMap((M[k] || {}).mu || [], SEX, cls === "big" ? "lg" : "xs")}</span>`);
    // the how-to block: stage, Do / Don't switch, step captions that follow along
    const stage = (k, which = "do") => { if (!FORM || !FORM.has(k)) return `<div class="t-stage none">${fig(k, "big")}<p>No animation for this one. Tap YouTube to watch it.</p></div>`; return `<div class="t-stage ${which}" data-stage="${k}">
        ${fig(k, "big", which)}
        <div class="t-seg" role="group" aria-label="Form"><button data-which="do" aria-pressed="${which === "do"}">Do</button><button data-which="dont" aria-pressed="${which === "dont"}">Don't</button></div>
        <button class="t-pause" data-act="pause" aria-label="Pause or play the demo">tap to pause</button></div>`; };
    const tips = (k, which = "do") => { const m = M[k]; return `${which === "do" ? `<ol class="t-cues">${m.cue.map((c) => `<li>${esc(c)}</li>`).join("")}</ol>` : `<div class="t-fault"><b>${esc(m.bad)}</b><p>Fix: ${esc(m.fix)}</p></div>`}`; };
    let cueN = 0; setInterval(() => { if (document.hidden) return; cueN++; root.querySelectorAll(".t-cues").forEach((ol) => { const li = ol.children; for (let i = 0; i < li.length; i++) li[i].classList.toggle("now", i === cueN % li.length); }); }, 2600);

    // ----- home -----
    function weekStrip() {
      const now = pd(T), mon = addD(now, -((now.getDay() + 6) % 7));
      return `<div class="t-week">${Array.from({ length: 7 }, (_, i) => { const d = addD(mon, i), id = dk(d), a = active(id), b = pAct(id); return `<div class="${id === T ? "today" : ""}"><small>${d.toLocaleDateString(undefined, { weekday: "short" }).slice(0, 2)}</small><b class="d-${a || "z"}">${a === "full" || a === "floor" ? I.check : a === "rest" ? I.moon : d.getDate()}</b>${G.partner ? `<i class="p-${b || "z"}"></i>` : ""}</div>`; }).join("")}</div>
        ${G.partner ? `<p class="t-legendline"><span><i class="me"></i>${esc(G.me.name)}</span><span><i class="pa"></i>${esc(G.partner.name)}</span></p>` : ""}`;
    }
    function vHome() {
      const d = day(), ses = ui.ses, S = P.S[ses], its = items(ses), a = active(T), c = count(d, ses), D = P.daily, rest = ses === "REST";
      const protein = D.meals ? D.meals.reduce((x, [k, , , g]) => x + (d && d.meals && d.meals[k] ? g : 0), 0) : 0, steps = num(d && d.steps);
      const tag = a === "full" ? `Done today${wkOf(d) ? " · " + dur(spent(d.w)) : ""}` : a === "floor" ? "Floor day logged" : a === "rest" ? "Rest logged" : a === "part" ? `${c.done} of ${c.all} sets` : ses === suggest() ? "Up next" : "Picked by you";
      view.innerHTML = `<header class="t-head"><div><h1>${esc(P.title)} <em>${esc(P.tag)}</em></h1><p>${new Date().toLocaleDateString(undefined, { weekday: "long", day: "numeric", month: "long" })}</p></div>
          <span class="t-flame" title="Day streak">🔥 ${streak(active)}</span><button class="t-round" data-act="settings" aria-label="Sync and settings">${I.gear}</button></header>
        <section class="t-card">${weekStrip()}</section>
        ${partnerCard()}
        <section class="t-card t-hero ${a === "full" || a === "floor" || a === "rest" ? "done" : ""}">
          <div class="t-herotop"><div><span class="t-tag">${tag}</span><h2>${esc(S.n)}</h2><p>${rest ? esc(S.w) : `${its.length} moves · about ${mins(ses)} min`}</p></div>${rest ? `<span class="t-bigico">${I.moon}</span>` : bodyMap(musOf(its), SEX, "md")}</div>
          ${c.done && !rest ? `<div class="t-bar"><i style="width:${(c.done / c.all) * 100}%"></i></div>` : ""}
          ${rest ? `<button class="t-go" data-act="rest">${a === "rest" ? I.check + "Rest logged" : "Log rest day"}</button>` : `<button class="t-go" data-act="start">${I.play}${a === "full" ? "Open workout" : a === "part" ? "Continue workout" : "Start workout"}</button>`}
          <div class="t-links"><button data-act="choose">${I.swap}Different workout</button>${!rest && a !== "full" ? `<button data-act="done">${I.check}Mark done</button>` : ""}${P.floor && !rest && !a ? `<button data-act="floor">Floor day</button>` : ""}${d && d.status ? `<button data-act="clear">Undo</button>` : ""}</div></section>
        ${its.length ? `<h3 class="t-h3 t-hrow">Today's moves<button data-ed="list:${ses}">${I.pen}Edit</button></h3><section class="t-list">${its.map((it, i) => row(it, itemDone(d, ses, it, i), `data-open="${i}"`)).join("")}</section>` : ""}
        <h3 class="t-h3">Daily goals</h3>
        <section class="t-card"><div class="t-rings">${D.meals ? ring(protein, D.protein, protein, `of ${D.protein} g protein`, "r1") : ""}${ring(steps, D.steps, steps >= 1000 ? (steps / 1000).toFixed(1).replace(".0", "") + "k" : steps, `of ${D.steps / 1000}k steps`, "r2")}${ring(d && d.hab ? 1 : 0, 1, d && d.hab ? "✓" : "–", FEM ? "stretch" : "posture", "r3")}</div>
          ${D.meals ? `<div class="t-meals">${D.meals.map(([k, n, s, g]) => `<button class="t-toggle${d && d.meals && d.meals[k] ? " on" : ""}" data-meal="${k}"><b>${esc(n)}</b><small>${esc(s)} · ${g} g</small></button>`).join("")}</div>` : ""}
          <div class="t-stepper"><button data-steps="-1000" aria-label="Minus 1000 steps">−</button><input id="t-steps" type="number" inputmode="numeric" min="0" step="100" placeholder="Steps today" value="${esc(d ? d.steps || "" : "")}" aria-label="Steps today"><button data-steps="1000" aria-label="Plus 1000 steps">+</button></div>
          <button class="t-toggle wide${d && d.hab ? " on" : ""}" data-act="hab"><b>${esc(D.habit[1])}</b><small>${esc(D.habit[2])}</small></button>
          ${FEM ? "" : `<div class="t-links"><button data-info="chintuck">Chin tuck demo</button><button data-info="wallangel">Wall angel demo</button></div>`}</section>
        <p class="t-save" id="t-save" aria-live="polite"></p>`;
    }
    const row = (it, done, attr) => `<button class="t-row${done ? " done" : ""}" ${attr}>${fig(it.k, "sm")}<span class="t-grow"><b>${esc(M[it.k].n)}</b><small>${esc(tgt(it))}</small></span>${done ? `<span class="t-ok">${I.check}</span>` : I.right}</button>`;

    // ----- workout player -----
    const stepsOf = (ses) => [...(P.warmup ? P.warmup.items.map(([k, n]) => ({ wu: k, k, n })) : []), ...items(ses).map((it, i) => ({ it, i, k: it.k }))];
    const wuArr = (d, k) => Array.from({ length: P.warmup.sets }, (_, j) => (d && d.wu && d.wu[k] && d.wu[k][j]) ?? null);
    const arrOf = (s) => (s.wu ? wuArr(day(), s.wu) : s.it.run ? [] : setsOf(day(), ui.ses, s.it, s.i));
    const stepDone = (s) => (s.wu ? wuArr(day(), s.wu).every(has) : itemDone(day(), ui.ses, s.it, s.i));
    let lock = null, ac = null;
    const beep = (f = 880, t = 0.16) => { try { ac = ac || new (window.AudioContext || window.webkitAudioContext)(); ac.resume(); const o = ac.createOscillator(), g = ac.createGain(); o.frequency.value = f; g.gain.setValueAtTime(0.18, ac.currentTime); g.gain.exponentialRampToValueAtTime(0.001, ac.currentTime + t); o.connect(g).connect(ac.destination); o.start(); o.stop(ac.currentTime + t); } catch {} };
    const buzz = (p) => { try { navigator.vibrate && navigator.vibrate(p); } catch {} };
    async function wake(on) { try { if (on) lock = await navigator.wakeLock.request("screen"); else if (lock) { await lock.release(); lock = null; } } catch {} }
    function openPlayer(at) {
      if (ui.ses === "REST") { ui.tab = "home"; render(); toast("Today is a rest day. Pick a workout to train anyway."); return; }
      const d0 = ensure(); if (!wkOf(d0)) { if (active(T) !== "full") { d0.w = { a: Date.now(), l: Date.now() }; save(); } } else if (idle(d0.w)) { carryOn(d0.w); save(); }
      const s = stepsOf(ui.ses); let i = at != null ? at : s.findIndex((x) => !stepDone(x)); if (i < 0) i = 0;
      ui.w = { i, which: "do", val: null, rest: null, hold: null };
      player.hidden = false; document.documentElement.classList.add("t-lock"); history.pushState({ gym: 1 }, ""); wake(true); vPlayer(true); tickClock();
    }
    function shutPlayer() {
      const d = day(), w = wkOf(d);
      if (w && !w.e) { if (!active(T) && spent(w) < 60000) { delete d.w; save(); } else if (d.status === "done") { w.e = w.l; save(); } }   // a quick peek isn't a workout; a finished one stops the clock
      ui.w = null; player.hidden = true; player.innerHTML = ""; document.documentElement.classList.remove("t-lock"); wake(false); render(); }
    const closePlayer = () => { if (history.state && history.state.gym) history.back(); else shutPlayer(); };
    window.addEventListener("popstate", () => { if (sheet.open) { sheet.close(); if (ui.w) history.pushState({ gym: 1 }, ""); return; } if (ui.w) shutPlayer(); });

    function vPlayer(fresh) {
      const w = ui.w; if (!w) return;
      const S = stepsOf(ui.ses), s = S[w.i], m = M[s.k], it = s.it, d = day(), c = count(d, ui.ses), arr = arrOf(s), j = arr.findIndex((v) => !has(v)), all = stepDone(s);
      const lt = s.wu ? null : lastTime(s.k), secs = it && it.secs, target = s.wu ? P.warmup.cap : it.run ? 0 : plan(it)[Math.max(0, j)];
      if (w.val == null) w.val = s.wu ? 12 : target;
      const unit = secs ? "sec" : "reps", side = it && it.ea ? " each side" : "";
      let act = "";
      if (it && it.run) act = `<div class="t-runin"><label>Minutes<input id="t-rmin" type="number" inputmode="decimal" min="0" value="${esc((d && d.run && d.run.min) || "")}" placeholder="0"></label><label>Km<input id="t-rkm" type="number" inputmode="decimal" min="0" step="0.1" value="${esc((d && d.run && d.run.km) || "")}" placeholder="0"></label></div><button class="t-go" data-act="run">${all ? "Update run" : "Save run"}</button>`;
      else if (all) act = `<button class="t-go ok" data-act="${S.every(stepDone) ? "finish" : "next"}">${S.every(stepDone) ? "Finish workout" : "Next move"}${I.right}</button>`;
      else if (secs) act = `<button class="t-go" data-act="hold">${I.play}Start ${secTxt(target)}${side}</button><button class="t-text" data-act="log">Log it without the timer</button>`;
      else act = `<div class="t-logrow"><button class="t-pm" data-val="-1" aria-label="One less">−</button><button class="t-go" data-act="log"><span>Log set ${j + 1}</span><b id="t-val">${w.val} ${unit}</b></button><button class="t-pm" data-val="1" aria-label="One more">+</button></div>`;
      player.innerHTML = `<div class="t-pin"><header class="t-phead"><button class="t-round" data-act="close" aria-label="Close workout">${I.down}</button><div>${wkOf(d) ? `<b class="t-clock" role="timer" aria-label="Workout time" data-clock>${clock(spent(d.w))}</b><small>${esc(P.S[ui.ses].n)} · ${c.done} of ${c.all} sets</small>` : `<b>${esc(P.S[ui.ses].n)}</b><small>${c.done} of ${c.all} sets</small>`}</div><button class="t-fin" data-act="finish">Finish</button></header>
          <div class="t-bar"><i style="width:${(c.done / Math.max(1, c.all)) * 100}%"></i></div>
          <div class="t-dots" role="group" aria-label="Moves">${S.map((x, n) => `<button data-step="${n}" class="${n === w.i ? "on" : ""}${stepDone(x) ? " ok" : ""}" aria-label="${esc(M[x.k].n)}">${stepDone(x) ? I.check : x.wu ? "W" : n + 1 - (P.warmup ? P.warmup.items.length : 0)}</button>`).join("")}</div>
          <div class="t-pbody${fresh ? " in" : ""}">
            <div class="t-stagebox">${stage(s.k, w.which)}</div>
            <div class="t-ptitle"><h2>${esc(s.wu ? "Warm-up: " + s.n.toLowerCase() : m.n)}</h2></div>
            <p class="t-pt">${esc(s.wu ? `${P.warmup.sets} sets to failure, stop at ${P.warmup.cap}` : tgt(it))}</p>
            <div class="t-help"><button data-info="${s.k}">${I.info}How to</button><a target="_blank" rel="noopener noreferrer" href="${ytUrl(s.k)}">${I.video}YouTube</a>${it ? `<button data-ed="item:${esc(it.id)}:p">${I.pen}Edit</button>` : ""}</div>
            ${arr.length ? `<div class="t-setrow">${arr.map((v, n) => `<button data-set="${n}" class="${has(v) ? "ok" : n === j ? "cur" : ""}"><small>Set ${n + 1}</small><b>${has(v) ? v : s.wu ? "max" : plan(it)[n]}</b></button>`).join("")}</div>` : ""}
            ${lt ? `<p class="t-last">Last time (${fmtD(lt.id, { day: "numeric", month: "short" })}): ${lt.a.join(", ")}${secs ? " s" : ""}</p>` : ""}
            <div class="t-tips">${tips(s.k, w.which)}</div>
            <div class="t-tags">${(m.mu || []).slice(0, 3).map((x, n) => `<span class="${n ? "" : "hot"}">${MNAME[x]}</span>`).join("")}</div>
          </div>
          <footer class="t-pfoot" id="t-pfoot">${act}<div class="t-pn"><button data-act="prev"${w.i ? "" : " disabled"}>${I.left}Back</button><button data-act="next"${w.i < S.length - 1 ? "" : " disabled"}>${w.i < S.length - 1 ? esc(M[S[w.i + 1].k].n) : ""}${I.right}</button></div></footer>
          <div class="t-timer" id="t-timer" hidden></div></div>`;
      wire(player); const on = player.querySelector(".t-dots .on"); if (on) on.parentNode.scrollLeft = on.offsetLeft - on.parentNode.clientWidth / 2 + 22;
      if (w.rest || w.hold) paintTimer();
    }
    function go(n) { const S = stepsOf(ui.ses); if (n < 0 || n >= S.length) return; Object.assign(ui.w, { i: n, which: "do", val: null }); vPlayer(true); }
    function logSet(v, at) {
      const w = ui.w, s = stepsOf(ui.ses)[w.i], d = ensure(), arr = arrOf(s), j = at != null ? at : arr.findIndex((x) => !has(x)); if (j < 0) return;
      arr[j] = v; if (s.wu) d.wu[s.wu] = arr; else d.sets[skey(ui.ses, s.it, s.i)] = arr;
      if (items(ui.ses).every((it, i) => itemDone(d, ui.ses, it, i)) && !d.status) d.status = "done";
      touch(d); w.val = null; save(); buzz(30);
      if (at == null && !stepsOf(ui.ses).every(stepDone)) { const fin = stepDone(s); w.rest = { end: Date.now() + P.rest * 1000, total: P.rest, next: fin && w.i < stepsOf(ui.ses).length - 1 }; }
      vPlayer();
    }
    // one clock for rest and timed holds; it reads the real time, so a locked phone doesn't slow it
    function paintTimer() {
      const w = ui.w, el = $("#t-timer"); if (!w || !el) return;
      const t = w.hold || w.rest; if (!t) { el.hidden = true; return; }
      const left = Math.max(0, Math.ceil((t.end - Date.now()) / 1000)), p = Math.max(0, Math.min(1, (t.end - Date.now()) / 1000 / t.total)), kind = w.hold ? (t.ready ? "ready" : "hold") : "rest";
      if (el.dataset.kind !== kind + (t.side || "")) {
        el.dataset.kind = kind + (t.side || ""); const S = stepsOf(ui.ses), nx = w.rest ? (t.next ? S[w.i + 1] : S[w.i]) : null;
        el.className = "t-timer " + kind;
        el.innerHTML = `<div class="t-tbar"><i></i></div><div class="t-trow"><div class="t-tnum"><b></b><small>${kind === "rest" ? "Rest" : kind === "ready" ? "Get ready" : t.side ? `Side ${t.side} of 2` : "Hold it"}</small></div>
          ${kind === "rest" ? `<div class="t-tnext">${fig(nx.k, "sm")}<small>Next: ${esc(M[nx.k].n)}</small></div><button class="t-pm sm" data-rest="-15">−15</button><button class="t-pm sm" data-rest="15">+15</button><button class="t-go sm" data-act="skip">Skip</button>` : `<button class="t-go sm" data-act="stop">${kind === "ready" ? "Cancel" : "Stop & log"}</button>`}</div>`;
        wire(el);
      }
      el.hidden = false; el.querySelector(".t-tnum b").textContent = left >= 60 ? `${Math.floor(left / 60)}:${pad(left % 60)}` : left; el.querySelector(".t-tbar i").style.width = p * 100 + "%";
    }
    setInterval(() => {
      const w = ui.w; if (!w || (!w.rest && !w.hold)) return;
      const t = w.hold || w.rest, left = Math.ceil((t.end - Date.now()) / 1000);
      if (left > 0 && left <= 3 && t.b !== left) { t.b = left; beep(660, 0.09); }
      if (left > 0) return paintTimer();
      beep(1040, 0.35); buzz([180, 80, 180]);
      if (w.hold) {
        if (t.ready) { w.hold = { ...t, ready: false, total: t.secs, end: Date.now() + t.secs * 1000 }; return paintTimer(); }
        if (t.side === 1) { w.hold = { ...t, side: 2, ready: true, total: 4, end: Date.now() + 4000 }; return paintTimer(); }
        const v = t.secs; w.hold = null; logSet(v); return;
      }
      const nx = w.rest.next; w.rest = null; if (nx) go(w.i + 1); else vPlayer();
    }, 200);
    function finish(sure) {
      if (sure !== true && !active(T)) return openSheet(`${shead("Nothing logged yet")}<p class="t-mut">Finish and count today as done, or throw this workout away?</p><button class="t-go" data-act="finishyes">Mark it done</button><button class="t-text" data-act="discard">Discard workout</button>`);
      const d = ensure(); if (d.status !== "floor") d.status = "done"; stopClock(d); save(); const w = ui.w, c = count(d, ui.ses), wk = wkOf(d), its = items(ui.ses);
      if (w) { w.rest = w.hold = null; } beep(1040, 0.4); buzz([80, 60, 80, 60, 200]);
      openSheet(`<div class="t-win"><div class="t-winico">${I.check}</div><h2>${FEM ? "You did it, Panda!" : "Session in the bank"}</h2><p>${esc(P.S[ui.ses].n)}</p>
        <div class="t-kpis"><div><b>${c.done}</b><small>sets</small></div><div><b>${wk ? clock(spent(wk)) : "–"}</b><small>workout time</small></div><div><b>${streak(active)}</b><small>day streak</small></div></div>${bodyMap(musOf(its), SEX, "lg")}<button class="t-go" data-act="windone">Done</button></div>`);
    }

    // ----- sheets -----
    function openSheet(html) { sheet.innerHTML = `<div class="t-grip"></div>${html}`; sheet.scrollTop = 0; if (!sheet.open) sheet.showModal(); wire(sheet); }
    const shead = (t, s = "") => `<div class="t-shead"><div><h2>${t}</h2>${s ? `<p>${s}</p>` : ""}</div><button class="t-round" data-act="closesheet" aria-label="Close">${I.x}</button></div>`;
    const yt = (n, k) => `<a class="t-ghost" target="_blank" rel="noopener noreferrer" href="${ytUrl(k, n)}">${I.video}Watch on YouTube</a>`;
    function ytUrl(k, n) { return `https://www.youtube.com/results?search_query=${encodeURIComponent((YQ[k] || n || M[k].n) + " proper form")}`; }
    function showMove(k) {
      const m = M[k]; if (!m) return; const it = Object.values(P.S).flatMap((s) => s.it).find((x) => x.k === k);
      openSheet(`${shead(esc(m.n), it ? esc(tgt(it)) : "")}<div class="t-stagebox">${stage(k)}</div><div class="t-tips">${tips(k)}</div>
        <div class="t-split"><div><h3>Muscles</h3><div class="t-tags">${(m.mu || []).map((x, n) => `<span class="${n ? "" : "hot"}">${MNAME[x]}</span>`).join("")}</div></div>${bodyMap(Object.fromEntries((m.mu || []).map((x, n) => [x, n ? 0.45 : 1])), SEX, "md")}</div>
        ${m.bad ? `<div class="t-fault"><b>Watch out: ${esc(m.bad)}</b><p>${esc(m.fix)}</p></div>` : ""}${yt(m.n, k)}`);
    }
    function showSession(k) {
      const S = P.S[k];
      openSheet(`${shead(esc(S.n), `${esc(S.w)}${k === "REST" ? "" : ` · about ${mins(k)} min`}`)}${S.it.length ? bodyMap(musOf(S.it), SEX, "lg") : ""}<div class="t-list">${S.it.map((it) => row(it, false, `data-info="${it.k}"`)).join("")}</div>${S.it.length ? `<button class="t-ghost" data-ed="list:${k}">${I.pen}Edit this workout</button>` : ""}<button class="t-go" data-use="${k}">${k === "REST" ? "Make today a rest day" : "Do this one today"}</button>`);
    }
    const sesRow = (k, attr, lead) => { const S = P.S[k], r = k === "REST"; return `<button class="t-row ses${k === ui.ses ? " cur" : ""}" ${attr}><span class="t-key">${lead}</span><span class="t-grow"><b>${esc(S.n)}</b><small>${r ? esc(S.w) : `${S.it.length} moves · ${mins(k)} min`}</small></span>${r ? I.moon : bodyMap(musOf(S.it), SEX, "xs")}${I.right}</button>`; };
    const chooseSheet = () => openSheet(`${shead("Choose a workout", "Your rotation carries on from whatever you do")}<div class="t-list">${Object.keys(P.S).map((k) => sesRow(k, `data-use="${k}"`, k === "REST" ? "–" : k)).join("")}</div>`);

    // ----- edit a workout: swap, add, remove, reorder, sets, reps, weight -----
    const at = (ses, id) => P.S[ses].it.findIndex((x) => String(x.id) === String(id));
    const step = (label, f, v, d, unit = "") => `<div class="t-field"><span>${label}</span><div class="t-num"><button data-ed="add:${f}:${-d}" aria-label="Less: ${label}">−</button><b>${v}${unit}</b><button data-ed="add:${f}:${d}" aria-label="More: ${label}">+</button></div></div>`;
    const text = (label, f, v, ph) => `<label class="t-field"><span>${label}</span><input class="t-input" data-edf="${f}" maxlength="60" value="${esc(v || "")}" placeholder="${ph}"></label>`;
    function redraw(html) { const y = sheet.scrollTop, same = sheet.open; openSheet(html); if (same) sheet.scrollTop = y; }
    function editList(ses) {
      const S = P.S[ses], ch = !!mine().S[ses]; ui.ed = { ses };
      openSheet(`${shead("Edit " + esc(S.n), "Tap a move to change it")}<div class="t-list">${S.it.map((it) => `<button class="t-row" data-ed="item:${esc(it.id)}">${fig(it.k, "sm")}<span class="t-grow"><b>${esc(M[it.k].n)}</b><small>${esc(tgt(it))}</small></span>${I.pen}</button>`).join("")}</div>
        <button class="t-ghost" data-ed="pick:">${I.plus}Add a move</button>${step("Rest between sets", "rest", P.rest, 15, " s")}
        <button class="t-go" data-act="closesheet">Done</button>${ch ? `<button class="t-text" data-ed="reset" data-sure="Tap again to go back to the original">Back to the original workout</button>` : ""}`);
    }
    function editItem(keep) {
      const E = ui.ed, l = P.S[E.ses].it, i = at(E.ses, E.id), it = l[i]; if (!it) return editList(E.ses); const m = M[it.k];
      const f = it.run ? text("Goal", "tgt", it.tgt, "Easy 20 min") : it.ladder ? step("Ladders", "ladder", it.ladder, 1) + step("Climb up to", "top", it.top, 1, " reps") : it.seq ? text("Rounds", "seq", it.seq.join(", "), "5, 4, 3, 2, 1")
        : `${step("Sets", "sets", it.sets, 1)}${it.secs ? step("Seconds", "secs", it.secs, 5) : step("Reps", "reps", it.reps, 1)}<div class="t-pair"><button class="t-toggle${it.secs ? " on" : ""}" data-ed="timed" aria-pressed="${!!it.secs}"><b>Timed hold</b><small>seconds, not reps</small></button><button class="t-toggle${it.ea ? " on" : ""}" data-ed="ea" aria-pressed="${!!it.ea}"><b>Each side</b><small>left, then right</small></button></div>`;
      (keep ? redraw : openSheet)(`${shead(esc(m.n), `Move ${i + 1} of ${l.length} · ${esc(P.S[E.ses].n)}`)}
        <button class="t-ghost" data-ed="pick:${esc(it.id)}">${I.swap}Swap for another move</button>
        ${f}${it.run ? "" : text("Weight", "wt", it.wt, "10 kg dumbbell")}${text("Note", "note", it.note, "Anything to remember")}
        <div class="t-pair"><button class="t-ghost" data-ed="move:-1"${i ? "" : " disabled"}>${I.up}Move up</button><button class="t-ghost" data-ed="move:1"${i < l.length - 1 ? "" : " disabled"}>${I.down}Move down</button></div>
        <button class="t-go" data-ed="${E.p ? "close" : "list:" + E.ses}">Done</button>${l.length > 1 ? `<button class="t-text bad" data-ed="remove" data-sure="Tap again to remove it">Remove from this workout</button>` : ""}${E.p ? `<button class="t-text" data-ed="list:${E.ses}">Edit the whole workout</button>` : ""}`);
    }
    const GEARS = [["", "All"], ["dumbbell", "Dumbbell"], ["kettlebell", "Kettlebell"], ["body weight", "No equipment"]];
    function pickMove() {
      const E = ui.ed, it = E.pid !== "" && P.S[E.ses].it[at(E.ses, E.pid)]; E.q = ""; E.eq = "";
      openSheet(`${shead(it ? "Swap " + esc(M[it.k].n) : "Add a move", it ? "Moves for the same muscles come first" : "")}<input id="t-pq" class="t-input" type="search" placeholder="Search all exercises" aria-label="Search all exercises">
        ${P.bodyweightOnly ? "" : `<div class="t-chips">${GEARS.map(([v, n]) => `<button data-ed="gear:${v}" class="${v ? "" : "on"}">${n}</button>`).join("")}</div>`}<div id="t-plist"></div>`);
      pickList(); loadLib().then(() => { if (sheet.open && $("#t-plist")) pickList(); });
    }
    function pickList() {
      const E = ui.ed, old = E.pid !== "" && P.S[E.ses].it[at(E.ses, E.pid)], mu = old ? M[old.k].mu : [], q = E.q.trim().toLowerCase(), eq = P.bodyweightOnly ? "body weight" : E.eq, here = P.S[E.ses].it;
      const base = new Set(Object.values(BASE.S).flatMap((S) => S.it.map((x) => x.k))), near = (l) => (l[0] && l[0] === mu[0] ? 0 : l.some((x) => mu.includes(x)) ? 1 : 2);
      const ok = (k) => (!old || k !== old.k) && !(M[k].cue && k === "run" && here.some((x) => x.run)) && (!P.bodyweightOnly || base.has(k) || M[k].own) && (!eq || (GEAR[k] || M[k].eq || "body weight") === eq || (P.bodyweightOnly && base.has(k))) && (!q || M[k].n.toLowerCase().includes(q) || M[k].mu.some((x) => MNAME[x].toLowerCase().includes(q)));
      const own = Object.keys(M).filter(ok).sort((a, b) => near(M[a].mu) - near(M[b].mu)), first = q || !mu.length ? own : own.filter((k) => near(M[k].mu) < 2), rest = own.filter((k) => !first.includes(k));
      const lib = (ui.lib || []).filter((x) => !byLib[x.id] && !M["x" + x.id] && (!eq || x.eq === eq) && (q ? q.split(/\s+/).every((w) => x.n.includes(w) || x.t.includes(w)) : mu.length ? MAPMU[x.t] === mu[0] : !!eq));
      const r1 = (k) => `<button class="t-row" data-ed="use:${k}">${fig(k, "sm")}<span class="t-grow"><b>${esc(M[k].n)}</b><small>${esc(M[k].mu.slice(0, 2).map((x) => MNAME[x]).join(", "))}${GEAR[k] || M[k].eq ? " · " + esc(GEAR[k] || M[k].eq) : ""}</small></span>${I.plus}</button>`;
      const r2 = (x) => `<button class="t-row" data-ed="lib:${x.id}"><span class="t-grow"><b>${esc(cap(x.n))}</b><small>${esc(cap(x.t))} · ${esc(x.eq)}</small></span>${I.plus}</button>`;
      const box = $("#t-plist"); box.innerHTML = `${first.length ? `<h3>With animation</h3><div class="t-list">${first.map(r1).join("")}</div>` : ""}${lib.length ? `<h3>From the library</h3><div class="t-list">${lib.slice(0, 40).map(r2).join("")}</div>${lib.length > 40 ? `<p class="t-mut">${lib.length - 40} more. Type a name to narrow it down.</p>` : ""}` : ""}
        ${rest.length ? `<h3>Other moves</h3><div class="t-list">${rest.map(r1).join("")}</div>` : ""}${q ? `<button class="t-ghost" data-ed="own">${I.plus}Add “${esc(E.q.trim())}” as my own move</button>` : ""}`; wire(box);
    }
    function useMove(k, def) {
      const E = ui.ed, i = E.pid === "" ? -1 : at(E.ses, E.pid), old = i < 0 ? null : P.S[E.ses].it[i], id = "n" + Date.now().toString(36);
      const like = Object.values(BASE.S).flatMap((S) => S.it).find((x) => x.k === k), plain = old && old.reps ? { sets: old.sets, reps: old.reps, ...(old.ea ? { ea: 1 } : {}) } : { sets: 3, reps: 10 };
      if (def && !/one arm|one leg|single|alternate|lunge|split squat/i.test(def.n)) delete plain.ea;
      const t = like ? { ...like } : USUAL[k] ? { ...USUAL[k] } : plain; delete t.was; delete t.id;
      changePlan((c) => { if (def) { c.x[k] = def; } const l = P.S[E.ses].it.map((x) => ({ ...x })), n = { ...t, k, id }; if (i < 0) l.push(n); else l[i] = n; c.S[E.ses] = l; if (def && !M[k]) M[k] = { n: def.n, cue: def.cue, mu: def.mu, eq: def.eq, own: 1 }; });
      ui.ed = { ses: E.ses, id, p: E.p }; if (ui.w && E.ses === ui.ses && E.p) ui.edAt = id; editItem();
    }
    function edit(b) {
      const [a, x, y] = b.dataset.ed.split(":"), E = ui.ed || {};
      if (b.dataset.sure && !b._sure) { b._sure = 1; b.textContent = b.dataset.sure; return; }
      const patch = (fn) => { changeMoves(E.ses, (l) => { fn(l[at(E.ses, E.id)], l); }); };
      const lim = { sets: [1, 20], reps: [1, 100], secs: [5, 600], ladder: [1, 10], top: [1, 10] };
      ({
        list: () => editList(x || E.ses), item: () => { ui.ed = { ses: y ? ui.ses : E.ses, id: x, p: !!y }; editItem(); }, close: () => sheet.close(),
        pick: () => { E.pid = x; pickMove(); }, gear: () => { E.eq = x; b.parentNode.querySelectorAll("button").forEach((o) => o.classList.toggle("on", o === b)); pickList(); },
        use: () => useMove(x), lib: () => { const e = ui.lib.find((o) => o.id === x); useMove("x" + x, { n: cap(e.n), cue: e.i.slice(0, 6), mu: [...new Set([e.t, ...e.s].map((o) => MAPMU[o]).filter(Boolean))].slice(0, 4), eq: e.eq }); },
        own: () => { const old = E.pid !== "" && P.S[E.ses].it[at(E.ses, E.pid)]; useMove("c" + Date.now().toString(36), { n: E.q.trim().slice(0, 50), cue: ["Your own move. Tap YouTube to see how it's done."], mu: old ? M[old.k].mu.slice(0, 1) : [], eq: "" }); },
        add: () => { if (x === "rest") { changePlan((c) => { c.rest = Math.max(15, Math.min(300, P.rest + num(y))); }); const top = sheet.scrollTop; editList(E.ses); sheet.scrollTop = top; return; } patch((it) => { it[x] = Math.max(lim[x][0], Math.min(lim[x][1], num(it[x]) + num(y))); }); editItem(true); },
        timed: () => { patch((it) => { if (it.secs) { delete it.secs; it.reps = 10; } else { delete it.reps; it.secs = 30; } }); editItem(true); },
        ea: () => { patch((it) => { if (it.ea) delete it.ea; else it.ea = 1; }); editItem(true); },
        move: () => { changeMoves(E.ses, (l) => { const i = at(E.ses, E.id), j = i + num(x); if (j < 0 || j >= l.length) return; [l[i], l[j]] = [l[j], l[i]]; }); editItem(true); },
        remove: () => { changeMoves(E.ses, (l) => l.filter((o) => String(o.id) !== String(E.id))); if (E.p) sheet.close(); else editList(E.ses); },
        reset: () => { changePlan((c) => { delete c.S[E.ses]; }); editList(E.ses); },
      })[a]();
    }
    // after an edit, bring the screen behind the sheet up to date, staying on the same move
    function afterEdit(cur) {
      ui.dirty = false; if (!ui.w) return render();
      const S = stepsOf(ui.ses), w = ui.w, i = ui.edAt != null ? S.findIndex((s) => s.it && s.it.id === ui.edAt) : cur != null ? S.findIndex((s) => s.it && String(s.it.id) === cur) : w.i; ui.edAt = null;
      w.i = Math.max(0, Math.min(S.length - 1, i < 0 ? w.i : i)); w.val = null; if (w.rest) w.rest.next = w.rest.next && w.i < S.length - 1; vPlayer();
    }
    let curId = null; const markCur = () => { const s = ui.w && stepsOf(ui.ses)[ui.w.i]; curId = s && s.it ? String(s.it.id) : null; };
    sheet.addEventListener("close", () => { if (ui.dirty) afterEdit(curId); });

    // ----- plan -----
    function vPlan() {
      const nx = nextAt();
      const extra = Object.keys(P.S).filter((k) => !P.seq.includes(k));
      view.innerHTML = `<header class="t-head"><div><h1>Plan</h1><p>A rolling order: miss a day, just do the next one</p></div></header>
        <section class="t-list t-rot">${P.seq.map((k, i) => { const cur = i === nx; return `${cur ? `<p class="t-nx">${active(T) ? "Today" : "Up next"}</p>` : ""}${sesRow(k, `data-session="${k}"`, i + 1)}`; }).join("")}</section>
        ${extra.length ? `<h3 class="t-h3">Any time</h3><section class="t-list">${extra.map((k) => sesRow(k, `data-session="${k}"`, k)).join("")}</section>` : ""}
        <h3 class="t-h3">Good to know</h3>${P.notes.map(([h, b]) => `<details class="t-card t-note"><summary>${esc(h)}${I.down}</summary><div>${b}</div></details>`).join("")}`;
    }

    // ----- moves: the plan's animated moves, and openGym's text library -----
    async function loadLib() { if (ui.lib) return ui.lib; try { ui.lib = await (await fetch("/gym/assets/exercises.json")).json(); } catch { ui.lib = []; } return ui.lib; }
    const MAPMU = { pectorals: "chest", delts: "shoulders", biceps: "biceps", triceps: "triceps", forearms: "forearms", abs: "abs", obliques: "obliques", quads: "quads", glutes: "glutes", hamstrings: "hamstrings", calves: "calves", lats: "upperback", traps: "upperback", "upper back": "upperback", spine: "lowback", "lower back": "lowback", abductors: "glutes", adductors: "quads", shoulders: "shoulders", chest: "chest", "rear deltoids": "shoulders", "front delts": "shoulders", "side delts": "shoulders", "rear delts": "shoulders", rhomboids: "upperback", abdominals: "abs", brachialis: "biceps", "serratus anterior": "obliques", soleus: "calves", "rotator cuff": "shoulders", quadriceps: "quads", core: "abs", trapezius: "upperback", "latissimus dorsi": "upperback", back: "upperback", deltoids: "shoulders" };
    const cap = (s) => s.charAt(0).toUpperCase() + s.slice(1);
    const planMoves = () => [...new Set([...(P.warmup ? P.warmup.items.map((x) => x[0]) : []), ...Object.values(P.S).flatMap((s) => s.it.map((x) => x.k)), ...(FEM ? [] : ["chintuck", "wallangel"])])].filter((k) => M[k]);
    function vMoves() {
      const mine = ui.seg === "mine";
      const seg = `<header class="t-head"><div><h1>Moves</h1><p>${mine ? "Every move in your plan, animated" : "Written steps from openGym's library"}</p></div></header><div class="t-seg wide"><button data-seg="mine" aria-pressed="${mine}">My plan</button><button data-seg="lib" aria-pressed="${!mine}">Full library</button></div>`;
      if (mine) {
        const q = ui.libQ.trim().toLowerCase(), ks = planMoves(), mus = [...new Set(ks.map((k) => M[k].mu[0]).filter(Boolean))], hit = ks.filter((k) => (!ui.mu || M[k].mu.includes(ui.mu)) && (!q || M[k].n.toLowerCase().includes(q)));
        view.innerHTML = `${seg}<div class="t-chips"><button class="${ui.mu ? "" : "on"}" data-mu="">All</button>${mus.map((m) => `<button class="${ui.mu === m ? "on" : ""}" data-mu="${m}">${MNAME[m]}</button>`).join("")}</div><div class="t-grid">${hit.map((k) => `<button class="t-tile" data-info="${k}">${fig(k)}<b>${esc(M[k].n)}</b><small>${MNAME[M[k].mu[0]] || "Your own move"}</small></button>`).join("")}</div>`;
        return;
      }
      if (!ui.lib) { view.innerHTML = `${seg}<div class="t-card">Loading the library…</div>`; loadLib().then(() => ui.tab === "moves" && render()); return; }
      const bps = [...new Set(ui.lib.map((x) => x.bp))].sort(), eqs = [...new Set(ui.lib.map((x) => x.eq))].sort(), q = ui.libQ.trim().toLowerCase();
      const hits = ui.lib.filter((x) => (!ui.libBp || x.bp === ui.libBp) && (!ui.libEq || x.eq === ui.libEq) && (!q || x.n.includes(q) || x.t.includes(q)));
      view.innerHTML = `${seg}<input id="t-q" class="t-input" type="search" placeholder="Search ${ui.lib.length.toLocaleString()} exercises" value="${esc(ui.libQ)}" aria-label="Search exercises">
        <div class="t-chips"><button class="${ui.libBp ? "" : "on"}" data-bp="">All</button>${bps.map((b) => `<button class="${b === ui.libBp ? "on" : ""}" data-bp="${esc(b)}">${esc(cap(b))}</button>`).join("")}</div>
        <select id="t-eq" class="t-input" aria-label="Equipment"><option value="">Any equipment</option>${eqs.map((e) => `<option value="${esc(e)}"${e === ui.libEq ? " selected" : ""}>${esc(cap(e))}</option>`).join("")}</select>
        <p class="t-mut">${hits.length.toLocaleString()} found</p><section class="t-list">${hits.slice(0, ui.libN).map((x) => { const k = byLib[x.id]; return `<button class="t-row" ${k ? `data-info="${k}"` : `data-lib="${x.id}"`}>${k ? fig(k, "sm") : ""}<span class="t-grow"><b>${esc(cap(x.n))}</b><small>${esc(cap(x.t))} · ${esc(x.eq)}</small></span>${I.right}</button>`; }).join("")}</section>
        ${hits.length > ui.libN ? `<button class="t-ghost" data-act="more">Show more</button>` : ""}<p class="t-mut">Text from openGym's catalogue (ExerciseDB entries, MIT licence).</p>`;
    }
    const byLib = Object.fromEntries(Object.entries(M).filter(([k, m]) => m.lib && FORM && FORM.has(k)).map(([k, m]) => [m.lib, k]));
    function showLib(id) {
      const x = (ui.lib || []).find((e) => e.id === id); if (!x) return; const l = {}; x.s.forEach((m) => { if (MAPMU[m]) l[MAPMU[m]] = 0.45; }); if (MAPMU[x.t]) l[MAPMU[x.t]] = 1;
      openSheet(`${shead(esc(cap(x.n)), `${esc(cap(x.t))} · ${esc(x.eq)}`)}${bodyMap(l, SEX, "lg")}${yt(x.n)}<h3>How to do it</h3><ol class="t-steps">${x.i.map((s) => `<li>${esc(s)}</li>`).join("")}</ol>`);
    }

    // ----- stats -----
    function heat(act) {
      const now = pd(T), end = addD(now, 6 - ((now.getDay() + 6) % 7)), start = addD(end, -83);
      return `<div class="t-heat">${Array.from({ length: 84 }, (_, i) => { const id = dk(addD(start, i)), a = id > T ? "f" : act(id) || "z"; return `<i class="h-${a}${id === T ? " today" : ""}" title="${fmtD(id)}"></i>`; }).join("")}</div>`;
    }
    const weekCount = (act) => { let n = 0; for (let i = 0; i < 7; i++) { const a = act(dk(addD(pd(T), -i))); if (a && a !== "rest") n++; } return n; };
    function balance(days) {
      const c = {}; for (let i = 0; i < days; i++) { const d = st.days[dk(addD(pd(T), -i))]; if (!d) continue; const add = (k, a) => { const n = (a || []).filter((v) => num(v) > 0).length; if (n && M[k]) M[k].mu.forEach((m, x) => { c[m] = (c[m] || 0) + n * (x ? 0.5 : 1); }); }; Object.entries(d.sets || {}).forEach(([k, a]) => add(k.split("_")[1], a)); Object.entries(d.wu || {}).forEach(([k, a]) => add(k, a)); } return c;
    }
    function vStats() {
      const p = G.partner ? G.partnerData() : null, bal = balance(7), mx = Math.max(1, ...Object.values(bal)), top = Object.entries(bal).sort((a, b) => b[1] - a[1]);
      const total = Object.keys(st.days).filter((k) => ["full", "floor", "part"].includes(active(k))).length;
      const pu = Object.keys(st.days).sort().map((k) => [k, Math.max(0, ...((st.days[k].wu && st.days[k].wu.pu) || []).map(num))]).filter(([, v]) => v > 0).slice(-14);
      const runs = Object.keys(st.days).filter((k) => st.days[k].run && num(st.days[k].run.min) > 0).sort().reverse(), ids = Object.keys(st.body).filter((k) => st.body[k] && st.body[k].sh).sort().reverse(), r = ids[0] ? num(st.body[ids[0]].sh) / num(st.body[ids[0]].wa) : 0;
      const times = Object.keys(st.days).filter((k) => wkOf(st.days[k]) && active(k) && !running(st.days[k].w)).sort().reverse();
      view.innerHTML = `<header class="t-head"><div><h1>Stats</h1><p>You${G.partner ? " and " + esc(G.partner.name) : ""}, side by side</p></div></header>
        <div class="t-kpis big"><div><b>🔥 ${streak(active)}</b><small>day streak</small></div><div><b>${weekCount(active)}</b><small>last 7 days</small></div><div><b>${total}</b><small>sessions in all</small></div></div>
        <section class="t-card"><h2>Last 12 weeks</h2><p class="t-who"><b>${FACE[G.me.user] || ""} ${esc(G.me.name)}</b><span>${weekCount(active)} this week</span></p>${heat(active)}
          ${G.partner ? `<p class="t-who"><b>${FACE[G.partner.user] || ""} ${esc(G.partner.name)}</b><span>${p ? `${weekCount(pAct)} this week` : ""}</span></p>${p ? heat(pAct) : `<p class="t-mut">${G.syncOn() ? "Hasn't synced yet." : "Set up sync to see this."}</p>`}` : ""}
          <div class="t-legend"><span><i class="h-full"></i>Trained</span>${P.floor ? `<span><i class="h-floor"></i>Floor</span>` : ""}<span><i class="h-part"></i>Part</span><span><i class="h-rest"></i>Rest</span></div>
          ${G.partner ? `<p class="t-mut">You each see only the day and the session's name. Sets and measurements stay private.</p>` : ""}</section>
        <section class="t-card"><h2>Muscles, last 7 days</h2>${bodyMap(Object.fromEntries(top.map(([m, v]) => [m, v / mx])), SEX, "lg")}${top.length ? `<ul class="t-bal">${top.slice(0, 6).map(([m, v]) => `<li><span>${MNAME[m]}</span><i><u style="width:${(v / mx) * 100}%"></u></i><b>${v} sets</b></li>`).join("")}</ul>` : `<p class="t-mut">Log a workout and the muscles you trained light up here.</p>`}</section>
        <section class="t-card"><h2>Workout time</h2>${times.length ? `<p class="t-mut">${dur(times.reduce((x, k) => x + spent(st.days[k].w), 0) / times.length)} on average</p><ul class="t-mini">${times.slice(0, 7).map((k) => `<li><span>${fmtD(k)}</span><span>${esc(st.days[k].name || "")}</span><b>${dur(spent(st.days[k].w))}</b></li>`).join("")}</ul>` : `<p class="t-mut">The clock starts when you open a workout and stops when you finish.</p>`}</section>
        ${P.warmup ? `<section class="t-card"><h2>Push-up warm-up</h2>${pu.length ? `<div class="t-cols">${pu.map(([k, v]) => `<div><b>${v}</b><i style="height:${Math.min(100, (v / P.warmup.cap) * 100)}%"></i><small>${pd(k).getDate()}</small></div>`).join("")}</div>` : `<p class="t-mut">Your best warm-up set each day shows here.</p>`}</section>` : ""}
        ${P.runs ? `<section class="t-card"><h2>Running</h2>${runs.length ? `<p class="t-mut">${runs.reduce((a, k) => a + num(st.days[k].run.km), 0).toFixed(1)} km in all</p><ul class="t-mini">${runs.slice(0, 6).map((k) => `<li><span>${fmtD(k)}</span><span>${num(st.days[k].run.min)} min</span><b>${num(st.days[k].run.km) ? num(st.days[k].run.km) + " km" : ""}</b></li>`).join("")}</ul>` : `<p class="t-mut">No runs logged yet.</p>`}</section>` : ""}
        ${P.body ? `<section class="t-card"><h2>The 1.618 ratio</h2><div class="t-big">${r ? r.toFixed(3) : "–"}</div><div class="t-gauge"><i style="left:${Math.max(0, Math.min(100, ((r - 1.3) / 0.35) * 100))}%${r ? "" : ";display:none"}"></i></div><div class="t-gl"><span>1.30 soft</span><span>1.40 fit</span><span>1.50 athletic</span><span>1.60 Greek</span></div>
          <form class="t-form2" id="t-bodyf"><label>Shoulders cm<input id="t-sh" type="number" inputmode="decimal" min="60" max="180" step="0.5"></label><label>Waist cm<input id="t-wa" type="number" inputmode="decimal" min="50" max="150" step="0.5"></label><button class="t-go" type="submit">Save</button></form>${ids.length ? `<ul class="t-mini">${ids.slice(0, 5).map((k) => `<li><span>${fmtD(k)}</span><span>${st.body[k].sh} / ${st.body[k].wa}</span><b>${(num(st.body[k].sh) / num(st.body[k].wa)).toFixed(3)}</b></li>`).join("")}</ul>` : ""}</section>` : ""}`;
    }

    // ----- render -----
    function status(text, warn) { const el = $("#t-save"); if (el) { el.textContent = text; el.classList.toggle("warn", !!warn); } }
    function render() {
      const now = dk(new Date()); if (now !== T) { T = now; ui.ses = null; }
      if (!ui.ses) { const d = day(); ui.ses = d && d.s && P.S[d.s] ? d.s : suggest(); }
      root.querySelectorAll("[data-tab]").forEach((b) => b.setAttribute("aria-current", b.dataset.tab === ui.tab ? "page" : "false"));
      ({ home: vHome, plan: vPlan, stats: vStats, moves: vMoves })[ui.tab]();
      wire(view); tickClock(); const s = G.status(); status(s.text, s.warn);
    }

    // ----- events -----
    root.addEventListener("click", (e) => {
      const t = e.target, b = t.closest("button");
      if (!b) { const sg = t.closest("[data-stage]"); if (sg) togglePause(sg); if (t === sheet) sheet.close(); return; }
      const D = b.dataset;
      if (D.ed) { if (!ui.dirty) markCur(); return edit(b); }
      if (D.tab) { ui.tab = D.tab; render(); window.scrollTo(0, 0); return; }
      if (D.which) { const box = b.closest("[data-stage]"), k = box.dataset.stage, host = box.parentNode; if (ui.w && player.contains(b)) ui.w.which = D.which; host.innerHTML = stage(k, D.which); host.parentNode.querySelector(".t-tips").innerHTML = tips(k, D.which); wire(host); return; }
      if (D.open !== undefined) return openPlayer(+D.open + (P.warmup ? P.warmup.items.length : 0));
      if (D.info) return showMove(D.info);
      if (D.lib) { loadLib().then(() => showLib(D.lib)); return; }
      if (D.session) return showSession(D.session);
      if (D.use) { sheet.close(); ui.ses = D.use; const d = day(); if (d) { if (d.s !== ui.ses) delete d.w; d.s = ui.ses; d.name = P.S[ui.ses].n; if (d.status) d.status = null; save(); } ui.tab = "home"; render(); window.scrollTo(0, 0); return; }
      if (D.seg) { ui.seg = D.seg; ui.libQ = ""; render(); return; }
      if (D.mu !== undefined) { ui.mu = D.mu; render(); return; }
      if (D.bp !== undefined) { ui.libBp = D.bp; ui.libN = 40; render(); return; }
      if (D.meal) { const d = ensure(); d.meals[D.meal] = d.meals[D.meal] ? 0 : 1; save(); render(); return; }
      if (D.steps) { const d = ensure(); d.steps = Math.max(0, num(d.steps) + num(D.steps)); save(); render(); return; }
      if (D.step !== undefined) { if (ui.w.hold) return; ui.w.rest = null; return go(+D.step); }
      if (D.val) { ui.w.val = Math.max(0, num(ui.w.val) + num(D.val)); $("#t-val").textContent = ui.w.val + " reps"; return; }
      if (D.rest) { const r = ui.w.rest; if (r) { r.end += num(D.rest) * 1000; r.total = Math.max(r.total, (r.end - Date.now()) / 1000); paintTimer(); } return; }
      if (D.set !== undefined) return editSet(+D.set);
      if (D.setv !== undefined) { sheet.close(); logSet(D.setv === "" ? null : num($("#t-ev").value), +D.at); return; }
      if (D.ev) { const i = $("#t-ev"); i.value = Math.max(0, num(i.value) + num(D.ev)); return; }
      const A = {
        settings: () => G.openSettings(), start: () => openPlayer(), choose: chooseSheet, closesheet: () => sheet.close(), close: closePlayer, more: () => { ui.libN += 60; render(); },
        pause: () => togglePause(b.closest("[data-stage]")), next: () => { ui.w.rest = null; go(ui.w.i + 1); }, prev: () => { ui.w.rest = null; go(ui.w.i - 1); }, log: () => logSet(num(ui.w.val)), skip: () => { const nx = ui.w.rest && ui.w.rest.next; ui.w.rest = null; if (nx) go(ui.w.i + 1); else vPlayer(); },
        finishyes: () => finish(true), discard: () => { const d = day(); if (d) { delete d.w; save(); } sheet.close(); if (ui.w) closePlayer(); else render(); },
        hold: () => { const s = stepsOf(ui.ses)[ui.w.i], a = arrOf(s), v = plan(s.it)[a.findIndex((x) => !has(x))]; beep(660, 0.09); ui.w.rest = null; ui.w.hold = { secs: v, side: s.it.ea ? 1 : 0, ready: true, total: 4, end: Date.now() + 4000 }; paintTimer(); },
        stop: () => { const h = ui.w.hold; ui.w.hold = null; if (!h) return vPlayer(); const el = Math.round(h.secs - (h.end - Date.now()) / 1000); if (h.ready || el < 1) return vPlayer(); logSet(h.side === 2 ? h.secs : el); },
        run: () => { const d = ensure(); d.run = { min: num($("#t-rmin").value) || null, km: num($("#t-rkm").value) || null }; if (items(ui.ses).every((it, i) => itemDone(d, ui.ses, it, i)) && !d.status) d.status = "done"; touch(d); save(); if (d.run.min) { toast("Run saved"); go(ui.w.i + 1); } else vPlayer(); },
        finish: () => finish(), windone: () => { sheet.close(); if (ui.w) closePlayer(); else render(); },
        hab: () => { const d = ensure(); d.hab = d.hab ? 0 : 1; save(); render(); },
        done: () => { const d = ensure(); d.status = "done"; stopClock(d); save(); render(); toast("Marked done"); }, floor: () => { ensure().status = "floor"; save(); render(); }, rest: () => { ensure().status = "rest"; save(); render(); },
        clear: () => { const d = ensure(); d.status = null; delete d.done; delete d.floor; delete d.rest; if (wkOf(d) && d.w.e) carryOn(d.w); save(); render(); },
      }[D.act]; if (A) A();
    });
    function togglePause(sg) { const el = sg && sg.querySelector("svg.big"); if (!el) return; if (RM) { el._play = !el._play; if (el._play) el._off = performance.now() - born; } else if (el._pause != null) { el._off = performance.now() - born - el._pause; el._pause = null; } else el._pause = el._ms || 0; const on = RM ? el._play : el._pause == null; sg.querySelector(".t-pause").textContent = on ? "tap to pause" : "tap to play"; if (on) paint(el, performance.now()); }
    function editSet(n) { const s = stepsOf(ui.ses)[ui.w.i], v = arrOf(s)[n], base = has(v) ? v : s.wu ? 12 : plan(s.it)[n]; openSheet(`${shead(`Set ${n + 1}`, esc(M[s.k].n))}<div class="t-stepper lg"><button data-ev="-1" aria-label="Less">−</button><input id="t-ev" type="number" inputmode="numeric" min="0" value="${esc(base)}" aria-label="Amount"><button data-ev="1" aria-label="More">+</button></div><button class="t-go" data-setv="1" data-at="${n}">Save</button>${has(v) ? `<button class="t-text" data-setv="" data-at="${n}">Clear this set</button>` : ""}`); }
    root.addEventListener("change", (e) => {
      const t = e.target;
      if (t.id === "t-eq") { ui.libEq = t.value; ui.libN = 40; render(); }
      if (t.id === "t-steps") { const d = ensure(); d.steps = Math.max(0, num(t.value)); save(); render(); }
    });
    let qT; root.addEventListener("input", (e) => {
      if (e.target.id === "t-pq") { ui.ed.q = e.target.value; clearTimeout(qT); qT = setTimeout(() => { if ($("#t-plist")) pickList(); }, 140); return; }
      const f = e.target.dataset.edf; if (f) {
        const v = e.target.value.trim(), E = ui.ed; if (!ui.dirty) markCur(); const seq = v.split(/[^0-9]+/).map(Number).filter((n) => n > 0 && n <= 100).slice(0, 20); if (f === "seq" && !seq.length) return;
        changeMoves(E.ses, (l) => { const it = l[at(E.ses, E.id)]; if (!it) return; if (f === "seq") it.seq = seq; else if (v || f === "tgt") it[f] = v; else delete it[f]; }); return;
      } if (e.target.id !== "t-q") return; ui.libQ = e.target.value; ui.libN = 40; clearTimeout(qT); qT = setTimeout(() => { const pos = e.target.selectionStart; render(); const q = $("#t-q"); if (q) { q.focus(); q.setSelectionRange(pos, pos); } }, 160); });
    root.addEventListener("submit", (e) => { if (e.target.id !== "t-bodyf") return; e.preventDefault(); const sh = num($("#t-sh").value), wa = num($("#t-wa").value); if (!sh || !wa) return; st.body[T] = { sh, wa, ts: Date.now() }; G.save(st); render(); });
    document.addEventListener("visibilitychange", () => { if (document.hidden) return; if (ui.w) wake(true); else render(); });

    G.onStatus = status;
    G.onData = (o) => { st.days = o.days || {}; st.body = o.body || {}; const was = JSON.stringify(P.S); st.plan = o.plan || null; if (JSON.stringify(st.plan) === "null" || st.plan.v === "e1") { markCur(); applyPlan(); } if (!ui.w) render(); else if (JSON.stringify(P.S) !== was && !sheet.open) afterEdit(curId); };
    G.onPartner = () => { if (!ui.w && (ui.tab === "home" || ui.tab === "stats")) render(); };
    render();
  }

  window.GymTracker = { mount };
})();
