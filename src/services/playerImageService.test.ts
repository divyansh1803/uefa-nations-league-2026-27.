import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildKitFallbackDataUri,
  clearPlayerPortraitCacheForTests,
  getPlayerInitials,
  getPlayerPortraitSourceKind,
  getPlayerPortraitUrl,
  resolvePlayerPortraitWithFallback,
  WIKIMEDIA_PLAYER_PORTRAITS,
} from './playerImageService';
import { INTERNATIONAL_STADIUMS } from '../data/stadiums';
import { HISTORICAL_EDITIONS, parseFinalGoalscorers } from '../data/history';
import { OFFICIAL_2026_TOP_ASSISTS, OFFICIAL_2026_TOP_SCORERS, RED_CARD_FOUL_LEADERS } from '../data/tournamentAnalyticsData';
import { NATIONAL_CAPTAINS } from '../data/nationalCaptains';

test('WIKIMEDIA_PLAYER_PORTRAITS maps players to Wikimedia Commons URLs and handles aliases', () => {
  assert.ok(Object.keys(WIKIMEDIA_PLAYER_PORTRAITS).length >= 80);

  const mbappe = getPlayerPortraitUrl('Kylian Mbappé');
  assert.ok(mbappe && mbappe.includes('wikimedia.org'));
  assert.equal(getPlayerPortraitSourceKind('Kylian Mbappé'), 'wikimedia-hires');

  // Alias lookup between Andy Robertson and Andrew Robertson
  assert.equal(
    getPlayerPortraitUrl('Andy Robertson'),
    getPlayerPortraitUrl('Andrew Robertson')
  );
});

test('resolvePlayerPortraitWithFallback resolves missing players and caches kit fallbacks safely', async () => {
  clearPlayerPortraitCacheForTests();
  let calls = 0;

  const resolved = await resolvePlayerPortraitWithFallback('Test Unmapped Player', {
    fetchFn: async () => {
      calls += 1;
      return new Response(
        JSON.stringify({
          thumbnail: { source: 'https://upload.wikimedia.org/wikipedia/commons/test.jpg' },
        }),
        { status: 200 }
      );
    },
  });

  assert.equal(resolved, 'https://upload.wikimedia.org/wikipedia/commons/test.jpg');
  assert.equal(calls, 1);

  // Second call returns cached value without invoking fetch again
  const cached = await resolvePlayerPortraitWithFallback('Test Unmapped Player', {
    fetchFn: async () => {
      calls += 1;
      return new Response('{}', { status: 404 });
    },
  });
  assert.equal(cached, 'https://upload.wikimedia.org/wikipedia/commons/test.jpg');
  assert.equal(calls, 1);

  // Missing portrait generates a valid SVG kit fallback Data URI
  assert.equal(getPlayerInitials('Ermedin Demirović'), 'ED');
  const dataUri = buildKitFallbackDataUri('Ermedin Demirović', 'bih', '9');
  assert.ok(dataUri.startsWith('data:image/svg+xml;utf8,'));
});

test('All 30 European stadiums have unique non-repeating Wikipedia/Wikimedia URLs', () => {
  assert.equal(INTERNATIONAL_STADIUMS.length, 30);
  const baseFilenames = new Set<string>();
  const allUrls: string[] = [];

  for (const stadium of INTERNATIONAL_STADIUMS) {
    const imgUrl = stadium.imageUrl ?? '';
    const aerialUrl = stadium.aerialUrl ?? '';
    assert.ok(imgUrl.startsWith('https://'), `Missing imageUrl for ${stadium.id}`);
    assert.ok(aerialUrl.startsWith('https://'), `Missing aerialUrl for ${stadium.id}`);
    assert.ok(
      imgUrl.includes('wikimedia.org'),
      `Expected Wikimedia URL for ${stadium.id} imageUrl`
    );
    assert.ok(
      aerialUrl.includes('wikimedia.org'),
      `Expected Wikimedia URL for ${stadium.id} aerialUrl`
    );
    allUrls.push(imgUrl, aerialUrl);
    baseFilenames.add(imgUrl.split('?')[0].split('/').pop() ?? imgUrl);
    baseFilenames.add(aerialUrl.split('?')[0].split('/').pop() ?? aerialUrl);
  }

  assert.equal(allUrls.length, 60);
  assert.equal(baseFilenames.size, 60, 'Stadium image filenames must never repeat');
});

