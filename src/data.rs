//! The site's existing Valorant roster and shop, independent of presentation.

#[derive(Clone, Copy, Debug, Eq, PartialEq)]
pub struct Agent {
    pub id: &'static str,
    pub name: &'static str,
}

impl Agent {
    pub fn icon(&self) -> Image {
        image_path("agents", "icons", self.name)
    }

    pub fn portrait(&self) -> Image {
        image_path("agents", "portraits", self.name)
    }
}

#[derive(Clone, Copy, Debug, Eq, PartialEq)]
pub enum ItemKind {
    Armor,
    Primary,
    Sidearm,
}

impl ItemKind {
    pub const fn as_str(self) -> &'static str {
        match self {
            Self::Armor => "armor",
            Self::Primary => "primary",
            Self::Sidearm => "sidearm",
        }
    }

    const fn image_folder(self) -> &'static str {
        match self {
            Self::Armor => "armors",
            Self::Primary => "primaries",
            Self::Sidearm => "sidearms",
        }
    }
}

#[derive(Clone, Copy, Debug, Eq, PartialEq)]
pub struct Item {
    pub id: &'static str,
    pub name: &'static str,
    pub price: u16,
    pub kind: ItemKind,
}

impl Item {
    /// Primaries use wide portraits; sidearms and armor use compact icons.
    pub fn image(&self) -> Image {
        let size = if self.kind == ItemKind::Primary {
            "portraits"
        } else {
            "icons"
        };
        image_path(self.kind.image_folder(), size, self.name)
    }
}

/// A catalog image, its intrinsic 1x size, and its optional double-density variant.
#[derive(Clone, Copy, Debug, Eq, PartialEq)]
pub struct Image {
    pub src: &'static str,
    pub src_2x: Option<&'static str>,
    pub width: u32,
    pub height: u32,
}

impl Image {
    /// Resolves `{base}.png` and the optional `{base}@2x.png` under `public/`.
    pub fn new(base: &str) -> Self {
        let source = format!("{base}.png");
        let (width, height) = crate::static_assets::png_size(&source).unwrap_or_default();
        Self {
            src: crate::static_assets::url(&source),
            src_2x: crate::static_assets::find(&format!("{base}@2x.png")),
            width,
            height,
        }
    }
}

fn image_path(folder: &str, size: &str, name: &str) -> Image {
    Image::new(&format!("images/{folder}/{size}/{name}"))
}

#[derive(Clone, Copy, Debug)]
pub struct Category<T: 'static> {
    pub id: &'static str,
    pub name: &'static str,
    pub items: &'static [T],
}

const fn agent(id: &'static str, name: &'static str) -> Agent {
    Agent { id, name }
}

const fn item(id: &'static str, name: &'static str, price: u16, kind: ItemKind) -> Item {
    Item {
        id,
        name,
        price,
        kind,
    }
}

pub const CONTROLLERS: &[Agent] = &[
    agent("astra", "Astra"),
    agent("brimstone", "Brimstone"),
    agent("clove", "Clove"),
    agent("harbor", "Harbor"),
    agent("miks", "Miks"),
    agent("omen", "Omen"),
    agent("viper", "Viper"),
];

pub const DUELISTS: &[Agent] = &[
    agent("hush", "Hush"),
    agent("iso", "Iso"),
    agent("jett", "Jett"),
    agent("neon", "Neon"),
    agent("phoenix", "Phoenix"),
    agent("raze", "Raze"),
    agent("waylay", "Waylay"),
    agent("yoru", "Yoru"),
];

pub const INITIATORS: &[Agent] = &[
    agent("breach", "Breach"),
    agent("fade", "Fade"),
    agent("gekko", "Gekko"),
    agent("kayo", "Kayo"),
    agent("skye", "Skye"),
    agent("sova", "Sova"),
    agent("tejo", "Tejo"),
];

