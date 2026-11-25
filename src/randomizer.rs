use rand::{Rng, seq::IteratorRandom, seq::SliceRandom};
use serde::{Deserialize, Serialize};

use crate::data::{self, Agent, CLASSIC, Item, ItemKind};

#[derive(Clone, Copy, Debug, Default, Deserialize, Eq, PartialEq, Serialize)]
#[serde(rename_all = "lowercase")]
pub enum ArmorSetting {
    #[default]
    Armor,
    Naked,
}

impl ArmorSetting {
    pub const fn as_str(self) -> &'static str {
        match self {
            Self::Armor => "armor",
            Self::Naked => "naked",
        }
    }
}

#[derive(Clone, Copy, Debug, Default, Deserialize, Eq, PartialEq, Serialize)]
#[serde(rename_all = "lowercase")]
pub enum LoadoutSetting {
    Weapon,
    Sidearm,
    Primary,
    #[default]
    Both,
}

impl LoadoutSetting {
    pub const fn as_str(self) -> &'static str {
        match self {
            Self::Weapon => "weapon",
            Self::Sidearm => "sidearm",
            Self::Primary => "primary",
            Self::Both => "both",
        }
    }
}

#[derive(Clone, Copy, Debug, Deserialize, Serialize)]
#[serde(default)]
pub struct LoadoutOptions {
    pub armor: ArmorSetting,
    pub loadout: LoadoutSetting,
    pub money: i32,
}

impl Default for LoadoutOptions {
    fn default() -> Self {
        Self {
            armor: ArmorSetting::Armor,
            loadout: LoadoutSetting::Both,
            money: 9000,
        }
    }
}

impl LoadoutOptions {
    pub fn normalized_money(self) -> u16 {
        u16::try_from(self.money.min(9000)).unwrap_or(0)
    }
}

#[derive(Clone, Debug)]
pub struct Loadout {
    pub armor: Option<&'static Item>,
    pub primary: Option<&'static Item>,
    pub sidearm: Option<&'static Item>,
    pub weapon: Option<&'static Item>,
    pub money: u16,
    pub remaining: u16,
}

impl Loadout {
    pub const fn total(&self) -> u16 {
        self.money - self.remaining
    }
}

pub fn random_agent(selected_ids: &[String]) -> Option<&'static Agent> {
    data::agents()
        .filter(|agent| selected_ids.iter().any(|id| id == agent.id))
        .choose(&mut rand::rng())
}

pub fn random_loadout(options: LoadoutOptions, selected_ids: &[String]) -> Loadout {
    loadout_with_rng(options, selected_ids, &mut rand::rng())
}

#[derive(Clone, Copy)]
enum Slot {
    Armor,
    Primary,
    Sidearm,
    Weapon,
}

impl Slot {
    fn accepts(self, kind: ItemKind) -> bool {
        match self {
            Self::Armor => kind == ItemKind::Armor,
            Self::Primary => kind == ItemKind::Primary,
            Self::Sidearm => kind == ItemKind::Sidearm,
            Self::Weapon => kind != ItemKind::Armor,
        }
    }
}

fn loadout_with_rng(
    options: LoadoutOptions,
    selected_ids: &[String],
    rng: &mut impl Rng,
) -> Loadout {
    let money = options.normalized_money();
    let mut result = Loadout {
        armor: None,
        primary: None,
        sidearm: None,
        weapon: None,
        money,
        remaining: money,
    };
    let mut slots = match options.loadout {
        LoadoutSetting::Both => vec![Slot::Primary, Slot::Sidearm],
        LoadoutSetting::Primary => vec![Slot::Primary],
        LoadoutSetting::Sidearm => vec![Slot::Sidearm],
        LoadoutSetting::Weapon => vec![Slot::Weapon],
    };
    // Randomize purchase priority so armor or an expensive primary does not
    // always consume the budget first. Naked mode never spends money on armor.
    if options.armor == ArmorSetting::Armor {
        slots.push(Slot::Armor);
    }
    slots.shuffle(rng);

    for slot in slots {
        let item = data::items()
            .filter(|item| {
                slot.accepts(item.kind)
                    && item.price <= result.remaining
                    && selected_ids.iter().any(|id| id == item.id)
            })
            .choose(rng);
        if let Some(item) = item {
            result.remaining -= item.price;
        }
        match slot {
            Slot::Armor => result.armor = item,
            Slot::Primary => result.primary = item,
            Slot::Sidearm => result.sidearm = item.or(Some(&CLASSIC)),
            Slot::Weapon => result.weapon = item.or(Some(&CLASSIC)),
        }
    }
    result
}

#[cfg(test)]
mod tests {
    use rand::{SeedableRng, rngs::StdRng};

    use super::*;

    const MODES: [LoadoutSetting; 4] = [
        LoadoutSetting::Both,
        LoadoutSetting::Primary,
        LoadoutSetting::Sidearm,
        LoadoutSetting::Weapon,
    ];

    fn selections(ids: &[&str]) -> Vec<String> {
        ids.iter().map(|id| (*id).to_owned()).collect()
    }

    #[test]
    fn agent_selection_ignores_unknown_ids_and_handles_empty_pool() {
        assert_eq!(random_agent(&[]), None);
        assert_eq!(random_agent(&selections(&["unknown"])), None);
        for _ in 0..20 {
            let agent = random_agent(&selections(&["jett", "unknown", "jett"]));
            assert_eq!(agent.map(|agent| agent.id), Some("jett"));
        }
    }

