import { describe, expect, it } from 'vitest';
import { Game_Temp } from '../../../src/data/Game_Temp';

describe('Game_Temp', () => {
  it('initializes scene-transfer and message fields to safe defaults', () => {
    const temp = new Game_Temp();

    expect(temp.messageText).toBeNull();
    expect(temp.choiceStart).toBe(99);
    expect(temp.choiceMax).toBe(0);
    expect(temp.numInputStart).toBe(99);
    expect(temp.commonEventId).toBe(0);
  });

  it('initializes battle flags to safe defaults', () => {
    const temp = new Game_Temp();

    expect(temp.inBattle).toBe(false);
    expect(temp.battleCalling).toBe(false);
    expect(temp.battleTroopId).toBe(0);
    expect(temp.battleCanEscape).toBe(false);
    expect(temp.battleCanLose).toBe(false);
    expect(temp.bossBattle).toBe(false);
    expect(temp.badMan).toBeNull();
    expect(temp.badmanPlace).toBe(0);
  });

  it('initializes player transfer fields to safe defaults', () => {
    const temp = new Game_Temp();

    expect(temp.playerTransferring).toBe(false);
    expect(temp.playerNewMapId).toBe(0);
    expect(temp.playerNewX).toBe(0);
    expect(temp.playerNewY).toBe(0);
    expect(temp.playerNewDirection).toBe(0);
  });

  it('initializes menu/shop/name call flags to safe defaults', () => {
    const temp = new Game_Temp();

    expect(temp.menuCalling).toBe(false);
    expect(temp.shopCalling).toBe(false);
    expect(temp.studyCalling).toBe(false);
    expect(temp.studyId).toBe(0);
    expect(temp.studyType).toBe(0);
    expect(temp.studySkillList).toEqual([]);
    expect(temp.eventCalling).toBe(false);
    expect(temp.eventType).toBe(0);
    expect(temp.eventId).toBe(0);
    expect(temp.eventNumber).toBe(1);
    expect(temp.nameCalling).toBe(false);
    expect(temp.saveCalling).toBe(false);
    expect(temp.debugCalling).toBe(false);
  });
});
