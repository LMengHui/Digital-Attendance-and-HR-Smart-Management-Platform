const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const test = require('node:test');
const ts = require('typescript');

const root = path.resolve(__dirname, '..');
const temp = fs.mkdtempSync(path.join(os.tmpdir(), 'attendance-logic-'));

const compile = (sourcePath, outputName, aliases = []) => {
  const source = fs.readFileSync(path.join(root, sourcePath), 'utf8');
  let output = ts.transpileModule(source, {
    compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2020 },
  }).outputText;
  for (const [from, to] of aliases) output = output.replaceAll(`require("${from}")`, `require("${to}")`);
  const outputPath = path.join(temp, outputName);
  fs.writeFileSync(outputPath, output);
  return require(outputPath);
};

const date = compile('src/lib/date.ts', 'date.cjs');
const attendance = compile('src/lib/attendance.ts', 'attendance.cjs', [['@/lib/date', './date.cjs']]);
const anomaly = compile('src/lib/anomaly.ts', 'anomaly.cjs', [
  ['@/lib/date', './date.cjs'],
  ['@/lib/attendance', './attendance.cjs'],
]);

test.after(() => fs.rmSync(temp, { recursive: true, force: true }));

test('calculates an overnight shift with next-day punches and a cross-midnight break', () => {
  const result = attendance.buildDayResult(
    { id: 'e1' },
    '2026-11-26',
    { employeeId: 'e1' },
    {
      id: 'night', start: '22:00', end: '06:00', breakStart: '02:00', breakEnd: '02:30',
      requiredMinutes: 450, lateGrace: 0, earlyGrace: 0,
    },
    [
      { employeeId: 'e1', date: '2026-11-26', time: '22:00' },
      { employeeId: 'e1', date: '2026-11-27', time: '06:00' },
    ],
    { minutes: 0, label: '' },
  );

  assert.equal(result.inTime, '22:00');
  assert.equal(result.outTime, '06:00');
  assert.equal(result.workedMinutes, 450);
  assert.equal(result.mark, 'normal');
});

test('uses the configured risk threshold when classifying anomalies', () => {
  const day = date.addDays(date.TODAY, -1);
  const month = day.slice(0, 7);
  const state = {
    employees: [{ id: 'e1', name: '员工' }],
    departments: [],
    shifts: [{ id: 'day', start: '09:00', end: '17:00', breakStart: '', breakEnd: '', requiredMinutes: 480, lateGrace: 0, earlyGrace: 0 }],
    schedules: [{ employeeId: 'e1', date: day, shiftId: 'day' }],
    punches: [
      { employeeId: 'e1', date: day, time: '09:30', device: 'D1', distance: 0 },
      { employeeId: 'e1', date: day, time: '17:30', device: 'D1', distance: 0 },
    ],
    requests: [],
    holidays: [],
    settings: { radius: 200, aiThreshold: 35, autoPass: true },
  };

  const result = anomaly.detectAnomalies(state, month).find((item) => item.kind === 'late');
  assert.equal(result.score, 36);
  assert.equal(result.level, 'high');
  state.settings.aiThreshold = 40;
  assert.equal(anomaly.detectAnomalies(state, month).find((item) => item.kind === 'late').level, 'low');
});

test('does not flag a shared device when employees use it at different times', () => {
  const day = date.addDays(date.TODAY, -1);
  const month = day.slice(0, 7);
  const state = {
    employees: [{ id: 'e1', name: '员工一' }, { id: 'e2', name: '员工二' }],
    departments: [],
    shifts: [],
    schedules: [],
    punches: [
      { employeeId: 'e1', date: day, time: '09:00', device: 'KIOSK', distance: 0 },
      { employeeId: 'e2', date: day, time: '12:00', device: 'KIOSK', distance: 0 },
    ],
    requests: [],
    holidays: [],
    settings: { radius: 200, aiThreshold: 70, autoPass: true },
  };

  assert.equal(anomaly.detectAnomalies(state, month).some((item) => item.kind === 'fake'), false);
  state.punches[1].time = '09:02';
  assert.equal(anomaly.detectAnomalies(state, month).some((item) => item.kind === 'fake'), true);
});
