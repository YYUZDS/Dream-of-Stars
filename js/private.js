// 星之梦 · 私用技能：常驻部分（始终注册）；同时加载开关控制的 private-config.js
import { lib, game, ui, get, ai, _status } from "noname";
import "./private-config.js";

// ---- 隅泣 / 善身 / 娴静 ----
// 隅泣系技能共用的 chooseControl：选择一项数字并返回结果
function chooseYuqiNumber(event, player, suffix) {
	const list = lib.skill.yuqi.getInfo(player);
	return player
		.chooseControl("<span class=thundertext>距离</span>", "<span class=firetext>观看牌堆</span>", "<span class=greentext>交给别人</span>", "<span class=yellowtext>交给自己</span>", "cancel2")
		.set("prompt", get.prompt(event.skill))
		.set(
			"prompt2",
			"令“当有角色受到伤害后，若你至其的距离不大于[<span class=thundertext>" + list[0] + "</span>]，则你可以观看牌堆顶的[<span class=firetext>" + list[1] + "</span>]张牌，你将其中至多[<span class=greentext>" + list[2] + "</span>]张牌交给受伤角色，然后可以获得剩余牌中的至多[<span class=yellowtext>" + list[3] + "</span>]张牌，并将其余牌以原顺序放回牌堆顶。”" + suffix
		)
		.set("ai", function () {
			const player = _status.event.player,
				info = lib.skill.yuqi.getInfo(player);
			if (
				info[0] < info[3] &&
				game.countPlayer(function (current) {
					return get.distance(player, current) <= info[0];
				}) < Math.min(3, game.countPlayer())
			) {
				return 0;
			}
			if (info[3] < info[1] - 1) {
				return 3;
			}
			if (info[1] < 5) {
				return 1;
			}
			if (
				info[0] < 5 &&
				game.hasPlayer(function (current) {
					return current != player && get.distance(player, current) > info[0];
				})
			) {
				return 0;
			}
			return 2;
		})
		.forResult();
}

