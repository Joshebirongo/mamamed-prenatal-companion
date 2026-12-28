import { Clinic } from '../models/index.js';
import { listClinicFollowUps } from './followUpService.js';
import { getNumericSystemSetting } from './settingsService.js';

let lastGeneratedDate = null;

export const generateDailyFollowUps = async ({ force = false, now = new Date() } = {}) => {
  const generationHour = await getNumericSystemSetting('FOLLOW_UP_GENERATION_HOUR', 8);
  const today = now.toISOString().slice(0, 10);
  if (!force && now.getUTCHours() !== generationHour) return { generated: false, clinics: 0, cases: 0 };
  if (lastGeneratedDate === today) return { generated: false, clinics: 0, cases: 0 };

  const clinics = await Clinic.findAll({ where: { is_active: true }, attributes: ['id'] });
  let cases = 0;
  for (const clinic of clinics) {
    const queue = await listClinicFollowUps(clinic.id);
    cases += queue.length;
  }
  lastGeneratedDate = today;
  return { generated: true, clinics: clinics.length, cases };
};

export const startDailyFollowUpScheduler = () => {
  let startupPending = true;
  const tick = async () => {
    try {
      const result = await generateDailyFollowUps({ force: startupPending });
      if (result.generated) {
        startupPending = false;
        console.log(`MamaMed daily follow-up generation completed: ${result.clinics} clinics, ${result.cases} open cases.`);
      }
    } catch (error) {
      console.error('MamaMed daily follow-up generation failed:', error.message);
    }
  };

  void tick();
  const timer = setInterval(tick, 60_000);
  timer.unref?.();
  return timer;
};
