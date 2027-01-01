// 星之梦 · 私用技能：开关控制部分（tmEnhance / zxEnhance / vtbEnhance / syEnhance）
// 由 private.js 加载；各技能保持原开关判断，关闭时不注册。
import { lib, game, ui, get, ai, _status } from "noname";

if (lib.config.extension_星之梦_tmEnhance) {
	lib.skill.tianming = {
		audio: "tianming",
		trigger: { target: "useCardToTargeted" },
		filter(event, player) {
			return event.card.name == "sha";
		},
		check(event, player) {
			var cards = player.getCards("he");
			if (cards.length <= 2) {
				for (var i = 0; i < cards.length; i++) {
					if (cards[i].name == "shan" || cards[i].name == "tao") return false;
				}
			}
			return true;
		},
		async content(event, trigger, player) {
			await player.chooseToDiscard(2, true, "he");
			await player.draw(2);
			const result = await player
				.chooseTarget("是否令一名角色弃置两张牌，然后摸两张牌？")
				.set("ai", function (target) {
					var cards = target.getCards("he");
					if (cards.length <= 2) {
						for (var i = 0; i < cards.length; i++) {
							if (cards[i].name == "shan" || cards[i].name == "tao") return 0;
						}
					}
					return get.attitude(player, target) * (target == player ? 1.2 : 1);
				})
				.forResult();
			if (result.bool) {
				var target = result.targets[0];
				player.line(target);
				await target.chooseToDiscard(2, true, "he");
				await target.draw(2);
			}
		},
		ai: {
			effect: {
				target(card, player, target, current) {
					if (card.name == "sha") return [1, 0.5];
				},
			},
		},
	};
	lib.translate.tianming_info = "当你成为【杀】的目标时，你可以弃置两张牌（不足则全弃，无牌则不弃），然后摸两张牌。然后你可以选择一名角色，令其弃置两张牌（不足则全弃，无牌则不弃），然后摸两张牌。";
}
if (lib.config.extension_星之梦_zxEnhance) {
	lib.skill.zhengjing = {
		audio: 2,
		enable: "phaseUse",
		usable: 1,
		filter(event, player) {
			return !player.hasSkill("zhengjing3");
		},
		async content(event, trigger, player) {
			if (_status.connectMode) event.time = lib.configOL.choose_timeout;
			var cards = [];
			var names = [];
			while (true) {
				var card = get.cardPile(function (carde) {
					return carde.name != "du" && !names.includes(carde.name);
				});
				if (card) {
					cards.push(card);
					names.push(card.name);
					if (cards.length == 3 && !get.isLuckyStar(player) && Math.random() < 0.33) break;
					if (cards.length == 4 && !get.isLuckyStar(player) && Math.random() < 0.5) break;
					if (cards.length >= 5) break;
				} else break;
			}
			event.cards = cards;
			if (!cards.length) {
				return;
			}
			event.videoId = lib.status.videoId++;
			if (player.isUnderControl()) {
				game.swapPlayerAuto(player);
			}
			var switchToAuto = function () {
				return new Promise(function (resolve) {
					names.remove("du");
					game.pause();
					game.countChoose();
					setTimeout(function () {
						_status.imchoosing = false;
						event._result = {
							bool: true,
							links: names.slice(0),
						};
						if (event.dialog) event.dialog.close();
						if (event.control) event.control.close();
						game.resume();
						resolve(event._result);
					}, 5000);
				});
			};
			var createDialog = function (player, id) {
				if (_status.connectMode) lib.configOL.choose_timeout = "30";
				if (player == game.me) return;
				var str = get.translation(player) + "正在整理经书...<br>";
				ui.create.dialog(str).videoId = id;
			};
			var chooseButton = function (list, resolve) {
				var roundmenu = false;
				if (ui.roundmenu && ui.roundmenu.display != "none") {
					roundmenu = true;
					ui.roundmenu.style.display = "none";
				}
				var event = _status.event;
				event.settleed = false;
				event.finishedx = [];
				event.map = {};
				var names = list.slice(0);
				event.zhengjing_nodes = [];
				names.push("du");
				names.randomSort();
				var names2 = names.slice(0);
				for (var i = 0; i < 2; i++) {
					names2.randomSort();
					names = names.concat(names2);
				}

				event.zhengjing = names;
				for (var i of list) {
					event.map[i] = 0;
				}
				event.dialog = ui.create.dialog("forcebutton", "hidden");
				event.dialog.textPrompt = event.dialog.add('<div class="text center">及时点击卡牌，但不要点到毒了！</div>');
				var str = '<div class="text center">';
				for (var i of list) {
					str += get.translation(i) + ":" + Math.min(2, event.map[i]) + "/2 ";
				}
				str += "</div>";
				event.dialog.textPrompt2 = event.dialog.add(str);
				event.switchToAuto = function () {
					event._result = {
						bool: true,
						links: event.finishedx.slice(0),
					};
					event.dialog.close();
					game.resume();
					_status.imchoosing = false;
					if (roundmenu) ui.roundmenu.style.display = "";
					resolve?.(event._result);
				};
				event.dialog.classList.add("fixed");
				event.dialog.classList.add("scroll1");
				event.dialog.classList.add("scroll2");
				event.dialog.classList.add("fullwidth");
				event.dialog.classList.add("fullheight");
				event.dialog.classList.add("noupdate");
				event.dialog.open();
				event.settle = function (du) {
					if (event.settleed) return;
					event.settleed = true;
					event.dialog.textPrompt2.innerHTML = "";
					if (du) {
						if (lib.config.background_speak) game.playAudio("skill", "zhengjing_boom");
						event.dialog.textPrompt.innerHTML = '<div class="text center">叫你别点毒你非得点 这下翻车了吧</div>';
					} else {
						if (lib.config.background_speak) game.playAudio("skill", "zhengjing_finish");
						event.dialog.textPrompt.innerHTML = '<div class="text center">整理经典结束！共整理出' + get.cnNumber(event.finishedx.length) + "份经典</div>";
					}
					while (event.zhengjing_nodes.length) {
						event.zhengjing_nodes.shift().delete();
					}
					setTimeout(function () {
						event.switchToAuto();
					}, 1000);
				};

				var click = function () {
					var name = this.name;
					if (name == "du") {
						event.zhengjing.length = 0;
						event.settle(true);
					} else {
						if (lib.config.background_speak) game.playAudio("skill", "zhengjing_click");
						event.map[name]++;
						if (event.map[name] > 1) event.finishedx.add(name);
						if (event.finishedx.length < list.length) {
							var str = '<div class="text center">';
							for (var i of list) {
								str += get.translation(i) + ":" + Math.min(2, event.map[i]) + "/2 ";
							}
							str += "</div>";
							event.dialog.textPrompt2.innerHTML = str;
						} else {
							event.zhengjing.length = 0;
							event.settle();
						}
					}
					event.zhengjing_nodes.remove(this);
					this.style.transition = "all 0.5s";
					this.style.transform = "scale(1.2)";
					this.delete();
				};
				var addNode = function () {
					if (event.zhengjing.length) {
						var card = ui.create.card(ui.special, "noclick", true);
						card.init(["", "", event.zhengjing.shift()]);
						card.addEventListener(lib.config.touchscreen ? "touchstart" : "mousedown", click);
						event.zhengjing_nodes.push(card);
						card.style.position = "absolute";
						var rand1 = Math.round(Math.random() * 100);
						var rand2 = Math.round(Math.random() * 100);
						var rand3 = Math.round(Math.random() * 40) - 20;
						card.style.left = "calc(" + rand1 + "% - " + rand1 + "px)";
						card.style.top = "calc(" + rand2 + "% - " + rand2 + "px)";
						card.style.transform = "scale(0.8) rotate(" + rand3 + "deg)";
						card.style.opacity = 0;
						event.dialog.appendChild(card);
						ui.refresh(card);
						card.style.opacity = 1;
						card.style.transform = "scale(1) rotate(" + rand3 + "deg)";
					}
					if (event.zhengjing_nodes.length > (event.zhengjing.length > 0 ? 2 : 0)) event.zhengjing_nodes.shift().delete();
					if (event.zhengjing.length || event.zhengjing_nodes.length)
						setTimeout(function () {
							addNode();
						}, 800);
					else event.settle();
				};

				game.pause();
				game.countChoose();
				addNode();
			};
			game.broadcastAll(createDialog, player, event.videoId);
			let result;
			if (event.isMine()) {
				result = await new Promise(function (resolve) {
					chooseButton(names, resolve);
				});
			} else if (event.isOnline()) {
				const { promise, resolve } = Promise.withResolvers();
				event.player.send(chooseButton, names);
				event.player.wait(function (result) {
					resolve(result);
				});
				game.pause();
				result = await promise;
			} else {
				result = await switchToAuto();
			}
			game.broadcastAll(
				function (id, time) {
					if (_status.connectMode) lib.configOL.choose_timeout = time;
					var dialog = get.idDialog(id);
					if (dialog) {
						dialog.close();
					}
				},
				event.videoId,
				event.time
			);
			for (var i = 0; i < cards.length; i++) {
				if (!result.links.includes(cards[i].name)) cards.splice(i--, 1);
			}
			if (cards.length) {
				await player.showCards(cards, get.translation(player) + "整理出了以下经典");
				await game.cardsGotoOrdering(cards);
			} else {
				game.log(player, "并没有整理出经典");
				player.popup("杯具");
				return;
			}
			game.updateRoundNumber();
			const targetResult = await player
				.chooseTarget(true, "将整理出的经典置于一名角色的武将牌上")
				.set("ai", function (target) {
					if (target.hasSkill("xinfu_pdgyingshi")) return 0;
					let player = _status.event.player,
						cards = _status.event.getParent().cards,
						att = get.attitude(player, target),
						js = target.getCards("j", i => {
							let name = i.viewAs || i.name,
								info = lib.card[name];
							if (!info || !info.judge) return false;
							return true;
						}),
						eff = -1.5 * get.effect(target, { name: "draw" }, player, player);
					if (js.length)
						eff += js.reduce((acc, i) => {
							let name = i.viewAs || i.name;
							return acc - 0.7 * get.effect(target, get.autoViewAs({ name }, [i]), target, player);
						}, 0);
					return eff;
				})
				.forResult();
			if (!targetResult.bool) return;
			var target = targetResult.targets[0];
			event.target = target;
			player.line(target, "thunder");
			let moveResult;
			if (cards.length == 1) {
				moveResult = { bool: true, moved: [cards, []] };
			} else {
				const next = player.chooseToMove("整经：请分配整理出的经典", true);
				next.set("list", [["置于" + get.translation(target) + "的武将牌上", cards], ["自己获得"]]);
				next.set("filterMove", function (from, to, moved) {
					if (moved[0].length == 1 && to == 1 && from.link == moved[0][0]) return false;
					return true;
				});
				next.set("filterOk", function (moved) {
					return moved[0].length > 0;
				});
				next.set("processAI", function (list) {
					var cards = list[0][1].slice(0).sort(function (a, b) {
						return get.value(a) - get.value(b);
					});
					return [cards.splice(0, 1), cards];
				});
				moveResult = await next.forResult();
			}
			if (moveResult.bool) {
				const puts = moveResult.moved[0],
					gains = moveResult.moved[1];
				target.addSkill("zhengjing2");
				const expansion = target.addToExpansion(puts, "gain2");
				expansion.gaintag.add("zhengjing2");
				await expansion;
				if (gains.length) await player.gain(gains, "gain2");
			}
		},
		ai: {
			order: 10,
			result: { player: 1 },
			threaten: 3.2,
		},
	};
	lib.skill.bilibili_zhengjing = {
		audio: "zhengjing",
		inherit: "zhengjing",
		async content(event, trigger, player) {
			let cards = [],
				names = [],
				types = [];
			while (true) {
				const card = get.cardPile(card => {
					const card2 = get.cardPile(card2 => card2.name !== "du" && !names.includes(card2.name) && !types.includes(get.type2(card2)));
					return card.name !== "du" && !names.includes(card.name) && (!types.includes(get.type2(card)) || !card2);
				});
				if (card) {
					cards.push(card);
					names.push(card.name);
					types.push(get.type2(card));
					if (cards.length == 3 && !get.isLuckyStar(player) && Math.random() < 0.33) break;
					if (cards.length == 4 && !get.isLuckyStar(player) && Math.random() < 0.5) break;
					if (cards.length >= 5) break;
				} else break;
			}
			if (!cards.length) return;
			let cardx = { du: names.length },
				num = [3, 4].randomGet();
			for (const i of names) cardx[i] = num;
			await Promise.all(event.next);
			if (_status.connectMode) event.time = lib.configOL.choose_timeout;
			event.videoId = lib.status.videoId++;
			if (player.isUnderControl()) game.swapPlayerAuto(player);
			const switchToAuto = () => {
				return new Promise(resolve => {
					game.pause();
					game.countChoose();
					event._result = {};
					for (const i in cardx) event._result[i] = cardx[i];
					setTimeout(() => {
						_status.imchoosing = false;
						if (event.dialog) event.dialog.close();
						game.resume();
						resolve(event._result);
					}, 5000);
				});
			};
			const createDialog = (player, id) => {
				if (_status.connectMode) lib.configOL.choose_timeout = "30";
				if (player === game.me) return;
				const dialog = ui.create.dialog(get.translation(player) + "正在整理经书...<br>");
				dialog.videoId = id;
			};
			const chooseButton = cardx => {
				const { promise, resolve } = Promise.withResolvers(),
					event = _status.event;
				event.dialog = (cards => {
					let cards1 = [],
						lineList = [],
						pointList = [],
						pointNum = 0,
						result = {},
						interval;
					for (const i in cards) cards1 = cards1.concat(Array.from({ length: cards[i] }).map(() => i));
					if (!cards1.length) cards1.push("sha");
					const finish = () => {
						clearInterval(interval);
						_status.imchoosing = false;
						if (event.dialog) event.dialog.close();
						event._result = result;
						resolve(event._result);
						game.resume();
					};
					const dialog = (event.dialog = ui.create.dialog("hidden"));
					dialog.classList.add("popped");
					dialog.classList.add("static");
					dialog.style.height = "100%";
					dialog.style.width = "100%";
					dialog.style.top = "0px";
					dialog.style.left = "0px";
					dialog.style["text-align"] = "left";
					ui.window.appendChild(dialog);
					dialog.innerHTML = "";
					const getAngle = (x1, y1, x2, y2) => {
						var x = x1 - x2;
						var y = y1 - y2;
						var z = Math.sqrt(Math.pow(x, 2) + Math.pow(y, 2));
						var cos = y / z;
						var radina = Math.acos(cos);
						var angle = 180 / (Math.PI / radina);
						if (x2 > x1 && y2 === y1) angle = 0;
						if (x2 > x1 && y2 < y1) angle = angle - 90;
						if (x2 === x1 && y1 > y2) angle = -90;
						if (x2 < x1 && y2 < y1) angle = 270 - angle;
						if (x2 < x1 && y2 === y1) angle = 180;
						if (x2 < x1 && y2 > y1) angle = 270 - angle;
						if (x2 === x1 && y2 > y1) angle = 90;
						if (x2 > x1 && y2 > y1) angle = angle - 90;
						return angle;
					};
					const createLine = e => {
						if (dialog.hadClicked == true) {
							if (e.changedTouches) e = e.changedTouches[e.changedTouches.length - 1];
							if (pointNum % 3 == 0) {
								pointList.push([e.clientX / game.documentZoom, e.clientY / game.documentZoom]);
								if (pointList.length >= 2) {
									var point0 = pointList[pointList.length - 2];
									var point1 = pointList[pointList.length - 1];
									var x0 = point0[0];
									var y0 = point0[1];
									var x1 = point1[0];
									var y1 = point1[1];
									var div = document.createElement("div");
									div.style.zIndex = 1;
									div.style.borderRadius = "4px";
									div.style.position = "fixed";
									div.style.background = "#ffffff";
									div.style.height = "4px";
									div.style.width = Math.pow(Math.pow(x1 - x0, 2) + Math.pow(y1 - y0, 2), 0.5) + 2 + "px";
									div.style.left = x0 + 2 + "px";
									div.style.top = y0 + 2 + "px";
									div.style.transform = "rotate(" + getAngle(x0, y0, x1, y1) + "deg)";
									div.style["transform-origin"] = "0 50%";
									dialog.appendChild(div);
									lineList.push(div);
									if (lineList.length > 3) {
										var div1 = lineList[0];
										div1.style.transition = "opacity 0.25s";
										div1.style.opacity = 0;
										setTimeout(() => {
											if (div1.parentNode != undefined) div1.parentNode.removeChild(div1);
										}, 250);
										lineList.remove(lineList[0]);
										pointList[0] = 1;
										pointList.remove(pointList[0]);
									}
								}
							}
							pointNum++;
						}
					};
					const clearLine = () => {
						const deleteLine = () => {
							const div1 = lineList[0];
							div1.style.transition = "opacity 0.25s";
							div1.style.opacity = 0;
							setTimeout(() => {
								if (div1.parentNode != undefined) div1.parentNode.removeChild(div1);
							}, 250);
							lineList.remove(lineList[0]);
							if (lineList.length > 0) deleteLine();
						};
						if (lineList.length > 0) deleteLine();
						pointList = [];
					};
					dialog.addEventListener(lib.device ? "touchstart" : "mousedown", e => {
						e.stopPropagation();
						dialog.hadClicked = true;
						pointNum = 0;
					});
					dialog.addEventListener(lib.device ? "touchmove" : "mousemove", createLine);
					dialog.addEventListener(lib.device ? "touchend" : "mouseup", e => {
						e.stopPropagation();
						delete dialog.hadClicked;
						clearLine();
					});
					const createCard = name => {
						const left = Math.ceil(Math.random() * 560),
							card = ui.create.card(null, "noclick", true);
						card.init({ name: name });
						if (name == "du") card.style["box-shadow"] = "rgba(0, 0, 0, 0.2) 0 0 0 1px,rgba(255, 0, 0, 0.4) 0 0 5px, rgba(255, 0, 0, 0.4) 0 0 12px, rgba(255, 0, 0, 0.8) 0 0 15px";
						card.style["pointer-events"] = "none";
						card.style.position = "absolute";
						card.style.top = dialog.offsetHeight - 5 + "px";
						card.style.left = left + "px";
						card.style.transition = "opacity 0.25s";
						card.style.opacity = 0;
						dialog.appendChild(card);
						setTimeout(() => (card.style.opacity = 1), 10);
						var t_x = 0,
							t_y = 0,
							s_x = 0,
							s_y = 0,
							s_y0 = 0,
							t_x_increase = 0,
							t_y_increase = 0.3;
						var v_y = [90, 95, 100, 105, 110, 115, 105, 110, 115].randomGet();
						var a_y = [9, 9.2, 9.4, 9.6, 9.8, 10, 10.2, 10.4, 10.6, 10.8, 11].randomGet();
						var isMovingUp = true,
							cardLeft = card.offsetLeft,
							cardTop = card.offsetTop,
							num_x = 63;
						if (v_y == 90) num_x = 56;
						else if (v_y == 95) num_x = 60;
						else if (v_y == 100) num_x = 63;
						else if (v_y == 105) num_x = 67;
						else if (v_y == 110) num_x = 70;
						else num_x = 74;
						if ([true, false].randomGet()) {
							let s1 = dialog.offsetWidth - card.offsetWidth - left;
							t_x_increase = (s1 / num_x) * Math.random();
						} else {
							let s1 = left;
							t_x_increase = -(s1 / num_x) * Math.random();
						}
						const interval1 = setInterval(() => {
							if (!_status.paused2) {
								t_x += t_x_increase;
								s_x = t_x;
								card.style.left = cardLeft + s_x + "px";
								t_y += t_y_increase;
								s_y = -(v_y * t_y - (a_y * Math.pow(t_y, 2)) / 2);
								card.style.top = cardTop + s_y + "px";
								if (isMovingUp == true) {
									if (s_y - s_y0 > 0) isMovingUp = !isMovingUp;
									s_y0 = s_y;
								}
								if (card.offsetTop > dialog.offsetHeight + 5 - card.offsetWidth && isMovingUp == false && card.hadHide != true) {
									card.hadHide = true;
									card.style.transition = "opacity .3s";
									card.style.opacity = 0;
									setTimeout(() => {
										card.delete();
										clearInterval(interval1);
									}, 350);
								}
								if (card.hadCut != true) {
									for (var i = 0; i < pointList.length; i++) {
										if (card.hadCut == true || pointList[i + 1] == undefined) continue;
										var point0 = pointList[i];
										var point1 = pointList[i + 1];
										var x0 = point0[0] - dialog.offsetLeft;
										var y0 = point0[1] - dialog.offsetTop;
										var x1 = point1[0] - dialog.offsetLeft;
										var y1 = point1[1] - dialog.offsetTop;
										var bool = false;
										var x0_card = card.offsetLeft;
										var x1_card = card.offsetLeft + card.offsetWidth;
										var y0_card = card.offsetTop;
										var y1_card = card.offsetTop + card.offsetHeight;
										var xiangjiao = function (line1, line2) {
											var x1 = line1[0][0];
											var x2 = line1[1][0];
											var x3 = line2[0][0];
											var x4 = line2[1][0];
											var y1 = line1[0][1];
											var y2 = line1[1][1];
											var y3 = line2[0][1];
											var y4 = line2[1][1];
											if (!(Math.min(x1, x2) <= Math.max(x3, x4) && Math.min(y3, y4) <= Math.max(y1, y2) && Math.min(x3, x4) <= Math.max(x1, x2) && Math.min(y1, y2) <= Math.max(y3, y4))) return false;
											else return true;
										};
										var line = [
											[x0, y0],
											[x1, y1],
										];
										if (
											xiangjiao(line, [
												[x0_card, y0_card],
												[x0_card, y1_card],
											]) == true
										)
											bool = true;
										if (
											xiangjiao(line, [
												[x0_card, y1_card],
												[x1_card, y1_card],
											]) == true
										)
											bool = true;
										if (
											xiangjiao(line, [
												[x1_card, y1_card],
												[x1_card, y0_card],
											]) == true
										)
											bool = true;
										if (
											xiangjiao(line, [
												[x1_card, y0_card],
												[x0_card, y0_card],
											]) == true
										)
											bool = true;
										if (bool) {
											if (card.name == "du") {
												if (lib.config.background_speak) game.playAudio("skill", "zhengjing_boom");
												finish();
											} else {
												if (lib.config.background_speak) game.playAudio("skill", "zhengjing_click");
												if (!result[card.name]) result[card.name] = 0;
												result[card.name]++;
											}
											card.hadCut = true;
											card.style.transition = "all .3s";
											card.style.transform = "scale(1.5)";
											card.style.opacity = 0;
											setTimeout(() => card.delete(), 350);
											clearInterval(interval1);
										}
									}
								}
							}
							if (dialog.parentNode == undefined) clearInterval(interval1);
						}, 50);
					};
					interval = setInterval(() => {
						if (!_status.paused2) {
							const num2 = [0, 1, 1, 1, 1, 2, 2, 3].randomGet();
							if (num2 > 0 && cards1.length) {
								for (let i = 0; i < num2; i++) {
									createCard(cards1.randomRemove());
									if (!cards1.length) {
										setTimeout(() => finish(), 3000);
										break;
									}
								}
							}
						}
					}, 1000);
					return dialog;
				})(cardx);
				event.switchToAuto = () => {
					event._result = {};
					for (const i in cardx) event._result[i] = cardx[i];
					game.resume();
					resolve(event._result);
				};
				_status.imchoosing = true;
				game.pause();
				game.countChoose();
				return promise;
			};
			game.broadcastAll(createDialog, player, event.videoId);
			let next;
			if (event.isMine()) next = chooseButton(cardx);
			else if (event.isOnline()) {
				const { promise, resolve } = Promise.withResolvers();
				event.player.send(chooseButton, cardx);
				event.player.wait(async result => {
					if (result == "ai") result = await switchToAuto();
					resolve(result);
				});
				game.pause();
				next = promise;
			} else next = switchToAuto();
			const result = await next;
			game.broadcastAll(
				(id, time) => {
					if (_status.connectMode) lib.configOL.choose_timeout = time;
					const dialog = get.idDialog(id);
					if (dialog) dialog.close();
				},
				event.videoId,
				event.time
			);
			for (let i = 0; i < cards.length; i++) {
				if (!result[cards[i].name] || result[cards[i].name] < num) cards.splice(i--, 1);
			}
			if (!cards.length) {
				game.log(player, "并没有整理出经典");
				player.popup("杯具");
				await game.delayx();
				return;
			}
			player.popup("洗具");
			game.broadcastAll(() => {
				if (lib.config.background_speak) game.playAudio("skill", "zhengjing_finish");
			});
			await player.showCards(cards, get.translation(player) + "整理出了以下经典");
			await game.cardsGotoOrdering(cards);
			const result2 = await player
				.chooseTarget("整经：请选择一名角色", "将整理出的经典（" + get.translation(cards) + "）置于其武将牌上", true)
				.set("ai", target => {
					const player = get.player();
					if (target.hasSkill("xinfu_pdgyingshi")) return 0;
					return -get.attitude(player, target);
				})
				.forResult();
			if (result2?.bool && result2.targets.length) {
				const target = result2.targets[0];
				player.line(target, "thunder");
				let result3;
				if (cards.length === 1) result3 = { bool: true, moved: [cards, []] };
				else {
					const next2 = player.chooseToMove("整经：请分配整理出的经典", true);
					next2.set("list", [["置于" + get.translation(target) + "的武将牌上", cards], ["自己获得"]]);
					next2.set("filterMove", function (from, to, moved) {
						if (moved[0].length == 1 && to == 1 && from.link == moved[0][0]) return false;
						return true;
					});
					next2.set("filterOk", function (moved) {
						return moved[0].length > 0;
					});
					next2.set("processAI", function (list) {
						var cards = list[0][1].slice(0).sort(function (a, b) {
							return get.value(a) - get.value(b);
						});
						return [cards.splice(0, 1), cards];
					});
					result3 = await next2.forResult();
				}
				if (result3.bool) {
					const [puts, gains] = result3.moved;
					target.addSkill("zhengjing2");
					const next3 = target.addToExpansion(puts, "gain2");
					next3.gaintag.add("zhengjing2");
					await next3;
					if (gains.length) await player.gain(gains, "gain2");
				}
			}
		},
	};
}

