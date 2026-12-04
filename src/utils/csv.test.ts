import test from 'node:test';
import assert from 'node:assert/strict';
import {
  calculateUpgrade,
  formatDuration,
  parseBuildingsCsv,
  parseImagesCsv,
  parsePricesCsv,
  parseSheetNumber,
} from './csv';

const SAMPLE_BUILDINGS_CSV = `Building Category,Building Name,Level,Required Material 1,Quantity 1,Required Material 2,Quantity 2,Required Material 3,Quantity 3,Required Material 4,Quantity 4,Reference Cost (USD) - official Encyclopedia value,Estimated Market Cost (USD) - from Prices sheet,Construction Time,Time (hours),Materials / Cost Data Basis,Time Data Basis
Resources & Agriculture,Ranch,1,Reinforced concrete,12,Bricks,165,Planks,48,Construction units,3,"$10,350","$12,389",2h,2.0,Verified,Verified
Resources & Agriculture,Ranch,2,Reinforced concrete,12,Bricks,165,Planks,48,Construction units,3,"$10,350","$12,389",2h,2.0,Verified,Verified
Resources & Agriculture,Ranch,3,Reinforced concrete,24,Bricks,330,Planks,96,Construction units,6,"$20,700","$24,779",4h,4.0,Verified,Verified
Resources & Agriculture,Ranch,4,Reinforced concrete,36,Bricks,495,Planks,144,Construction units,9,"$31,050","$37,168",6h,6.0,Verified,Verified
Resources & Agriculture,Ranch,5,Reinforced concrete,48,Bricks,660,Planks,192,Construction units,12,"$41,400","$49,558",8h,8.0,Verified,Verified
Resources & Agriculture,Ranch,6,Reinforced concrete,60,Bricks,825,Planks,240,Construction units,15,"$51,750","$61,947",10h,10.0,Verified,Verified
Resources & Agriculture,Ranch,7,Reinforced concrete,72,Bricks,990,Planks,288,Construction units,18,"$62,100","$74,336",12h,12.0,Derived,Verified
Resources & Agriculture,Ranch,8,Reinforced concrete,84,Bricks,"1,155",Planks,336,Construction units,21,"$72,450","$86,726",14h,14.0,Derived,Verified
Resources & Agriculture,Ranch,9,Reinforced concrete,96,Bricks,"1,320",Planks,384,Construction units,24,"$82,800","$99,115",16h,16.0,Derived,Verified
Recreation,Academy,1,Reinforced concrete,10,Bricks,100,Planks,20,Construction units,2,"$5,000","$6,000",1h,1.0,Verified,Verified
Recreation,Academy,2,Reinforced concrete,20,Bricks,200,Planks,40,Construction units,4,"$10,000","$12,000",2h,2.0,Verified,Verified
Recreation,Academy,3,Reinforced concrete,30,Bricks,300,Planks,60,Construction units,6,"$15,000","$18,000",3h,3.0,Verified,Verified`;

const SAMPLE_IMAGES_CSV = `[
{
"Building Name: ""Ranch"","
"url: ""https://www.simcompanies.com/static/images/buildings/production/ranch_tier01.66c5408410a8.png"""
"},",
{
"Building Name: ""Academy"","
"url: ""https://www.simcompanies.com/static/images/buildings/other/academy_tier01.24c352b54d3e.png"""
}
]

Reinforced Concrete
"url : ""https://www.simcompanies.com/static/images/resources/reinforced-concrete.27f950686dce.png"""

Bricks
"url : ""https://www.simcompanies.com/static/images/resources/bricks.7ef22df28167.png"""

Planks
"url : ""https://www.simcompanies.com/static/images/resources/planks.ee297b69fc6b.png"""

Construction Units
"url : ""https://www.simcompanies.com/static/images/resources/construction-units.10e9930e4f1a.png"""`;

const SAMPLE_PRICES_CSV = `Average material prices (enter your own values),,
"Fill the yellow cells (USD per unit). ""Estimated Market Cost"" on All Buildings stays empty until all 4 prices are entered.",
,,
Material,Average price (USD per unit),Note
Reinforced concrete,$215.00,Input
Bricks,$3.00,Input
Planks,$12.80,Input
Construction units,"$2,900.00",Input
,,
Price date,04.12.2026,Input`;

test('parseSheetNumber handles currency, commas, and decimals', () => {
  assert.equal(parseSheetNumber('"$12,389"'), 0);
  assert.equal(parseSheetNumber('$12,389'), 12389);
  assert.equal(parseSheetNumber('$2,900.00'), 2900);
  assert.equal(parseSheetNumber('1,155'), 1155);
  assert.equal(parseSheetNumber('12.80'), 12.8);
  assert.equal(parseSheetNumber(''), 0);
});

