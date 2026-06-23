import type { RewardResult } from "../data/Game_Task";
import gmudTextJson from "../../public/data/GmudText.json";

interface RewardTextData {
	reward_text?: string;
	reward_exp_text?: string;
	reward_pot_text?: string;
	reward_money_text?: string;
}

const GMUD_TEXT = gmudTextJson as RewardTextData;

export function formatRewardText(reward: RewardResult): string {
	let text = GMUD_TEXT.reward_text ?? "你被奖励了：";
	if (reward.showExp) {
		text += GMUD_TEXT.reward_exp_text ?? " exp 点实战经验";
	}
	if (reward.showPot) {
		text += GMUD_TEXT.reward_pot_text ?? " pot 点潜能";
	}
	if (reward.showMoney) {
		text += GMUD_TEXT.reward_money_text ?? " money 金钱";
	}
	return text
		.replace("exp", String(reward.exp))
		.replace("pot", String(reward.pot))
		.replace("money", String(reward.money));
}