    #[test]
    fn every_mode_respects_budget_and_only_populates_its_slots() {
        let selected = data::items()
            .map(|item| item.id.to_owned())
            .collect::<Vec<_>>();
        let mut rng = StdRng::seed_from_u64(42);
        for armor in [ArmorSetting::Armor, ArmorSetting::Naked] {
            for loadout in MODES {
                for money in [0, 1, 300, 400, 650, 800, 850, 1000, 2900, 4700, 9000] {
                    for _ in 0..32 {
                        let result = loadout_with_rng(
                            LoadoutOptions {
                                armor,
                                loadout,
                                money,
                            },
                            &selected,
                            &mut rng,
                        );
                        let cost: u16 =
                            [result.armor, result.primary, result.sidearm, result.weapon]
                                .into_iter()
                                .flatten()
                                .map(|item| item.price)
                                .sum();
                        assert!(cost <= result.money);
                        assert_eq!(cost, result.total());
                        assert_eq!(result.remaining, result.money - cost);
                        if armor == ArmorSetting::Naked {
                            assert!(result.armor.is_none());
                        }
                        match loadout {
                            LoadoutSetting::Both => {
                                assert!(result.sidearm.is_some());
                                assert!(result.weapon.is_none());
                            }
                            LoadoutSetting::Primary => {
                                assert!(result.sidearm.is_none());
                                assert!(result.weapon.is_none());
                            }
                            LoadoutSetting::Sidearm => {
                                assert!(result.sidearm.is_some());
                                assert!(result.primary.is_none());
                                assert!(result.weapon.is_none());
                            }
                            LoadoutSetting::Weapon => {
                                assert!(result.weapon.is_some());
                                assert!(result.primary.is_none());
                                assert!(result.sidearm.is_none());
                            }
                        }
                    }
                }
            }
        }
    }

    #[test]
    fn empty_and_unaffordable_pools_only_fall_back_to_classic_where_allowed() {
        let mut rng = StdRng::seed_from_u64(123);
        for loadout in MODES {
            for selected in [
                Vec::new(),
                selections(&["operator", "sheriff", "heavy-armor", "unknown"]),
            ] {
                let result = loadout_with_rng(
                    LoadoutOptions {
                        loadout,
                        money: 0,
                        ..Default::default()
                    },
                    &selected,
                    &mut rng,
                );
                assert!(result.armor.is_none());
                assert!(result.primary.is_none());
                assert_eq!(result.total(), 0);
                assert_eq!(
                    result.sidearm,
                    match loadout {
                        LoadoutSetting::Both | LoadoutSetting::Sidearm => Some(&CLASSIC),
                        _ => None,
                    }
                );
                assert_eq!(
                    result.weapon,
                    match loadout {
                        LoadoutSetting::Weapon => Some(&CLASSIC),
                        _ => None,
                    }
                );
            }
        }
    }

    #[test]
    fn naked_never_spends_the_weapon_budget_on_selected_armor() {
        let mut rng = StdRng::seed_from_u64(777);
        let selected = selections(&["sheriff", "bucky", "heavy-armor"]);
        for loadout in MODES {
            for _ in 0..64 {
                let result = loadout_with_rng(
                    LoadoutOptions {
                        armor: ArmorSetting::Naked,
                        loadout,
                        money: 1650,
                    },
                    &selected,
                    &mut rng,
                );
                assert!(result.armor.is_none());
                match loadout {
                    LoadoutSetting::Both => {
                        assert_eq!(result.primary.map(|item| item.id), Some("bucky"));
                        assert_eq!(result.sidearm.map(|item| item.id), Some("sheriff"));
                    }
                    LoadoutSetting::Primary => {
                        assert_eq!(result.primary.map(|item| item.id), Some("bucky"));
                    }
                    LoadoutSetting::Sidearm => {
                        assert_eq!(result.sidearm.map(|item| item.id), Some("sheriff"));
                    }
                    LoadoutSetting::Weapon => assert!(
                        result
                            .weapon
                            .is_some_and(|item| item.id == "bucky" || item.id == "sheriff")
                    ),
                }
            }
        }
    }

    #[test]
    fn purchase_order_can_prioritize_either_weapon_or_armor() {
        let mut rng = StdRng::seed_from_u64(19);
        let options = LoadoutOptions {
            loadout: LoadoutSetting::Primary,
            money: 850,
            ..Default::default()
        };
        let selected = selections(&["bucky", "light-armor"]);
        let mut saw_armor = false;
        let mut saw_primary = false;
        for _ in 0..64 {
            let result = loadout_with_rng(options, &selected, &mut rng);
            saw_armor |= result.armor.is_some();
            saw_primary |= result.primary.is_some();
            assert_ne!(result.armor.is_some(), result.primary.is_some());
        }
        assert!(saw_armor && saw_primary);
    }

    #[test]
    fn normalizes_money_and_preserves_original_defaults() {
        let defaults = LoadoutOptions::default();
        assert_eq!(defaults.armor, ArmorSetting::Armor);
        assert_eq!(defaults.loadout, LoadoutSetting::Both);
        assert_eq!(defaults.normalized_money(), 9000);
        for (money, expected) in [
            (i32::MIN, 0),
            (-1, 0),
            (450, 450),
            (10_000, 9000),
            (i32::MAX, 9000),
        ] {
            let result = random_loadout(LoadoutOptions { money, ..defaults }, &[]);
            assert_eq!(result.money, expected);
            assert_eq!(result.remaining, expected);
        }
    }
}
