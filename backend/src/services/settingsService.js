import { SystemSetting } from '../models/index.js';

export const getSystemSetting = async (key, fallback, transaction) => {
  const record = await SystemSetting.findOne({
    where: { setting_key: key },
    ...(transaction ? { transaction } : {}),
  });
  return record?.setting_value ?? String(fallback);
};

export const getNumericSystemSetting = async (key, fallback, transaction) => {
  const value = Number(await getSystemSetting(key, fallback, transaction));
  return Number.isFinite(value) ? value : fallback;
};
