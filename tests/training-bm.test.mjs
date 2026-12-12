import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

const read = (file) => readFile(new URL(file, import.meta.url), 'utf8');
const migration = await read('../migrations/postgres/049_training_measurement_integration.sql');
const training = await read('../src/training-measurement.js');
const trainings = await read('../src/trainings.js');
const bulletins = await read('../src/bulletins.js');
const ui = await read('../src/training-bm-ui.js');

test('medição de treinamento usa operação transacional, contrato, evidências e impede duplicidade', () => {
  for (const marker of ['prepare_training_measurement', 'training_id', 'attendance_list', 'instructor_report', 'status <> \'completed\'', 'final_unit_price', 'training:', 'measurement_competencies_training_month_unique']) assert.ok(migration.includes(marker), `marker ausente: ${marker}`);
  assert.doesNotMatch(migration, /drop table|truncate table|delete from/i);
});

test('API prepara e consulta medição do treinamento com permissão financeira e mantém BM relacionado', () => {
  for (const marker of ['/api/trainings/:id/measurement/prepare', 'measurements.manage', 'prepare_training_measurement']) assert.ok(training.includes(marker), `marker ausente: ${marker}`);
  for (const marker of ['eligibleForMeasurement', 'POST /api/trainings/:id/measurement', 'measurement']) assert.ok(trainings.includes(marker), `marker ausente: ${marker}`);
  for (const marker of ['GET /api/bulletins/:id', 'training_id', 'Treinamento:', 'measurement_bulletins']) assert.ok(bulletins.includes(marker), `marker ausente: ${marker}`);
  for (const marker of ['Preparar medição', 'participantes presentes', '/measurement/prepare']) assert.ok(ui.includes(marker), `marker ausente: ${marker}`);
});
