console.log('sf2e-anachronism-automation | Init file: forceFieldAutomation.js');

Hooks.on('init', () => {
    game.settings.register('sf2e-anachronism-automation', 'force-field-hp', {
        name: 'Force Field Damage Trigger',
        hint: 'While turned on the original "Effect: Force Field" effect\'s badge value will be used as a shield value that comes before HP and temp HP.',
        scope: 'world',
        config: true,
        type: Boolean,
        default: true,
        requiresReload: true
    });
    game.settings.register('sf2e-anachronism-automation', 'force-field-regen', {
        name: 'Force Field Auto Regen',
        hint: 'While turned on Force Field will attempt to recognize what type of force field got applied and regenerates itself at the start of turn accordingly. (Will probably break as soon as official stuff gets changed.)',
        scope: 'world',
        config: true,
        type: Boolean,
        default: true,
        requiresReload: true
    });
    game.settings.register('sf2e-anachronism-automation', 'force-field-critical', {
        name: 'Force Field Critical Hit Reminder',
        hint: 'While turned on when you get hit by a critical hit you get a reminder to roll the flat check to negate it.',
        scope: 'client',
        config: true,
        type: Boolean,
        default: true,
        requiresReload: true
    });
});

const pendingAbsorption = new Map();
const forceFieldDamageTypes = new Set([
    // Physical
    "bludgeoning", "piercing", "slashing",
    // Energy - core
    "acid", "cold", "electricity", "fire", "sonic",
    "positive", "negative", "force",
    // Energy - SF2e additions
    "plasma", "radiation",
]);


Hooks.once("init", () => {
    const ACTOR_TYPES = ["character", "npc", "hazard"];

    for (const type of ACTOR_TYPES) {
        const cls = CONFIG.PF2E.Actor.documentClasses[type];
        if (!cls) continue;

        const original = cls.prototype.applyDamage;
        cls.prototype.applyDamage = async function (args) {
            let instances = args.damage?.instances ?? [];
            const incomingDamage = args.damage?.total ?? 0;
            const originalTotals = new Map(instances.map(i => [i, i._total]));

            if (getSetting('force-field-hp')) {
                if (incomingDamage > 0) {
                    const effect = this.items.find(
                        (item) => item.type === "effect" && item.slug === "effect-force-field"
                    );

                    if (effect) {
                        const badgeValue = effect.system.badge?.value ?? 0;
                        let absorbed = 0;
                        let passedThrough = 0;

                        for (const instance of instances) {
                            instance._total = Math.floor(instance._total);
                            if (forceFieldDamageTypes.has(instance.type)){
                                const remainingShield = badgeValue - absorbed;
                                if (remainingShield > 0) {
                                    if (instance._total <= remainingShield) {
                                        absorbed += instance._total;
                                        instance._total = 0;
                                    } else {
                                        absorbed = badgeValue;
                                        instance._total -= remainingShield;
                                    }
                                }
                            } else {
                                passedThrough += instance._total;
                            }
                        }
                        instances = instances.filter(instance => instance._total > 0);
                        let total = 0;
                        for (const instance of instances) {
                            total += instance._total;
                        }
                        args.damage._total = total;

                        let message = '';
                        if (absorbed > 0) {
                            message += `The Force Field absorbed ${absorbed} damage.<br>`;
                        }
                        if (absorbed === badgeValue) {
                            message += `Breaking in the process.<br>`;
                        }
                        if (passedThrough > 0) {
                            message += `${passedThrough} damage passed through the Force Field due to its damage type.<br>`;
                        }

                        const payload ={
                            message: message,
                            replace: (absorbed < badgeValue && passedThrough <= 0)
                        };


                        pendingAbsorption.set("Actor." + this.id, payload);
                        await effect.update({"system.badge.value": badgeValue - absorbed});
                    }
                }
            }

            const result = await original.call(this, args);
            originalTotals.forEach((total, instance) => instance._total = total);
            args.damage.instances = instances;
            args.damage._total = incomingDamage;
            return result;
        };
    }
});


