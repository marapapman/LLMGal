import type { MapEventData } from "./map/Game_Map";

export class Game_Temp {
	public mapBgm: unknown = null;
	private _messageText: string | null = null;

	get messageText(): string | null {
		return this._messageText;
	}

	set messageText(value: string | null) {
		this._messageText = value;
	}

	public messageProc: unknown = null;
	public choiceStart = 99;
	public choiceMax = 0;
	public choiceCancelType = 0;
	public choiceProc: unknown = null;
	public numInputStart = 99;
	public numInputVariableId = 0;
	public numInputDigitsMax = 0;
	public messageWindowShowing = false;
	public commonEventId = 0;
	public inBattle = false;
	public battleCalling = false;
	public battleTroopId = 0;
	public battleCanEscape = false;
	public battleCanLose = false;
	public battleProc: unknown = null;
	public battleTurn = 0;
	public battleEventFlags: Record<number, boolean> = {};
	public battleAbort = false;
	public battleMainPhase = false;
	public battlebackName = "";
	public forcingBattler: unknown = null;
	public shopCalling = false;
	public shopId = 0;
	public shopGoods: unknown[][] = [];
	public studyCalling = false;
	public studyId = 0;
	public studyType = 0;
	public studySkillList: unknown[][] = [];
	public eventCalling = false;
	public eventType = 0;
	public eventId = 0;
	public eventNumber = 1;
	public nameCalling = false;
	public nameActorId = 0;
	public nameMaxChar = 0;
	public menuCalling = false;
	public menuBeep = false;
	public saveCalling = false;
	public debugCalling = false;
	public saveTime = 0;
	public playerTransferring = false;
	public playerNewMapId = 0;
	public playerNewX = 0;
	public playerNewY = 0;
	public playerNewDirection = 0;
	public transitionProcessing = false;
	public transitionName = "";
	public gameover = false;
	public deadNpc: unknown = null;
	public badMan: MapEventData | null = null;
	public badmanPlace = 0;
	public toTitle = false;
	public toEnd = 0;
	public lastFileIndex = 0;
	public debugTopRow = 0;
	public debugIndex = 0;
	public isBusy = false;
	public cheatMode = false;
	public bossBattle = false;
	public flyCalling = false;
	public socketMsg: unknown = null;
	public netSword: unknown = null;
	public netBattle = false;
}
