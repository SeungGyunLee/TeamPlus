import assert from 'node:assert/strict';
import { createApi } from '../src/data/api';
import { kstDateAt } from '../src/domain/apiDates';

// Explicit opt-in. Uses only public room and availability GET endpoints.
async function checkRooms() {
  const url = process.env.KW_ROOM_CHECK_URL;
  assert(url, 'Set KW_ROOM_CHECK_URL to the KW Meet API origin.');
  const server = createApi(url);
  const rooms = (await server.rooms()).filter(r => r.placeId === 'jiphyeon');
  assert(rooms.length > 0);
  const now = new Date();
  for (const offset of [0, 1, 6]) {
    const date = kstDateAt(offset, now);
    const rows = await server.roomAvailability(date);
    const counts = rooms.map(room => {
      const row = rows.find(item => item.roomId === room.id);
      assert(row, room.id);
      assert.equal(row.capacity, room.capacity);
      assert.deepEqual(row.slots.map(s => s.hour), [9,10,11,12,13,14,15,16,17,18]);
      for (const slot of row.slots) {
        assert(['past', 'occupied', 'available'].includes(slot.state));
        assert.equal(slot.selectable, slot.state === 'available');
        if (offset) assert.notEqual(slot.state, 'past');
      }
      return [room.id, row.slots.filter(s => s.selectable).length];
    });
    console.log(date, Object.fromEntries(counts));
  }
}

void checkRooms().catch(error => { console.error(error); process.exitCode = 1; });