pub const SENTINELS: &[Agent] = &[
    agent("chamber", "Chamber"),
    agent("cypher", "Cypher"),
    agent("deadlock", "Deadlock"),
    agent("killjoy", "Killjoy"),
    agent("sage", "Sage"),
    agent("veto", "Veto"),
    agent("vyse", "Vyse"),
];

pub const AGENT_CATEGORIES: &[Category<Agent>] = &[
    Category {
        id: "controllers",
        name: "Controllers",
        items: CONTROLLERS,
    },
    Category {
        id: "duelists",
        name: "Duelists",
        items: DUELISTS,
    },
    Category {
        id: "initiators",
        name: "Initiators",
        items: INITIATORS,
    },
    Category {
        id: "sentinels",
        name: "Sentinels",
        items: SENTINELS,
    },
];

pub const CLASSIC: Item = item("classic", "Classic", 0, ItemKind::Sidearm);

pub const SIDEARMS: &[Item] = &[
    CLASSIC,
    item("shorty", "Shorty", 300, ItemKind::Sidearm),
    item("frenzy", "Frenzy", 450, ItemKind::Sidearm),
    item("ghost", "Ghost", 500, ItemKind::Sidearm),
    item("bandit", "Bandit", 600, ItemKind::Sidearm),
    item("sheriff", "Sheriff", 800, ItemKind::Sidearm),
];

pub const SMGS: &[Item] = &[
    item("stinger", "Stinger", 1100, ItemKind::Primary),
    item("spectre", "Spectre", 1600, ItemKind::Primary),
];

pub const RIFLES: &[Item] = &[
    item("bulldog", "Bulldog", 2050, ItemKind::Primary),
    item("guardian", "Guardian", 2250, ItemKind::Primary),
    item("warden", "Warden", 2900, ItemKind::Primary),
    item("phantom", "Phantom", 2900, ItemKind::Primary),
    item("vandal", "Vandal", 2900, ItemKind::Primary),
];

pub const SHOTGUNS: &[Item] = &[
    item("bucky", "Bucky", 850, ItemKind::Primary),
    item("judge", "Judge", 1850, ItemKind::Primary),
];

pub const SNIPERS: &[Item] = &[
    item("marshal", "Marshal", 950, ItemKind::Primary),
    item("outlaw", "Outlaw", 2400, ItemKind::Primary),
    item("operator", "Operator", 4700, ItemKind::Primary),
];

pub const LMGS: &[Item] = &[
    item("ares", "Ares", 1600, ItemKind::Primary),
    item("odin", "Odin", 3200, ItemKind::Primary),
];

pub const ARMORS: &[Item] = &[
    item("light-armor", "Light Armor", 400, ItemKind::Armor),
    item("regen-shield", "Regen Shield", 650, ItemKind::Armor),
    item("heavy-armor", "Heavy Armor", 1000, ItemKind::Armor),
];

pub const ITEM_CATEGORIES: &[Category<Item>] = &[
    Category {
        id: "sidearms",
        name: "Sidearms",
        items: SIDEARMS,
    },
    Category {
        id: "smgs",
        name: "SMGs",
        items: SMGS,
    },
    Category {
        id: "rifles",
        name: "Rifles",
        items: RIFLES,
    },
    Category {
        id: "shotguns",
        name: "Shotguns",
        items: SHOTGUNS,
    },
    Category {
        id: "snipers",
        name: "Sniper Rifles",
        items: SNIPERS,
    },
    Category {
        id: "lmgs",
        name: "Machine Guns",
        items: LMGS,
    },
    Category {
        id: "armors",
        name: "Defense",
        items: ARMORS,
    },
];

pub fn agents() -> impl Iterator<Item = &'static Agent> {
    AGENT_CATEGORIES.iter().flat_map(|category| category.items)
}

pub fn items() -> impl Iterator<Item = &'static Item> {
    ITEM_CATEGORIES.iter().flat_map(|category| category.items)
}