Hooks.on('ready', () => {
    const systemId = game.system.id;
    if (getSetting('force-field-hp')) {
        Hooks.on("renderChatMessageHTML", (message, html) => {
            let actorId;
            if (systemId === "pf2e") {
                actorId = message.flags?.pf2e?.origin?.actor;
            } else {
                actorId = message.flags?.sf2e?.origin?.actor;
            }
            if (!actorId) return;

            const payload = pendingAbsorption.get(actorId);
            if (!payload) return;

            pendingAbsorption.delete(actorId);

            const statements = html.querySelector(".damage-taken .statements");
            if (!statements) return;

            if (payload.replace) {
                statements.innerHTML = payload.message;
                html.querySelector(".damage-taken .iwr")?.remove();
            } else {
                const note = document.createElement("div");
                note.classList.add("force-field-absorption");
                note.innerHTML = " " + payload.message;
                statements.prepend(note);
            }
        });
    }
    if (getSetting('force-field-critical')) {
        Hooks.on('createChatMessage', async (message) => {
            const systemId = game.system.id;
            let flags;
            if (systemId === "pf2e") {
                flags = message.flags?.pf2e;
            } else {
                flags = message.flags?.sf2e;
            }

            if (flags?.context?.type !== 'attack-roll') return;
            if (flags?.context?.outcome !== 'criticalSuccess') return;

            const targetUUID = flags.context?.target?.token;
            if (!targetUUID) return;

            const tokenDoc = await fromUuid(targetUUID);
            const regen = tokenDoc?.actor?.getFlag('sf2e-anachronism-automation', 'force-field-regen');

            if (!regen) return;
            let dc;
            if (regen === 0) {
                return;
            } else if (regen === 2) {
                return;
            } else if (regen === 3) {
                dc = 20
            } else if (regen === 4) {
                dc = 19
            } else if (regen === 5) {
                dc = 18
            } else if (regen === 6) {
                dc = 17
            } else if (regen === 7) {
                dc = 16
            } else if (regen === 8) {
                dc = 15
            }

            const ownerIds = game.users
                .filter(u => tokenDoc.testUserPermission(u, 'OWNER'))
                .map(u => u.id);

            ChatMessage.create({
                content: 'Your Force Field might negate the crit! Flat check: @Check[flat|dc:' + dc + ']',
                whisper: ownerIds,
            });
        });
    }
    if (getSetting('force-field-regen')) {
        Hooks.on('pf2e.startTurn', async (combatant) => {
            console.log('startturn');
            const actor = combatant.actor;

            const effect = actor.items.find(
                (item) => item.type === 'effect' && item.slug === 'effect-force-field'
            );
            if (!effect) return;

            const regen = actor.getFlag('sf2e-anachronism-automation', 'force-field-regen');
            let badgeValue = effect.system.badge?.value ?? 0;

            if (!regen) return;
            if (regen === 0) {
                return;
            } else if (regen === 2) {
                badgeValue = Math.min(badgeValue + regen, 6);
            } else if (regen === 3) {
                badgeValue = Math.min(badgeValue + regen, 14);
            } else if (regen === 4) {
                badgeValue = Math.min(badgeValue + regen, 20);
            } else if (regen === 5) {
                badgeValue = Math.min(badgeValue + regen, 26);
            } else if (regen === 6) {
                badgeValue = Math.min(badgeValue + regen, 32);
            } else if (regen === 7) {
                badgeValue = Math.min(badgeValue + regen, 37);
            } else if (regen === 8) {
                badgeValue = Math.min(badgeValue + regen, 42);
            }

            effect.update({ "system.badge.value": badgeValue });
        });
        Hooks.on('pf2e.startTurn', async (combatant) => {
            const owner = combatant.actor;
            if (!owner) return;

            // Refresh every Iomedae's Shield that this combatant created
            for (const token of canvas.tokens.placeables) {
                const effect = token.actor?.itemTypes.effect.find(e =>
                    e.slug === 'effect-force-field' &&
                    e.system.context?.origin?.actor === owner.uuid
                );
                if (!effect) continue;

                const info = effect.getFlag('sf2e-anachronism-automation', 'iomedaesShield');
                if (!info) continue;

                const current = effect.system.badge?.value ?? 0;
                await effect.update({ "system.badge.value": Math.min(current + info.regen, info.max) });
            }
        });        
        Hooks.on('createItem', async (item, options, userId) => {
            console.log('create');
            if (item.getFlag('sf2e-anachronism-automation', 'iomedaesShield')) return;
            if (item.type === 'effect' && item.slug === 'effect-force-field') {
                const badgeValue = item.system.badge?.value ?? 0;
                console.log('force');

                if (badgeValue === 6) {
                    item.parent.setFlag('sf2e-anachronism-automation', 'force-field-regen', 2);
                } else if (badgeValue === 14) {
                    item.parent.setFlag('sf2e-anachronism-automation', 'force-field-regen', 3);
                } else if (badgeValue === 20) {
                    item.parent.setFlag('sf2e-anachronism-automation', 'force-field-regen', 4);
                } else if (badgeValue === 26) {
                    item.parent.setFlag('sf2e-anachronism-automation', 'force-field-regen', 5);
                } else if (badgeValue === 32) {
                    item.parent.setFlag('sf2e-anachronism-automation', 'force-field-regen', 6);
                } else if (badgeValue === 37) {
                    item.parent.setFlag('sf2e-anachronism-automation', 'force-field-regen', 7);
                } else if (badgeValue === 42) {
                    item.parent.setFlag('sf2e-anachronism-automation', 'force-field-regen', 8);
                }
            }
        });
        Hooks.on('deleteItem', async (item, options, userId) => {
            if (item.getFlag('sf2e-anachronism-automation', 'iomedaesShield')) return;
            if (item.type === 'effect' && item.slug === 'effect-force-field') {
                item.parent.setFlag('sf2e-anachronism-automation', 'force-field-regen', 0);
            }
        });
    }
});


console.log('sf2e-anachronism-automation | Init successful: forceFieldAutomation.js');