lib.skill.yuqi = {
	audio: 2,
	trigger: { global: "damageEnd" },
	getInfo(player) {
		if (!player.storage.yuqi) {
			player.storage.yuqi = [0, 3, 1, 1];
		}
		return player.storage.yuqi;
	},
	usable: 2,
	filter(event, player) {
		var list = lib.skill.yuqi.getInfo(player);
		return event.player.isIn() && get.distance(player, event.player) <= list[0];
	},
	logTarget: "player",
	async content(event, trigger, player) {
		const list = lib.skill.yuqi.getInfo(player);
		const {
			targets: [target],
		} = event;
		const cards = get.cards(list[1], true);
		await game.cardsGotoOrdering(cards);
		const next = player.chooseToMove_new(true, "隅泣");
		next.set("list", [
			["牌堆顶的牌", cards],
			[["交给" + get.translation(target) + '<div class="text center">至少一张' + (list[2] > 1 ? "<br>至多" + get.cnNumber(list[2]) + "张" : "") + "</div>"], ['交给自己<div class="text center">至多' + get.cnNumber(list[3]) + "张</div>"]],
		]);
		next.set("filterMove", function (from, to, moved) {
			var info = lib.skill.yuqi.getInfo(_status.event.player);
			if (to == 1) {
				return moved[1].length < info[2];
			}
			if (to == 2) {
				return moved[2].length < info[3];
			}
			return true;
		});
		next.set("processAI", function (list) {
			var cards = list[0][1].slice(0).sort(function (a, b) {
					return get.value(b, "raw") - get.value(a, "raw");
				}),
				player = _status.event.player,
				target = _status.event.getTrigger().player;
			var info = lib.skill.yuqi.getInfo(_status.event.player);
			var cards1 = cards.splice(0, Math.min(info[3], cards.length - 1));
			var card2;
			if (get.attitude(player, target) > 0) {
				card2 = cards.shift();
			} else {
				card2 = cards.pop();
			}
			return [cards, [card2], cards1];
		});
		next.set("filterOk", function (moved) {
			return moved[1].length > 0;
		});
		const result = await next.forResult();
		if (result.bool) {
			const moved = result.moved;
			cards.removeArray(moved[1]);
			cards.removeArray(moved[2]);
			if (cards.length) {
				await game.cardsGotoPile(cards.slice().reverse(), "insert");
			}
			const list = [[target, moved[1]]];
			if (moved[2].length) {
				list.push([player, moved[2]]);
			}
			await game
				.loseAsync({
					gain_list: list,
					giver: player,
					animate: "draw",
				})
				.setContent("gaincardMultiple");
		}
	},
	mark: true,
	intro: {
		content(storage, player) {
			var info = lib.skill.yuqi.getInfo(player);
			return '<div class="text center">距离：<span class=thundertext>' + info[0] + "</span><br>观看牌堆：<span class=firetext>" + info[1] + "</span><br>交给别人：<span class=greentext>" + info[2] + "</span><br>交给自己：<span class=yellowtext>" + info[3] + "</span></div>";
		},
	},
	ai: {
		threaten: 8.8,
	},
	init(player, skill) {
		const list = lib.skill.yuqi.getInfo(player);
		player.addTip(skill, get.translation(skill) + " " + list.slice().join(" "));
	},
	onremove: (player, skill) => player.removeTip(skill),
};
lib.skill.shanshen = {
	audio: 2,
	trigger: { global: "die" },
	async cost(event, trigger, player) {
		const bool = !player.hasAllHistory("sourceDamage", function (evt) {
			return evt.player == trigger.player;
		});
		const result = await chooseYuqiNumber(event, player, "中的一个数字+2" + (event.goon ? "并回复1点体力" : ""));
		if (result.control != "cancel2") {
			event.result = {
				bool: true,
				cost_data: [result.control, result.index],
			};
		}
	},
	logTarget: "player",
	async content(event, trigger, player) {
		const {
			targets,
			cost_data: [control, index],
		} = event;
		const name = "yuqi";
		const list = get.info(name).getInfo(player);
		list[index] = Math.min(5, list[index] + 2);
		game.log(player, "将", control, "数字改为", "#y" + list[index]);
		player.markSkill(name);
		get.info(name).init(player, name);
		if (
			!player.hasAllHistory("sourceDamage", function (evt) {
				return evt.player == targets[0];
			})
		) {
			await player.recover();
		}
	},
	ai: {
		combo: "yuqi",
	},
};
lib.skill.xianjing = {
	audio: 2,
	trigger: { player: "phaseZhunbeiBegin" },
	async cost(event, trigger, player) {
		const result = await chooseYuqiNumber(event, player, "中的一个数字+1");
		if (result.control != "cancel2") {
			event.result = {
				bool: true,
				cost_data: [result.control, result.index],
			};
		}
	},
	async content(event, trigger, player) {
		const {
			cost_data: [control, index],
		} = event;
		const name = "yuqi";
		const list = get.info(name).getInfo(player);
		list[index] = Math.min(5, list[index] + 1);
		game.log(player, "将", control, "数字改为", "#y" + list[index]);
		player.markSkill(name);
		get.info(name).init(player, name);
		if (player.isDamaged()) {
			return;
		}
		const result = await chooseYuqiNumber(event, player, "中的一个数字+1");
		if (result.control != "cancel2") {
			const { control, index } = result;
			list[index] = Math.min(5, list[index] + 1);
			game.log(player, "将", control, "数字改为", "#y" + list[index]);
			player.markSkill(name);
			get.info(name).init(player, name);
		}
	},
	ai: {
		combo: "yuqi",
	},
};


