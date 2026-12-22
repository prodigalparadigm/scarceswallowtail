/* The Mon Frere film's scene list. Ten captions are the ones Kathleen ruled on
   for the first film, letter for letter. The two beats added in December 2026,
   "Who they are" and "How he knows", are whole sentences taken verbatim from
   the book's own passages. Straight quotation marks are set as curly ones on
   screen; no word is changed. api/qa/harness.mjs holds this file to that.
   cam: where the picture is looking, [across %, down %, zoom], at the start
   of the scene and at the end of it. */
window.BEATS = [
  { kind: "title", heading: ["Mon Frere Medical School", "and Teaching Hospital"],
    body: "An example. This is a real project in its first draft, told by the person who is building it. The people in it are composites.", dur: 6000 },
  { id: "student", label: "The student", marks: ["composite"], cam: [[40, 52, 1.07], [60, 58, 1.09]],
    alt: "From behind, a young woman with a rescue bag stands in a village street at dusk. Lamps come on in every house but one, whose sign bracket is empty.",
    lines: ["She grew up in a small town in the Hudson Valley and rode with the rescue squad through college.", "She wants to be the family doctor her town lost when the last one retired."] },
  { id: "arithmetic", label: "The arithmetic", marks: ["composite"], cam: [[38, 38, 1.03], [60, 66, 1.11]],
    alt: "By lamplight a student bends over a sheet of figures as long as her desk is deep. Books are stacked all around her.",
    lines: ["In her second year she does the arithmetic: what she will owe, what a primary care doctor earns, how long that takes.", "She chooses a specialty that pays. Her town still has no doctor."] },
  { id: "left", label: "The doctor who left", marks: ["composite"], cam: [[52, 46, 1.0], [67.5, 64, 1.13]],
    alt: "An empty examining room. A white coat hangs alone on a peg rail, and the desk has disappeared under towers of forms with a stethoscope lying in front of them.",
    lines: ["He loved his field and left it,", "because the fight to get paid for the work had crowded out the work."] },
  { id: "patient", label: "The patient", marks: ["composite"], cam: [[62, 46, 1.08], [34, 54, 1.08]],
    alt: "First light in a kitchen. A heavy-set man in a work jacket has fallen asleep at the table on his folded arms, beside an empty plate, a mug of coffee and his packed bag.",
    lines: ["Jack is in his fifties and works with his hands.", "He has been tired for fifteen years and thinks that is just what work is."] },
  { id: "neighbors", label: "The neighbors", marks: [], cam: [[48, 42, 1.12], [50, 50, 1.0]],
    alt: "A river valley seen from the air. Four hospitals stand far out at its corners, and a long winding road runs from each to one new building in the middle.",
    lines: ["There are hospitals within reach, and \"they are all a trek.\"", "\"We will partner nearby for stroke care and ICU.\""] },
  { id: "door", label: "The door", marks: ["composite", "imagining"], cam: [[50, 50, 1.0], [50, 55, 1.08]],
    alt: "Seen from inside: a heavy-set man has stopped in a sunlit doorway with his cap in his hands, looking away, and a woman crosses the floor to him with her hand held out.",
    lines: ["\"It’s always a health crisis or a personal crisis. Something horrible has happened.\"", "He walks in, and thinks about walking back out, and then someone greets him, and is kind."] },
  { id: "window", label: "The window", marks: ["composite", "imagining"], cam: [[50, 74, 1.12], [50, 50, 1.0]],
    alt: "A great window full of trees and sun. In front of it a heavy-set man and a woman sit across a small table from each other over coffee.",
    lines: ["They start with a cup of coffee by the big window,", "\"and the sun and the warmth and the coffee brings back a bit of hope.\""] },
  { id: "team", label: "The teaching team", marks: ["composite", "imagining"], cam: [[50, 55, 1.02], [50, 58, 1.06]],
    alt: "A heavy-set man and an older doctor in a white coat sit across a round rug at the same height. The younger doctor has the chair beside him, and two students complete the circle.",
    lines: ["\"Hi, I’m Dr. Perkins, and this is Dr. Guest, our resident, and these are two of our medical students.\"", "\"We are here to take you into our practice.\""] },
  { id: "whotheyare", label: "Who they are", marks: ["composite", "imagining"], cam: [[50, 50, 1.0], [48.5, 32, 1.1]],
    alt: "Two doctors in white coats, an older man and a younger woman, walk away down a sunlit corridor, turned toward each other in talk. Every peg on the coat rail is empty.",
    lines: ["Dr. Perkins is the doctor who left.", "Dr. Guest is the student. This time the arithmetic came out differently, because choosing primary care cost her nothing."] },
  { id: "place", label: "The place", marks: ["imagining"], cam: [[50, 60, 1.0], [50, 60, 1.025]],
    alt: "Dusk in a wide valley. A medical school and a teaching hospital stand side by side among trees and a path leads up to them. Their windows are dark, and come alight one by one.",
    lines: ["A medical school and a teaching hospital,", "where choosing primary care costs the student nothing."], dur: 9000 },
  { id: "tenyears", label: "Ten years on", marks: ["composite", "imagining"], cam: [[34, 66, 1.1], [62, 36, 1.1]],
    alt: "Autumn, high above the river. The same man, lighter and upright, walks uphill along the ridge.",
    lines: ["Jack is \"still working and he’s been promoted twice.\"", "\"Dr. Guest spends an hour with him, every 6 mos, and he considers her a friend.\""] },
  { id: "howheknows", label: "How he knows", marks: ["composite", "imagining"], cam: [[50, 50, 1.0], [50, 70, 1.09]],
    alt: "The same great window ten years on. The same man, lighter, tells a story with one hand in the air; the doctor sits across from him, her white coat hung over her chair.",
    lines: ["He’s a walking advertisement for this hospital.", "His family and coworkers noticed the change before he did and asked what he was doing differently."] },
  { kind: "close", q: ["Before you ask people for money,", "you have to have the complete story."],
    body: "The people in this story are composites, and the finished place is an imagining.", sign: "Mon Frere Medical School and Teaching Hospital", dur: 6500 }
];
