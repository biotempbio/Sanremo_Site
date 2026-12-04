/** D8 ONE is the single-group execution of the D8 platform, not a multi-group D8. */
export const isD8One = (model, groups) => model === 'd8' && groups === 1;
export const executionModelName = (model, name, groups) => isD8One(model, groups) ? 'D8 ONE' : name;
export const D8_ONE_INTRO = 'Sanremo D8 ONE — одногрупповая профессиональная кофемашина для компактной стойки, небольшой кофейни или ресторанного бара. Гибридная платформа D8 с PID-контролем; одна группа, паровая трубка и подача горячей воды. Размеры и подключение выбранного исполнения указаны в характеристиках.';
