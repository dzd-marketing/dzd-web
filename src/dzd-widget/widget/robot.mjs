// Original vector redraw of a friendly floating robot.
const C = { blue:"#3478ff", rim:"#2866ef", light:"#75a5ff", dark:"#26343a", ink:"#10262f", white:"#ffffff" };

function fingers() {
  return `<g fill="none" stroke="${C.ink}" stroke-width="5" stroke-linecap="round">
    <path d="M-5 -3 L-13 -15 M-2 -5 L-7 -23 M2 -6 L1 -26 M6 -4 L10 -22 M9 0 L17 -13"/>
  </g><path fill="${C.ink}" d="M-9 -5 Q-7 -12 0 -12 Q9 -12 12 -3 L10 5 Q5 12 -4 8 Q-10 5 -9 -5Z"/>`;
}

// Short, eased closure with a brief hold and a slightly slower reopening.
function eyeOpen(t) {
  const smooth = x => x * x * (3 - 2 * x);
  const closeStart = .435, closedStart = .47, closedEnd = .485, openEnd = .55;
  if (t < closeStart || t > openEnd) return 1;
  if (t < closedStart) return 1 - smooth((t - closeStart) / (closedStart - closeStart));
  if (t <= closedEnd) return 0;
  return smooth((t - closedEnd) / (openEnd - closedEnd));
}

function eye(cx, cy, open) {
  const visibility = Math.min(1, Math.max(0, (open - .06) / .18));
  return `<g transform="translate(${cx} ${cy})">
    <g data-robot-eye-open="" transform="scale(1 ${Math.max(.025, open).toFixed(4)})" opacity="${visibility.toFixed(4)}">
      <circle r="20" fill="${C.blue}"/>
      <circle r="15.5" fill="${C.white}"/>
      <circle r="9.8" fill="${C.ink}"/>
    </g>
    <path data-robot-lid="" d="M-16 0 Q0 7 16 0" fill="none" stroke="${C.light}" stroke-width="3.5"
      stroke-linecap="round" opacity="${(1 - visibility).toFixed(4)}"/>
  </g>`;
}

