import test from 'node:test';
import assert from 'node:assert/strict';
import { reorderFavoriteIds } from './favoriteReorder.ts';

test('reorderFavoriteIds shifts target and intermediate cards left when dragging forward', () => {
  const initial = ['mirage', 'dust2', 'inferno', 'anubis'];
  assert.deepEqual(
    reorderFavoriteIds(initial, 'mirage', 'inferno'),
    ['dust2', 'inferno', 'mirage', 'anubis']
  );
});

test('reorderFavoriteIds places card at the last position when dropped onto the last card', () => {
  const initial = ['mirage', 'dust2', 'inferno', 'anubis'];
  assert.deepEqual(
    reorderFavoriteIds(initial, 'mirage', 'anubis'),
    ['dust2', 'inferno', 'anubis', 'mirage']
  );
});

test('reorderFavoriteIds shifts target and intermediate cards right (back) when dragging earlier', () => {
  const initial = ['mirage', 'dust2', 'inferno', 'anubis'];
  assert.deepEqual(
    reorderFavoriteIds(initial, 'anubis', 'dust2'),
    ['mirage', 'anubis', 'dust2', 'inferno']
  );
  assert.deepEqual(
    reorderFavoriteIds(initial, 'anubis', 'mirage'),
    ['anubis', 'mirage', 'dust2', 'inferno']
  );
});