// ---- 放权 / 制衡 / 雄姿 / 合御 ----
lib.skill.olfangquan = {
	audio: 2,
	audioname2: { shen_caopi: "caopi_xingdong", old_shen_caopi: "caopi_xingdong" },
	trigger: { player: "phaseUseBefore" },
	filter(event, player) {
		return player.countCards("h") > 0 && !player.hasSkill("olfangquan3");
	},
	direct: true,
	async content(event, trigger, player) {
		var fang = player.countMark("olfangquan2") == 0 && player.hp >= 2 && player.countCards("h") <= player.hp + 2;
		const result = await player
			.chooseBool(get.prompt2("olfangquan"))
			.set("ai", function () {
				if (!_status.event.fang) {
					return false;
				}
				return game.hasPlayer(function (target) {
					if (target.hasJudge("lebu") || target == player) {
						return false;
					}
					if (get.attitude(player, target) > 4) {
						return get.threaten(target) / Math.sqrt(target.hp + 1) / Math.sqrt(target.countCards("h") + 1) > 0;
					}
					return false;
				});
			})
			.set("fang", fang)
			.forResult();
		if (result.bool) {
			player.logSkill("olfangquan");
			trigger.cancel();
			player.addTempSkill("olfangquan2");
			player.addMark("olfangquan2", 1, false);
		}
	},
};
lib.skill.rezhiheng = {
	audio: 2,
	audioname2: { shen_caopi: "rezhiheng_shen_caopi", new_simayi: "rezhiheng_new_simayi", jsrg_sunce: "rezhiheng_jsrg_sunce" },
	mod: {
		aiOrder(player, card, num) {
			if (num <= 0 || get.itemtype(card) !== "card" || get.type(card) !== "equip") {
				return num;
			}
			let eq = player.getEquip(get.subtype(card));
			if (eq && get.equipValue(card) - get.equipValue(eq) < Math.max(1.2, 6 - player.hp)) {
				return 0;
			}
		},
	},
	locked: false,
	enable: "phaseUse",
	usable: 1,
	position: "he",
	filterCard: lib.filter.cardDiscardable,
	discard: false,
	lose: false,
	delay: false,
	selectCard: [1, Infinity],
	allowChooseAll: true,
	check(card) {
		let player = _status.event.player;
		if (
			get.position(card) == "h" &&
			!player.countCards("h", "du") &&
			(player.hp > 2 ||
				!player.countCards("h", i => {
					return get.value(i) >= 8;
				}))
		) {
			return 1;
		}
		if (get.position(card) == "e") {
			let subs = get.subtypes(card);
			if (subs.includes("equip2") || subs.includes("equip3")) {
				return player.getHp() - get.value(card);
			}
		}
		return 6 - get.value(card);
	},
	async content(event, trigger, player) {
		const { cards } = event;
		event.num = 1;
		const hs = player.getCards("h");
		if (!hs.length) {
			event.num = 0;
		}
		for (let i = 0; i < hs.length; i++) {
			if (!cards.includes(hs[i])) {
				event.num = 0;
				break;
			}
		}
		await player.discard(cards);
		await player.draw(event.num + cards.length);
	},
	subSkill: {
		draw: {
			trigger: { player: "loseEnd" },
			silent: true,
			filter(event, player) {
				if (event.getParent(2).skill != "rezhiheng" && event.getParent(2).skill != "jilue_zhiheng") {
					return false;
				}
				if (player.countCards("h")) {
					return false;
				}
				for (var i = 0; i < event.cards.length; i++) {
					if (event.cards[i].original == "h") {
						return true;
					}
				}
				return false;
			},
			async content(event, trigger, player) {
				player.addTempSkill("rezhiheng_delay", trigger.getParent(2).skill + "After");
			},
		},
		delay: {},
	},
	ai: {
		order(item, player) {
			if (player.hasCard(i => get.value(i) > Math.max(6, 9 - player.hp), "he")) {
				return 1;
			}
			return 10;
		},
		result: {
			player: 1,
		},
		nokeep: true,
		skillTagFilter(player, tag, arg) {
			if (tag === "nokeep") {
				return (!arg || (arg && arg.card && get.name(arg.card) === "tao")) && player.isPhaseUsing() && !player.getStat().skill.rezhiheng && player.hasCard(card => get.name(card) !== "tao", "h");
			}
		},
		threaten: 1.55,
	},
};
lib.skill.jxxiongzi = {
	audio: "sbyingzi",
	trigger: {
		player: "phaseDrawBegin2",
	},
	forced: true,
	preHidden: true,
	filter(event, player) {
		return !event.numFixed;
	},
	async content(event, trigger, player) {
		trigger.num += player.hp;
	},
	ai: {
		threaten: 1.5,
	},
	mod: {
		maxHandcard(player, num) {
			return num + player.hp;
		},
	},
};

