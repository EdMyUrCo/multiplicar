const timesTable = document.getElementById('timesTable');
for (let i = 1; i <= 12; i++) {
  const o = document.createElement('option');
  o.value = i;
  o.textContent = i;
  timesTable.appendChild(o);
}

const difficulty = document.getElementById('difficulty');
const mode = document.getElementById('mode');
const timeLimitInput = document.getElementById('timeLimit');
const startBtn = document.getElementById('startBtn');
const answersDiv = document.getElementById('answers');
const questionDiv = document.getElementById('question');
const feedback = document.getElementById('feedback');
const hint = document.getElementById('hint');
const showSolution = document.getElementById('showSolution');
const nextBtn = document.getElementById('nextBtn');
const scoreEl = document.getElementById('score');
const askedEl = document.getElementById('asked');
const correctEl = document.getElementById('correct');
const wrongEl = document.getElementById('wrong');
const progressBar = document.getElementById('progressBar');
const helpMode = document.getElementById('helpMode');
const resetBtn = document.getElementById('resetBtn');
const shareBtn = document.getElementById('shareBtn');

let state = {};
let timerId = null;

function resetState() {
  state = {
    score: 0,
    asked: 0,
    correct: 0,
    wrong: 0,
    current: null,
    questionCount: (mode.value === 'quiz' ? 10 : Infinity),
    running: false
  };
  updateScoreboard();
  clearQuestion();
}

function updateScoreboard() {
  scoreEl.textContent = state.score;
  askedEl.textContent = state.asked;
  correctEl.textContent = state.correct;
  wrongEl.textContent = state.wrong;
  const pct = state.questionCount === Infinity
    ? (state.asked ? Math.round((state.correct / state.asked) * 100) : 0)
    : Math.round((state.asked / state.questionCount) * 100);
  progressBar.style.width = pct + '%';
}

function pickOperands() {
  let base = parseInt(timesTable.value);
  const diff = difficulty.value;
  let max = diff === 'easy' ? 5 : diff === 'medium' ? 10 : 12;
  let a, b;
  if (base === 0) {
    a = Math.floor(Math.random() * (max + 1));
    b = Math.floor(Math.random() * (max + 1));
  } else {
    a = base;
    b = Math.floor(Math.random() * (max + 1));
  }
  return [a, b];
}

function makeOptions(correct) {
  const opts = new Set();
  opts.add(correct);
  while (opts.size < 4) {
    const noise = Math.floor((Math.random() * 12) - 6) + Math.floor(Math.random() * 3);
    const val = Math.max(0, correct + noise);
    opts.add(val);
  }
  const arr = Array.from(opts);
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

function clearQuestion() {
  questionDiv.textContent = '—';
  answersDiv.innerHTML = '';
  feedback.textContent = '';
  hint.textContent = 'Selecciona opciones y presiona Iniciar.';
}

function start() {
  resetState();
  state.running = true;
  nextQuestion();
}

function endIfQuizDone() {
  if (state.questionCount !== Infinity && state.asked >= state.questionCount) {
    feedback.textContent = `Quiz terminado. Aciertos: ${state.correct} de ${state.asked}. Puntaje: ${state.score}`;
    state.running = false;
    clearTimeout(timerId);
  }
}

function nextQuestion() {
  clearTimeout(timerId);
  if (!state.running) return;
  endIfQuizDone();
  if (!state.running) return;
  const [a, b] = pickOperands();
  const correct = a * b;
  state.current = { a, b, correct, answered: false };
  state.asked++;
  questionDiv.textContent = `${a} × ${b} = ?`;
  feedback.textContent = '';
  hint.textContent = helpMode.value === 'hint'
    ? `Piensa: ${a} grupos de ${b}`
    : helpMode.value === 'step'
      ? `Descomponer: (${a}×${Math.floor(b / 2)}) + (${a}×${b - Math.floor(b / 2)})`
      : '';

  const options = makeOptions(correct);
  answersDiv.innerHTML = '';
  options.forEach(opt => {
    const btn = document.createElement('button');
    btn.textContent = opt;
    btn.onclick = () => answer(opt);
    answersDiv.appendChild(btn);
  });

  updateScoreboard();

  const tl = parseInt(timeLimitInput.value) || 0;
  if (tl > 0) {
    let t = tl;
    hint.textContent += ` — Tiempo: ${t}s`;
    timerId = setInterval(() => {
      t--;
      if (t <= 0) {
        clearInterval(timerId);
        timerId = null;
        autoFail();
      } else {
        hint.textContent = (helpMode.value === 'hint'
          ? `Piensa: ${a} grupos de ${b}`
          : helpMode.value === 'step'
            ? `Descomponer: (${a}×${Math.floor(b / 2)}) + (${a}×${b - Math.floor(b / 2)})`
            : '') + ` — Tiempo: ${t}s`;
      }
    }, 1000);
  }
}

function answer(value) {
  if (!state.running || state.current.answered) return;
  state.current.answered = true;
  clearInterval(timerId);
  timerId = null;
  const isRight = value === state.current.correct;
  if (isRight) {
    feedback.textContent = '¡Correcto! ✅';
    feedback.style.color = 'var(--good)';
    state.score += 10;
    state.correct++;
  } else {
    feedback.textContent = `Incorrecto — la respuesta correcta es ${state.current.correct}`;
    feedback.style.color = 'var(--bad)';
    state.score -= 3;
    state.wrong++;
  }
  updateScoreboard();
  endIfQuizDone();
}

function autoFail() {
  if (!state.running || !state.current || state.current.answered) return;
  state.current.answered = true;
  feedback.textContent = `Tiempo terminado — la respuesta era ${state.current.correct}`;
  feedback.style.color = 'var(--bad)';
  state.score -= 2;
  state.wrong++;
  updateScoreboard();
  endIfQuizDone();
}

startBtn.addEventListener('click', start);
nextBtn.addEventListener('click', () => { state.running ? nextQuestion() : start(); });
showSolution.addEventListener('click', () => {
  if (state.current) {
    feedback.textContent = `Solución: ${state.current.correct}`;
    feedback.style.color = 'var(--muted)';
    state.current.answered = true;
    state.wrong++;
    updateScoreboard();
  }
});
resetBtn.addEventListener('click', () => {
  resetState();
  state.running = false;
  clearTimeout(timerId);
  timerId = null;
});
shareBtn.addEventListener('click', () => {
  const txt = `Mi resultado: ${state.correct} aciertos, ${state.wrong} errores, puntaje ${state.score}`;
  if (navigator.share) {
    navigator.share({ title: 'Resultado Multiplica y Juega', text: txt }).catch(() => alert(txt));
  } else {
    navigator.clipboard.writeText(txt).then(() => alert('Resultado copiado al portapapeles'));
  }
});

resetState();

window.addEventListener('keydown', (e) => {
  if (!state.running) return;
  const num = parseInt(e.key);
  if (num >= 1 && num <= 4) {
    const btn = answersDiv.children[num - 1];
    if (btn) btn.click();
  }
});
