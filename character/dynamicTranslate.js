import { lib, game, ui, get, ai, _status } from "../../../noname.js";
const dynamicTranslates = {
	//动态翻译
	//内部大致按照OL，新杀，手杀，外服，线下，DIY，怀旧的顺序排列。（同服按标，界，谋，sp）

	//OL武将
	old_luochong(player) {
		const storage = player.getStorage("old_luochong");
		const choiceList = ["1、令一名角色回复1点体力；", "2、令一名角色失去1点体力；", "3、令一名角色弃置两张牌；", "4、令一名角色摸两张牌并可以将这些牌分配任意名角色"];
		for (let i = 0; i < 4; i++) {
			if (storage.includes(i)) {
				choiceList[i] = `<span style="text-decoration: line-through;">${choiceList[i]}</span>`;
			}
		}
		return `准备阶段或当你受到伤害后，你可以选择一项：${choiceList.join("")}（每轮每项各限一次）。`;
	},

	//新杀武将
	old_dcporui(player) {
		return "每轮限" + (player.hasMark("old_dcgonghu_basic") ? "两" : "一") + "次。其他角色的结束阶段，你可以弃置一张牌并选择一名于此回合内失去过牌的其他角色，你视为对其依次使用X+1张【杀】" + (player.hasMark("old_dcgonghu_damage") ? "" : "，然后你交给其X张手牌") + "（（X为你的体力值，手牌不足X张则全给））。";
	},

	old_dcsbjunmou(player) {
		const bool = player.storage.old_dcsbjunmou;
		let yang = "此牌视为无次数限制的火【杀】",
			yin = "重铸此牌并横置一名角色";
		if (bool) {
			yin = `<span class="bluetext">${yin}</span>`;
		} else {
			yang = `<span class="firetext">${yang}</span>`;
		}
		const start = `转换技。①游戏开始时，你可以转换此技能状态；②一张牌结算结束后，若此牌的目标包括你，你可以摸一张牌并选择一张手牌，`,
			end = "。";
		return `${start}阳：${yang}；阴：${yin}${end}`;
	},

	old_bushi(player) {
		const suitText = { spade: "♠", heart: "♥", club: "♣", diamond: "♦" };
		const list = lib.skill.old_bushi.getBushi(player).map(i => suitText[i]);
		return `①你使用${list[0]}牌无次数限制。<br>②当你使用或打出${list[1]}牌后，你摸两张牌。<br>③结束阶段或当你成为${list[2]}牌的目标后，你从牌堆或弃牌堆获得一张${list[3]}牌。<br>④准备阶段，你可调整此技能中四种花色的对应顺序。`;
	},

	//手杀武将
	old_sblongdan(player) {
		if (player.hasSkill("old_sblongdan_mark", null, null, false)) {
			return "蓄力技（1/4）。①你可以消耗1点蓄力值，将一张基本牌当做任意基本牌使用或打出，然后你摸一张牌。<br>②一名角色的回合结束时，你获得1点蓄力值。";
		}
		return "蓄力技（1/4）。①你可以消耗1点蓄力值，将【杀】当做【闪】或将【闪】当做【杀】使用或打出，然后你摸一张牌。<br>②一名角色的回合结束时，你获得1点蓄力值。";
	},

	old_sbwansha(player) {
		const storage = player.storage.old_sbwansha;
		var str = "①你的回合内，不处于濒死状态的其他角色不能使用【桃】。②一名角色进入濒死状态时，你可以观看其手牌并选择其";
		str += storage ? "区域内" : "中";
		str += "零至";
		str += storage ? "三" : "两";
		str += "张牌（其他角色不可见），然后其选择一项：1.你将这些牌分配给任意名不为其的角色；2.其弃置除这些牌以外的牌。";
		return str;
	},
	old_sbweimu(player) {
		const storage = player.storage.old_sbweimu;
		var str = "锁定技。";
		str += storage ? "①" : "";
		str += "当你成为黑色锦囊牌的目标时，取消之。";
		if (storage) {
			str += "②每轮开始时，若你上一轮成为其他角色使用牌的目标的次数不大于2，你从弃牌堆中随机获得一张黑色锦囊牌或防具牌。";
		}
		return str;
	},

	old_mbweizhuang(player, skill) {
		if (!player) {
			return lib.translate[`${skill}_info`];
		}
		if (get.nameList(player).includes("old_mb_cuilingyi")) {
			const skin = player.skin[player.name2 === "old_mb_cuilingyi" ? "name2" : "name"],
				index = lib.characterSubstitute["old_mb_cuilingyi"].map(i => i[0]).indexOf(skin);
			if (index >= 0) {
				const trueSkill = `${skill}_${skin.slice(13, -1)}x`;
				return get.skillInfoTranslation(trueSkill, player, false);
			}
		}
		return "这衣服，岂是你配穿的？";
	},

	old_sbfangzhu(player) {
		if (get.mode() === "doudizhu") {
			return lib.translate.old_sbfangzhu_info_doudizhu;
		}
		return lib.translate.old_sbfangzhu_info;
	},

	old_pothanzhan(player) {
		let str = lib.translate.old_pothanzhan_info;
		if (!player.storage.old_pothanzhan) {
			return str;
		}
		return str.replace(
			"X为各自体力上限",
			"X为" +
				{
					hp: "各自体力值",
					damagedHp: "各自损失体力值",
					countplayer: "场上存活角色数",
				}[player.storage.old_pothanzhan]
		);
	},
	old_potzhanlie(player) {
		let str = lib.translate.old_potzhanlie_info;
		if (!player.storage.old_potzhanlie) {
			return str;
		}
		return str.replace(
			"X为你的攻击范围",
			"X为" +
				{
					hp: "你的体力值",
					damagedHp: "你的损失体力值",
					countplayer: "场上存活角色数",
				}[player.storage.old_potzhanlie]
		);
	},

	old_mbfozong(player) {
		const list = player.getStorage("old_mbfozong");
		if (!list?.length) {
			return lib.translate.old_mbfozong_info;
		}
		const colors = list.map(i => get.translation(i)).join("和");
		return `锁定技。你的${colors}手牌不计入手牌上限，造成的伤害值和回复值+1。`;
	},

	old_sbjiang(player) {
		let str = lib.translate.old_sbjiang_info;
		if (!player.countMark("old_sbjiang")) {
			return str;
		}
		return str.replace("出牌阶段限一次。你可以将所有手牌当【决斗】使用。", "出牌阶段限X次。你可以将所有手牌当【决斗】使用（X为场上其他吴势力角色数+1）。");
	},
};
export default dynamicTranslates;