if (lib.config.extension_星之梦_vtbEnhance) {
	lib.skill.vtbleyu = {
		audio: 1,
		trigger: {
			global: "phaseBegin",
		},
		direct: true,
		filter(event, player) {
			return player.countCards("he") >= 2;
		},
		async content(event, trigger, player) {
			const result = await player
				.chooseToDiscard(get.prompt2("vtbleyu", trigger.player), 2, "he")
				.set("ai", card => {
					if (ui.selected.cards.length == 2) return 10 - get.value(card);
					if (_status.event.effect > 0) {
						return 6 - get.value(card);
					}
					return 0;
				})
				.set("effect", trigger.player.hasJudge("lebu") ? 0 : get.effect(trigger.player, { name: "lebu" }, player, player))
				.set("logSkill", ["vtbleyu", trigger.player])
				.forResult();
			if (!result.bool) return;
			const judgeResult = await trigger.player.judge(lib.card.lebu.judge).set("judge2", lib.card.lebu.judge2).forResult();
			if (!judgeResult.bool) {
				trigger.player.skip("phaseUse");
			}
		},
		ai: {
			expose: 0.3,
			threaten: 2.9,
		},
	};
	lib.translate.vtbleyu_info = "一名角色的回合开始时，你可以弃置两张牌令其判定。若结果不为♥，其跳过本回合的出牌阶段。";
	lib.skill.vtbshanwu = {
		audio: 1,
		trigger: { target: "useCardToTargeted" },
		filter(event, player) {
			if (event.player == event.target) return false;
			if (event.card.name != "sha" && get.type(event.card) != "trick") return false;
			return player.hasShan() || _status.connectMode;
		},
		direct: true,
		async content(event, trigger, player) {
			const { bool } = await player
				.chooseToRespond(get.prompt("vtbshanwu"), (card, player) => {
					return get.name(card) == "shan";
				})
				.set("prompt2", "打出一张【闪】令" + get.translation(trigger.card) + "无效，然后你摸一张牌")
				.set("ai", card => {
					const trigger = get.event().getTrigger();
					return -get.effect(player, trigger.card, trigger.target, player);
				})
				.set("logSkill", "vtbshanwu")
				.forResult();
			if (bool) {
				trigger.getParent().excluded.add(player);
				await player.draw();
			}
		},
		group: ["vtbshanwu_shan", "vtbshanwu_qingguo"],
		subSkill: {
			shan: {
				audio: "vtbshanwu",
				trigger: {
					global: "useCardToTarget",
				},
				filter(event, player) {
					return (
						event.card.name == "sha" &&
						event.target != player &&
						event.isFirstTarget &&
						player.hasCard(card => {
							return get.name(card) == "shan" || _status.connectMode;
						})
					);
				},
				direct: true,
				async content(event, trigger, player) {
					const result = await player
						.chooseToDiscard(get.prompt("vtbshanwu_shan"), "弃置一张【闪】，取消此【杀】对" + get.translation(trigger.targets) + "的目标", { name: "shan" })
						.set("logSkill", "vtbshanwu")
						.set("ai", card => {
							if (_status.event.goon) return 6 - get.value(card);
							return 0;
						})
						.set(
							"goon",
							(function () {
								var effect = 0;
								for (var target of trigger.targets) {
									var eff = get.effect(target, trigger.card, trigger.player, player);
									if (
										!target.mayHaveShan(
											player,
											"use",
											target.getCards("h", i => {
												return i.hasGaintag("sha_notshan");
											})
										) ||
										trigger.player.hasSkillTag(
											"directHit_ai",
											true,
											{
												target: target,
												card: trigger.card,
											},
											true
										)
									) {
										eff *= 1.25;
									}
									if (target.hp <= 2) eff *= 1.1;
									effect += eff;
								}
								return effect < 0;
							})()
						)
						.forResult();
					if (result.bool) {
						game.log(player, "取消了", trigger.card, "的所有目标");
						trigger.targets.length = 0;
						trigger.getParent().triggeredTargets2.length = 0;
						trigger.untrigger();
					}
				},
				ai: {
					expose: 0.2,
				},
			},
			qingguo: {
				audio: "vtbshanwu",
				inherit: "reqingguo",
				mod: {
					aiValue(player, card, num) {
						if (get.name(card) != "shan" && get.type(card) != "equip") return;
						var cards = player.getCards("hs", card => {
							return get.name(card) == "shan" || get.type(card) == "equip";
						});
						cards.sort((a, b) => (get.name(b) == "shan" ? 1 : 2) - (get.name(a) == "shan" ? 1 : 2));
						var geti = function () {
							if (cards.includes(card)) return cards.indexOf(card);
							return cards.length;
						};
						if (get.name(card) == "shan") return Math.min(num, [6, 4, 3][Math.min(geti(), 2)]) * 0.6;
						return Math.max(num, [6.5, 4, 3][Math.min(geti(), 2)]);
					},
					aiUseful() {
						return lib.skill.vtbshanwu.subSkill.qingguo.mod.aiValue.apply(this, arguments);
					},
				},
				filterCard(card) {
					return get.type(card) == "equip";
				},
				viewAsFilter(player) {
					if (!player.countCards("hes", { type: "equip" })) return false;
				},
				prompt: "将一张装备牌当作【闪】使用或打出",
				ai: {
					order: 0.001,
					respondShan: true,
					skillTagFilter(player) {
						if (!player.countCards("hes", { type: "equip" })) return false;
					},
					effect: {
						target(card, player, target, current) {
							if (get.tag(card, "respondShan") && current < 0) return 0.7;
						},
					},
				},
			},
		},
	};
	lib.translate.vtbshanwu_info = "当其他角色成为【杀】的第一个目标时，你可以弃置一张【闪】，然后取消此【杀】的所有目标。当你成为其他角色使用【杀】或普通锦囊牌的目标后，你可以打出一张【闪】令此牌对你无效，然后你摸一张牌。你可以将一张装备牌当作【闪】使用或打出。";
}
if (lib.config.extension_星之梦_syEnhance) {
	lib.skill.syxiongyi = {
		audio: 2,
		skillAnimation: true,
		animationColor: "wood",
		limited: true,
		enable: "chooseToUse",
		filter(event, player) {
			if (event.type != "dying") {
				return false;
			}
			if (player != event.dying) {
				return false;
			}
			return true;
		},
		async content(event, trigger, player) {
			player.awakenSkill(event.name);
			if (!_status.characterlist) {
				game.initCharacterList();
			}
			if (_status.characterlist.includes("xushi") || _status.characterlist.includes("zc26_sp_xushi")) {
				let id;
				if (_status.characterlist.includes("xushi") && _status.characterlist.includes("zc26_sp_xushi")) {
					const result = await player
						.chooseControl(["xushi", "zc26_sp_xushi"])
						.set("dialog", ["选择要替换成的武将", [["xushi", "zc26_sp_xushi"], "character"]])
						.set("ai", () => [0, 1].randomGet())
						.forResult();
					id = result.control == "徐氏" ? "xushi" : "zc26_sp_xushi";
				} else if (_status.characterlist.includes("xushi")) {
					id = "xushi";
				} else {
					id = "zc26_sp_xushi";
				}
				if (player.name2 && get.character(player.name2)[3].includes("syxiongyi")) {
					await player.reinitCharacter(player.name2, id);
				} else {
					await player.reinitCharacter(player.name1, id);
				}
				if (player.hp < 3) {
					await player.recover(3 - player.hp);
				}
			} else {
				await player.addSkills("olhunzi");
				if (player.hp < 1) {
					await player.recover(1 - player.hp);
				}
			}
			await game.delay();
		},
		ai: {
			order: 1,
			save: true,
			skillTagFilter(player, arg, target) {
				return player == target;
			},
			result: {
				player: 10,
			},
		},
		derivation: ["olhunzi", "reyingzi", "gzyinghun"],
	};
	lib.translate.syxiongyi_info = `限定技。当你处于濒死状态时，若剩余武将牌堆中：有${get.poptip({
		id: "character_xushi",
		name: "徐氏",
		type: "character",
		dialog: "characterDialog",
	})}或${get.poptip({
		id: "character_zc26_sp_xushi",
		name: "SP徐氏",
		type: "character",
		dialog: "characterDialog",
	})}，则你可以将体力值回复至3点，并将此武将牌替换为${get.poptip("character_xushi")}或${get.poptip("character_zc26_sp_xushi")}；否则，你可以将体力值回复至1点并获得${get.poptip("olhunzi")}。`;
}
