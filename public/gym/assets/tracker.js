/* Gym tracker. Public code, private data: everything you log goes through window.GYM (gate.js),
 * which encrypts it before it is saved or synced. Two plans live here: Utshav's HW12 rotation and
 * Panda's no-equipment mat plan. The page picks one with data-gym-user on <html>.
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
    pullup: { n: "Pull-up", cue: ["Dead hang, hands just wider than shoulders", "Pull your chest to the bar, elbows to your back pockets", "Lower for 3 seconds to a full hang"], bad: "Kipping, half reps, chin craning over", fix: "Can't do the reps yet? Jump to the top and lower for 5 seconds. Count those.", mu: ["upperback", "biceps", "forearms"], lib: "0652" },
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

    // Panda: no equipment, a mat, a hostel room.
    march: { n: "Warm-up march", cue: ["March on the spot, arms swinging", "Then 10 arm circles each way", "Then 10 slow hip circles"], bad: "Skipping it", fix: "Two minutes is enough. Your joints thank you later.", mu: ["quads", "shoulders"] },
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
        A: { n: "Legs + Core", w: "On the mat · about 20 min", it: [{ k: "march", sets: 1, secs: 120 }, { k: "sq", sets: 3, reps: 10 }, { k: "gbridge", sets: 3, reps: 12 }, { k: "statlunge", sets: 2, reps: 8, ea: 1 }, { k: "clam", sets: 2, reps: 12, ea: 1 }, { k: "deadbug", sets: 3, reps: 6, ea: 1 }, { k: "kneeplank", sets: 3, secs: 20 }, { k: "stretch", sets: 1, secs: 180 }] },
        B: { n: "Upper + Core", w: "On the mat · about 20 min", it: [{ k: "march", sets: 1, secs: 120 }, { k: "inclpu", sets: 3, reps: 8 }, { k: "superman", sets: 3, reps: 8 }, { k: "birddog", sets: 3, reps: 6, ea: 1 }, { k: "kneesideplank", sets: 2, secs: 15, ea: 1 }, { k: "slowclimb", sets: 3, secs: 20 }, { k: "stretch", sets: 1, secs: 180 }] },
        C: { n: "Full Body", w: "On the mat · about 20 min", it: [{ k: "march", sets: 1, secs: 120 }, { k: "stepjack", sets: 3, secs: 30 }, { k: "boxsq", sets: 3, reps: 10 }, { k: "kneepu", sets: 3, reps: 6 }, { k: "gbridge", sets: 3, reps: 15 }, { k: "floorcalf", sets: 2, reps: 15 }, { k: "wallsit", sets: 2, secs: 20 }, { k: "stretch", sets: 1, secs: 180 }] },
        REST: { n: "Rest day", w: "A 20-minute walk + stretch", it: [] },
      },
      notes: [
        ["How it works", "<p>A → B → rest → C → rest, then start again. Miss a day and nothing breaks: you just do the next one. Each session is about 20 minutes on a mat, with no equipment.</p>"],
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

  // ---------- body map (front and back), lit by muscle groups ----------
  const REG = {
    front: { shoulders: ["M17 30h9v10h-9z", "M54 30h9v10h-9z"], chest: ["M28 30h24v14H28z"], biceps: ["M15 42h8v14h-8z", "M57 42h8v14h-8z"], forearms: ["M13 58h8v16h-8z", "M59 58h8v16h-8z"], abs: ["M31 46h18v22H31z"], obliques: ["M27 48h3v18h-3z", "M50 48h3v18h-3z"], quads: ["M28 74h10v26H28z", "M42 74h10v26H42z"], calves: ["M29 104h8v22h-8z", "M43 104h8v22h-8z"] },
    back: { shoulders: ["M17 30h9v10h-9z", "M54 30h9v10h-9z"], upperback: ["M28 30h24v20H28z"], triceps: ["M15 42h8v14h-8z", "M57 42h8v14h-8z"], forearms: ["M13 58h8v16h-8z", "M59 58h8v16h-8z"], lowback: ["M31 52h18v14H31z"], glutes: ["M28 68h24v12H28z"], hamstrings: ["M28 82h10v18H28z", "M42 82h10v18H42z"], calves: ["M29 104h8v22h-8z", "M43 104h8v22h-8z"] },
  };
  function bodyMap(mu, cls = "") {
    const on = new Set(mu);
    const side = (k) => `<svg viewBox="0 0 80 132" class="t-body" aria-hidden="true">
      <circle cx="40" cy="14" r="9" class="t-skin"/><rect x="24" y="26" width="32" height="46" rx="10" class="t-skin"/>
      <rect x="12" y="28" width="12" height="48" rx="6" class="t-skin"/><rect x="56" y="28" width="12" height="48" rx="6" class="t-skin"/>
      <rect x="27" y="70" width="12" height="58" rx="6" class="t-skin"/><rect x="41" y="70" width="12" height="58" rx="6" class="t-skin"/>
      ${Object.entries(REG[k]).map(([m, ds]) => ds.map((d) => `<path d="${d}" class="t-mus${on.has(m) ? " on" : ""}"/>`).join("")).join("")}
    </svg>`;
    return `<div class="t-bodies ${cls}">${side("front")}${side("back")}</div>`;
  }
  const musOf = (items) => [...new Set(items.flatMap((it) => (M[it.k] || {}).mu || []))];

  // ---------- app ----------
  function mount(root, G) {
    const P = G.plan || PLANS[G.me.user];
    if (!P) { root.innerHTML = `<div class="t-wrap"><div class="t-card">This page's plan could not be opened. Reload, or check the password.</div></div>`; return; }
    const st = G.load();
    st.days = st.days || {}; st.body = st.body || {};
    let T = dk(new Date());
    const ui = { tab: "today", ses: null, lib: null, libQ: "", libBp: "", libEq: P.bodyweightOnly ? "body weight" : "", libN: 40, rest: null, restT: null };

    const plan = (it) => { if (it.ladder) { const a = []; for (let r = 0; r < it.ladder; r++) for (let i = 1; i <= it.top; i++) a.push(i); return a; } if (it.seq) return it.seq.slice(); if (it.run) return []; return Array(it.sets).fill(it.secs || it.reps); };
    const tgt = (it) => { if (it.run) return it.tgt; let s = it.ladder ? `${it.ladder} rungs of 1-2-3 per arm` : it.seq ? `Rounds ${it.seq.join("-")}` : `${it.sets} × ${it.secs ? (it.secs >= 60 ? it.secs / 60 + " min" : it.secs + " s") : it.reps}${it.ea ? " each side" : ""}${it.max ? ", to max" : ""}`; if (it.wt) s += " · " + it.wt; if (it.note) s += " · " + it.note; return s; };
    const day = (id = T) => st.days[id] || null;
    const ensure = () => { if (!st.days[T]) st.days[T] = { sets: {}, wu: {}, run: {}, meals: {}, steps: 0, hab: 0 }; const d = st.days[T]; d.s = ui.ses; d.name = P.S[ui.ses] ? P.S[ui.ses].n : ""; return d; };
    const skey = (ses, it, i) => `${ses}_${it.k}_${i}`;
    const items = (ses) => (P.S[ses] ? P.S[ses].it : []);
    function setsOf(d, ses, it, i) { const a = (d && d.sets && (d.sets[skey(ses, it, i)] || d.sets[`${ses}_${it.k}`])) || []; return plan(it).map((_, j) => a[j] ?? null); }
    function active(id) {
      const d = day(id); if (!d) return 0;
      if (d.status === "rest" || d.rest) return "rest";
      if (d.status === "done" || d.done) return "full";
      if (d.status === "floor" || d.floor) return "floor";
      const any = Object.values(d.sets || {}).some((a) => Array.isArray(a) && a.some((v) => v != null && v !== "")) || num(d.run && d.run.min) > 0 || Object.values(d.wu || {}).some((a) => a && a.some((v) => num(v) > 0));
      return any ? "part" : 0;
    }
    function suggest() {
      const ids = Object.keys(st.days).filter((i) => i < T && active(i) && P.seq.includes(st.days[i].s)).sort();
      if (!ids.length) return P.seq[0];
      const i = P.seq.indexOf(st.days[ids[ids.length - 1]].s);
      return i < 0 ? P.seq[0] : P.seq[(i + 1) % P.seq.length];
    }
    function streak(days, act) {
      let n = 0, d = pd(T);
      if (!act(dk(d))) d = addD(d, -1);           // today not done yet doesn't break it
      while (act(dk(d))) { n++; d = addD(d, -1); }
      return n;
    }
    const save = () => { const d = st.days[T]; if (d) d.ts = Date.now(); G.save(st); };

    // ----- partner -----
    const partnerAct = (pdays, id) => { const v = pdays && pdays[id]; return v ? (v.st === "rest" ? "rest" : v.st === "started" ? "part" : "full") : 0; };
    function partnerLine() {
      if (!G.partner) return "";
      const p = G.partnerData(), nm = esc(G.partner.name);
      if (!G.syncOn()) return `<button class="t-partner" data-act="settings"><span class="t-dot"></span><span><b>${nm}</b> Turn on sync to see whether ${nm} trained today.</span></button>`;
      if (!p) return `<div class="t-partner"><span class="t-dot"></span><span><b>${nm}</b> hasn't synced yet.</span></div>`;
      const v = p.days[T], y = p.days[dk(addD(pd(T), -1))];
      const txt = v ? (v.st === "rest" ? "is resting today" : v.st === "started" ? `is training: ${esc(v.s || "session")}` : `trained today: ${esc(v.s || "session")}`)
        : `hasn't trained today yet${y && y.st !== "rest" ? ` (trained yesterday)` : ""}`;
      return `<div class="t-partner ${v ? (v.st === "rest" ? "rest" : "on") : ""}"><span class="t-dot"></span><span><b>${nm}</b> ${txt}<small> · synced ${ago(p.updatedAt)} · ${streak(p.days, (id) => partnerAct(p.days, id))} day streak</small></span></div>`;
    }

    // ----- shell -----
    root.innerHTML = `<div class="t-wrap">
      <header class="t-top"><div class="t-brand"><b>${esc(P.title)}</b>${esc(P.tag)}</div><div class="t-date" id="t-date"></div>
        <div class="t-streak"><span id="t-streak">0</span><small>day<br>streak</small></div><div class="t-save" id="t-save" aria-live="polite"></div></header>
      <nav class="t-tabs" aria-label="Sections">${[["today", "Today"], ["lib", "Exercises"], ["progress", "Progress"], ["plan", "Plan"]].map(([k, l]) => `<button data-tab="${k}">${l}</button>`).join("")}</nav>
      <main id="t-view"></main></div>
      <div class="t-restpill" id="t-rest" hidden></div>
      <dialog class="t-dlg" id="t-ex"></dialog>`;
    const $ = (s) => root.querySelector(s), view = $("#t-view");
    const msg = (text, warn) => { const el = $("#t-save"); el.textContent = text; el.classList.toggle("warn", !!warn); };

    // ----- today -----
    function vToday() {
      const d = day(), ses = ui.ses, S = P.S[ses], its = items(ses);
      const chips = [...new Set([...P.seq, ...Object.keys(P.S)])].map((k) => `<button class="t-chip${k === ses ? " on" : ""}${k === suggest() ? " next" : ""}" data-ses="${k}">${k === "REST" ? "Rest" : k}<small>${esc(P.S[k].n)}</small></button>`).join("");
      const a = active(T);
      const stateTxt = a === "full" ? "Done" : a === "floor" ? "Floor day logged" : a === "rest" ? "Rest logged" : a === "part" ? "In progress" : "Up next";
      let wu = "";
      if (P.warmup && ses !== "REST") {
        wu = `<section class="t-card t-ex"><div class="t-exh"><div><h3>Warm-up</h3><p>${esc(P.warmup.text)}</p></div></div>
          ${P.warmup.items.map(([k, n]) => { const arr = (d && d.wu && d.wu[k]) || []; return `<div class="t-wurow"><span>${esc(n)}</span>${Array.from({ length: P.warmup.sets }, (_, j) => `<input class="t-set" inputmode="numeric" type="number" min="0" max="${P.warmup.cap}" data-wu="${k}" data-j="${j}" value="${esc(arr[j] ?? "")}" placeholder="max" aria-label="${esc(n)} set ${j + 1}">`).join("")}</div>`; }).join("")}</section>`;
      }
      const list = its.map((it, i) => {
        const m = M[it.k], done = setsOf(d, ses, it, i);
        if (it.run) return `<section class="t-card t-ex"><div class="t-exh"><button class="t-exname" data-info="${it.k}">${esc(m.n)}</button><p>${esc(tgt(it))}</p></div>
          <label class="t-run">Minutes <input class="t-set" type="number" inputmode="decimal" min="0" data-run="min" placeholder="0" value="${esc(d && d.run ? d.run.min ?? "" : "")}"></label>
          <label class="t-run">Km <input class="t-set" type="number" inputmode="decimal" min="0" step="0.1" data-run="km" placeholder="0" value="${esc(d && d.run ? d.run.km ?? "" : "")}"></label></section>`;
        const full = done.every((v) => v != null && v !== "");
        return `<section class="t-card t-ex${full ? " full" : ""}"><div class="t-exh"><button class="t-exname" data-info="${it.k}">${esc(m.n)}</button><p>${esc(tgt(it))}</p></div>
          <div class="t-sets">${plan(it).map((p, j) => `<input class="t-set" type="number" inputmode="numeric" min="0" data-i="${i}" data-j="${j}" value="${esc(done[j] ?? "")}" placeholder="${p}${it.secs ? "s" : ""}" aria-label="${esc(m.n)} set ${j + 1}">`).join("")}
          <button class="t-log" data-logi="${i}" ${full ? "disabled" : ""}>${full ? "✓" : "Log set"}</button></div></section>`;
      }).join("");
      const daily = P.daily;
      const meals = daily.meals ? `<div class="t-daily"><p class="t-dh">Protein · target ${daily.protein} g</p><div class="t-meals">${daily.meals.map(([k, n, s, g]) => `<button class="t-toggle${d && d.meals && d.meals[k] ? " on" : ""}" data-meal="${k}"><b>${esc(n)}</b><small>${esc(s)} · ${g} g</small></button>`).join("")}</div></div>` : "";
      view.innerHTML = `<div class="t-today">
        ${partnerLine()}
        <div class="t-chips" role="group" aria-label="Session">${chips}</div>
        <section class="t-card t-hero"><div><span class="t-tape">${stateTxt}</span><h1>${esc(S.n)}</h1><p>${esc(S.w)}${ses === suggest() ? " · next in your rotation" : ""}</p>
          <div class="t-actions">${ses === "REST" ? `<button class="t-go" data-act="rest">${a === "rest" ? "Rest logged ✓" : "Log rest day"}</button>` : `<button class="t-go" data-act="done">${a === "full" ? "Done ✓" : "Mark done"}</button>${P.floor ? `<button class="t-ghost" data-act="floor">${a === "floor" ? "Floor day ✓" : "Floor day"}</button>` : ""}`}${a ? `<button class="t-ghost" data-act="clear">Undo</button>` : ""}</div></div>
          ${its.length ? bodyMap(musOf(its)) : ""}</section>
        ${wu}${list}
        <section class="t-card t-dailies">${meals}
          <div class="t-daily"><p class="t-dh">Steps · target ${daily.steps.toLocaleString()}</p><div class="t-stepper"><button data-steps="-1000" aria-label="Minus 1000 steps">−</button><input id="t-steps" type="number" inputmode="numeric" min="0" step="100" value="${esc(d ? d.steps || "" : "")}" aria-label="Steps today"><button data-steps="1000" aria-label="Plus 1000 steps">+</button></div></div>
          <div class="t-daily"><p class="t-dh">Daily habit</p><button class="t-toggle wide${d && d.hab ? " on" : ""}" data-act="hab"><b>${esc(daily.habit[1])}</b><small>${esc(daily.habit[2])}</small></button></div>
        </section></div>`;
    }

    // ----- exercise library (openGym catalogue, MIT part) -----
    async function loadLib() {
      if (ui.lib) return ui.lib;
      try { const r = await fetch("/gym/assets/exercises.json"); ui.lib = await r.json(); } catch { ui.lib = []; }
      return ui.lib;
    }
    function vLib() {
      if (!ui.lib) { view.innerHTML = `<div class="t-card">Loading the exercise library…</div>`; loadLib().then(() => ui.tab === "lib" && render()); return; }
      const bps = [...new Set(ui.lib.map((x) => x.bp))].sort(), eqs = [...new Set(ui.lib.map((x) => x.eq))].sort();
      const q = ui.libQ.trim().toLowerCase();
      const hits = ui.lib.filter((x) => (!ui.libBp || x.bp === ui.libBp) && (!ui.libEq || x.eq === ui.libEq) && (!q || x.n.includes(q) || x.t.includes(q)));
      view.innerHTML = `<div class="t-lib">
        <div class="t-libbar"><input id="t-q" type="search" placeholder="Search ${ui.lib.length.toLocaleString()} exercises" value="${esc(ui.libQ)}" aria-label="Search exercises">
          <select id="t-eq" aria-label="Equipment"><option value="">Any equipment</option>${eqs.map((e) => `<option${e === ui.libEq ? " selected" : ""}>${esc(e)}</option>`).join("")}</select></div>
        <div class="t-chips small" role="group" aria-label="Body part"><button class="t-chip${!ui.libBp ? " on" : ""}" data-bp="">All</button>${bps.map((b) => `<button class="t-chip${b === ui.libBp ? " on" : ""}" data-bp="${esc(b)}">${esc(b)}</button>`).join("")}</div>
        <p class="t-mut">${hits.length.toLocaleString()} found. Tap one for its steps.</p>
        <div class="t-libgrid">${hits.slice(0, ui.libN).map((x) => `<button class="t-libitem" data-lib="${x.id}"><b>${esc(cap(x.n))}</b><small>${esc(x.t)} · ${esc(x.eq)}</small></button>`).join("")}</div>
        ${hits.length > ui.libN ? `<button class="t-ghost t-more" data-act="more">Show more</button>` : ""}
        <p class="t-mut t-credit">Exercise text from openGym's catalogue (ExerciseDB entries, MIT licence).</p></div>`;
    }
    const cap = (s) => s.charAt(0).toUpperCase() + s.slice(1);
    const MAPMU = { pectorals: "chest", delts: "shoulders", biceps: "biceps", triceps: "triceps", forearms: "forearms", abs: "abs", obliques: "obliques", quads: "quads", glutes: "glutes", hamstrings: "hamstrings", calves: "calves", lats: "upperback", traps: "upperback", "upper back": "upperback", spine: "lowback", "lower back": "lowback", abductors: "glutes", adductors: "quads", shoulders: "shoulders", chest: "chest", "rear deltoids": "shoulders", "rotator cuff": "shoulders" };
    function showLib(id) {
      const x = (ui.lib || []).find((e) => e.id === id); if (!x) return;
      const mu = [x.t, ...x.s].map((m) => MAPMU[m]).filter(Boolean);
      openDlg(`<div class="t-dlgh"><h2>${esc(cap(x.n))}</h2><button class="t-ghost" data-act="close">Close</button></div>
        <p class="t-mut">${esc(x.t)}${x.s.length ? " · also " + esc(x.s.join(", ")) : ""} · ${esc(x.eq)}</p>${bodyMap(mu, "small")}
        <ol class="t-steps">${x.i.map((s) => `<li>${esc(s)}</li>`).join("")}</ol>
        <p class="t-mut t-credit">From openGym's catalogue (ExerciseDB text, MIT licence).</p>`);
    }
    function showMove(k) {
      const m = M[k]; if (!m) return;
      openDlg(`<div class="t-dlgh"><h2>${esc(m.n)}</h2><button class="t-ghost" data-act="close">Close</button></div>${bodyMap(m.mu || [], "small")}
        <h3 class="t-do">Do this</h3><ul class="t-steps">${m.cue.map((c) => `<li>${esc(c)}</li>`).join("")}</ul>
        <h3 class="t-dont">Not this: ${esc(m.bad)}</h3><p>${esc(m.fix)}</p>
        ${m.lib ? `<button class="t-ghost" data-lib="${m.lib}">Full steps from the library</button>` : ""}`);
    }
    function openDlg(html) { const dl = $("#t-ex"); dl.innerHTML = html; if (!dl.open) dl.showModal(); }

    // ----- progress -----
    function heat(act, weeks = 12) {
      const end = pd(T), start = addD(end, -(weeks * 7 - 1) - ((end.getDay() + 6) % 7 === 6 ? 0 : 0));
      const cells = [];
      for (let i = 0; i < weeks * 7; i++) { const id = dk(addD(start, i)); const a = act(id); cells.push(`<i class="h-${a || "z"}${id === T ? " today" : ""}" title="${fmtD(id)}: ${a === "full" ? "session" : a === "floor" ? "floor day" : a === "part" ? "partial" : a === "rest" ? "rest" : "nothing"}"></i>`); }
      return `<div class="t-heat">${cells.join("")}</div>`;
    }
    function weekCount(act) { let n = 0; for (let i = 0; i < 7; i++) { const a = act(dk(addD(pd(T), -i))); if (a && a !== "rest") n++; } return n; }
    function vProgress() {
      const me = (id) => active(id), p = G.partner ? G.partnerData() : null, pa = (id) => partnerAct(p && p.days, id);
      const body = P.body ? (() => {
        const ids = Object.keys(st.body).filter((k) => st.body[k] && st.body[k].sh).sort().reverse();
        const last = ids[0] ? st.body[ids[0]] : null, r = last ? (num(last.sh) / num(last.wa)) : 0;
        return `<section class="t-card"><div class="t-lh"><h2>The 1.618 ratio</h2><span class="t-mut">shoulders ÷ waist</span></div>
          <div class="t-big">${r ? r.toFixed(3) : "–"}</div><div class="t-gauge"><i style="left:${r ? Math.max(0, Math.min(100, (r - 1.3) / 0.35 * 100)) : 0}%;${r ? "" : "display:none"}"></i></div>
          <div class="t-gl"><span>1.30 soft</span><span>1.40 fit</span><span>1.50 athletic</span><span>1.60 Greek</span></div>
          <form class="t-form2" id="t-bodyf"><label>Shoulders cm<input id="t-sh" type="number" inputmode="decimal" min="60" max="180" step="0.5"></label><label>Waist at navel cm<input id="t-wa" type="number" inputmode="decimal" min="50" max="150" step="0.5"></label><button class="t-go" type="submit">Save today</button></form>
          <ul class="t-mini">${ids.slice(0, 6).map((k) => `<li><span>${fmtD(k)}</span><span>${st.body[k].sh} / ${st.body[k].wa} cm</span><b>${(num(st.body[k].sh) / num(st.body[k].wa)).toFixed(3)}</b></li>`).join("")}</ul></section>`;
      })() : "";
      const pu = P.warmup ? (() => {
        const rows = Object.keys(st.days).sort().reverse().map((k) => [k, Math.max(0, ...((st.days[k].wu && st.days[k].wu.pu) || []).map(num))]).filter(([, v]) => v > 0).slice(0, 10);
        return `<section class="t-card"><div class="t-lh"><h2>Push-up warm-up</h2><span class="t-mut">best ${rows.length ? Math.max(...rows.map((r) => r[1])) : "–"}</span></div>
          <ul class="t-bars">${rows.map(([k, v]) => `<li><span>${fmtD(k, { day: "numeric", month: "short" })}</span><i style="width:${Math.min(100, v / 20 * 100)}%"></i><b>${v}</b></li>`).join("") || `<li class="t-mut">Log your warm-up push-ups to see them here.</li>`}</ul></section>`;
      })() : "";
      const runs = Object.keys(st.days).filter((k) => st.days[k].run && num(st.days[k].run.min) > 0).sort().reverse();
      const runCard = P.runs ? `<section class="t-card"><div class="t-lh"><h2>Running</h2><span class="t-mut">${runs.reduce((a, k) => a + num(st.days[k].run.km), 0).toFixed(1)} km total</span></div>
        <ul class="t-mini">${runs.slice(0, 8).map((k) => `<li><span>${fmtD(k)}</span><span>${num(st.days[k].run.min)} min</span><b>${num(st.days[k].run.km) ? num(st.days[k].run.km) + " km" : ""}</b></li>`).join("") || `<li class="t-mut">No runs logged yet.</li>`}</ul></section>` : "";
      view.innerHTML = `<div class="t-pgrid">
        <section class="t-card t-wide"><div class="t-lh"><h2>Last 12 weeks</h2><span class="t-mut">oldest left, today ringed</span></div>
          <div class="t-heatrow"><span class="t-who">${esc(G.me.name)}</span>${heat(me)}</div>
          ${G.partner ? `<div class="t-heatrow"><span class="t-who">${esc(G.partner.name)}</span>${p ? heat(pa) : `<span class="t-mut">${G.syncOn() ? "Hasn't synced yet." : "Turn on sync to see this."}</span>`}</div>` : ""}
          <div class="t-legend"><span><i class="h-full"></i>Session</span>${P.floor ? `<span><i class="h-floor"></i>Floor day</span>` : ""}<span><i class="h-part"></i>Partial</span><span><i class="h-rest"></i>Rest</span><span><i class="h-z"></i>Nothing</span></div>
          <div class="t-kpis"><div><b>${weekCount(me)}</b><small>${esc(G.me.name)}: sessions, last 7 days</small></div><div><b>${streak(st.days, me)}</b><small>${esc(G.me.name)}: day streak</small></div>
          ${G.partner && p ? `<div><b>${weekCount(pa)}</b><small>${esc(G.partner.name)}: sessions, last 7 days</small></div><div><b>${streak(p.days, pa)}</b><small>${esc(G.partner.name)}: day streak</small></div>` : ""}</div>
          ${G.partner ? `<p class="t-mut">You both see only which days were trained and the session's name. Sets, weights and measurements stay private.</p>` : ""}</section>
        ${pu}${body}${runCard}</div>`;
    }

    // ----- plan -----
    function vPlan() {
      view.innerHTML = `<div class="t-plan">
        <section class="t-card t-wide"><h2>Sessions</h2><div class="t-sesgrid">${Object.entries(P.S).filter(([k]) => k !== "REST").map(([k, s]) => `<div class="t-ses"><div class="t-lh"><h3>${k} · ${esc(s.n)}</h3><span class="t-mut">${esc(s.w)}</span></div>${bodyMap(musOf(s.it), "small")}
          <ul>${s.it.map((it) => `<li><button class="t-lnk" data-info="${it.k}">${esc(M[it.k].n)}</button> <span class="t-mut">${esc(tgt(it))}</span></li>`).join("")}</ul></div>`).join("")}</div></section>
        ${P.notes.map(([h, b]) => `<section class="t-card"><h2>${esc(h)}</h2>${b}</section>`).join("")}</div>`;
    }

    // ----- render -----
    function render() {
      T = dk(new Date());
      if (!ui.ses) { const d = day(); ui.ses = d && d.s && P.S[d.s] ? d.s : suggest(); }
      $("#t-date").textContent = new Date().toLocaleDateString(undefined, { weekday: "long", day: "numeric", month: "long" });
      $("#t-streak").textContent = streak(st.days, active);
      root.querySelectorAll("[data-tab]").forEach((b) => b.setAttribute("aria-current", b.dataset.tab === ui.tab ? "page" : "false"));
      ({ today: vToday, lib: vLib, progress: vProgress, plan: vPlan })[ui.tab]();
      const s = G.status(); msg(s.text, s.warn);
    }

    // ----- rest timer -----
    function startRest() {
      clearInterval(ui.restT); let left = P.rest; const el = $("#t-rest");
      const tick = () => { el.hidden = false; el.textContent = left > 0 ? `Rest ${left}s · tap to skip` : "Go: next set"; if (left-- <= -3) { clearInterval(ui.restT); el.hidden = true; } };
      tick(); ui.restT = setInterval(tick, 1000);
    }
    $("#t-rest").addEventListener("click", () => { clearInterval(ui.restT); $("#t-rest").hidden = true; });

    // ----- events -----
    root.addEventListener("click", (e) => {
      const b = e.target.closest("button"); if (!b) return;
      if (b.dataset.tab) { ui.tab = b.dataset.tab; render(); window.scrollTo(0, 0); return; }
      if (b.dataset.ses) { ui.ses = b.dataset.ses; const d = day(); if (d && !active(T)) { d.s = ui.ses; d.name = P.S[ui.ses].n; } render(); return; }
      if (b.dataset.info) { showMove(b.dataset.info); return; }
      if (b.dataset.lib) { loadLib().then(() => showLib(b.dataset.lib)); return; }
      if (b.dataset.bp !== undefined) { ui.libBp = b.dataset.bp; ui.libN = 40; render(); return; }
      if (b.dataset.meal) { const d = ensure(); d.meals[b.dataset.meal] = d.meals[b.dataset.meal] ? 0 : 1; save(); render(); return; }
      if (b.dataset.steps) { const d = ensure(); d.steps = Math.max(0, num(d.steps) + num(b.dataset.steps)); save(); render(); return; }
      if (b.dataset.logi !== undefined) {
        const i = +b.dataset.logi, it = items(ui.ses)[i], d = ensure(), k = skey(ui.ses, it, i);
        const arr = setsOf(d, ui.ses, it, i), j = arr.findIndex((v) => v == null || v === "");
        if (j < 0) return;
        arr[j] = plan(it)[j]; d.sets[k] = arr; save(); render(); startRest(); return;
      }
      const act = b.dataset.act;
      if (act === "settings") return G.openSettings();
      if (act === "close") return $("#t-ex").close();
      if (act === "more") { ui.libN += 60; render(); return; }
      if (act === "hab") { const d = ensure(); d.hab = d.hab ? 0 : 1; save(); render(); return; }
      if (act === "done" || act === "floor" || act === "rest") { const d = ensure(); d.status = { done: "done", floor: "floor", rest: "rest" }[act]; save(); render(); return; }
      if (act === "clear") { const d = ensure(); d.status = null; delete d.done; delete d.floor; delete d.rest; save(); render(); }
    });
    root.addEventListener("change", (e) => {
      const t = e.target;
      if (t.id === "t-eq") { ui.libEq = t.value; ui.libN = 40; render(); return; }
      if (t.id === "t-steps") { const d = ensure(); d.steps = Math.max(0, num(t.value)); save(); render(); return; }
      if (t.dataset.i !== undefined) { const i = +t.dataset.i, it = items(ui.ses)[i], d = ensure(), arr = setsOf(d, ui.ses, it, i); arr[+t.dataset.j] = t.value === "" ? null : num(t.value); d.sets[skey(ui.ses, it, i)] = arr; save(); render(); if (t.value !== "") startRest(); return; }
      if (t.dataset.wu) { const d = ensure(); d.wu[t.dataset.wu] = d.wu[t.dataset.wu] || []; d.wu[t.dataset.wu][+t.dataset.j] = t.value === "" ? null : Math.min(P.warmup.cap, num(t.value)); save(); return; }
      if (t.dataset.run) { const d = ensure(); d.run = d.run || {}; d.run[t.dataset.run] = t.value === "" ? null : num(t.value); save(); }
    });
    root.addEventListener("input", (e) => { if (e.target.id === "t-q") { ui.libQ = e.target.value; ui.libN = 40; const pos = e.target.selectionStart; render(); const q = root.querySelector("#t-q"); q.focus(); q.setSelectionRange(pos, pos); } });
    root.addEventListener("submit", (e) => {
      if (e.target.id !== "t-bodyf") return; e.preventDefault();
      const sh = num($("#t-sh").value), wa = num($("#t-wa").value); if (!sh || !wa) return;
      st.body[T] = { sh, wa, ts: Date.now() }; G.save(st); render();
    });
    $("#t-ex").addEventListener("click", (e) => { if (e.target.id === "t-ex") e.target.close(); });   // tap outside the panel

    G.onStatus = (text, warn) => msg(text, warn);
    G.onData = (o) => { st.days = o.days || {}; st.body = o.body || {}; st.plan = o.plan || null; render(); };
    G.onPartner = () => { if (ui.tab === "today" || ui.tab === "progress") render(); };
    render();
  }

  window.GymTracker = { mount };
})();