lib.skill.hefeiheyulidian = {
	audio: 2,
	trigger: {
		player: "useCard",
		global: "discardAfter",
	},
	filter(event, player) {
		const name = event.name == "useCard" ? "hefei_zhangliao" : "hefei_yuejin";
		const friend = get.info("friendgongli");
		if (!friend || typeof friend.isFriendOf !== "function") {
			return false;
		}
		if (!friend.isFriendOf(player, name)) {
			return false;
		}
		const evt = event.getParent(2);
		if (event.name == "useCard") {
			return evt?.name == "hefeigaigong";
		}
		return evt?.name == "hefeiduanjin" && evt.player == player && event.cards?.someInD("od");
	},
	forced: true,
	async content(event, trigger, player) {
		if (trigger.name == "useCard") {
			trigger.directHit.addArray(game.players);
			return;
		}
		const cards = trigger.cards?.filterInD("od");
		if (cards?.length) {
			await player.gain(cards, "gain2");
		}
	},
	ai: {
		combo: ["hefeiduanjin", "hefeigaigong"],
	},
};
lib.skill.hefeiheyuyuejin = {
	audio: 2,
	trigger: {
		source: "damageSource",
		global: ["loseAfter", "loseAsyncAfter", "equipAfter", "addJudgeAfter", "addToExpansionAfter", "gainAfter"],
	},
	filter(event, player) {
		const name = event.name == "damage" ? "hefei_zhangliao" : "hefei_lidian";
		const friend = get.info("friendgongli");
		if (!friend || typeof friend.isFriendOf !== "function") {
			return false;
		}
		if (!friend.isFriendOf(player, name)) {
			return false;
		}
		if (event.name == "damage") {
			return event.card?.storage?.hefeixianjian;
		}
		const evts = game.getGlobalHistory("everything", evt => {
			if (!["lose", "gain", "loseAsync", "equip", "addJudge", "addToExpansion"].includes(evt.name)) {
				return false;
			}
			return true;
		});
		for (const evt of evts) {
			for (const current of game.filterPlayer(() => true)) {
				const evtx = evt.getl(current);
				if (evtx?.vcard_map?.size && Array.from(evtx.vcard_map.values()).some(card => card.name == "hefei_xianjian")) {
					return evt == event;
				}
			}
		}
		return false;
	},
	async cost(event, trigger, player) {
		if (trigger.name !== "damage") {
			event.result = { bool: true };
			return;
		}
		const link = trigger.card?.storage?.hefeixianjian,
			target = trigger.player;
		const prompt = link !== "draw" ? `你摸一张牌，其弃置${get.cnNumber(Math.max(1, target.countCards("ej")))}张牌` : `此杀结算后将对应实体牌置入其一个空置装备栏`;
		event.result = await player
			.chooseBool(get.prompt(event.skill, target), prompt)
			.set("choice", get.attitude(player, target) <= 0)
			.forResult();
		event.result.targets = [target];
	},
	async content(event, trigger, player) {
		if (trigger.name != "damage") {
			await player.draw();
			return;
		}
		const link = trigger.card?.storage?.hefeixianjian == "draw" ? "equip" : "draw";
		const next = game.createEvent("hefeixianjian_effect", false);
		next.player = player;
		next._trigger = trigger;
		next.targets = [trigger.player];
		next.cost_data = link;
		next.triggername = event.triggername;
		next.setContent(get.info("hefeixianjian").content);
		await next;
	},
	ai: {
		combo: "hefeixianjian",
	},
};