test('parseImagesCsv extracts building URLs and all 4 material icons', () => {
  const { buildingImages, materialIcons } = parseImagesCsv(SAMPLE_IMAGES_CSV);
  assert.equal(
    buildingImages['ranch'],
    'https://www.simcompanies.com/static/images/buildings/production/ranch_tier01.66c5408410a8.png'
  );
  assert.equal(
    buildingImages['academy'],
    'https://www.simcompanies.com/static/images/buildings/other/academy_tier01.24c352b54d3e.png'
  );
  assert.equal(
    materialIcons.reinforcedConcrete,
    'https://www.simcompanies.com/static/images/resources/reinforced-concrete.27f950686dce.png'
  );
  assert.equal(
    materialIcons.bricks,
    'https://www.simcompanies.com/static/images/resources/bricks.7ef22df28167.png'
  );
  assert.equal(
    materialIcons.planks,
    'https://www.simcompanies.com/static/images/resources/planks.ee297b69fc6b.png'
  );
  assert.equal(
    materialIcons.constructionUnits,
    'https://www.simcompanies.com/static/images/resources/construction-units.10e9930e4f1a.png'
  );
});

test('parsePricesCsv extracts priceDate and unit prices accurately', () => {
  const prices = parsePricesCsv(SAMPLE_PRICES_CSV);
  assert.equal(prices.priceDate, '04.12.2026');
  assert.equal(prices.materials.length, 4);
  assert.equal(prices.materials[0].key, 'reinforcedConcrete');
  assert.equal(prices.materials[0].unitPrice, 215);
  assert.equal(prices.materials[1].unitPrice, 3);
  assert.equal(prices.materials[2].unitPrice, 12.8);
  assert.equal(prices.materials[3].unitPrice, 2900);
});

test('parseBuildingsCsv sorts A-Z and attaches images and maxLevel', () => {
  const { buildingImages } = parseImagesCsv(SAMPLE_IMAGES_CSV);
  const buildings = parseBuildingsCsv(SAMPLE_BUILDINGS_CSV, buildingImages);
  assert.equal(buildings.length, 2);
  assert.equal(buildings[0].name, 'Academy');
  assert.equal(buildings[0].maxLevel, 3);
  assert.equal(buildings[1].name, 'Ranch');
  assert.equal(buildings[1].maxLevel, 9);
  assert.ok(buildings[1].imageUrl?.includes('ranch_tier01'));
});

test('calculateUpgrade sums Level 1 through N accurately', () => {
  const buildings = parseBuildingsCsv(SAMPLE_BUILDINGS_CSV);
  const ranch = buildings.find((b) => b.name === 'Ranch')!;
  const outcome = calculateUpgrade(ranch, 'fromLevel1', 5, 1, 5);
  assert.equal(outcome.error, null);
  assert.ok(outcome.result);
  assert.equal(outcome.result.materials.reinforcedConcrete, 12 + 12 + 24 + 36 + 48);
  assert.equal(outcome.result.materials.bricks, 165 + 165 + 330 + 495 + 660);
  assert.equal(outcome.result.materials.planks, 48 + 48 + 96 + 144 + 192);
  assert.equal(outcome.result.materials.constructionUnits, 3 + 3 + 6 + 9 + 12);
  assert.equal(outcome.result.referenceCost, 10350 + 10350 + 20700 + 31050 + 41400);
  assert.equal(outcome.result.estimatedMarketCost, 12389 + 12389 + 24779 + 37168 + 49558);
  assert.equal(outcome.result.totalHours, 22);
});

test('calculateUpgrade sums range (A + 1) through B accurately and validates A < B', () => {
  const buildings = parseBuildingsCsv(SAMPLE_BUILDINGS_CSV);
  const ranch = buildings.find((b) => b.name === 'Ranch')!;

  const invalid = calculateUpgrade(ranch, 'range', 5, 6, 4);
  assert.equal(invalid.result, null);
  assert.equal(invalid.error, 'DESIRED_MUST_EXCEED_CURRENT');

  const equalLevels = calculateUpgrade(ranch, 'range', 5, 4, 4);
  assert.equal(equalLevels.result, null);
  assert.equal(equalLevels.error, 'DESIRED_MUST_EXCEED_CURRENT');

  const valid = calculateUpgrade(ranch, 'range', 5, 4, 9);
  assert.equal(valid.error, null);
  assert.ok(valid.result);
  // Rows 5, 6, 7, 8, 9
  assert.equal(valid.result.materials.reinforcedConcrete, 48 + 60 + 72 + 84 + 96);
  assert.equal(valid.result.materials.bricks, 660 + 825 + 990 + 1155 + 1320);
  assert.equal(valid.result.materials.planks, 192 + 240 + 288 + 336 + 384);
  assert.equal(valid.result.materials.constructionUnits, 12 + 15 + 18 + 21 + 24);
  assert.equal(valid.result.totalHours, 8 + 10 + 12 + 14 + 16);
});

test('formatDuration outputs days/hours and total hours cleanly', () => {
  const units = { dayShort: 'd', hourShort: 'h', hoursWord: 'hours' };
  assert.equal(formatDuration(54, units, 'en-US'), '2d 6h (54 hours)');
  assert.equal(formatDuration(48, units, 'en-US'), '2d (48 hours)');
  assert.equal(formatDuration(14, units, 'en-US'), '14h (14 hours)');
});