export function renderRobot(t = 0) {
  const phase = t * Math.PI * 2;
  const bob = -15 * Math.sin(phase);
  const wave = 17 * Math.sin(phase * 3 - .5);
  const sway = 5 * Math.sin(phase + .7);
  const bubble = 1.4 * Math.sin(phase * 2);
  const open = eyeOpen(t);
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 460 410" role="img" aria-label="Blue robot floating and waving hello">
  <g data-robot-bob="" transform="translate(0 ${bob.toFixed(3)})">
    <!-- Back of head, ears and antennae -->
    <g fill="${C.dark}">
      <path d="M107 109 Q92 109 89 127 L88 143 Q90 157 107 158 L116 148 L116 117Z"/>
      <path d="M287 110 Q302 110 306 128 L307 143 Q305 157 289 158 L280 146 L280 120Z"/>
    </g>
    <g fill="none" stroke="${C.ink}" stroke-width="4" stroke-linecap="round">
      <path d="M106 123 Q105 94 110 63"/><path d="M291 122 Q297 93 290 69"/>
    </g>
    <g stroke="${C.blue}" stroke-width="2.5" stroke-dasharray="3 3" fill="none">
      <path d="M106 116 Q105 94 110 68"/><path d="M292 114 Q296 94 291 74"/>
    </g>
    <g fill="${C.ink}"><circle cx="110" cy="62" r="5.2"/><circle cx="290" cy="69" r="5.2"/></g>
    <!-- Helmet and visor -->
    <path fill="${C.blue}" d="M106 118 C106 76 145 40 194 40 C243 38 284 67 290 110 C299 158 269 188 215 192 L178 192 C134 187 106 160 106 118Z"/>
    <path fill="${C.light}" d="M178 41 Q199 37 217 42 Q222 47 219 53 Q215 57 187 56 Q178 55 178 41Z"/>
    <path fill="#6ea0ff" d="M237 56 Q249 57 262 69 Q268 76 264 79 Q258 81 250 73 Q238 67 237 61Z"/>
    <path fill="${C.dark}" d="M136 116 C139 83 161 66 195 66 C227 65 253 77 265 102 C274 121 276 148 260 162 C249 173 227 176 198 176 C169 176 151 170 141 158 Q132 145 136 116Z"/>
    <g>
      ${eye(169, 113, open)}
      ${eye(241, 114, open)}
      <path d="M184 140 Q200 143 216 140 Q212 156 200 156 Q189 156 184 140Z" fill="${C.white}"/>
    </g>
    <path d="M188 164 H209 V197 Q198 203 188 197Z" fill="${C.rim}"/>
    <path d="M187 194 Q198 197 210 193 L210 205 L187 205Z" fill="${C.dark}"/>
    <!-- Left arm -->
    <g data-robot-left="" transform="rotate(${sway.toFixed(3)} 102 240)">
      <path d="M104 231 Q83 238 64 259 L71 272 Q87 257 110 251Z" fill="${C.dark}"/>
      <g fill="none" stroke="${C.blue}" stroke-width="6">
        <path d="M92 237 L99 253 M81 244 L89 260 M70 254 L77 269"/>
      </g>
      <path d="M61 266 Q66 261 74 267 L76 274 L66 303 Q60 310 48 305 Q46 292 52 278Z" fill="${C.blue}"/>
      <g transform="translate(54 316) rotate(180) scale(.95)">${fingers()}</g>
    </g>
    <!-- Right arm and waving hand -->
    <g>
      <path d="M280 230 Q295 244 320 240 L326 253 Q300 262 282 252Z" fill="${C.dark}"/>
      <g fill="none" stroke="${C.blue}" stroke-width="6">
        <path d="M295 238 L291 256 M306 241 L303 258 M318 241 L316 255"/>
      </g>
      <g data-robot-wave="" transform="rotate(${wave.toFixed(3)} 319 249)">
        <path d="M315 242 Q331 230 342 215 Q347 209 355 215 L362 222 Q353 241 332 254 Q322 260 315 252Z" fill="${C.blue}"/>
        <g transform="translate(359 210) rotate(29)">${fingers()}</g>
      </g>
    </g>
    <!-- Hovering body -->
    <path fill="${C.dark}" d="M112 264 Q122 304 146 343 Q165 370 197 371 Q229 370 246 343 Q270 304 281 264Z"/>
    <path fill="${C.blue}" d="M101 230 Q103 211 122 207 Q149 202 184 204 L209 204 Q247 202 272 207 Q291 210 295 230 Q298 245 288 257 L276 287 H220 V254 H171 V287 H119 L107 259 Q98 249 101 230Z"/>
    <path fill="${C.blue}" d="M102 222 Q91 224 90 239 Q89 256 103 260 L111 258 Q98 241 109 221Z"/>
    <path fill="${C.blue}" d="M289 221 Q302 223 303 238 Q306 253 293 259 L283 258 Q296 242 285 221Z"/>
    <path d="M106 220 Q96 240 110 259 M287 220 Q300 239 287 259" stroke="${C.dark}" stroke-width="3" fill="none"/>
    <path d="M119 287 H171 V254 H220 V287 H276" stroke="#dce8ff" stroke-width="2.8" fill="none"/>
    <path d="M174 258 H217 V302 H174Z" fill="${C.blue}" stroke="#1652d4" stroke-width="2"/>
    <path d="M239 215 Q247 212 259 218 Q269 224 270 229 Q267 233 259 228 Q249 222 242 221 Q237 219 239 215Z" fill="#e2edff"/>
  </g>
  <g data-robot-bubble="" transform="translate(0 ${(bob * .75 + bubble).toFixed(3)})">
    <path d="M336 91 H411 Q421 91 421 101 V151 Q421 161 411 161 H361 L346 173 V161 H336 Q325 161 325 151 V101 Q325 91 336 91Z" fill="${C.dark}"/>
    <text x="373" y="136" text-anchor="middle" font-family="Arial, Helvetica, sans-serif" font-size="27" font-weight="700" fill="#fff">Hello</text>
  </g>
  </svg>`;
}
