import test from 'node:test';
import assert from 'node:assert/strict';
import {
  ALL_TRANSLATED_BUILDING_KEYS,
  translateBuildingName,
} from './buildingTranslations';
import { LANGUAGES } from './translations';

test('all 54 buildings have non-empty translations in all 14 languages', () => {
  assert.equal(ALL_TRANSLATED_BUILDING_KEYS.length, 54);
  for (const key of ALL_TRANSLATED_BUILDING_KEYS) {
    for (const lang of LANGUAGES) {
      const translated = translateBuildingName(key, lang.code);
      assert.ok(
        translated && translated.trim().length > 0,
        `Missing translation for ${key} in ${lang.code}`
      );
    }
  }
});

test('Kitchen and other buildings translate cleanly across languages with case-insensitive lookup', () => {
  assert.equal(translateBuildingName('Kitchen', 'en'), 'Kitchen');
  assert.equal(translateBuildingName('Kitchen', 'tr'), 'Mutfak');
  assert.equal(translateBuildingName('kitchen', 'fr'), 'Cuisine');
  assert.equal(translateBuildingName('Kitchen', 'de'), 'Küche');
  assert.equal(translateBuildingName('Kitchen', 'ar'), 'مطبخ');
  assert.equal(translateBuildingName('Power plant', 'tr'), 'Enerji santrali');
});

test('unknown future buildings fall back cleanly to spreadsheet name', () => {
  assert.equal(translateBuildingName('Future Space Station', 'tr'), 'Future Space Station');
});
