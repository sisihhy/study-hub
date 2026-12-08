(() => {
  const root = document.createElement('section');
  root.id = 'typing-game';
  root.innerHTML = `<h2>실습코드 타이핑 도전</h2>
  <p>동작 목표와 단계별 힌트를 보고 <b>핵심 동작 또는 전체 스케치</b>를 직접 작성해 보세요. 정답은 처음에는 숨겨져 있으며, ‘정답 코드 보기’를 눌렀을 때만 표시됩니다.</p>
  <p class="meta">기준 발췌와 일치하는 답안, LED 밝기 문제의 지원되는 switch 전체 코드를 확인합니다. 그 외 다른 구현은 오답 대신 ‘추가 검토 필요’로 표시합니다. 이 웹 버전은 브라우저에서 기본 채점을 제공합니다. 실제 컴파일·회로 실행을 대신하지는 않습니다.</p>
  <label for="typing-level">도전할 실습</label> <select id="typing-level"></select>
  <p id="typing-source" class="src"></p><p id="typing-goal"></p>
  <div class="tools"><button id="typing-hint">힌트 하나 보기</button><button id="typing-check">답안 제출 (Ctrl/⌘ + Enter)</button><button id="typing-ai" hidden>무료 AI 평가</button><button id="typing-show-answer">정답 코드 보기</button><button id="typing-next">다음 실습</button><button id="typing-reset">현재 입력 지우기</button></div>
  <div class="typing-grid"><div id="typing-reference"><h3>단계별 힌트</h3><p>막히면 힌트를 하나씩 열어 보세요.</p><ol id="typing-hints" aria-live="polite"></ol></div>
  <div><label for="typing-editor"><b>내가 작성하는 코드</b></label><textarea id="typing-editor" spellcheck="false" autocapitalize="off" autocomplete="off" autocorrect="off" aria-describedby="typing-feedback" placeholder="여기에 코드를 직접 입력하세요. Tab으로 들여쓰기할 수 있어요."></textarea></div></div>
  <p id="typing-feedback" role="status" aria-live="polite">실습을 선택하고 시작하세요.</p><p id="typing-progress"></p><p id="typing-ai-status" class="meta">정적 웹 버전 · 기본 채점 및 브라우저 저장 지원 · 로컬 AI 평가 제외</p><div id="typing-ai-result" role="status" aria-live="polite"></div><div id="typing-solution" hidden><h3>기준 정답 · 읽기용 핵심 발췌</h3><p>교수님 원본을 바탕으로 편집한 발췌입니다. 전체 스케치는 아니며, 다른 구현도 가능합니다.</p><pre><code id="typing-solution-code"></code></pre></div>`;
  const levels = [...document.querySelectorAll('#lessons article.lesson')].flatMap(article => [...article.querySelectorAll('pre code')].map((code, i) => ({
    id: article.id + '-' + i,
    title: article.querySelector('h3').textContent + (i ? ` · 발췌 ${i + 1}` : ''),
    source: article.querySelector('.src')?.textContent || '',
    goal: article.querySelector('dd')?.textContent || '',
    code: code.textContent.trim(),
    hints: [
      '먼저 입력을 읽는 부분, 조건을 판단하는 부분, 출력하는 부분의 순서를 생각해 보세요. 핵심 부분만 작성하거나 전체 스케치를 제출해도 됩니다. 발췌에서는 주변 설정이 준비되어 있다고 가정합니다.',
      '핀·설정: ' + (article.querySelectorAll('dd')[1]?.textContent || '실습에서 지정한 핀과 입출력 방향을 확인하세요.'),
      '사용하는 함수: ' + ([...new Set([...code.textContent.replace(/\/\/[^\n]*|\/\*[\s\S]*?\*\//g, '').matchAll(/\b([A-Za-z_]\w*)\s*\(/g)].map(m => m[1]).filter(name => !['if', 'for', 'while', 'switch'].includes(name)))].join(', ') || '조건식과 변수의 갱신 순서를 확인하세요.'),
      '흐름: ' + ([...article.querySelectorAll('dt')].find(dt => dt.textContent.startsWith('⑤'))?.nextElementSibling?.textContent || '동작 목표에 맞춰 조건과 출력 순서를 정리하세요.')
    ]
  })));
  if (!levels.length) return;
  document.querySelector('#practice').before(root);
  const nav = document.createElement('a'); nav.href = '#typing-game'; nav.textContent = '⌨ 실습코드 타이핑 도전'; document.querySelector('aside nav').prepend(nav);
  const $ = id => document.getElementById('typing-' + id);
  let saved = {}; let storageOK = true;
  try { saved = JSON.parse(localStorage.getItem('arduino-typing-v1') || '{}') || {}; if (typeof saved !== 'object' || Array.isArray(saved)) saved = {}; } catch { saved = {}; storageOK = false; }
  let index = 0, hintCount = 0, aiRequest = 0, aiReady = false;
  const state = () => { const key = levels[index].id; if (!saved[key] || typeof saved[key] !== 'object') saved[key] = {}; return saved[key]; };
  function store() { try { localStorage.setItem('arduino-typing-v1', JSON.stringify(saved)); } catch { storageOK = false; } }
  function progress() { $('progress').textContent = `완료 ${levels.filter(l => saved[l.id]?.done).length} / ${levels.length}개 · ` + (storageOK ? '입력과 완료 기록은 이 브라우저에 자동 저장됩니다.' : '브라우저 저장을 사용할 수 없어 이번 화면에서만 기록됩니다.'); }
  levels.forEach((l, i) => { const option = document.createElement('option'); option.value = i; option.textContent = `${i + 1}. ${l.title}`; $('level').append(option); });
  function render() {
    const l = levels[index]; $('level').value = index;
    aiRequest++; $('ai').disabled = false; $('ai').textContent = '무료 AI 평가'; $('ai-result').textContent = '';
    $('source').textContent = l.source + ' · 읽기용 핵심 발췌';
    $('goal').textContent = l.id.startsWith('lesson-27-') ? '동작 목표: 스마트폰의 문자 0~9로 LED 밝기 10단계 제어. 0은 꺼짐, 9는 최대, 중간 단계는 순서대로 증가하면 인정합니다. PWM 핀과 통신 핀은 배선에 맞게 바꿔도 됩니다. 원본의 균등 간격·응답 출력은 정답 코드에서 별도로 확인하세요.' : '동작 목표: ' + l.goal;
    $('solution').hidden = true; $('solution-code').textContent = ''; $('show-answer').textContent = '정답 코드 보기';
    hintCount = 0; $('hints').textContent = ''; $('hint').disabled = false; $('hint').textContent = '힌트 하나 보기 (0/4)';
    $('editor').value = typeof state().draft === 'string' ? state().draft : '';
    $('feedback').textContent = state().done ? '이전에 완료한 실습입니다. 다시 도전할 수 있어요.' : '동작 목표와 힌트를 보고 작성한 뒤 답안을 제출하세요.';
    progress();
  }
  // Preserve literals and token boundaries; discard only whitespace and comments.
  function tokens(code) {
    const pattern = /\/\/[^\n]*|\/\*[\s\S]*?\*\/|"(?:\\[\s\S]|[^"\\])*"|'(?:\\[\s\S]|[^'\\])*'|[A-Za-z_][A-Za-z_0-9]*|(?:\d+(?:\.\d*)?)(?:[A-Za-z_0-9]*)|>>=|<<=|\+\+|--|==|!=|<=|>=|&&|\|\||\+=|-=|\*=|\/=|%=|<<|>>|->|::|[^\s]/g;
    return [...code.matchAll(pattern)].filter(m => !m[0].startsWith('//') && !m[0].startsWith('/*')).map(m => ({ value: m[0], offset: m.index }));
  }
  // Conservative recognition of the taught switch implementation; never execute user JavaScript.
  function gradeLedSwitch(draft) {
    const source = tokens(draft).map(t => t.value).join('');
    const pattern = /^#include<SoftwareSerial\.h>SoftwareSerial([A-Za-z_]\w*)\((\d+),(\d+)\);(?:const)?int([A-Za-z_]\w*)=(\d+);voidsetup\(\)\{([^{}]*)\}voidloop\(\)\{if\(\1\.available\(\)(?:>0)?\)\{char([A-Za-z_]\w*)=\1\.read\(\);switch\(\7\)\{([\s\S]*)\}\}\}$/;
    const m = source.match(pattern);
    if (!m) return null;
    const [, radio, rx, tx, led, pin, setup, command, body] = m;
    const steps = setup.split(';').filter(Boolean);
    const allowed = new Set([`${radio}.begin(9600)`, `pinMode(${led},OUTPUT)`, `analogWrite(${led},0)`]);
    if (!steps.includes(`${radio}.begin(9600)`) || !steps.includes(`pinMode(${led},OUTPUT)`) || steps.some(v => !allowed.has(v) && !/^Serial\.begin\(\d+\)$/.test(v))) return null;
    const cases = [...body.matchAll(/case'([0-9])':analogWrite\(([A-Za-z_]\w*),(\d+)\);break;/g)];
    const remainder = body.replace(/case'([0-9])':analogWrite\(([A-Za-z_]\w*),(\d+)\);break;/g, '');
    if (!/^(?:default:(?:return|break);)?$/.test(remainder) || cases.length !== 10 || new Set(cases.map(c => c[1])).size !== 10 || cases.some(c => c[2] !== led)) return null;
    if (![3, 5, 6, 9, 10, 11].includes(Number(pin))) return 'Uno 기준 LED를 PWM 핀(3, 5, 6, 9, 10, 11)에 연결하고 핀 번호를 수정하세요.';
    if (rx === tx || Number(pin) === Number(rx) || Number(pin) === Number(tx)) return '통신 RX·TX와 LED 핀이 겹치지 않도록 수정하세요.';
    const values = Array.from({length: 10}, (_, i) => Number(cases.find(c => Number(c[1]) === i)[3]));
    if (values[0] !== 0 || values[9] !== 255 || values.some((v, i) => v < 0 || v > 255 || (i > 0 && v <= values[i - 1]))) return '0은 0, 9는 255로 설정하고 중간 밝기는 0~255 범위에서 단계마다 증가하도록 수정하세요.';
    return true;
  }
  function check() {
    const draft = $('editor').value, actual = tokens(draft), expected = tokens(levels[index].code);
    state().draft = draft;
    const exact = actual.length === expected.length && actual.every((t, i) => t.value === expected[i].value);
    const alternative = levels[index].id.startsWith('lesson-27-') ? gradeLedSwitch(draft) : null;
    if (exact || alternative === true) {
      state().done = true;
      $('feedback').textContent = exact ? '🎉 제출 완료! 기준 발췌와 일치합니다.' : '🎉 제출 완료! switch 방식의 10단계 밝기 제어로 인정합니다. 통신 준비·PWM 핀·숫자별 출력값을 확인했습니다. 실제 컴파일·실행 검증은 아닙니다.';
    } else if (!actual.length) {
      $('feedback').textContent = '코드를 입력한 뒤 제출하세요.';
    } else if (typeof alternative === 'string') {
      $('feedback').textContent = '수정할 부분: ' + alternative;
    } else {
      $('feedback').textContent = '제출 완료 · 추가 검토 필요. 기준 발췌와 다르지만, 다른 구현이라는 이유로 오답 처리하지 않습니다. 현재 기본 채점이 이 작성 방식을 판단할 수 없습니다. 정답 코드와 단계별 힌트를 확인해 주세요.';
    }
    store(); progress();
  }
  $('level').addEventListener('change', () => { index = Number($('level').value); render(); });
  $('editor').addEventListener('input', () => { state().draft = $('editor').value; store(); progress(); $('feedback').textContent = '수정 중 · 답안 제출을 눌러 다시 평가하세요.'; });
  $('editor').addEventListener('keydown', e => {
    if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') { e.preventDefault(); check(); }
    if (e.key === 'Tab') { e.preventDefault(); const editor = $('editor'); editor.setRangeText('  ', editor.selectionStart, editor.selectionEnd, 'end'); editor.dispatchEvent(new Event('input')); }
  });
  $('check').addEventListener('click', check);
  $('show-answer').addEventListener('click', () => {
    const show = $('solution').hidden;
    $('solution').hidden = !show;
    $('solution-code').textContent = show ? levels[index].code : '';
    $('show-answer').textContent = show ? '정답 코드 숨기기' : '정답 코드 보기';
  });
  $('hint').addEventListener('click', () => {
    const hints = levels[index].hints;
    if (hintCount >= hints.length) return;
    const item = document.createElement('li'); item.textContent = hints[hintCount++]; $('hints').append(item);
    $('hint').textContent = `힌트 하나 보기 (${hintCount}/${hints.length})`;
    $('hint').disabled = hintCount === hints.length;
  });
  $('next').addEventListener('click', () => { index = (index + 1) % levels.length; render(); });
  $('reset').addEventListener('click', () => { if ($('editor').value && !confirm('현재 실습에 입력한 코드를 지울까요? 완료 기록은 유지됩니다.')) return; state().draft = ''; store(); render(); });
  render();
})();