test('Every Top Scorer and Top Assist player resolves a non-empty portrait URL', () => {
  for (const scorer of OFFICIAL_2026_TOP_SCORERS) {
    const url = getPlayerPortraitUrl(scorer.player);
    assert.ok(url && url.length > 0, `Missing portrait for Top Scorer ${scorer.player}`);
    const shortUrl = getPlayerPortraitUrl(scorer.shortName);
    assert.ok(shortUrl && shortUrl.length > 0, `Missing shortName portrait for ${scorer.shortName}`);
  }

  assert.equal(OFFICIAL_2026_TOP_ASSISTS.length, 10);
  for (const provider of OFFICIAL_2026_TOP_ASSISTS) {
    const url = getPlayerPortraitUrl(provider.player);
    assert.ok(url && url.length > 0, `Missing portrait for Top Assist provider ${provider.player}`);
    if (provider.shortName) {
      const shortUrl = getPlayerPortraitUrl(provider.shortName);
      assert.ok(shortUrl && shortUrl.length > 0, `Missing shortName portrait for ${provider.shortName}`);
    }
  }
});

test('All 32 red-carded players and spelling variants resolve non-empty portrait URLs', () => {
  assert.equal(RED_CARD_FOUL_LEADERS.length, 32);
  for (const leader of RED_CARD_FOUL_LEADERS) {
    const url = getPlayerPortraitUrl(leader.player);
    assert.ok(url && url.length > 0, `Missing portrait for red-carded player ${leader.player}`);
  }
  for (const variant of [
    'Ladislav Krejčí',
    'Aleksandr Svirepa',
    'Sergey Maliy',
    'Scott McKenna',
    'Sayed Abu Farkhi',
  ]) {
    const url = getPlayerPortraitUrl(variant);
    assert.ok(url && url.length > 0, `Missing portrait for variant ${variant}`);
  }
});

test('Historical Finals POTM and Goalscorers resolve non-empty portrait URLs', () => {
  const completed = HISTORICAL_EDITIONS.filter((e) => e.status === 'completed');
  assert.equal(completed.length, 4);

  for (const ed of completed) {
    assert.ok(ed.finalPotm, `Missing finalPotm for ${ed.edition}`);
    const potmUrl = getPlayerPortraitUrl(ed.finalPotm.playerName);
    assert.ok(
      potmUrl && potmUrl.length > 0,
      `Missing portrait for Final POTM ${ed.finalPotm.playerName} (${ed.edition})`
    );

    const scorers = parseFinalGoalscorers(ed.finalGoalscorers);
    for (const sc of scorers) {
      const scUrl = getPlayerPortraitUrl(sc.playerName);
      assert.ok(
        scUrl && scUrl.length > 0,
        `Missing portrait for Final goalscorer ${sc.playerName} (${ed.edition})`
      );
    }
  }
});

test('All 54 regular captains and November 2026 stand-in/matchday captains resolve non-empty portrait URLs', () => {
  assert.equal(NATIONAL_CAPTAINS.length, 54);
  for (const cap of NATIONAL_CAPTAINS) {
    if (cap.captain) {
      const regUrl = getPlayerPortraitUrl(cap.captain);
      assert.ok(regUrl && regUrl.length > 0, `Missing regular captain portrait for ${cap.country}: ${cap.captain}`);
    }
    assert.ok(cap.matchdayCaptain, `Missing matchdayCaptain for ${cap.country}`);
    const mdUrl = getPlayerPortraitUrl(cap.matchdayCaptain);
    assert.ok(
      mdUrl && mdUrl.length > 0,
      `Missing matchday/stand-in captain portrait for ${cap.country}: ${cap.matchdayCaptain}`
    );
  }
});
